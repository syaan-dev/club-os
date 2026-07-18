-- Phase C scheduler: dispatch account deletions that reached grace deadline.
--
-- Design:
-- 1) Every tick, atomically move due requests from pending_grace -> running.
-- 2) Enqueue completion by POSTing each request id to Edge Function
--    /functions/v1/complete-account-deletion with a shared secret.
-- 3) The worker is idempotent and handles retries / terminal-state skips.

create or replace function public.dispatch_account_deletion_completions(
  _batch_size integer default 25
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  _edge_url text;
  _secret text;
  _dispatched integer := 0;
  _request record;
begin
  if _batch_size is null or _batch_size <= 0 then
    _batch_size := 25;
  end if;

  select decrypted_secret into _edge_url
  from vault.decrypted_secrets
  where name = 'edge_url'
  limit 1;

  select decrypted_secret into _secret
  from vault.decrypted_secrets
  where name = 'account_deletion_webhook_secret'
  limit 1;

  if _edge_url is null or _secret is null then
    return 0;
  end if;

  for _request in
    with due as (
      select id
      from public.account_deletion_requests
      where status = 'pending_grace'
        and grace_ends_at <= now()
      order by grace_ends_at asc
      for update skip locked
      limit _batch_size
    ),
    moved as (
      update public.account_deletion_requests r
      set status = 'running',
          failure_reason = null,
          updated_at = now()
      from due
      where r.id = due.id
        and r.status = 'pending_grace'
      returning r.id
    )
    select id from moved
  loop
    perform net.http_post(
      url := _edge_url || '/functions/v1/complete-account-deletion',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || _secret
      ),
      body := jsonb_build_object('requestId', _request.id)
    );
    _dispatched := _dispatched + 1;
  end loop;

  return _dispatched;
exception
  when others then
    return _dispatched;
end;
$$;

-- Best-effort scheduler registration. If pg_cron is unavailable this becomes
-- a no-op and can be triggered manually by calling the dispatch function.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule('dispatch-account-deletion-completions');
exception
  when others then
    null;
end;
$$;

do $$
begin
  perform cron.schedule(
    'dispatch-account-deletion-completions',
    '*/10 * * * *',
    $cron$select public.dispatch_account_deletion_completions();$cron$
  );
exception
  when others then
    raise notice 'pg_cron unavailable; account deletion completion dispatch requires manual calls';
end;
$$;
