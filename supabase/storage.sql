-- ArhKaka private media storage
-- Run after schema.sql and migrations/20261215_core_social.sql.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('arhkaka-media','arhkaka-media',false,104857600,
  array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime'])
on conflict (id) do update set public=false, file_size_limit=104857600,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "ArhKaka users upload own media" on storage.objects;
create policy "ArhKaka users upload own media" on storage.objects
for insert to authenticated with check (
  bucket_id='arhkaka-media' and (storage.foldername(name))[1]=auth.uid()::text
);

drop policy if exists "ArhKaka users read visible post media" on storage.objects;
create policy "ArhKaka users read visible post media" on storage.objects
for select to authenticated using (
  bucket_id='arhkaka-media'
  and exists (
    select 1 from public.post_media pm
    where pm.storage_path=name
  )
);

drop policy if exists "ArhKaka users delete own media" on storage.objects;
create policy "ArhKaka users delete own media" on storage.objects
for delete to authenticated using (
  bucket_id='arhkaka-media' and (storage.foldername(name))[1]=auth.uid()::text
);
