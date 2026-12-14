
begin;

-- Ensure every political category requires approval.
update public.categories
set requires_approval = true
where category_group = 'politics';

-- Rebuild the automatic post review function.
create or replace function public.set_post_status_on_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    needs_review boolean;
begin
    select (
        requires_approval
        or category_group = 'politics'
    )
    into needs_review
    from public.categories
    where key = new.category_key;

    if not found then
        raise exception 'Invalid post category';
    end if;

    if needs_review is distinct from false then
        new.status := 'pending_review';
    else
        new.status := 'published';
    end if;

    return new;
end;
$$;

-- Reinstall the trigger.
drop trigger if exists before_post_insert
on public.posts;

create trigger before_post_insert
before insert on public.posts
for each row
execute function public.set_post_status_on_insert();

commit;
