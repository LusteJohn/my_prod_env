drop policy if exists "edit pages" on public.pages;
drop policy if exists "edit own pages" on public.pages;
create policy "edit own pages" on public.pages
for update to authenticated
using (author_id = auth.uid())
with check (author_id = auth.uid());

drop policy if exists "delete pages" on public.pages;
drop policy if exists "delete own pages" on public.pages;
create policy "delete own pages" on public.pages
for delete to authenticated
using (author_id = auth.uid());

drop policy if exists "upload photos" on storage.objects;
drop policy if exists "upload own photos" on storage.objects;
create policy "upload own photos" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'scrapbook-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "replace photos" on storage.objects;
drop policy if exists "replace own photos" on storage.objects;
create policy "replace own photos" on storage.objects
for update to authenticated
using (
  bucket_id = 'scrapbook-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'scrapbook-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "delete photos" on storage.objects;
drop policy if exists "delete own photos" on storage.objects;
create policy "delete own photos" on storage.objects
for delete to authenticated
using (
  bucket_id = 'scrapbook-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);
