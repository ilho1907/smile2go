// ─────────────────────────────────────────────────────────────
// smile2go · Supabase Edge Function "zeitstempel"
// Versiegelt neue Einträge des Urheberschafts-Registers automatisch per
// OpenTimestamps in der Bitcoin-Blockchain. Aufgerufen von pg_cron alle 10 Min.
// Verschickt wird nur der Fingerabdruck (32 Byte), nie eine Datei.
// Idempotent: es werden nur Einträge ohne Beleg angefasst, und ein vorhandener
// Beleg lässt sich in der Datenbank nicht ersetzen — der Aufruf ohne JWT ist
// daher unkritisch.
// Deploy:  supabase functions deploy zeitstempel --use-api --no-verify-jwt
// ─────────────────────────────────────────────────────────────

import { createClient } from "jsr:@supabase/supabase-js@2";
import { encodeBase64 } from "jsr:@std/encoding@1/base64";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const KALENDER = [
  "https://a.pool.opentimestamps.org",
  "https://b.pool.opentimestamps.org",
  "https://a.pool.eternitywall.com",
];

const ausHex = (h: string) => new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)));

async function versiegeln(hash: string) {
  let fehler = "";
  for (const kalender of KALENDER) {
    try {
      const antwort = await fetch(`${kalender}/digest`, {
        method: "POST",
        headers: { Accept: "application/vnd.opentimestamps.v1" },
        body: ausHex(hash),
        signal: AbortSignal.timeout(8000),
      });
      if (!antwort.ok) throw new Error(`${kalender} antwortet ${antwort.status}`);
      const beleg = new Uint8Array(await antwort.arrayBuffer());
      if (!beleg.length) throw new Error("leere Antwort");
      return { beleg: encodeBase64(beleg), kalender };
    } catch (e) { fehler = (e as Error).message; }
  }
  throw new Error(fehler || "kein Kalender erreichbar");
}

Deno.serve(async () => {
  const { data: offen, error } = await admin.from("inhalt_fingerabdruck")
    .select("id, sha256").is("ots_beleg", null).order("erfasst_am").limit(25);
  if (error) return Response.json({ fehler: error.message }, { status: 500 });

  let versiegelt = 0;
  const fehler: string[] = [];
  for (const z of offen ?? []) {
    try {
      const { beleg, kalender } = await versiegeln(z.sha256);
      const { error: e } = await admin.from("inhalt_fingerabdruck")
        .update({ ots_beleg: beleg, ots_kalender: kalender, ots_am: new Date().toISOString() })
        .eq("id", z.id).is("ots_beleg", null);
      if (e) throw new Error(e.message);
      versiegelt++;
    } catch (e) { fehler.push((e as Error).message); break; }   // Kalender nicht erreichbar → nächster Lauf
  }
  return Response.json({ offen: offen?.length ?? 0, versiegelt, fehler });
});
