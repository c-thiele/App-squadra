-- Da eseguire UNA VOLTA nel pannello di Supabase: SQL Editor → New query → incolla tutto → Run.
-- Foto della squadra: spazio file "media" PRIVATO (nessun link pubblico).
-- La foto si vede solo dall'app, dopo l'accesso; la cambia chi non è in sola lettura.

insert into storage.buckets (id, name, public)
values ('media', 'media', false)
on conflict (id) do update set public = false;

drop policy if exists "media: lettura"     on storage.objects;
drop policy if exists "media: caricamento" on storage.objects;
drop policy if exists "media: modifica"    on storage.objects;
drop policy if exists "media: eliminazione" on storage.objects;

-- chi ha fatto l'accesso può vedere le foto
create policy "media: lettura" on storage.objects
  for select to authenticated using (bucket_id = 'media');

-- chi ha fatto l'accesso e non è in sola lettura può caricare, sostituire ed eliminare
create policy "media: caricamento" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and not coalesce(public.sono_solo_lettura(), false));
create policy "media: modifica" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and not coalesce(public.sono_solo_lettura(), false))
  with check (bucket_id = 'media' and not coalesce(public.sono_solo_lettura(), false));
create policy "media: eliminazione" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and not coalesce(public.sono_solo_lettura(), false));
