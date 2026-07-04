-- MVP member-cap "request a higher limit" store.
--
-- For the MVP release a club on the basic plan is soft-capped at 50 members
-- (enforced client-side only — see apps/mobile/src/limits.ts). We are NOT
-- shipping the full paywall/entitlement enforcement yet. As a stop-gap, when a
-- club reaches the cap a leader can ask us to lift it; that request lands here
-- so we get notified and can review it out of band (Supabase dashboard / a
-- service-role query). This table IS the notification channel for now.
--
-- Rows are append-only from the client: there are deliberately NO update/delete
-- policies. We (the operator) move a request through its lifecycle with the
-- service role by setting `status` + `reviewed_at`.

create table if not exists public.member_limit_requests (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  requested_by_member_id uuid references public.members (id) on delete set null,
  requested_by_user_id uuid not null default auth.uid()
    references auth.users (id) on delete set null,
  current_member_count integer,
  current_plan text not null default 'basic',
  note text,
  status text not null default 'pending'
    check (status in ('pending', 'reviewed', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists idx_member_limit_requests_club
  on public.member_limit_requests (club_id, status, created_at desc);

alter table public.member_limit_requests enable row level security;

-- Leaders (owner/treasurer) of a club may raise a request for their own club,
-- and only on their own behalf.
drop policy if exists member_limit_requests_insert_leader
  on public.member_limit_requests;
create policy member_limit_requests_insert_leader
  on public.member_limit_requests for insert to authenticated
  with check (
    requested_by_user_id = auth.uid()
    and public.my_member_role(club_id) in ('owner', 'treasurer')
  );

-- Leaders may read their own club's requests (so the app can show
-- "already requested" state).
drop policy if exists member_limit_requests_select_leader
  on public.member_limit_requests;
create policy member_limit_requests_select_leader
  on public.member_limit_requests for select to authenticated
  using (public.my_member_role(club_id) in ('owner', 'treasurer'));

-- No update/delete policies: requests are immutable from the client and
-- reviewed by the operator with the service role.

grant select, insert on public.member_limit_requests to authenticated;
