
begin;

-- ==========================================
-- 1. RESTRICT POST PERMISSIONS
-- ==========================================

revoke insert, update, delete
on public.posts
from anon, authenticated;

grant insert (
    author_id,
    category_key,
    title,
    body,
    image_path,
    image_width,
    image_height
)
on public.posts
to authenticated;

grant update (status)
on public.posts
to authenticated;

drop policy if exists
    "authors can edit their own unpublished posts"
on public.posts;

drop policy if exists
    "authors withdraw posts"
on public.posts;

create policy "authors withdraw posts"
on public.posts
for update
to authenticated
using (author_id = auth.uid())
with check (
    author_id = auth.uid()
    and status = 'removed'
);

-- ==========================================
-- 2. SECURE POST CREATION
-- ==========================================

drop policy if exists
    "verified, non-banned users can create posts"
on public.posts;

drop policy if exists
    "active authors create posts"
on public.posts;

create policy "active authors create posts"
on public.posts
for insert
to authenticated
with check (
    author_id = auth.uid()
    and public.can_participate()
    and (
        image_path is null
        or split_part(image_path, '/', 1)
            = auth.uid()::text
    )
);

-- Prevent users from changing category settings.

revoke insert, update, delete
on public.categories
from anon, authenticated;

-- Automatically require approval for politics.

update public.categories
set requires_approval = true
where category_group = 'politics';

-- ==========================================
-- 3. PROTECT MODERATION HISTORY
-- ==========================================

revoke insert, update, delete
on public.mod_actions
from anon, authenticated;

alter table public.mod_actions
drop constraint if exists mod_actions_action_check;

alter table public.mod_actions
add constraint mod_actions_action_check
check (
    action in (
        'delete_post',
        'delete_comment',
        'approve_post',
        'ban_user',
        'suspend_user',
        'mute_user',
        'unban_user',
        'request_changes',
        'resolve_report',
        'dismiss_report'
    )
);

-- ==========================================
-- 4. SECURE MODERATION FUNCTION
-- ==========================================

create or replace function public.review_post(
    p_id uuid,
    p_action text,
    p_reason text,
    p_evidence text default null,
    p_checks boolean[] default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    item public.posts%rowtype;
begin

    -- Verify moderator permissions.

    if not public.is_moderator(auth.uid()) then
        raise exception 'Moderator access required';
    end if;

    -- Require a valid explanation.

    if p_reason is null
        or char_length(trim(p_reason))
            not between 10 and 2000
    then
        raise exception
            'Reason must be 10–2000 characters';
    end if;

    -- Validate the requested action.

    if p_action is null or p_action not in (
        'approve_post',
        'delete_post',
        'request_changes'
    ) then
        raise exception 'Invalid moderation decision';
    end if;

    -- Lock the post during review.

    select *
    into item
    from public.posts
    where id = p_id
    for update;

    if not found or item.status = 'removed' then
        raise exception 'Post unavailable';
    end if;

    -- Prevent self-approval.

    if item.author_id = auth.uid() then
        raise exception
            'Another moderator must review your own post';
    end if;

    -- Prevent duplicate approval decisions.

    if p_action in (
        'approve_post',
        'request_changes'
    ) and item.status <> 'pending_review' then
        raise exception 'Post is no longer pending';
    end if;

    -- Require all four checklist items.

    if p_action = 'approve_post'
        and p_checks is distinct from
            array[true, true, true, true]
    then
        raise exception 'Complete the review checklist';
    end if;

    -- Apply the moderation decision.

    update public.posts
    set status = case
        when p_action = 'approve_post'
            then 'published'
        else 'removed'
    end
    where id = p_id;

    -- Record the decision in moderation history.

    insert into public.mod_actions (
        moderator_id,
        action,
        target_type,
        target_id,
        reason,
        evidence_url
    )
    values (
        auth.uid(),
        p_action,
        'post',
        p_id,
        trim(p_reason),
        nullif(p_evidence, '')
    );

end;
$$;

-- ==========================================
-- 5. RESTRICT FUNCTION ACCESS
-- ==========================================

revoke all on function public.review_post(
    uuid, text, text, text, boolean[]
)
from public, anon, authenticated;

grant execute on function public.review_post(
    uuid, text, text, text, boolean[]
)
to authenticated;

commit;
