-- Nur dieses Feld erreicht den ilho-Chat: kurzer, für Mitglieder unbedenklicher Verhaltenshinweis
-- (keine Zahlen, keine Interna, keine Personendaten). Rohbericht bleibt in titel/inhalt.
alter table public.ilho_agent_wissen add column if not exists lernhinweis text
  check (lernhinweis is null or char_length(lernhinweis) <= 200);
