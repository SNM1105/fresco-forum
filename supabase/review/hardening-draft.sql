-- REVIEW DRAFT. Apply in a staging Supabase project first, after the existing
-- schema/functions/policies/storage. Inspect any customized grants/policies.
-- Does not enforce school-only membership or make Storage private.
begin;

-- Row-level UPDATE policies are not column-level permissions.
-- Protect privileged profile flags, and keep the existing edit form working.
revoke update on table public.profiles from anon, authenticated;
grant update (display_name, bio, school, program, avatar_url, avatar_position,
  avatar_scale, banner_url, banner_position, is_banned, is_muted_until, ban_reason)
  on public.profiles to authenticated;

create or replace function public.guard_profile_update()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') then
    if new.id is distinct from old.id
       or new.account_type is distinct from old.account_type
       or new.school_verified is distinct from old.school_verified
       or new.reputation is distinct from old.reputation then
      raise exception 'Protected profile fields';
    end if;
    if (new.is_banned is distinct from old.is_banned
       or new.is_muted_until is distinct from old.is_muted_until
       or new.ban_reason is distinct from old.ban_reason)
       and not public.is_moderator(auth.uid()) then
      raise exception 'Moderator access required';
    end if;
    if old.school_verified and new.school is distinct from old.school then
      raise exception 'Verified school cannot be changed manually';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists guard_profile_update on public.profiles;
create trigger guard_profile_update before update on public.profiles
  for each row execute function public.guard_profile_update();

-- App currently implements deletion (status=removed), not editing.
-- Keep moderator approval possible but block authors approving their own posts.
revoke insert, update on table public.posts from anon, authenticated;
grant insert (author_id, category_key, title, body, image_path, image_width, image_height)
  on public.posts to authenticated;
grant update (status) on public.posts to authenticated;

create or replace function public.guard_post_update()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated')
     and new.status is distinct from old.status
     and new.status <> 'removed'
     and not public.is_moderator(auth.uid()) then
    raise exception 'Moderator approval required';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_post_update on public.posts;
create trigger guard_post_update before update on public.posts
  for each row execute function public.guard_post_update();

-- Stop direct self-assigned comment scores or publication state.
revoke insert, update on table public.comments from anon, authenticated;
grant insert (post_id, author_id, parent_id, body) on public.comments to authenticated;
grant update (status) on public.comments to authenticated;

create or replace function public.guard_comment_update()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated')
     and new.status is distinct from old.status
     and new.status <> 'removed'
     and not public.is_moderator(auth.uid()) then
    raise exception 'Moderator access required';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_comment_update on public.comments;
create trigger guard_comment_update before update on public.comments
  for each row execute function public.guard_comment_update();

-- Count only visible comments, including soft deletion/restoration.
create or replace function public.sync_comment_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'published' then
      update posts set comment_count = comment_count + 1 where id = new.post_id;
    end if;
  elsif tg_op = 'DELETE' then
    if old.status = 'published' then
      update posts set comment_count = greatest(comment_count - 1, 0) where id = old.post_id;
    end if;
  else
    if old.status = 'published' and new.status <> 'published' then
      update posts set comment_count = greatest(comment_count - 1, 0) where id = old.post_id;
    elsif old.status <> 'published' and new.status = 'published' then
      update posts set comment_count = comment_count + 1 where id = new.post_id;
    end if;
  end if;
  return null;
end;
$$;
drop trigger if exists on_comment_change on public.comments;
create trigger on_comment_change after insert or update of status or delete on public.comments
  for each row execute function public.sync_comment_count();
update public.posts p set comment_count = (
  select count(*) from public.comments c where c.post_id = p.id and c.status = 'published'
);

-- Prevent retargeting an existing vote row (the existing score trigger assumes immutable target).
create or replace function public.guard_vote_update()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.user_id is distinct from old.user_id or new.target_type is distinct from old.target_type
     or new.target_id is distinct from old.target_id then
    raise exception 'Vote identity cannot change';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_vote_update on public.votes;
create trigger guard_vote_update before update on public.votes
  for each row execute function public.guard_vote_update();
commit;

-- TODO after staging tests:
-- 1. Determine membership/read policy and verify confirmed school-email ownership.
-- 2. Enforce mutes/bans and published-target checks consistently on votes/comments/posts.
-- 3. Make pending/removed post attachments private, with authorized signed URL reads.
-- 4. Make moderator decisions and audit-log insertion atomic.
-- 5. Check existing profiles/roles, vote counters, and project-specific grants.
