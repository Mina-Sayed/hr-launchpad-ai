-- Add creator link to companies for safe RLS on insert
alter table public.companies
add column if not exists created_by uuid references auth.users(id) on delete set null;

-- Default creator to the current authenticated user
alter table public.companies
alter column created_by set default auth.uid();

-- Replace unsafe insert policy with a safe one
drop policy if exists "Authenticated users can create companies" on public.companies;

create policy "Authenticated users can create companies"
  on public.companies for insert
  to authenticated
  with check (created_by = auth.uid());
