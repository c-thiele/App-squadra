-- Da eseguire UNA VOLTA nel pannello di Supabase: SQL Editor → New query → incolla tutto → Run.
-- Crea la tabella dove l'app salva online Convocazioni, Rapporto di gara e Calci piazzati.
-- Non tocca le tabelle che esistono già (giocatori, partite, ecc.).

create table if not exists public.documenti (
  chiave     text primary key,
  valore     text,
  aggiornato bigint not null default 0
);

alter table public.documenti enable row level security;

drop policy if exists "documenti: lettura"  on public.documenti;
drop policy if exists "documenti: scrittura" on public.documenti;

-- chi ha fatto l'accesso può leggere
create policy "documenti: lettura" on public.documenti
  for select to authenticated using (true);

-- chi ha fatto l'accesso e non è in sola lettura può salvare
create policy "documenti: scrittura" on public.documenti
  for all to authenticated
  using (not coalesce(public.sono_solo_lettura(), false))
  with check (not coalesce(public.sono_solo_lettura(), false));
