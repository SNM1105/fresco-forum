
begin;

-- Prevent ordinary users from modifying sensitive profile fields.
revoke insert, update, delete
on public.profiles
from anon, authenticated;

-- Allow users to edit only safe profile information.
grant update (
    display_name,
    bio,
    school,
    program,
    avatar_url,
    avatar_position,
    avatar_scale,
    banner_url,
    banner_position
)
on public.profiles
to authenticated;

-- Remove the old, overly permissive moderator policy.
drop policy if exists
    "moderators can update moderation fields on any profile"
on public.profiles;

-- Secure moderator verification.
create or replace function public.is_moderator(check_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.profiles
        where id = check_id
        and account_type in ('admin', 'moderator')
        and not is_banned
        and (
            is_muted_until is null
            or is_muted_until <= now()
        )
    );
$$;

-- Check whether a user is allowed to participate.
create or replace function public.can_participate()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.profiles
        where id = auth.uid()
        and not is_banned
        and (
            is_muted_until is null
            or is_muted_until <= now()
        )
    );
$$;

-- Prevent users from changing their verified school.
create or replace function public.guard_verified_school()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if current_user in ('authenticated', 'anon')
        and old.school_verified
        and new.school is distinct from old.school
    then
        raise exception 'Verified school cannot be changed manually';
    end if;

    return new;
end;
$$;

drop trigger if exists guard_verified_school
on public.profiles;

create trigger guard_verified_school
before update on public.profiles
for each row
execute function public.guard_verified_school();

commit;
