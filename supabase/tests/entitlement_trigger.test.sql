-- Test: entitlement trigger grants 'basic' entitlement when a member is created
-- Run inside a transaction and roll back (safe to run in any environment):
-- docker exec -i supabase_db_club-os psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f - < supabase/tests/entitlement_trigger.test.sql

begin;

do $$
declare
  u uuid;
  club_id uuid;
  member_id uuid;
  ent_count int;
begin
  -- Use an existing auth user if present, otherwise create a throwaway one.
  select id into u from auth.users order by created_at asc limit 1;
  if u is null then
    u := gen_random_uuid();
    insert into auth.users(id, instance_id, aud, role, email)
    values (
      u,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'dbtest+' || u::text || '@example.com'
    );
  end if;

  -- Create a throwaway club
  insert into public.clubs(name, description, created_by)
  values ('Test Club for Entitlement', 'test', u) returning id into club_id;

  -- Insert a member referencing the auth user; the trigger should grant the 'basic' entitlement
  insert into public.members(club_id, user_id, name, role, membership_status, is_active)
  values (club_id, u, 'Member Ent', 'member', 'active', true) returning id into member_id;

  select count(*) into ent_count from public.entitlements where user_id = u and name = 'basic';
  if ent_count <> 1 then
    raise exception 'ASSERT FAILED: expected 1 basic entitlement, got %', ent_count;
  end if;

  raise notice 'ENTITLEMENT TRIGGER TEST PASSED';
end;
$$;

rollback;
