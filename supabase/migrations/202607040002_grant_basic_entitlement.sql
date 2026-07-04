-- Migration: grant 'basic' entitlement to users when a new member is created

-- Function: grant basic entitlement to member's user_id if not already present
create or replace function public.grant_basic_entitlement_on_member_insert()
returns trigger
language plpgsql
as $$
begin
  -- only apply when the member row is linked to an authenticated user
  if new.user_id is not null then
    -- insert entitlement only if not exists (idempotent)
    insert into public.entitlements (user_id, name, active, source, metadata)
    select new.user_id, 'basic', true, 'system', '{}'::jsonb
    where not exists (
      select 1 from public.entitlements e
      where e.user_id = new.user_id and e.name = 'basic'
    );
  end if;
  return new;
end;
$$;

-- Trigger to invoke the function after a member is created
drop trigger if exists trg_members_grant_basic_entitlement on public.members;
create trigger trg_members_grant_basic_entitlement
after insert on public.members
for each row
execute function public.grant_basic_entitlement_on_member_insert();

-- Best-effort: ensure function won't fail if entitlements table absent in older environments
-- (It will surface an error at migration time if entitlements table is missing.)
