-- Allow authenticated users to cancel their own active deletion request.
--
-- Old row visibility (USING): own row in requested/pending_grace only.
-- New row validity (WITH CHECK): own row must become cancelled_by_user.

drop policy if exists account_deletion_requests_update_cancel_self on public.account_deletion_requests;
create policy account_deletion_requests_update_cancel_self
on public.account_deletion_requests
for update
to authenticated
using (
  user_id = auth.uid()
  and status in ('requested', 'pending_grace')
)
with check (
  user_id = auth.uid()
  and status = 'cancelled_by_user'
);
