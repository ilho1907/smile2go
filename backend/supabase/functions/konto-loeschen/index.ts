// ─────────────────────────────────────────────────────────────
// smile2go · Supabase Edge Function "konto-loeschen"
// Art. 17 DSGVO — Recht auf Löschung. Löscht das Konto der ANGEMELDETEN
// Nutzerin samt aller Daten (app_state, Bindungen, Nachrichten, Termine,
// Community-Beiträge, Dateien) über die Fremdschlüssel-Kaskade auf auth.users.
// Deploy: supabase functions deploy konto-loeschen
// ─────────────────────────────────────────────────────────────

import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const WEITERE_BUCKETS = ["profil-medien", "dokumente", "gemeinschaft", "coach-material"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const auth = req.headers.get("Authorization");
  if (!auth) return json({ error: "Nicht angemeldet" }, 401);

  // 1 · Wer ist das? Prüfung mit dem Nutzer-JWT, nicht mit dem Service-Key.
  const alsNutzerin = createClient(URL_, ANON, { global: { headers: { Authorization: auth } } });
  const { data: { user }, error: userErr } = await alsNutzerin.auth.getUser();
  if (userErr || !user) return json({ error: "Nicht angemeldet" }, 401);

  // 2 · Sicherheitsabfrage: die Nutzerin muss das Wort bestätigen.
  let bestaetigung = "";
  try { bestaetigung = (await req.json())?.bestaetigung ?? ""; } catch { /* leer */ }
  if (bestaetigung.trim().toUpperCase() !== "LÖSCHEN") {
    return json({ error: 'Bitte "LÖSCHEN" zur Bestätigung senden' }, 400);
  }

  const admin = createClient(URL_, SERVICE);

  // 3 · Dateien der Nutzerin entfernen (Storage kaskadiert nicht mit auth.users).
  const { data: dateien } = await admin.storage.from("klientin-dateien").list(user.id, { limit: 1000 });
  if (dateien?.length) {
    await admin.storage.from("klientin-dateien").remove(dateien.map((d) => `${user.id}/${d.name}`));
  }
  for (const bucket of WEITERE_BUCKETS) await ordnerLeeren(admin, bucket, user.id);

  // 4 · Konto löschen — alle Tabellen hängen per ON DELETE CASCADE an auth.users.
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return json({ error: error.message }, 500);

  return json({ ok: true, geloescht_am: new Date().toISOString() });
});

// Alle Dateien unter <ordner>/ in einem Bucket entfernen (mit Unterordnern, seitenweise).
// Ein Storage-Fehler bricht die Kontolöschung nicht ab, wird aber protokolliert.
async function ordnerLeeren(admin: ReturnType<typeof createClient>, bucket: string, ordner: string) {
  try {
    const pfade = await allePfade(admin, bucket, ordner);
    for (let i = 0; i < pfade.length; i += 1000) {
      const { error } = await admin.storage.from(bucket).remove(pfade.slice(i, i + 1000));
      if (error) throw error;
    }
  } catch (e) {
    // Bucket gibt es (noch) nicht — nichts zu löschen.
    if (/bucket not found/i.test(String((e as Error)?.message))) return;
    console.error(`Storage ${bucket}/${ordner}:`, (e as Error)?.message || e);
  }
}

async function allePfade(admin: ReturnType<typeof createClient>, bucket: string, ordner: string): Promise<string[]> {
  const pfade: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin.storage.from(bucket).list(ordner, { limit: 1000, offset });
    if (error) throw error;
    for (const d of data || []) {
      if (d.id === null) pfade.push(...(await allePfade(admin, bucket, `${ordner}/${d.name}`)));
      else pfade.push(`${ordner}/${d.name}`);
    }
    if (!data || data.length < 1000) return pfade;
  }
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "content-type": "application/json" },
  });
}
