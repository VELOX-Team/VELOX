-- VELOX — admin setup
-- Run each section once in Supabase → SQL Editor.
-- Do NOT run section 3 until the owner has registered and confirmed their email.

-- 1) column for the 360° viewer frames
alter table public.cars add column if not exists frames text[] not null default '{}';

-- 2) admin-only listing of bucket files (needed so admins can delete files;
--    public image URLs do not need it)
drop policy if exists "images read admin" on storage.objects;
create policy "images read admin" on storage.objects
  for select to authenticated
  using (bucket_id = 'car-images' and (select public.is_admin()));

-- 3) make the client (owner) an admin — AFTER the owner registered and confirmed their email:
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'client@example.com';

-- ---------------------------------------------------------------------------
-- Verification (run separately and compare the result with the expected rules)
-- ---------------------------------------------------------------------------
-- select tablename, rowsecurity from pg_tables where schemaname = 'public';
-- select schemaname, tablename, policyname, cmd, roles, qual, with_check
-- from pg_policies where schemaname in ('public','storage') order by schemaname, tablename;
