-- ilho agent: internes Lernwissen aus dem Morgenbericht (bereits live angewendet am 09.12.2026)
create table if not exists public.ilho_agent_wissen (
  id uuid primary key default gen_random_uuid(),
  datum date not null default current_date,
  art text not null check (art in ('anforderung','dringend','analyse')),
  bereich text not null,
  titel text not null,
  inhalt text not null,
  prioritaet smallint not null default 2 check (prioritaet between 1 and 3),
  quelle text not null default 'morgenbericht',
  status text not null default 'neu' check (status in ('neu','gelesen','umgesetzt','verworfen')),
  created_at timestamptz not null default now()
);
alter table public.ilho_agent_wissen enable row level security;
create policy "Admins lesen" on public.ilho_agent_wissen for select to authenticated using (ist_admin());
create policy "Admins schreiben" on public.ilho_agent_wissen for insert to authenticated with check (ist_admin());
create policy "Admins aendern" on public.ilho_agent_wissen for update to authenticated using (ist_admin()) with check (ist_admin());
comment on table public.ilho_agent_wissen is 'Morgenbericht-Erkenntnisse (anonym) fuer den ilho agent; nur intern, nie Mitgliedern zeigen.';
