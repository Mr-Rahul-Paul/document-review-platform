-- Submissions table, Row Level Security and API access.
-- Run once in Supabase → SQL Editor.

create table public.submissions (
  id               uuid primary key default gen_random_uuid(),

  -- Owner. Filled from the caller's token; RLS rejects any other value.
  user_id          uuid not null default auth.uid()
                   references auth.users (id) on delete cascade,

  title            text not null check (length(trim(title)) > 0),
  category         text not null
                   check (category in ('Financial', 'Administrative', 'Technical')),
  reference_number text,
  notes            text,
  status           text not null
                   check (status in ('Incomplete', 'Manual Review', 'Approved', 'Pending Review')),

  -- One per submission attempt. Same key again = same attempt, not a new row.
  idempotency_key  uuid not null,
  -- Fingerprint of the form data, to spot a key reused with different data.
  request_hash     text not null,
  created_at       timestamptz not null default now(),

  unique (user_id, idempotency_key)
);

-- "My submissions, newest first."
create index submissions_user_created_idx
  on public.submissions (user_id, created_at desc);

-- Row Level Security: each user can only see and create their own rows.
alter table public.submissions enable row level security;

create policy "Users can read their own submissions"
  on public.submissions for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can create their own submissions"
  on public.submissions for insert
  to authenticated
  with check (user_id = auth.uid());

-- No update or delete policies: both are denied.

-- Table access for the Supabase API roles.
-- Signed-in users may read and insert (RLS above limits them to their own rows).
-- Signed-out (anon) users get no access at all.
grant usage on schema public to authenticated;
grant select, insert on public.submissions to authenticated;
