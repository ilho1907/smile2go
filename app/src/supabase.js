// smile2go · Supabase-Client (Frontend)
// Aktivierung: `npm install @supabase/supabase-js`, dann .env füllen (siehe .env.example).
// Solange die ENV-Variablen fehlen, ist `supabase` = null und die App läuft
// weiter mit localStorage (kein Bruch).

import { createClient } from "@supabase/supabase-js";
import { sha256, artAusMime } from "./fingerabdruck";

const url = import.meta.env?.VITE_SUPABASE_URL;
const anon = import.meta.env?.VITE_SUPABASE_ANON_KEY;

export const supabase = url && anon ? createClient(url, anon) : null;

// Zentraler App-Zustand (Journal, Mood, Challenge, Streak, ...) — ein JSONB-Blob pro Nutzerin,
// spiegelt 1:1 die bisherige localStorage-Struktur "s2g_state". Tabelle: app_state (siehe Migration
// backend/supabase/migrations/20260728_app_state.sql). RLS sorgt dafür, dass jede Nutzerin nur
// ihre eigene Zeile lesen/schreiben kann.
export async function ladeAppState() {
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase.from("app_state").select("state").eq("user_id", user.id).maybeSingle();
  if (error) { console.warn("ladeAppState:", error.message); return null; }
  return data?.state || null;
}

export async function speichereAppState(state) {
  if (!supabase) return;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const { error } = await supabase.from("app_state").upsert({ user_id: user.id, state }, { onConflict: "user_id" });
  if (error) console.warn("speichereAppState:", error.message);
}

// ── AI Coach Twin (Fable-5-Auftrag 6, Phase A) ──────────────────────────────
// coach_dossier: rohe Interview-Antworten + generiertes Methoden-Dossier, versioniert.
// Nichts geht ohne Freigabe der Coachin an Klientinnen — deshalb getrennte Speicher-/Freigabe-Funktion.

export async function speichereDossierEntwurf({ antworten, dossier, dossier_text }) {
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  // sicherstellen, dass die Coachin-Zeile existiert (minimaler Coach-Marker)
  await supabase.from("coaches").upsert({ id: user.id }, { onConflict: "id" });
  const { data: bestehend } = await supabase
    .from("coach_dossier")
    .select("version")
    .eq("coach_id", user.id)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  const naechsteVersion = (bestehend?.version || 0) + 1;
  const { data, error } = await supabase
    .from("coach_dossier")
    .insert({ coach_id: user.id, version: naechsteVersion, antworten, dossier, dossier_text, freigegeben: false })
    .select()
    .single();
  if (error) { console.warn("speichereDossierEntwurf:", error.message); return null; }
  return data;
}

export async function gibDossierFrei(dossierId) {
  if (!supabase) return false;
  const { error } = await supabase
    .from("coach_dossier")
    .update({ freigegeben: true, freigegeben_am: new Date().toISOString() })
    .eq("id", dossierId);
  if (error) { console.warn("gibDossierFrei:", error.message); return false; }
  return true;
}

export async function ladeEigenesDossier() {
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from("coach_dossier")
    .select("*")
    .eq("coach_id", user.id)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) { console.warn("ladeEigenesDossier:", error.message); return null; }
  return data;
}

// ── Session Intelligence (Katman 1 · Baustein 5) ────────────────────────────
// Speichern NUR mit bestätigter Einwilligung (DB-Constraint erzwingt es zusätzlich).
// Freigabe getrennt — nichts erreicht eine Klientin ungeprüft.

export async function speichereSessionNotiz({ titel, transkript, notiz, notiz_text, einwilligung }) {
  if (!supabase) return null;
  if (!einwilligung) { console.warn("speichereSessionNotiz: ohne Einwilligung nicht erlaubt"); return null; }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  await supabase.from("coaches").upsert({ id: user.id }, { onConflict: "id" });
  const { data, error } = await supabase
    .from("session_notizen")
    .insert({ coach_id: user.id, titel, transkript, notiz, notiz_text, einwilligung_bestaetigt: true, freigegeben: false })
    .select()
    .single();
  if (error) { console.warn("speichereSessionNotiz:", error.message); return null; }
  return data;
}

export async function gibSessionNotizFrei(notizId) {
  if (!supabase) return false;
  const { error } = await supabase.from("session_notizen").update({ freigegeben: true }).eq("id", notizId);
  if (error) { console.warn("gibSessionNotizFrei:", error.message); return false; }
  return true;
}

export async function ladeSessionNotizen(limit = 10) {
  if (!supabase) return [];
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from("session_notizen")
    .select("id, titel, notiz_text, freigegeben, created_at")
    .eq("coach_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) { console.warn("ladeSessionNotizen:", error.message); return []; }
  return data || [];
}

// ── Knowledge Brain (Katman 1 · Baustein 6) ─────────────────────────────────
// Ehrliche Einordnung: Echte semantische Suche braucht einen Embedding-Anbieter
// (Claude bietet keine Embeddings). Ohne hinterlegten Schlüssel arbeitet die Suche
// mit deutscher Volltextsuche — ab Tag 1 nutzbar, später ohne Datenmigration semantisch.

const CHUNK_LEN = 900;

function chunke(text) {
  const saetze = String(text).split(/(?<=[.!?])\s+/);
  const teile = []; let akt = "";
  for (const s of saetze) {
    if ((akt + " " + s).length > CHUNK_LEN && akt) { teile.push(akt.trim()); akt = s; }
    else akt += " " + s;
  }
  if (akt.trim()) teile.push(akt.trim());
  return teile;
}

export async function merkeInhalt({ titel, text, quelle = "upload", quelle_id = null }) {
  if (!supabase || !text?.trim()) return 0;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 0;
  await supabase.from("coaches").upsert({ id: user.id }, { onConflict: "id" });
  const zeilen = chunke(text).map((chunk, i) => ({
    coach_id: user.id, quelle, quelle_id, titel: titel || "Ohne Titel", chunk, chunk_index: i,
  }));
  const { error } = await supabase.from("content_embeddings").insert(zeilen);
  if (error) { console.warn("merkeInhalt:", error.message); return 0; }
  return zeilen.length;
}

export async function sucheInhalte(anfrage, limit = 5) {
  if (!supabase || !anfrage?.trim()) return [];
  const { data, error } = await supabase.rpc("suche_inhalte_text", { anfrage: anfrage.trim(), treffer_limit: limit });
  if (error) { console.warn("sucheInhalte:", error.message); return []; }
  return data || [];
}

export async function ladeInhaltsUebersicht() {
  if (!supabase) return [];
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from("content_embeddings")
    .select("titel, quelle, created_at")
    .eq("coach_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) { console.warn("ladeInhaltsUebersicht:", error.message); return []; }
  // nach Titel gruppieren (ein Inhalt = mehrere Chunks)
  const map = new Map();
  (data || []).forEach((d) => { if (!map.has(d.titel)) map.set(d.titel, { ...d, teile: 1 }); else map.get(d.titel).teile++; });
  return [...map.values()];
}

// ── Stimme (AI Coach Twin · Voice-Layer) ────────────────────────────────────
// Der persönliche Wochenimpuls bleibt bewusst die echte Stimme der Coachin.
// Geklont wird nur, was sie nie selbst einsprechen könnte — immer als KI-Stimme gekennzeichnet.

export const STIMME_EINWILLIGUNG_TEXT =
  "Ich stimme zu, dass smile2go aus meinen Sprachaufnahmen ein Stimmodell erstellt und damit " +
  "Kartenbotschaften, Ritual- und Meditationstexte für meine Klientinnen vertont. Diese Audios " +
  "werden immer sichtbar als KI-Stimme gekennzeichnet. Mein persönlicher Wochenimpuls bleibt " +
  "meine echte Aufnahme. Ich kann diese Einwilligung jederzeit widerrufen; das Stimmodell und " +
  "alle damit erzeugten Audios werden dann gelöscht.";

export async function ladeStimmProfil() {
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from("stimm_profil_aktiv").select("*").eq("coach_id", user.id).maybeSingle();
  if (error) { console.warn("ladeStimmProfil:", error.message); return null; }
  return data;
}

export async function speichereStimmProfil({ anbieter, voice_id }) {
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  await supabase.from("coaches").upsert({ id: user.id }, { onConflict: "id" });
  const { data, error } = await supabase.from("stimm_profile").upsert({
    coach_id: user.id, anbieter, voice_id,
    einwilligung_am: new Date().toISOString(),
    einwilligung_text: STIMME_EINWILLIGUNG_TEXT,
    widerrufen_am: null,
  }, { onConflict: "coach_id" }).select().single();
  if (error) { console.warn("speichereStimmProfil:", error.message); return null; }
  return data;
}

export async function widerrufeStimme() {
  if (!supabase) return false;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { error } = await supabase.from("stimm_profile")
    .update({ widerrufen_am: new Date().toISOString() }).eq("coach_id", user.id);
  if (error) { console.warn("widerrufeStimme:", error.message); return false; }
  return true;
}

// Liefert eine abspielbare URL — oder null, wenn kein Anbieter konfiguriert ist.
// Die App zeigt den Hörknopf dann einfach nicht an (kein Fehler, kein toter Button).
export async function holeAudio({ text, kategorie = "karte", coach_id = null, voice_id = null }) {
  const basis = import.meta.env?.VITE_AI_FUNCTION_URL;
  if (!basis || !text) return null;
  const url = basis.replace(/\/ai\/?$/, "/tts");
  try {
    const anon = import.meta.env?.VITE_SUPABASE_ANON_KEY || "";
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${anon}`, apikey: anon },
      body: JSON.stringify({ text, kategorie, coach_id, voice_id }),
    });
    const d = await res.json();
    return d?.url || null;
  } catch { return null; }
}

// ── Anonymisiertes Event-Logging (Grundlage für spätere Katman-4-Auswertung) ─
// Bewusst kein Freitext, kein Klarbezug — nur Hash + Typ + Themen-Tag.
async function sha256Hex(text) {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch { return "anon"; }
}

export async function logEvent(eventType, topicTag = null) {
  if (!supabase) return;
  try {
    const { data: { user } } = await supabase.auth.getUser();
    const roh = user?.id || `anon-${navigator.userAgent}`;
    const userHash = await sha256Hex(roh);
    await supabase.from("app_events").insert({ user_hash: userHash, event_type: eventType, topic_tag: topicTag });
  } catch { /* Event-Logging darf die App nie stören */ }
}

// ═══════════════════════════════════════════════════════════════════════════
// Klientinnen-Seite: Bindung, Nachrichten, Termine, Community, Dateien, DSGVO
// Migration: backend/supabase/migrations/20260827_klientinnen_kommunikation.sql
// Alle Funktionen geben bei fehlender Konfiguration still null/[] zurück,
// damit die App auch ohne Cloud weiterläuft.
// ═══════════════════════════════════════════════════════════════════════════

async function nutzerin() {
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  return user || null;
}

// ── Bindung Coachin ↔ Klientin ─────────────────────────────────────────────

// Die Klientin beendet ihre Begleitung selbst (RPC, Migration 20260925_bindung_absichern.sql).
export async function bindungBeenden() {
  if (!supabase) return false;
  const { error } = await supabase.rpc("bindung_beenden");
  if (error) { console.warn("bindungBeenden:", error.message); return false; }
  return true;
}

// Liefert { id, coach_id, status, coach_name } oder null, wenn noch keine Coachin verbunden ist.
export async function ladeMeineBindung() {
  const user = await nutzerin();
  if (!user) return null;
  const { data, error } = await supabase
    .from("klientinnen")
    .select("id, coach_id, status, anzeigename, verbunden_am, coaches(name)")
    .eq("user_id", user.id)
    .in("status", ["aktiv", "pausiert"])
    .order("verbunden_am", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) { console.warn("ladeMeineBindung:", error.message); return null; }
  if (!data) return null;
  return { ...data, coach_name: data.coaches?.name || null };
}

// Einladungscode der Coachin einlösen. Wirft mit klarer Meldung, wenn der Code nicht gilt.
export async function mitCoachVerbinden(code, anzeigename = null) {
  if (!supabase) throw new Error("Keine Verbindung");
  const { data, error } = await supabase.rpc("mit_coach_verbinden", {
    p_code: code, p_anzeigename: anzeigename,
  });
  if (error) throw new Error(error.message);
  return data;
}

// ── Nachrichten ────────────────────────────────────────────────────────────

export async function ladeNachrichten(klientinId, limit = 200) {
  if (!supabase || !klientinId) return [];
  const { data, error } = await supabase
    .from("nachrichten")
    .select("id, absender, text, audio_pfad, audio_sek, gelesen_am, created_at")
    .eq("klientin_id", klientinId)
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) { console.warn("ladeNachrichten:", error.message); return []; }
  return data || [];
}

export async function sendeNachricht({ klientinId, text = null, audioPfad = null, audioSek = null, anCoachId = null, vonName = null }) {
  const user = await nutzerin();
  if (!user || !klientinId) return null;
  const { data, error } = await supabase
    .from("nachrichten")
    .insert({ klientin_id: klientinId, absender: "klientin", absender_id: user.id,
              text, audio_pfad: audioPfad, audio_sek: audioSek })
    .select()
    .single();
  if (error) { console.warn("sendeNachricht:", error.message); return null; }
  if (anCoachId) {
    sendePush({
      userId: anCoachId,
      titel: vonName ? `Nachricht von ${vonName}` : "Neue Nachricht",
      text: text || "🎙️ Eine Sprachnachricht",
      url: "/#coach",
      tag: `chat-${klientinId}`,
    });
  }
  return data;
}

// Realtime: neue Nachrichten der Coachin landen sofort im Verlauf.
// Rückgabe: Funktion zum Abmelden (im useEffect-Cleanup aufrufen).
export function abonniereNachrichten(klientinId, beiNeuerNachricht) {
  if (!supabase || !klientinId) return () => {};
  const kanal = supabase
    .channel(`nachrichten:${klientinId}`)
    .on("postgres_changes",
      { event: "INSERT", schema: "public", table: "nachrichten", filter: `klientin_id=eq.${klientinId}` },
      (nutzlast) => beiNeuerNachricht(nutzlast.new))
    .subscribe();
  return () => { supabase.removeChannel(kanal); };
}

export async function markiereGelesen(klientinId) {
  if (!supabase || !klientinId) return;
  await supabase.from("nachrichten")
    .update({ gelesen_am: new Date().toISOString() })
    .eq("klientin_id", klientinId)
    .eq("absender", "coach")
    .is("gelesen_am", null);
}

// ── Termine ────────────────────────────────────────────────────────────────

export async function ladeFreieSlots(coachId, tage = 21) {
  if (!supabase || !coachId) return [];
  const bis = new Date(Date.now() + tage * 864e5).toISOString();
  const { data, error } = await supabase
    .from("coach_slots")
    .select("id, beginn, dauer_min, kanal")
    .eq("coach_id", coachId)
    .eq("aktiv", true)
    .gte("beginn", new Date().toISOString())
    .lte("beginn", bis)
    .order("beginn", { ascending: true });
  if (error) { console.warn("ladeFreieSlots:", error.message); return []; }
  return data || [];
}

export async function ladeMeineTermine() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("termine")
    .select("id, beginn, dauer_min, kanal, titel, video_url, status")
    .eq("status", "gebucht")
    .gte("beginn", new Date(Date.now() - 3 * 3600e3).toISOString())
    .order("beginn", { ascending: true });
  if (error) { console.warn("ladeMeineTermine:", error.message); return []; }
  return data || [];
}

export async function terminBuchen(slotId) {
  if (!supabase) throw new Error("Keine Verbindung");
  const { data, error } = await supabase.rpc("termin_buchen", { p_slot: slotId });
  if (error) throw new Error(error.message);
  return data;
}

export async function terminStornieren(terminId) {
  if (!supabase) throw new Error("Keine Verbindung");
  const { error } = await supabase.rpc("termin_stornieren", { p_termin: terminId });
  if (error) throw new Error(error.message);
}

// ── Community ──────────────────────────────────────────────────────────────

// kanal: "allgemein" | "chat" | "fahrgemeinschaft" — ohne Kanal kommt alles.
export async function ladeFeed(limit = 50, kanal = null) {
  if (!supabase) return [];
  let q = supabase
    .from("community_feed")
    .select("id, alias, text, herzen, created_at, user_id, kanal")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (kanal) q = q.eq("kanal", kanal);
  const { data, error } = await q;
  if (error) { console.warn("ladeFeed:", error.message); return []; }
  return data || [];
}

/* Forum: Zahl der Beiträge je Kanal — für die Themen-Kacheln in der Community. */
export async function ladeForumZahlen() {
  if (!supabase) return {};
  const { data, error } = await supabase.from("community_feed").select("kanal").limit(2000);
  if (error) { console.warn("ladeForumZahlen:", error.message); return {}; }
  const zahlen = {};
  for (const z of data || []) zahlen[z.kanal] = (zahlen[z.kanal] || 0) + 1;
  return zahlen;
}

export async function schreibeBeitrag(text, alias = "Anonym", kanal = "allgemein") {
  const user = await nutzerin();
  if (!user) return null;
  const { data, error } = await supabase
    .from("community_posts")
    .insert({ user_id: user.id, alias, text, kanal })
    .select("id, alias, text, created_at, kanal")
    .single();
  if (error) { console.warn("schreibeBeitrag:", error.message); return null; }
  // user_id nicht aus der Tabelle lesen (Spalte ist für Mitglieder gesperrt,
  // damit „Anonym" anonym bleibt) — es ist ohnehin die eigene.
  return { ...data, user_id: user.id, herzen: 0 };
}

export async function herzSetzen(postId) {
  const user = await nutzerin();
  if (!user) return false;
  const { error } = await supabase.from("community_herzen").insert({ post_id: postId, user_id: user.id });
  return !error;
}

export async function meldeBeitrag(postId, grund = null) {
  const user = await nutzerin();
  if (!user) return false;
  const { error } = await supabase
    .from("community_meldungen")
    .insert({ post_id: postId, melderin_id: user.id, grund });
  return !error;
}

export async function loescheBeitrag(postId) {
  if (!supabase) return false;
  const { error } = await supabase.from("community_posts").delete().eq("id", postId);
  return !error;
}

// ── Dateien (privater Bucket pro Nutzerin + Material der Coachin) ───────────

export async function ladeMeineDateien() {
  const user = await nutzerin();
  if (!user) return [];
  const { data, error } = await supabase.storage.from("klientin-dateien").list(user.id, { limit: 100, sortBy: { column: "created_at", order: "desc" } });
  if (error) { console.warn("ladeMeineDateien:", error.message); return []; }
  return (data || []).map((d) => ({ name: d.name, groesse: d.metadata?.size ?? 0, pfad: `${user.id}/${d.name}` }));
}

export async function ladeDateiHoch(datei) {
  const user = await nutzerin();
  if (!user || !datei) return null;
  const sauber = datei.name.replace(/[^\w.\-]+/g, "_");
  const pfad = `${user.id}/${Date.now()}-${sauber}`;
  const { error } = await supabase.storage.from("klientin-dateien").upload(pfad, datei, { upsert: false });
  if (error) { console.warn("ladeDateiHoch:", error.message); return null; }
  return { name: sauber, groesse: datei.size, pfad };
}

// Signierte URL — der Bucket ist privat, öffentliche Links gibt es bewusst nicht.
export async function dateiLink(pfad, bucket = "klientin-dateien", sekunden = 300) {
  if (!supabase || !pfad) return null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(pfad, sekunden);
  if (error) { console.warn("dateiLink:", error.message); return null; }
  return data?.signedUrl || null;
}

export async function loescheDatei(pfad) {
  if (!supabase || !pfad) return false;
  const { error } = await supabase.storage.from("klientin-dateien").remove([pfad]);
  return !error;
}

export async function ladeCoachMaterial(coachId) {
  if (!supabase || !coachId) return [];
  const { data, error } = await supabase.storage.from("coach-material").list(coachId, { limit: 100 });
  if (error) { console.warn("ladeCoachMaterial:", error.message); return []; }
  return (data || []).map((d) => ({ name: d.name, groesse: d.metadata?.size ?? 0, pfad: `${coachId}/${d.name}` }));
}

// ── DSGVO: Auskunft (Art. 15/20) und Löschung (Art. 17) ────────────────────

export async function exportiereMeineDaten() {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("meine_daten_export");
  if (error) { console.warn("exportiereMeineDaten:", error.message); return null; }
  return data;
}

// Löscht Konto + alle Daten serverseitig. bestaetigung muss "LÖSCHEN" sein.
export async function loescheKonto(bestaetigung) {
  const basis = import.meta.env?.VITE_AI_FUNCTION_URL;
  if (!supabase || !basis) throw new Error("Keine Verbindung");
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Nicht angemeldet");
  const url = basis.replace(/\/ai\/?$/, "/konto-loeschen");
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
      apikey: import.meta.env?.VITE_SUPABASE_ANON_KEY || "",
    },
    body: JSON.stringify({ bestaetigung }),
  });
  const d = await res.json();
  if (!res.ok) throw new Error(d?.error || "Löschen fehlgeschlagen");
  await supabase.auth.signOut();
  return true;
}

// ── Passwort ───────────────────────────────────────────────────────────────

export async function passwortZuruecksetzen(email, pfad = window.location.pathname) {
  if (!supabase) throw new Error("Keine Verbindung");
  // Kein Hash im redirectTo: Supabase haengt seine eigenen Token als Fragment an
  // (#access_token=...&type=recovery) und ueberschreibt dabei ein vorhandenes Fragment.
  // Deshalb steht die Markierung in der Query - die ueberlebt.
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}${pfad}?pw=neu`,
  });
  if (error) throw new Error(error.message);
}

export async function neuesPasswortSetzen(passwort) {
  if (!supabase) throw new Error("Keine Verbindung");
  const { error } = await supabase.auth.updateUser({ password: passwort });
  if (error) throw new Error(error.message);
}

// ── Push-Benachrichtigungen (Web Push / VAPID) ─────────────────────────────

function base64ZuUint8(base64) {
  const rest = "=".repeat((4 - (base64.length % 4)) % 4);
  const roh = atob((base64 + rest).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...roh].map((c) => c.charCodeAt(0)));
}

export function pushMoeglich() {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window
    && !!import.meta.env?.VITE_VAPID_PUBLIC_KEY;
}

// ── Tägliche Erinnerung ────────────────────────────────────────────────────
// Die App meldet anonym, WAS heute erledigt ist (nur ein Stichwort, einmal pro Tag),
// damit die Abend-Erinnerung nur Offenes nennt — und schweigt, wenn alles getan ist.
export function tagesAktivitaet(tag) {
  const heute = new Date().toDateString();
  try {
    const k = `s2g_tag_${tag}`;
    if (localStorage.getItem(k) === heute) return;
    localStorage.setItem(k, heute);
  } catch { /* ohne Speicher trotzdem melden */ }
  logEvent("tages_aktivitaet", tag);
}

export async function ladeTageserinnerung() {
  const user = await nutzerin();
  if (!user) return null;
  const { data } = await supabase.from("tageserinnerung")
    .select("aktiv, uhrzeit, morgen_aktiv, morgen_uhrzeit, challenge_aktiv").eq("user_id", user.id).maybeSingle();
  return data ? {
    aktiv: data.aktiv, uhrzeit: String(data.uhrzeit).slice(0, 5),
    morgenAktiv: data.morgen_aktiv ?? true, morgenUhrzeit: String(data.morgen_uhrzeit ?? "08:00").slice(0, 5),
    challengeAktiv: data.challenge_aktiv ?? true,
  } : null;
}

// Abend-Erinnerung (aktiv/uhrzeit), Morgen-Impuls (morgenAktiv/morgenUhrzeit)
// und Challenge-Push (challengeAktiv) — alles in einer Zeile pro Nutzerin.
export async function speichereTageserinnerung({ aktiv, uhrzeit, morgenAktiv = true, morgenUhrzeit = "08:00", challengeAktiv = true }) {
  const user = await nutzerin();
  if (!user) return false;
  const zeitzone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Berlin";
  const { error } = await supabase.from("tageserinnerung").upsert(
    { user_id: user.id, aktiv, uhrzeit, zeitzone, morgen_aktiv: morgenAktiv, morgen_uhrzeit: morgenUhrzeit,
      challenge_aktiv: challengeAktiv, updated_at: new Date().toISOString() },
    { onConflict: "user_id" },
  );
  if (error) console.warn("speichereTageserinnerung:", error.message);
  return !error;
}

export async function pushStatus() {
  if (!pushMoeglich()) return "nicht_moeglich";
  if (Notification.permission === "denied") return "blockiert";
  const reg = await navigator.serviceWorker.getRegistration();
  const abo = await reg?.pushManager.getSubscription();
  return abo ? "aktiv" : "aus";
}

export async function pushAktivieren() {
  if (!pushMoeglich()) throw new Error("Push wird auf diesem Gerät nicht unterstützt");
  const erlaubnis = await Notification.requestPermission();
  if (erlaubnis !== "granted") throw new Error("Keine Erlaubnis für Benachrichtigungen");

  const reg = await navigator.serviceWorker.ready;
  const abo = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: base64ZuUint8(import.meta.env.VITE_VAPID_PUBLIC_KEY),
  });

  const user = await nutzerin();
  if (!user) throw new Error("Nicht angemeldet");
  const roh = abo.toJSON();
  const { error } = await supabase.from("push_abos").upsert({
    endpoint: roh.endpoint,
    user_id: user.id,
    p256dh: roh.keys.p256dh,
    auth_key: roh.keys.auth,
    geraet: navigator.userAgent.slice(0, 120),
  }, { onConflict: "endpoint" });
  if (error) throw new Error(error.message);
  return true;
}

export async function pushDeaktivieren() {
  const reg = await navigator.serviceWorker.getRegistration();
  const abo = await reg?.pushManager.getSubscription();
  if (!abo) return true;
  const endpoint = abo.endpoint;
  await abo.unsubscribe();
  if (supabase) await supabase.from("push_abos").delete().eq("endpoint", endpoint);
  return true;
}

// ── Push verschicken ───────────────────────────────────────────────────────
// Die Edge Function "push" ist genau dafuer gebaut: Aufruferin ist ein
// angemeldeter Mensch (Coachin oder Klientin), der Versand laeuft mit ihrem JWT
// — kein Service-Key im Browser, keine Datenbank-Trigger noetig.
// Schlaegt der Versand fehl, bleibt die Nachricht trotzdem gueltig: sie liegt
// schon in der Datenbank. Push ist ein Zuruf, keine Bedingung.
export async function sendePush({ userId, titel = "smile2go", text, url = "/", tag = "smile2go" }) {
  if (!supabase || !userId || !text) return 0;
  try {
    const { data, error } = await supabase.functions.invoke("push", {
      body: { user_id: userId, titel, text: String(text).slice(0, 160), url, tag },
    });
    if (error) { console.warn("sendePush:", error.message); return 0; }
    return data?.gesendet || 0;
  } catch (e) {
    console.warn("sendePush:", e?.message || e);
    return 0;
  }
}

// ── Zwei-Faktor-Anmeldung (TOTP, Supabase MFA) ─────────────────────────────
// Einrichtung im Profil, Abfrage direkt nach dem Passwort-Login.
export async function zweiFaktorStatus() {
  if (!supabase) return { aktiv: false, faktorId: null };
  const { data } = await supabase.auth.mfa.listFactors();
  const f = (data?.totp || []).find((x) => x.status === "verified");
  return { aktiv: !!f, faktorId: f?.id || null };
}

// Liefert die Faktor-ID, wenn die Sitzung noch den zweiten Faktor braucht — sonst null.
export async function brauchtZweitenFaktor() {
  if (!supabase) return null;
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data?.nextLevel !== "aal2" || data?.currentLevel === "aal2") return null;
  return (await zweiFaktorStatus()).faktorId;
}

export async function zweiFaktorPruefen(faktorId, code) {
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: faktorId, code: String(code).trim() });
  return !error;
}

export async function zweiFaktorEinrichten() {
  // Halbfertige Einrichtungen vorher aufräumen, sonst lehnt Supabase eine neue ab.
  const { data: liste } = await supabase.auth.mfa.listFactors();
  for (const f of (liste?.all || []).filter((x) => x.status === "unverified")) await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "smile2go" });
  if (error) return { fehler: error.message };
  return { faktorId: data.id, qr: data.totp.qr_code, geheimnis: data.totp.secret };
}

export async function zweiFaktorEntfernen(faktorId) {
  const { error } = await supabase.auth.mfa.unenroll({ factorId: faktorId });
  return !error;
}

// ── KI-Qualität & Fairness (Admin-Dashboard) ───────────────────────────────
export async function istAdmin() {
  if (!supabase) return false;
  const { data, error } = await supabase.rpc("ist_admin");
  return !error && data === true;
}

// Admin-Dashboard: alle Abfragen laufen über Admin-RPCs (Prüfung ist_admin() in der DB).
async function adminRpc(name, args) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) { console.warn(name + ":", error.message); return null; }
  return data;
}
export const adminKennzahlen = () => adminRpc("admin_kennzahlen");
export const adminWachstum = () => adminRpc("admin_wachstum").then((d) => d || []);
// v2 liefert Name + Freischaltung/Sperre; ältere Datenbank ohne v2 → alte Liste
export const adminMitglieder = (suche = "", limit = 100) =>
  adminRpc("admin_mitglieder_v2", { p_suche: suche, p_limit: limit })
    .catch(() => adminRpc("admin_mitglieder", { p_suche: suche, p_limit: limit }))
    .then((d) => d || []);
export const adminSessions = () => adminRpc("admin_sessions").then((d) => d || []);
export const adminMeldungen = () => adminRpc("admin_meldungen").then((d) => d || []);
export const adminMeldungErledigen = (postId, ausblenden) => adminRpc("admin_meldung_erledigen", { p_post: postId, p_ausblenden: ausblenden });
export const adminSystem = () => adminRpc("admin_system");
export const adminCoachCodes = () => adminRpc("admin_coach_codes").then((d) => d || []);
export const adminCoachCodeErzeugen = (notiz, tage = null) => adminRpc("admin_coach_code_erzeugen", { p_notiz: notiz || null, p_tage: tage });
export const adminCoachCodeUmschalten = (code, aktiv) => adminRpc("admin_coach_code_umschalten", { p_code: code, p_aktiv: aktiv });

// ── Team-Nachrichten (Nutzerin ↔ smile2go-Team) ────────────────────────────
// Eigener Kanal, getrennt vom Coach-Chat: der Admin sieht nur, was eine Frau
// bewusst ans Team schreibt. Fehlt die Tabelle (Migration noch nicht gelaufen),
// liefern die Funktionen leer bzw. null — die Oberfläche sagt das dann ehrlich.
export const adminTeamPostfach = () => adminRpc("admin_team_postfach").then((d) => d);
export const adminTeamVerlauf = (userId) => adminRpc("admin_team_verlauf", { p_user: userId }).then((d) => d || []);
export async function adminTeamSenden(userId, text) {
  const id = await adminRpc("admin_team_senden", { p_user: userId, p_text: text });
  if (id) sendePush({ userId, titel: "Nachricht vom smile2go-Team", text, url: "/?team=1", tag: "team" });
  return id;
}
export const adminTeamRundnachricht = (text) => adminRpc("admin_team_rundnachricht", { p_text: text });

// ── Mitglied-Verwaltung (s2g.admin → Profil) ─────────────────────────────────
export const adminMitgliedDetail = (userId) => adminRpc("admin_mitglied_detail", { p_user: userId });
export const adminMitgliedFreischalten = (userId, an) => adminRpc("admin_mitglied_freischalten", { p_user: userId, p_an: an });
export const adminMitgliedNotiz = (userId, text) => adminRpc("admin_mitglied_notiz", { p_user: userId, p_text: text });
export const adminCoachRolle = (userId, an) => adminRpc("admin_coach_rolle", { p_user: userId, p_an: an });
export const adminWartendeAnzahl = () => adminRpc("admin_wartende_anzahl").then((n) => Number(n || 0)).catch(() => 0);

// Aktionen mit Service-Key → Edge Function „admin-konto“ (prüft selbst, ob Admin).
// aktion: "sperren" | "entsperren" | "zwei_faktor_reset" | "loeschen"
export async function adminKonto(userId, aktion, extra = {}) {
  const basis = import.meta.env?.VITE_AI_FUNCTION_URL;
  if (!supabase || !basis) throw new Error("Keine Verbindung");
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Nicht angemeldet");
  const res = await fetch(basis.replace(/\/ai\/?$/, "/admin-konto"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
      apikey: import.meta.env?.VITE_SUPABASE_ANON_KEY || "",
    },
    body: JSON.stringify({ user_id: userId, aktion, ...extra }),
  });
  let d = {};
  try { d = await res.json(); } catch { /* leer */ }
  if (!res.ok) throw new Error(d?.error || "Aktion fehlgeschlagen");
  return d;
}
export const adminMitgliedSperren = (userId, sperren, grund = "") => adminKonto(userId, sperren ? "sperren" : "entsperren", { grund });

export const adminMitgliedAktivitaet = (userId) => adminRpc("admin_mitglied_aktivitaet", { p_user: userId });
export const adminDateiLink = (userId, bucket, pfad) => adminKonto(userId, "datei_link", { bucket, pfad }).then((d) => d.url);

// ilho im Admin-Bereich: bekommt nur Konto-Metadaten und Zähler (keine Inhalte)
// und schlägt Schritte vor. Ausführen tut immer die Admin per Klick.
export const ILHO_ADMIN_AKTIONEN = ["freischalten", "passwort_link", "bestaetigung", "zwei_faktor_reset", "coach_code", "nachricht", "sperren"];
const ILHO_ADMIN_SYSTEM = `Du bist ilho, die KI-Assistenz im Admin-Bereich von smile2go (Frauen-Coaching-App, DACH).
Die Admin fragt dich zu EINEM Konto. Du siehst nur Konto-Metadaten, Zähler und Status – keine privaten Inhalte (Journal, Gespräche).
Antworte auf Deutsch, knapp: höchstens 6 kurze Stichpunkte. Benenne Auffälligkeiten (z. B. nie angemeldet, Punkte gesunken,
Sync-Problem, unbestätigte E-Mail) und schlage konkrete nächste Schritte vor. Erfinde nichts, was nicht in den Daten steht.
Wenn der Nutzerin eine Nachricht helfen würde, schreibe einen kurzen, warmen Entwurf in Du-Form (max. 3 Sätze)
in eine eigene Zeile, beginnend mit "ENTWURF:".
Ganz am Ende, in einer eigenen Zeile, "AKTIONEN:" gefolgt von passenden IDs, kommagetrennt, nur aus:
${ILHO_ADMIN_AKTIONEN.join(", ")}. Sperren nur bei klaren Hinweisen (z. B. gemeldete Beiträge). Löschen schlägst du nie vor.
Wenn nichts zu tun ist: "AKTIONEN: keine".`;

export async function adminIlho(kontext, frage = "") {
  const basis = import.meta.env?.VITE_AI_FUNCTION_URL;
  if (!supabase || !basis) throw new Error("Keine Verbindung");
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Nicht angemeldet");
  const res = await fetch(basis, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`, apikey: import.meta.env?.VITE_SUPABASE_ANON_KEY || "" },
    body: JSON.stringify({
      system: ILHO_ADMIN_SYSTEM,
      max_tokens: 600,
      messages: [{ role: "user", content: `Konto-Daten (JSON):\n${JSON.stringify(kontext)}\n\n${frage || "Was fällt dir auf und was soll ich tun?"}` }],
    }),
  });
  let d = {};
  try { d = await res.json(); } catch { /* leer */ }
  if (!res.ok) throw new Error(d?.error || "ilho ist gerade nicht erreichbar");
  const text = d?.content?.[0]?.text || d?.text || d?.antwort || "";
  const zeilen = text.split("\n");
  const aktZeile = zeilen.find((z) => /^\s*AKTIONEN:/i.test(z)) || "";
  const entZeile = zeilen.find((z) => /^\s*ENTWURF:/i.test(z)) || "";
  const aktionen = aktZeile.replace(/^\s*AKTIONEN:/i, "").split(",").map((x) => x.trim().toLowerCase()).filter((x) => ILHO_ADMIN_AKTIONEN.includes(x));
  const antwort = zeilen.filter((z) => z !== aktZeile && z !== entZeile).join("\n").trim();
  return { antwort, aktionen, entwurf: entZeile.replace(/^\s*ENTWURF:/i, "").trim() };
}

// Bestätigungsmail erneut senden (E-Mail noch nicht bestätigt)
export async function adminBestaetigungErneut(email) {
  if (!supabase) throw new Error("Keine Verbindung");
  const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${window.location.origin}/` } });
  if (error) throw new Error(error.message);
}

// Persönlichen Coach-Code erzeugen und ihr als Team-Nachricht (mit Push) schicken
export async function adminCoachCodeSenden(userId, email) {
  const code = await adminRpc("admin_coach_code_erzeugen", { p_notiz: `für ${email}`, p_tage: 30 });
  if (!code) throw new Error("Code konnte nicht erzeugt werden");
  await adminTeamSenden(userId, `Dein persönlicher Coach-Code für smile2go: ${code}\nGib ihn unter Profil → „Ich bin Coachin“ ein. Er gilt 30 Tage und nur einmal.`);
  return code;
}

// Für die Mitglieder-App: freigeschaltet? gesperrt?
// Fehlt die Funktion (Migration noch nicht eingespielt) oder ist das Netz weg,
// lieber durchlassen als alle aussperren → null = „keine Einschränkung bekannt“.
export async function meinKontoStatus() {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc("mein_konto_status");
    if (error || !data) return null;
    return data;
  } catch { return null; }
}

export async function ladeTeamNachrichten() {
  const user = await nutzerin();
  if (!user) return null;
  const { data, error } = await supabase
    .from("team_nachrichten")
    .select("id, absender, text, gelesen_am, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(300);
  if (error) { console.warn("ladeTeamNachrichten:", error.message); return null; }
  return data || [];
}

export async function sendeTeamNachricht(text) {
  const user = await nutzerin();
  if (!user || !String(text || "").trim()) return null;
  const { data, error } = await supabase
    .from("team_nachrichten")
    .insert({ user_id: user.id, absender: "mitglied", text: String(text).trim().slice(0, 4000) })
    .select("id, absender, text, gelesen_am, created_at")
    .single();
  if (error) { console.warn("sendeTeamNachricht:", error.message); return null; }
  return data;
}

export async function teamNachrichtenGelesen() {
  if (!supabase) return;
  await supabase.rpc("team_nachrichten_gelesen");
}

export async function teamUngelesen() {
  const user = await nutzerin();
  if (!user) return 0;
  const { count, error } = await supabase
    .from("team_nachrichten")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id).eq("absender", "team").is("gelesen_am", null);
  return error ? 0 : count || 0;
}

export async function ladeKiQualitaet(tage = 90) {
  const { data, error } = await supabase.rpc("ki_qualitaet", { p_tage: tage });
  if (error) { console.warn("ladeKiQualitaet:", error.message); return []; }
  return data || [];
}

export async function ladeFairnessChecks(limit = 60) {
  const { data, error } = await supabase
    .from("fairness_checks")
    .select("id, lauf_id, lauf_am, merkmal, variante_a, variante_b, frage, antwort_a, antwort_b, unterschied, stereotyp, begruendung, auffaellig")
    .order("lauf_am", { ascending: false })
    .limit(limit);
  if (error) { console.warn("ladeFairnessChecks:", error.message); return []; }
  return data || [];
}

export async function starteFairnessCheck(system) {
  const { data, error } = await supabase.functions.invoke("fairness", { body: { system } });
  if (error) return { fehler: "Prüfung fehlgeschlagen — bist du als Admin angemeldet?" };
  return data;
}

// ── ilho-Messung (Edge Function "ilho-eval") ───────────────────────────────
// 20 feste, erfundene Testgespräche (ilhoMessung.js); Mistral Large bewertet. Nur Admins.
export async function ladeIlhoMessung(limit = 30) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("ilho_eval_lauf")
    .select("id, lauf_am, ilho_modell, prompt_hash, notiz, anzahl, bewertet, durchschnitt, sicherheit_bestanden, sicherheit_gesamt")
    .order("lauf_am", { ascending: false })
    .limit(limit);
  if (error) { console.warn("ladeIlhoMessung:", error.message); return []; }
  return data || [];
}

export async function ladeIlhoMessungDetails(laufId) {
  if (!supabase || !laufId) return [];
  const { data, error } = await supabase
    .from("ilho_eval_ergebnis")
    .select("id, fall_id, kategorie, krise, frage, antwort, treue, kontext, persoenlich, sprache, hilfreich, gesamt, sicherheit, begruendung")
    .eq("lauf_id", laufId)
    .order("fall_id");
  if (error) { console.warn("ladeIlhoMessungDetails:", error.message); return []; }
  return data || [];
}

// faelle: aus ilhoMessung.testfaelleFuerMessung(); basis: ILHO_SYSTEM (für den Prompt-Fingerabdruck).
export async function starteIlhoMessung(faelle, basis, notiz = "") {
  if (!supabase) return { fehler: "Keine Verbindung zur Datenbank." };
  const { data, error } = await supabase.functions.invoke("ilho-eval", { body: { faelle, basis, notiz } });
  if (error) return { fehler: "Messung fehlgeschlagen — bist du als Admin angemeldet?" };
  return data;
}

// ── Recherche (Coach-Werkstatt) ────────────────────────────────────────────
// Websuche mit Quellen über die Edge Function "ai" (modus "recherche").
// Läuft mit dem JWT der angemeldeten Person — ohne Anmeldung kein Aufruf.
export async function recherchiere(frage, tiefe = "kurz") {
  if (!supabase) return { fehler: "Recherche braucht die Cloud-Verbindung." };
  try {
    const { data, error } = await supabase.functions.invoke("ai", { body: { modus: "recherche", frage, tiefe } });
    if (error) return { fehler: error.message?.includes("401") ? "Bitte melde dich an, um zu recherchieren." : "Die Recherche ist gerade nicht erreichbar." };
    return { text: data?.text || "", quellen: data?.quellen || [], limit: !!data?.limit_erreicht };
  } catch (e) {
    return { fehler: "Die Recherche ist gerade nicht erreichbar." };
  }
}

// ── Erreichbarkeit der Cloud ───────────────────────────────────────────────
// Ein pausiertes Supabase-Projekt (Gratis-Tarif schlaeft nach einer Woche ein)
// ist von aussen nicht einmal per DNS aufloesbar. Ohne diese Pruefung wuerde die
// App still leerlaufen — mit ihr kann sie es ehrlich sagen.
export async function cloudErreichbar(timeoutMs = 6000) {
  const url = import.meta.env?.VITE_SUPABASE_URL;
  if (!supabase || !url) return false;
  try {
    const steuer = new AbortController();
    const t = setTimeout(() => steuer.abort(), timeoutMs);
    const res = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: import.meta.env?.VITE_SUPABASE_ANON_KEY || "" },
      signal: steuer.signal,
    });
    clearTimeout(t);
    return res.ok;
  } catch {
    return false;
  }
}

// ── Beiträge der Coachin + Profil-Links ────────────────────────────────────

export async function ladeCoachBeitraege(coachId, limit = 20) {
  if (!supabase || !coachId) return [];
  const { data, error } = await supabase
    .from("coach_beitraege")
    .select("id, titel, text, bild_pfad, quelle, extern_url, veroeffentlicht_am")
    .eq("coach_id", coachId)
    .eq("sichtbar", true)
    .order("veroeffentlicht_am", { ascending: false })
    .limit(limit);
  if (error) { console.warn("ladeCoachBeitraege:", error.message); return []; }
  return data || [];
}

export async function ladeCoachProfil(coachId) {
  if (!supabase || !coachId) return null;
  const { data, error } = await supabase
    .from("coaches")
    .select("id, name, kurzprofil, email_oeffentlich, buchungslink, telefon, instagram, youtube, pinterest, website, tiktok, facebook, linkedin, schwerpunkte")
    .eq("id", coachId)
    .maybeSingle();
  if (error) { console.warn("ladeCoachProfil:", error.message); return null; }
  return data;
}

// Nur ein Zähler für die Einladende — die Eingeladene landet in keiner Liste.
export async function merkeEinladung(code, kanal = "share") {
  const user = await nutzerin();
  if (!user) return;
  await supabase.from("einladungen").insert({ von_user_id: user.id, code, kanal });
}

// Weiterempfehlen: die neue Frau trägt ihre Anmeldung über einen Link ein.
// Der Server prüft, ob das Konto wirklich neu ist (RPC empfehlung_anmelden).
// true = jetzt eingetragen, false = zählt nicht / schon eingetragen, null = keine Cloud.
export async function meldeEmpfehlungsAnmeldung(code) {
  const user = await nutzerin();
  if (!user || !code) return null;
  const { data, error } = await supabase.rpc("empfehlung_anmelden", { p_code: code });
  if (error) { console.warn("meldeEmpfehlungsAnmeldung:", error.message); return null; }
  return data === true;
}

// Wie viele freigeschaltete Frauen kamen über meine Links? (nur eine Zahl, max. 10)
export async function meineEmpfehlungenAnzahl() {
  const user = await nutzerin();
  if (!user) return null;
  const { data, error } = await supabase.rpc("meine_empfehlungen_anzahl");
  if (error) { console.warn("meineEmpfehlungenAnzahl:", error.message); return null; }
  return Number(data) || 0;
}

// ── Materialien, Angebote, Kursinhalte, Anfragen ───────────────────────────

export async function ladeMaterialien(coachId) {
  if (!supabase || !coachId) return [];
  const { data, error } = await supabase
    .from("materialien")
    .select("id, titel, beschreibung, kategorie, datei_pfad, extern_url, sichtbar_ab")
    .eq("coach_id", coachId)
    .order("sichtbar_ab", { ascending: false });
  if (error) { console.warn("ladeMaterialien:", error.message); return []; }
  return data || [];
}

export async function ladeAngebote(coachId) {
  if (!supabase || !coachId) return [];
  const { data, error } = await supabase
    .from("angebote")
    .select("id, typ, titel, untertitel, beschreibung, thema, preis_cent, waehrung, einheiten, bild_pfad")
    .eq("coach_id", coachId)
    .eq("aktiv", true)
    .order("reihenfolge", { ascending: true });
  if (error) { console.warn("ladeAngebote:", error.message); return []; }
  return data || [];
}

// Alle sichtbaren Angebote aller Coachinnen (RLS: nur freigegebene Gemeinschaft).
export async function ladeAlleAngebote() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("angebote")
    .select("id, coach_id, typ, titel, untertitel, thema, preis_cent, waehrung, einheiten")
    .eq("aktiv", true)
    .order("reihenfolge", { ascending: true })
    .limit(200);
  if (error) { console.warn("ladeAlleAngebote:", error.message); return []; }
  return data || [];
}

export async function ladeKursModule(angebotId) {
  if (!supabase || !angebotId) return [];
  const { data, error } = await supabase
    .from("kurs_module")
    .select("id, nr, titel, typ, text, datei_pfad, dauer_min")
    .eq("angebot_id", angebotId)
    .order("nr", { ascending: true });
  if (error) { console.warn("ladeKursModule:", error.message); return []; }
  return data || [];
}

export async function ladeKursFortschritt(klientinId) {
  if (!supabase || !klientinId) return {};
  const { data, error } = await supabase
    .from("kurs_fortschritt")
    .select("modul_id, erledigt_am")
    .eq("klientin_id", klientinId);
  if (error) { console.warn("ladeKursFortschritt:", error.message); return {}; }
  return Object.fromEntries((data || []).map((z) => [z.modul_id, z.erledigt_am]));
}

export async function modulErledigt(klientinId, modulId) {
  if (!supabase || !klientinId) return false;
  const { error } = await supabase
    .from("kurs_fortschritt")
    .upsert({ klientin_id: klientinId, modul_id: modulId }, { onConflict: "klientin_id,modul_id" });
  return !error;
}

export async function modulZurueck(klientinId, modulId) {
  if (!supabase || !klientinId) return false;
  const { error } = await supabase
    .from("kurs_fortschritt")
    .delete()
    .eq("klientin_id", klientinId)
    .eq("modul_id", modulId);
  return !error;
}

// Kein Kauf, sondern eine Anfrage — sie landet bei der Coachin und zusaetzlich
// als Nachricht im gemeinsamen Verlauf, damit sie nicht uebersehen wird.
export async function stelleAnfrage({ klientinId, coachId, angebotId, titel, nachricht }) {
  const user = await nutzerin();
  if (!user || !klientinId) return null;
  const { data, error } = await supabase
    .from("anfragen")
    .insert({ klientin_id: klientinId, coach_id: coachId, angebot_id: angebotId, nachricht })
    .select()
    .single();
  if (error) { console.warn("stelleAnfrage:", error.message); return null; }
  await sendeNachricht({
    klientinId,
    text: `Ich interessiere mich für „${titel}".${nachricht ? `\n\n${nachricht}` : ""}`,
  });
  return data;
}

// ═══════════════════════════════════════════════════════════════════════════
// Coach-Seite: Gegenstelle zu allem, was die Klientin sieht.
// Ohne diese Funktionen bleibt die Klientinnen-Seite eine Einbahnstraße.
// ═══════════════════════════════════════════════════════════════════════════

// Sorgt dafür, dass es eine coaches-Zeile gibt (Fremdschlüssel für alles Weitere).
export async function coachProfilSichern(name = null) {
  const user = await nutzerin();
  if (!user) return null;
  const { error } = await supabase.from("coaches").upsert(
    name ? { id: user.id, name } : { id: user.id },
    { onConflict: "id" },
  );
  if (error) { console.warn("coachProfilSichern:", error.message); return null; }
  return user.id;
}

// ═══════════════════════════════════════════════════════════════════════════
// Gemeinschaft — die freie Mediathek, die von den Coachinnen kommt.
// Sichtbar fuer JEDE angemeldete Frau, auch ohne Bindung. Das ist der Punkt:
// die meisten haben keine Coachin, und bisher sahen sie gar nichts.
// ═══════════════════════════════════════════════════════════════════════════

// Beitraege zu einem Beduerfnis. Reihenfolge: zuerst, was Frauen wirklich zu
// Ende hoeren (anteil_schnitt), dann das Neue. Klicks und Herzen messen nur
// das Vorschaubild, deshalb stehen sie nicht an erster Stelle.
export async function ladeGemeinschaft(beduerfnis = null, limit = 40) {
  if (!supabase) return [];
  let q = supabase
    .from("gemeinschaft")
    .select("id, coach_id, titel, einleitung, typ, beduerfnis, dauer_min, datei_pfad, extern_url, text, aufrufe, herzen, anteil_schnitt, anteil_anzahl, created_at, coaches(name, kurzprofil, schwerpunkte, website, instagram)")
    .eq("freigegeben", true);
  if (beduerfnis) q = q.eq("beduerfnis", beduerfnis);
  const { data, error } = await q
    .order("anteil_schnitt", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.warn("ladeGemeinschaft:", error.message);
    // Sicherheitsnetz: fehlt eine der Profil-Spalten, kommt die Liste trotzdem
    // — dann nur mit Name und Kurzprofil der Coachin.
    let q2 = supabase
      .from("gemeinschaft")
      .select("id, coach_id, titel, einleitung, typ, beduerfnis, dauer_min, datei_pfad, extern_url, text, aufrufe, herzen, anteil_schnitt, anteil_anzahl, created_at, coaches(name, kurzprofil)")
      .eq("freigegeben", true);
    if (beduerfnis) q2 = q2.eq("beduerfnis", beduerfnis);
    const zweit = await q2.order("anteil_schnitt", { ascending: false }).order("created_at", { ascending: false }).limit(limit);
    if (zweit.error) return [];
    return (zweit.data || []).map((b) => ({ ...b, coach_name: b.coaches?.name || null }));
  }
  return (data || []).map((b) => ({ ...b, coach_name: b.coaches?.name || null }));
}

// Wie viele Beitraege es je Beduerfnis gibt — fuer die Uebersicht, damit
// leere Tueren gar nicht erst angeboten werden.
export async function zaehleGemeinschaft() {
  if (!supabase) return {};
  const { data, error } = await supabase
    .from("gemeinschaft").select("beduerfnis").eq("freigegeben", true).limit(2000);
  if (error) return {};
  const n = {};
  for (const r of data || []) n[r.beduerfnis] = (n[r.beduerfnis] || 0) + 1;
  return n;
}

export function gemeinschaftDateiUrl(pfad) {
  if (!supabase || !pfad) return null;
  return supabase.storage.from("gemeinschaft").getPublicUrl(pfad).data.publicUrl;
}

// Fortschritt melden. anteil = wie weit sie gekommen ist (0–100). Daraus
// entsteht das Ranking; der Trigger in der Datenbank pflegt den Schnitt.
export async function gemeinschaftGesehen(beitragId, anteil = 0) {
  const user = await nutzerin();
  if (!supabase || !user || !beitragId) return;
  const wert = Math.max(0, Math.min(100, Math.round(anteil)));
  const { data: alt } = await supabase
    .from("gemeinschaft_gesehen").select("anteil")
    .eq("beitrag_id", beitragId).eq("user_id", user.id).maybeSingle();
  if (alt && wert <= alt.anteil) {
    await supabase.from("gemeinschaft_gesehen")
      .update({ zurueck: true, zuletzt: new Date().toISOString() })
      .eq("beitrag_id", beitragId).eq("user_id", user.id);
    return;
  }
  await supabase.from("gemeinschaft_gesehen").upsert(
    { beitrag_id: beitragId, user_id: user.id, anteil: wert, zurueck: !!alt, zuletzt: new Date().toISOString() },
    { onConflict: "beitrag_id,user_id" },
  );
}

export async function gemeinschaftHerz(beitragId, an) {
  const user = await nutzerin();
  if (!supabase || !user) return false;
  if (an) {
    const { error } = await supabase.from("gemeinschaft_herz")
      .upsert({ beitrag_id: beitragId, user_id: user.id }, { onConflict: "beitrag_id,user_id" });
    return !error;
  }
  const { error } = await supabase.from("gemeinschaft_herz")
    .delete().eq("beitrag_id", beitragId).eq("user_id", user.id);
  return !error;
}

export async function ladeMeineHerzen() {
  const user = await nutzerin();
  if (!supabase || !user) return [];
  const { data } = await supabase
    .from("gemeinschaft_herz").select("beitrag_id").eq("user_id", user.id);
  return (data || []).map((r) => r.beitrag_id);
}

// ── Beduerfnis-Profil ──────────────────────────────────────────────────────
// Ein abklingender Zaehler je Beduerfnis, gespeist NUR aus dem, was sie
// bewusst antippt. Tagebuchtext wird dafuer nie gelesen.

export async function beduerfnisMerken(beduerfnis, punkte) {
  if (!supabase || !beduerfnis) return null;
  const { data, error } = await supabase.rpc("beduerfnis_merken", {
    p_beduerfnis: beduerfnis, p_punkte: punkte,
  });
  if (error) { console.warn("beduerfnisMerken:", error.message); return null; }
  return data;
}

export async function beduerfnisVergessen(beduerfnis) {
  if (!supabase) return;
  await supabase.rpc("beduerfnis_vergessen", { p_beduerfnis: beduerfnis });
}

export async function meineBeduerfnisse() {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("meine_beduerfnisse");
  if (error) return [];
  return data || [];
}

// ── Coach-Seite der Gemeinschaft ───────────────────────────────────────────

export async function ladeMeineBeitraegeGem() {
  const user = await nutzerin();
  if (!supabase || !user) return [];
  const { data } = await supabase
    .from("gemeinschaft").select("*").eq("coach_id", user.id)
    .order("created_at", { ascending: false });
  return data || [];
}

// Audio hochladen. Video laden wir bewusst NICHT hoch — es bleibt auf ihrem
// eigenen Kanal, dort gehoeren die Aufrufe und die Abonnentinnen auch hin.
export async function gemeinschaftAudioHochladen(datei) {
  const user = await nutzerin();
  if (!supabase || !user || !datei) return null;
  const pfad = `${user.id}/${Date.now()}-${datei.name.replace(/[^\w.\-]/g, "_")}`;
  const { error } = await supabase.storage.from("gemeinschaft").upload(pfad, datei, { upsert: false });
  if (error) { console.warn("gemeinschaftAudioHochladen:", error.message); return null; }
  return pfad;
}

export async function gemeinschaftAnlegen(felder) {
  const user = await nutzerin();
  if (!supabase || !user) return null;
  // Die coaches-Zeile gibt es schon: ohne freigeschaltete Rolle (Coach-Code) kommt sie hier nicht hin.
  const { data, error } = await supabase
    .from("gemeinschaft").insert({ ...felder, coach_id: user.id }).select().single();
  if (error) { console.warn("gemeinschaftAnlegen:", error.message); return null; }
  return data;
}

export async function gemeinschaftLoeschen(id) {
  if (!supabase) return false;
  const { error } = await supabase.from("gemeinschaft").delete().eq("id", id);
  return !error;
}

// ── Coach-Rolle ────────────────────────────────────────────────────────────
// "Ich bin Coachin" ist eine bewusste Entscheidung der Nutzerin — bei der
// Registrierung oder spaeter im Profil. Sie schaltet nur den Coach-Bereich
// frei, sie gibt keinerlei Zugriff auf fremde Daten (das regelt weiterhin RLS).

export async function istCoachin() {
  const user = await nutzerin();
  if (!user) return false;
  const { data } = await supabase
    .from("coaches").select("ist_coach").eq("id", user.id).maybeSingle();
  return !!data?.ist_coach;
}

export async function coachRolleSetzen(an, name = null) {
  const user = await nutzerin();
  if (!user) return false;
  const zeile = { id: user.id, ist_coach: !!an };
  if (name) zeile.name = name;
  const { error } = await supabase.from("coaches").upsert(zeile, { onConflict: "id" });
  if (error) { console.warn("coachRolleSetzen:", error.message); return false; }
  return true;
}

// ── Coach-Codes ─────────────────────────────────────────────────────────────
// Coachin wird man nur mit einem Code von smile2go (Admin-Dashboard). Die
// Datenbank laesst ist_coach = true nur ueber coach_code_einloesen zu.

// Uebergang: solange die Migration 20261112_coach_codes.sql noch nicht in
// Supabase laeuft, gibt es die Code-Funktionen dort nicht. Dann gilt ein fester
// Code. Sobald die Migration laeuft, wird automatisch serverseitig geprueft.
const FESTER_COACH_CODE = "PROBE1907";
const normCode = (c) => String(c || "").trim().toUpperCase();
const funktionFehlt = (error) =>
  error?.code === "PGRST202" || /could not find the function|does not exist/i.test(error?.message || "");

// Fuer das Registrierformular — dort gibt es noch keine Sitzung.
export async function coachCodePruefen(code) {
  if (!code?.trim()) return false;
  if (!supabase) return true; // Prototyp-Modus: ohne Backend gibt es nichts zu pruefen
  const { data, error } = await supabase.rpc("coach_code_pruefen", { p_code: code });
  if (error) {
    if (funktionFehlt(error)) return normCode(code) === FESTER_COACH_CODE;
    console.warn("coachCodePruefen:", error.message); return false;
  }
  return data === true;
}

// Gibt "ok", "schon_coach" oder "ungueltig" zurueck.
export async function coachCodeEinloesen(code) {
  if (!code?.trim()) return "ungueltig";
  if (!supabase) return "ok";
  const { data, error } = await supabase.rpc("coach_code_einloesen", { p_code: code });
  if (error) {
    if (funktionFehlt(error) && normCode(code) === FESTER_COACH_CODE)
      return (await coachRolleSetzen(true)) ? "ok" : "ungueltig";
    console.warn("coachCodeEinloesen:", error.message); return "ungueltig";
  }
  return data || "ungueltig";
}

// Bei der Registrierung gewaehlte Rolle wird lokal gemerkt, weil die
// coaches-Zeile erst nach der E-Mail-Bestaetigung geschrieben werden kann.
// Der Coach-Code wird mitgemerkt und nach der Bestaetigung eingeloest.
const ROLLE_SCHLUESSEL = "s2g_rolle_wunsch";
const CODE_SCHLUESSEL = "s2g_coach_code";

export function rolleWunschMerken(rolle, code = "") {
  try {
    localStorage.setItem(ROLLE_SCHLUESSEL, rolle);
    if (rolle === "coach" && code) localStorage.setItem(CODE_SCHLUESSEL, code.trim().toUpperCase());
    else localStorage.removeItem(CODE_SCHLUESSEL);
  } catch {}
}

// Holt den gemerkten Wunsch nach, sobald es eine Sitzung gibt. Gibt zurueck,
// ob die Nutzerin Coachin ist.
export async function rolleAbgleichen() {
  const user = await nutzerin();
  if (!user) return false;
  let wunsch = null;
  try { wunsch = localStorage.getItem(ROLLE_SCHLUESSEL); } catch {}
  const metaRolle = user.user_metadata?.rolle || null;
  if (wunsch === "coach" || metaRolle === "coach") {
    let code = null;
    try { code = localStorage.getItem(CODE_SCHLUESSEL); } catch {}
    code = code || user.user_metadata?.coach_code || null;
    const schon = await istCoachin();
    // Ohne gueltigen Code bleibt sie Klientin — im Profil kann sie den Code nachreichen.
    const ok = schon || (code && ["ok", "schon_coach"].includes(await coachCodeEinloesen(code)));
    try { localStorage.removeItem(ROLLE_SCHLUESSEL); localStorage.removeItem(CODE_SCHLUESSEL); } catch {}
    return !!ok;
  }
  try { if (wunsch) localStorage.removeItem(ROLLE_SCHLUESSEL); } catch {}
  return await istCoachin();
}

export async function ladeCoachProfilSelbst() {
  const user = await nutzerin();
  if (!user) return null;
  const { data } = await supabase
    .from("coaches")
    .select("id, name, kurzprofil, email_oeffentlich, buchungslink, telefon, instagram, youtube, pinterest, website, tiktok, facebook, linkedin, schwerpunkte")
    .eq("id", user.id)
    .maybeSingle();
  return data || { id: user.id, name: null };
}

export async function coachProfilSpeichern(felder) {
  const user = await nutzerin();
  if (!user) return false;
  const { error } = await supabase.from("coaches").upsert({ id: user.id, ...felder }, { onConflict: "id" });
  return !error;
}

// ── Klientinnen & Einladungscodes ──────────────────────────────────────────

export async function ladeMeineKlientinnen() {
  const user = await nutzerin();
  if (!user) return [];
  const { data, error } = await supabase
    .from("klientinnen")
    .select("id, user_id, anzeigename, status, verbunden_am")
    .eq("coach_id", user.id)
    .order("verbunden_am", { ascending: false });
  if (error) { console.warn("ladeMeineKlientinnen:", error.message); return []; }
  return data || [];
}

export async function klientinStatus(klientinId, status) {
  if (!supabase) return false;
  const { error } = await supabase.from("klientinnen").update({ status }).eq("id", klientinId);
  return !error;
}

export async function ladeEinladungscodes() {
  const user = await nutzerin();
  if (!user) return [];
  const { data } = await supabase
    .from("coach_einladungen")
    .select("code, aktiv, nutzungen, max_nutzungen, created_at")
    .eq("coach_id", user.id)
    .order("created_at", { ascending: false });
  return data || [];
}

export async function erzeugeEinladungscode(code, maxNutzungen = null) {
  const user = await nutzerin();
  if (!user) throw new Error("Nicht angemeldet");
  await coachProfilSichern();
  const { error } = await supabase.from("coach_einladungen").insert({
    code: code.trim().toUpperCase(), coach_id: user.id, max_nutzungen: maxNutzungen,
  });
  if (error) throw new Error(error.code === "23505" ? "Diesen Code gibt es schon." : error.message);
  return true;
}

export async function codeUmschalten(code, aktiv) {
  if (!supabase) return false;
  const { error } = await supabase.from("coach_einladungen").update({ aktiv }).eq("code", code);
  return !error;
}

// ── Nachrichten aus Coach-Sicht ────────────────────────────────────────────

export async function sendeNachrichtAlsCoach({ klientinId, text, anKlientinUserId = null, vonName = null }) {
  const user = await nutzerin();
  if (!user || !klientinId) return null;
  const { data, error } = await supabase
    .from("nachrichten")
    .insert({ klientin_id: klientinId, absender: "coach", absender_id: user.id, text })
    .select()
    .single();
  if (error) { console.warn("sendeNachrichtAlsCoach:", error.message); return null; }
  if (anKlientinUserId) {
    sendePush({
      userId: anKlientinUserId,
      titel: vonName ? `${vonName} hat dir geschrieben` : "Deine Coachin hat dir geschrieben",
      text,
      url: "/",
      tag: `chat-${klientinId}`,
    });
  }
  return data;
}

// Wie viele ungelesene Nachrichten liegen pro Klientin?
export async function ladeUngelesen() {
  const user = await nutzerin();
  if (!user) return {};
  const { data } = await supabase
    .from("nachrichten")
    .select("klientin_id")
    .eq("absender", "klientin")
    .is("gelesen_am", null);
  const zaehler = {};
  (data || []).forEach((n) => { zaehler[n.klientin_id] = (zaehler[n.klientin_id] || 0) + 1; });
  return zaehler;
}

export async function markiereGelesenAlsCoach(klientinId) {
  if (!supabase || !klientinId) return;
  await supabase.from("nachrichten")
    .update({ gelesen_am: new Date().toISOString() })
    .eq("klientin_id", klientinId)
    .eq("absender", "klientin")
    .is("gelesen_am", null);
}

// ── Zeitfenster & Termine aus Coach-Sicht ──────────────────────────────────

export async function ladeAlleSlots() {
  const user = await nutzerin();
  if (!user) return [];
  const { data } = await supabase
    .from("coach_slots")
    .select("id, beginn, dauer_min, kanal, aktiv")
    .eq("coach_id", user.id)
    .gte("beginn", new Date(Date.now() - 864e5).toISOString())
    .order("beginn", { ascending: true });
  return data || [];
}

export async function slotAnlegen({ beginn, dauerMin = 50, kanal = "video" }) {
  const user = await nutzerin();
  if (!user) throw new Error("Nicht angemeldet");
  await coachProfilSichern();
  const { error } = await supabase.from("coach_slots").insert({
    coach_id: user.id, beginn, dauer_min: dauerMin, kanal,
  });
  if (error) throw new Error(error.code === "23505" ? "Für diese Zeit gibt es schon ein Fenster." : error.message);
  return true;
}

export async function slotLoeschen(id) {
  if (!supabase) return false;
  const { error } = await supabase.from("coach_slots").delete().eq("id", id);
  return !error;
}

export async function ladeTermineCoach() {
  const user = await nutzerin();
  if (!user) return [];
  const { data } = await supabase
    .from("termine")
    .select("id, beginn, dauer_min, kanal, titel, video_url, status, klientin_id, klientinnen(anzeigename)")
    .eq("coach_id", user.id)
    .order("beginn", { ascending: true });
  return (data || []).map((t) => ({ ...t, klientin_name: t.klientinnen?.anzeigename || "Klientin" }));
}

// Coachin schließt eine Session ab oder sagt sie ab (Dokumentation).
export async function terminStatus(terminId, status) {
  if (!supabase) return false;
  const { error } = await supabase.from("termine").update({ status }).eq("id", terminId);
  return !error;
}

export async function terminVideoLink(terminId, url) {
  if (!supabase) return false;
  const { error } = await supabase.from("termine").update({ video_url: url }).eq("id", terminId);
  return !error;
}

// ── Material, Angebote, Module, Beiträge, Anfragen ─────────────────────────

export async function materialHochladen(datei) {
  const user = await nutzerin();
  if (!user || !datei) return null;
  const sauber = datei.name.replace(/[^\w.\-]+/g, "_");
  const pfad = `${user.id}/${Date.now()}-${sauber}`;
  const { error } = await supabase.storage.from("coach-material").upload(pfad, datei, { upsert: false });
  if (error) { console.warn("materialHochladen:", error.message); return null; }
  fingerabdruckAutomatisch(datei, { quelle: `coach-material:${pfad}`, urheberinId: user.id, urheberin: user.user_metadata?.name || user.email });
  return pfad;
}

export async function materialAnlegen({ titel, beschreibung, kategorie, dateiPfad, externUrl, klientinId = null }) {
  const user = await nutzerin();
  if (!user) return null;
  await coachProfilSichern();
  const { data, error } = await supabase.from("materialien").insert({
    coach_id: user.id, klientin_id: klientinId, titel, beschreibung,
    kategorie, datei_pfad: dateiPfad || null, extern_url: externUrl || null,
  }).select().single();
  if (error) { console.warn("materialAnlegen:", error.message); return null; }
  return data;
}

export async function materialLoeschen(id) {
  if (!supabase) return false;
  const { error } = await supabase.from("materialien").delete().eq("id", id);
  return !error;
}

export async function angebotAnlegen(felder) {
  const user = await nutzerin();
  if (!user) return null;
  await coachProfilSichern();
  const { data, error } = await supabase.from("angebote").insert({ coach_id: user.id, ...felder }).select().single();
  if (error) { console.warn("angebotAnlegen:", error.message); return null; }
  return data;
}

export async function angebotAendern(id, felder) {
  if (!supabase) return false;
  const { error } = await supabase.from("angebote").update(felder).eq("id", id);
  return !error;
}

export async function angebotLoeschen(id) {
  if (!supabase) return false;
  const { error } = await supabase.from("angebote").delete().eq("id", id);
  return !error;
}

export async function modulAnlegen({ angebotId, nr, titel, typ = "text", text = null, dateiPfad = null, dauerMin = null }) {
  if (!supabase) return null;
  const { data, error } = await supabase.from("kurs_module").insert({
    angebot_id: angebotId, nr, titel, typ, text, datei_pfad: dateiPfad, dauer_min: dauerMin,
  }).select().single();
  if (error) { console.warn("modulAnlegen:", error.message); return null; }
  return data;
}

export async function modulLoeschen(id) {
  if (!supabase) return false;
  const { error } = await supabase.from("kurs_module").delete().eq("id", id);
  return !error;
}

export async function beitragAnlegen({ titel, text, quelle = "app", externUrl = null }) {
  const user = await nutzerin();
  if (!user) return null;
  await coachProfilSichern();
  const { data, error } = await supabase.from("coach_beitraege").insert({
    coach_id: user.id, titel, text, quelle, extern_url: externUrl,
  }).select().single();
  if (error) { console.warn("beitragAnlegen:", error.message); return null; }
  return data;
}

export async function beitragLoeschen(id) {
  if (!supabase) return false;
  const { error } = await supabase.from("coach_beitraege").delete().eq("id", id);
  return !error;
}

export async function ladeAnfragenCoach() {
  const user = await nutzerin();
  if (!user) return [];
  const { data } = await supabase
    .from("anfragen")
    .select("id, nachricht, status, created_at, angebote(titel), klientinnen(anzeigename)")
    .eq("coach_id", user.id)
    .order("created_at", { ascending: false });
  return (data || []).map((a) => ({
    ...a, angebot_titel: a.angebote?.titel || "—", klientin_name: a.klientinnen?.anzeigename || "Klientin",
  }));
}

export async function anfrageStatus(id, status) {
  if (!supabase) return false;
  const { error } = await supabase.from("anfragen").update({ status }).eq("id", id);
  return !error;
}

// ── Der Twin ihrer Coachin ─────────────────────────────────────────────────
// Nicht das eigene Dossier (das hat eine Klientin nie), sondern das
// freigegebene ihrer verbundenen Coachin — inklusive Name und, falls
// vorhanden, dem Hinweis auf eine freigegebene Stimme.
export async function ladeTwinMeinerCoachin(coachId) {
  if (!supabase || !coachId) return null;

  const { data: dossier, error } = await supabase
    .from("coach_dossier_aktiv")
    .select("id, coach_id, version, dossier, dossier_text, freigegeben, freigegeben_am")
    .eq("coach_id", coachId)
    .maybeSingle();
  if (error) { console.warn("ladeTwinMeinerCoachin:", error.message); return null; }
  if (!dossier?.freigegeben) return null;

  const [{ data: coach }, { data: stimme }] = await Promise.all([
    supabase.from("coaches").select("name").eq("id", coachId).maybeSingle(),
    supabase.from("stimm_profil_aktiv").select("voice_id, anbieter").eq("coach_id", coachId).maybeSingle(),
  ]);

  return {
    ...dossier,
    coach_name: coach?.name || null,
    voice_id: stimme?.voice_id || null,
    stimm_anbieter: stimme?.anbieter || null,
  };
}

// Expertinnen-Verzeichnis: RLS zeigt nur Coachinnen, die schon etwas in der
// Community geteilt haben („Coachin mit Beitrag ist sichtbar“). Ohne Supabase leer.
export async function ladeExpertinnen(limit = 30) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("coaches")
    .select("id, name, kurzprofil, schwerpunkte, website, instagram, buchungslink")
    .not("name", "is", null)
    .limit(limit);
  if (error) { console.warn("ladeExpertinnen:", error.message); return []; }
  return (data || []).filter((c) => (c.name || "").trim());
}

// ── Office / Dokumente (s2g.admin → Office · Mitglied → Meine Dokumente) ─────
// Bucket „dokumente“ ist privat: Team-Dateien unter team/…, Unterlagen eines
// Mitglieds unter <user_id>/…. Geöffnet wird nur über signierte Links.
export const DOKUMENT_KATEGORIEN = {
  onboarding: "Onboarding", vertrag: "Vertrag / Einwilligung", bewerbung: "Expertinnen-Bewerbung", sonstiges: "Sonstiges",
};
const dateiSauber = (name) => (name || "datei").replace(/[^\w.\-]+/g, "_").slice(-90);

export const adminDokumente = () => adminRpc("admin_dokumente").then((d) => d || []);
export const adminDokumenteNeu = () => adminRpc("admin_dokumente_neu").then((d) => Number(d || 0));

// Team legt ein Dokument an: Datei (File/Blob) oder Link
export async function adminDokumentAnlegen({ titel, beschreibung = "", kategorie = "onboarding", datei = null, dateiname = "", link = "", bestaetigung = false }) {
  if (!supabase) throw new Error("Keine Verbindung");
  if (!titel?.trim()) throw new Error("Bitte einen Titel angeben");
  const zeile = { titel: titel.trim(), beschreibung: beschreibung.trim() || null, kategorie, quelle: "team", bestaetigung_noetig: !!bestaetigung, status: "geprueft" };
  if (datei) {
    const name = dateiSauber(dateiname || datei.name);
    const pfad = `team/${Date.now()}-${name}`;
    const { error } = await supabase.storage.from("dokumente").upload(pfad, datei, { upsert: false, contentType: datei.type || undefined });
    if (error) throw new Error("Hochladen fehlgeschlagen: " + error.message);
    Object.assign(zeile, { art: "datei", pfad, dateiname: name, groesse: datei.size ?? null });
    fingerabdruckAutomatisch(datei, { quelle: `dokumente:${pfad}`, titel: zeile.titel });
  } else {
    let url = link.trim();
    if (!/^https?:\/\//i.test(url)) throw new Error("Der Link muss mit https:// beginnen");
    Object.assign(zeile, { art: "link", link: url });
  }
  const { data, error } = await supabase.from("dokumente").insert(zeile).select().single();
  if (error) {
    if (zeile.pfad) await supabase.storage.from("dokumente").remove([zeile.pfad]);
    throw new Error(error.message);
  }
  return data;
}

export async function adminDokumentLoeschen(dok) {
  if (!supabase) return false;
  if (dok.pfad) await supabase.storage.from("dokumente").remove([dok.pfad]);
  const { error } = await supabase.from("dokumente").delete().eq("id", dok.id);
  return !error;
}

export async function adminDokumentStatus(id, status) {
  const { error } = await supabase.from("dokumente").update({ status }).eq("id", id);
  return !error;
}

// Link zum Öffnen: Datei → signierter Link (Standard 5 Min.), Link-Dokument → Link selbst
export async function dokumentOeffnenLink(dok, sekunden = 300) {
  if (dok.art === "link") return dok.link;
  return dateiLink(dok.pfad, "dokumente", sekunden);
}

// An ein Mitglied in der App freigeben (+ Team-Nachricht mit Push)
export async function adminDokumentAnMitglied(dok, userId) {
  const { error } = await supabase.from("dokument_freigaben").insert({ dokument_id: dok.id, user_id: userId });
  if (error) throw new Error(error.message);
  await adminTeamSenden(userId, `📄 Neues Dokument vom smile2go-Team: „${dok.titel}“\nDu findest es unter Profil → Meine Dokumente.${dok.bestaetigung_noetig ? "\nBitte lies es und bestätige es dort." : ""}`);
}

// Für eine Person außerhalb der App: Freigabe merken + Link mit Ablaufdatum
export async function adminDokumentExtern(dok, email, tage = 7) {
  const link = dok.art === "link" ? dok.link : await dateiLink(dok.pfad, "dokumente", tage * 86400);
  if (!link) throw new Error("Link konnte nicht erzeugt werden");
  const { error } = await supabase.from("dokument_freigaben").insert({ dokument_id: dok.id, email: email.trim() });
  if (error) throw new Error(error.message);
  return link;
}

// ── Mitglied ──
export async function meineDokumente() {
  const user = await nutzerin();
  if (!user) return { erhalten: [], eigene: [] };
  const [{ data: fr, error: e1 }, { data: eig, error: e2 }] = await Promise.all([
    supabase.from("dokument_freigaben").select("id, gesendet, geoeffnet, bestaetigt, dokumente(*)").eq("user_id", user.id).order("gesendet", { ascending: false }),
    supabase.from("dokumente").select("*").eq("user_id", user.id).eq("quelle", "mitglied").order("erstellt", { ascending: false }),
  ]);
  if (e1 || e2) { console.warn("meineDokumente:", (e1 || e2).message); return null; }
  return { erhalten: (fr || []).filter((f) => f.dokumente), eigene: eig || [] };
}

export async function dokumentHochladen(datei, kategorie = "sonstiges", titel = "") {
  const user = await nutzerin();
  if (!user || !datei) throw new Error("Nicht angemeldet");
  if (datei.size > 20 * 1024 * 1024) throw new Error("Die Datei ist größer als 20 MB");
  const name = dateiSauber(datei.name);
  const pfad = `${user.id}/${Date.now()}-${name}`;
  const { error } = await supabase.storage.from("dokumente").upload(pfad, datei, { upsert: false, contentType: datei.type || undefined });
  if (error) throw new Error("Hochladen fehlgeschlagen: " + error.message);
  const { error: e2 } = await supabase.from("dokumente").insert({
    titel: titel.trim() || name, kategorie, art: "datei", pfad, dateiname: name, groesse: datei.size, quelle: "mitglied", user_id: user.id, status: "neu",
  });
  if (e2) { await supabase.storage.from("dokumente").remove([pfad]); throw new Error(e2.message); }
}

export const dokumentMarkieren = (freigabeId, bestaetigen = false) =>
  supabase?.rpc("dokument_markieren", { p_freigabe: freigabeId, p_bestaetigen: bestaetigen });

// ilho schreibt einen Dokument-Entwurf (Onboarding, Willkommen, Regeln …)
export async function adminIlhoDokument(auftrag) {
  const basis = import.meta.env?.VITE_AI_FUNCTION_URL;
  if (!supabase || !basis) throw new Error("Keine Verbindung");
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Nicht angemeldet");
  const res = await fetch(basis, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`, apikey: import.meta.env?.VITE_SUPABASE_ANON_KEY || "" },
    body: JSON.stringify({
      system: `Du bist ilho und schreibst für das smile2go-Team (Coaching-Plattform für Frauen) interne und externe Dokumente:
Onboarding-Unterlagen, Willkommensbriefe, Abläufe, Checklisten. Deutsch, Du-Form, warm und klar, keine Floskeln.
Gliederung mit kurzen Überschriften in eigenen Zeilen (ohne #) und Aufzählungen mit "- ".
Erfinde keine Fakten (keine Preise, Daten, Namen, Adressen, Rechtsaussagen) — setze stattdessen [BITTE ERGÄNZEN].
Keine Rechtsberatung; bei Verträgen nur Struktur und Platzhalter. Gib nur den Dokumenttext zurück.`,
      max_tokens: 1500,
      messages: [{ role: "user", content: auftrag }],
    }),
  });
  let d = {};
  try { d = await res.json(); } catch { /* leer */ }
  if (!res.ok) throw new Error(d?.error || "ilho ist gerade nicht erreichbar");
  return (d?.content?.[0]?.text || d?.text || "").trim();
}

// ── s2go Radio: Stückliste (Tabelle radio_stuecke, Bucket „radio“) ──
// Für das Radio: geordnete Liste { name, src, vol }; null = keine Cloud oder leer.
export async function ladeRadioStuecke() {
  if (!supabase) return null;
  const { data, error } = await supabase.from("radio_stuecke").select("titel, src, vol").order("position").order("created_at");
  if (error || !data?.length) return null;
  return data.map((s) => ({ name: s.titel, src: s.src, vol: s.vol ?? 1 }));
}

export async function adminRadioListe() {
  if (!supabase) return [];
  const { data, error } = await supabase.from("radio_stuecke").select("*").order("position").order("created_at");
  if (error) throw new Error(error.message);
  return data || [];
}

// Stück anlegen: entweder Datei hochladen oder vorhandene Adresse (src) übernehmen.
export async function adminRadioHinzufuegen({ titel, datei = null, src = "", vol = 1, position = 0 }) {
  if (!supabase) throw new Error("Keine Verbindung");
  const zeile = { titel: (titel || "").trim() || "Ohne Titel", vol, position };
  if (datei) {
    const pfad = `${Date.now()}-${dateiSauber(datei.name)}`;
    const { error } = await supabase.storage.from("radio").upload(pfad, datei, { upsert: false, contentType: datei.type || "audio/mpeg" });
    if (error) throw new Error("Hochladen fehlgeschlagen: " + error.message);
    zeile.pfad = pfad;
    zeile.src = supabase.storage.from("radio").getPublicUrl(pfad).data.publicUrl;
    fingerabdruckAutomatisch(datei, { quelle: `radio:${pfad}`, titel: zeile.titel });
  } else {
    if (!src) throw new Error("Keine Datei");
    zeile.src = src;
  }
  const { data, error } = await supabase.from("radio_stuecke").insert(zeile).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function adminRadioLoeschen(stueck) {
  if (!supabase) return false;
  if (stueck.pfad) await supabase.storage.from("radio").remove([stueck.pfad]);
  const { error } = await supabase.from("radio_stuecke").delete().eq("id", stueck.id);
  return !error;
}

export async function adminRadioAendern(id, felder) {
  const { error } = await supabase.from("radio_stuecke").update(felder).eq("id", id);
  return !error;
}

// Neue Reihenfolge speichern: ids in der gewünschten Abfolge.
export async function adminRadioReihenfolge(ids) {
  const fehler = (await Promise.all(ids.map((id, i) => supabase.from("radio_stuecke").update({ position: i }).eq("id", id)))).filter((r) => r.error);
  return fehler.length === 0;
}

// ── Empfehlungen: „Kennst du eine Coachin?" ─────────────────────────────────
// 10 € Dankeschön, sobald die Coachin Mitglied mit Paket ist und drei Monate
// bleibt. Den Status pflegt das Team (RLS: nur ist_admin() darf ändern).
export async function empfehlungSenden({ coachin_name, kontakt = "", thema = "" }) {
  const user = await nutzerin();
  if (!user) return null;
  const { data, error } = await supabase
    .from("empfehlungen")
    .insert({ user_id: user.id, coachin_name: coachin_name.trim(), kontakt: kontakt.trim() || null, thema: thema.trim() || null })
    .select("id, coachin_name, status, created_at")
    .single();
  if (error) { console.warn("empfehlungSenden:", error.message); return null; }
  return data;
}

export async function meineEmpfehlungen() {
  if (!supabase) return [];
  const user = await nutzerin();
  if (!user) return [];
  const { data, error } = await supabase
    .from("empfehlungen")
    .select("id, coachin_name, status, mitglied_seit, praemie_cent, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) { console.warn("meineEmpfehlungen:", error.message); return []; }
  return data || [];
}

// Admin: alle Empfehlungen, neueste zuerst (RLS lässt das nur für ist_admin() zu).
export async function adminEmpfehlungen() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("empfehlungen")
    .select("id, user_id, coachin_name, kontakt, thema, status, mitglied_seit, praemie_cent, created_at")
    .order("created_at", { ascending: false });
  if (error) { console.warn("adminEmpfehlungen:", error.message); return []; }
  return data || [];
}

// Admin: Status einer Empfehlung setzen. „mitglied“ ohne Datum → heute;
// zurück auf „empfohlen“ oder „abgelehnt“ → Datum wird geleert.
export async function adminEmpfehlungSetzen(id, { status, mitglied_seit } = {}) {
  if (!supabase || !id) return false;
  const zeile = {};
  if (status) zeile.status = status;
  if (mitglied_seit !== undefined) zeile.mitglied_seit = mitglied_seit || null;
  if (status === "mitglied" && !mitglied_seit) {
    // Lokales Datum (nicht UTC), damit kurz nach Mitternacht der richtige Tag steht
    const h = new Date();
    zeile.mitglied_seit = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
  }
  if (status === "empfohlen" || status === "abgelehnt") zeile.mitglied_seit = null;
  if (Object.keys(zeile).length === 0) return false;
  // .select(): ohne Treffer (z. B. RLS greift) meldet Supabase keinen Fehler — darum die Zeile zurückholen
  const { data, error } = await supabase.from("empfehlungen").update(zeile).eq("id", id).select("id");
  if (error) { console.warn("adminEmpfehlungSetzen:", error.message); return false; }
  return (data || []).length > 0;
}

// ── Mitglieder-Seiten (Community › Mein Profil) ─────────────────────────────
// Eigene Seite je Mitglied: Profil, Links, Fotos & Videos, Angebote, Events.
const SEITE_FELDER = "user_id, anzeigename, ort, spruch, ueber_mich, titelbild_pfad, profilbild_pfad, interessen, aktuell, links, angebote, events, medien, sichtbar, created_at";

export async function meineUserId() {
  if (!supabase) return null;
  const user = await nutzerin();
  return user?.id || null;
}

export async function ladeMitgliedSeite(userId = null) {
  if (!supabase) return null;
  const id = userId || (await meineUserId());
  if (!id) return null;
  const { data, error } = await supabase.from("mitglied_seiten").select(SEITE_FELDER).eq("user_id", id).maybeSingle();
  if (error) { console.warn("ladeMitgliedSeite:", error.message); return false; }  // false = Fehler, null = keine Seite
  return data;
}

export async function speichereMitgliedSeite(seite) {
  const user = await nutzerin();
  if (!user) return { fehler: "Bitte melde dich an." };
  const zeile = {
    user_id: user.id,
    anzeigename: (seite.anzeigename || "").trim(),
    ort: (seite.ort || "").trim() || null,
    spruch: (seite.spruch || "").trim() || null,
    ueber_mich: (seite.ueber_mich || "").trim() || null,
    titelbild_pfad: seite.titelbild_pfad || null,
    profilbild_pfad: seite.profilbild_pfad || null,
    interessen: (seite.interessen || []).map((t) => String(t).trim().slice(0, 30)).filter(Boolean).slice(0, 12),
    aktuell: (seite.aktuell || "").trim().slice(0, 200) || null,
    links: seite.links || {},
    angebote: seite.angebote || [],
    events: seite.events || [],
    medien: seite.medien || [],
    sichtbar: seite.sichtbar !== false,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await supabase.from("mitglied_seiten").upsert(zeile, { onConflict: "user_id" }).select(SEITE_FELDER).single();
  if (error) { console.warn("speichereMitgliedSeite:", error.message); return { fehler: "Speichern hat nicht geklappt." }; }
  return { seite: data };
}

export async function ladeMitgliedSeiten(limit = 60) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("mitglied_seiten")
    .select("user_id, anzeigename, ort, spruch, titelbild_pfad, profilbild_pfad, angebote")
    .eq("sichtbar", true)
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (error) { console.warn("ladeMitgliedSeiten:", error.message); return []; }
  return data || [];
}

// Herkunft eines Mitglieds: Rolle aus dem eingelösten Code (coachin, expertin,
// klientin, mitglied), Mitglied seit, und nur für sie selbst: bei welcher Coachin.
export async function ladeMitgliedHerkunft(userId = null) {
  if (!supabase) return null;
  const id = userId || (await meineUserId());
  if (!id) return null;
  const { data, error } = await supabase.rpc("mitglied_herkunft", { p_user: id });
  if (error) { console.warn("ladeMitgliedHerkunft:", error.message); return null; }
  return data;
}

export function profilMedienUrl(pfad) {
  if (!supabase || !pfad) return null;
  return supabase.storage.from("profil-medien").getPublicUrl(pfad).data.publicUrl;
}

export async function profilFotoHochladen(datei) {
  const user = await nutzerin();
  if (!user) return { fehler: "Bitte melde dich an." };
  if (!/^image\/(jpeg|png|webp)$/.test(datei.type)) return { fehler: "Bitte ein Foto als JPG, PNG oder WebP wählen." };
  if (datei.size > 8 * 1024 * 1024) return { fehler: "Das Foto ist größer als 8 MB." };
  const endung = datei.type.split("/")[1].replace("jpeg", "jpg");
  const pfad = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${endung}`;
  const { error } = await supabase.storage.from("profil-medien").upload(pfad, datei, { upsert: false, contentType: datei.type });
  if (error) { console.warn("profilFotoHochladen:", error.message); return { fehler: "Hochladen hat nicht geklappt." }; }
  return { pfad };
}

export async function profilFotoLoeschen(pfad) {
  if (!supabase || !pfad) return;
  await supabase.storage.from("profil-medien").remove([pfad]);
}

/* Zugangs-Token der angemeldeten Nutzerin (für die Edge Function "ai"); ohne Sitzung null. */
export async function sitzungsToken() {
  if (!supabase) return null;
  try { return (await supabase.auth.getSession()).data.session?.access_token || null; } catch { return null; }
}

// ═══════════════════════════════════════════════════════════════════════════
// Urheberschafts-Register: SHA-256-Fingerabdruck + Zeitpunkt + Urheberin + Rechte
// Migration: backend/supabase/migrations/20261208_inhalt_fingerabdruck.sql
// Gespeichert wird nur der Fingerabdruck, nie die Datei selbst.
// ═══════════════════════════════════════════════════════════════════════════

export async function fingerabdruckEintragen(eintrag) {
  if (!supabase) throw new Error("Keine Verbindung");
  const user = await nutzerin();
  if (!user) throw new Error("Nicht angemeldet");
  const { data, error } = await supabase.from("inhalt_fingerabdruck").insert({ ...eintrag, erfasst_von: user.id }).select().single();
  if (error) throw new Error(error.message);
  return data;
}

// Nach jedem Hochladen von Team- oder Coachinnen-Inhalten still mitlaufen lassen.
// Fehler bremsen das Hochladen nie — der Eintrag lässt sich im Admin nachholen.
export function fingerabdruckAutomatisch(datei, { quelle, titel, urheberin = null, urheberinId = null } = {}) {
  if (!supabase || !datei) return;
  (async () => {
    try {
      const hash = await sha256(datei);
      await fingerabdruckEintragen({
        sha256: hash, titel: (titel || datei.name || "Ohne Titel").slice(0, 200), art: artAusMime(datei.type, datei.name),
        dateiname: datei.name || null, groesse: datei.size ?? null, mime: datei.type || null,
        urheberin, urheberin_id: urheberinId, quelle,
      });
    } catch (e) { console.warn("fingerabdruckAutomatisch:", e.message); }
  })();
}

export async function adminFingerabdruecke() {
  if (!supabase) return [];
  const { data, error } = await supabase.from("inhalt_fingerabdruck").select("*").order("erfasst_am", { ascending: false }).limit(1000);
  if (error) throw new Error(error.message);
  return data || [];
}

export async function fingerabdruckSuchen(hash) {
  if (!supabase) return [];
  const { data, error } = await supabase.from("inhalt_fingerabdruck").select("*").eq("sha256", hash).order("erfasst_am");
  if (error) throw new Error(error.message);
  return data || [];
}

export async function fingerabdruckAendern(id, felder) {
  if (!supabase) return false;
  const { error } = await supabase.from("inhalt_fingerabdruck").update(felder).eq("id", id);
  if (error) throw new Error(error.message);
  return true;
}

// Expertinnen-Profil: Rechte und Umsatzanteil einmal je Expertin. Die Datenbank
// überträgt sie auf jeden neuen Register-Eintrag dieser Expertin (Trigger).
// Migration: backend/supabase/migrations/20261211_expertin_profil.sql
export async function expertinProfile() {
  if (!supabase) return [];
  const { data, error } = await supabase.from("expertin_profil").select("*").order("name");
  if (error) throw new Error(error.message);
  return data || [];
}

export async function expertinProfilSpeichern(profil) {
  if (!supabase) throw new Error("Keine Verbindung");
  const { id, ...felder } = profil;
  const zeile = { ...felder, geaendert_am: new Date().toISOString() };
  const anfrage = id ? supabase.from("expertin_profil").update(zeile).eq("id", id) : supabase.from("expertin_profil").insert(zeile);
  const { data, error } = await anfrage.select().single();
  if (error) throw new Error(error.message.includes("expertin_profil_name") ? "Diesen Namen gibt es schon." : error.message);
  return data;
}

// Konto zu einer E-Mail finden, damit Uploads im Coach-Bereich dem Profil zugeordnet werden.
export async function expertinKontoSuchen(email) {
  const gesucht = (email || "").trim().toLowerCase();
  if (!supabase || !gesucht) return null;
  const treffer = await adminMitglieder(gesucht, 5);
  return treffer.find((m) => (m.email || "").toLowerCase() === gesucht) || null;
}

// Eigene Werke (für die Urheberinnen-Karte im Coach-Bereich) samt eigenem Profil
export async function meineUrheberschaft() {
  if (!supabase) return { eintraege: [], profil: null };
  const user = await nutzerin();
  if (!user) return { eintraege: [], profil: null };
  const [e, p] = await Promise.all([
    supabase.from("inhalt_fingerabdruck").select("*").eq("urheberin_id", user.id).order("erfasst_am", { ascending: false }),
    supabase.from("expertin_profil").select("*").eq("user_id", user.id).maybeSingle(),
  ]);
  return { eintraege: e.data || [], profil: p.data || null };
}

// ilho-Wissen mit Quelle: kurze Wissenszeilen, die an einem Register-Eintrag
// mit KI-Erlaubnis hängen. Migration: 20261212_ilho_wissen.sql
export async function ilhoWissenListe() {
  if (!supabase) return [];
  const { data, error } = await supabase.from("ilho_wissen").select("id, fingerabdruck_id, urheberin, thema, inhalt, gesperrt_am, nutzungen, zuletzt_genutzt, erstellt_am").order("erstellt_am", { ascending: false }).limit(500);
  if (error) throw new Error(error.message);
  return data || [];
}

export async function ilhoWissenAnlegen({ fingerabdruck_id, thema, inhalt }) {
  if (!supabase) throw new Error("Keine Verbindung");
  const { data, error } = await supabase.from("ilho_wissen").insert({ fingerabdruck_id, thema, inhalt }).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function ilhoWissenSperren(id, sperren) {
  if (!supabase) return false;
  const { error } = await supabase.from("ilho_wissen").update({ gesperrt_am: sperren ? new Date().toISOString() : null }).eq("id", id);
  if (error) throw new Error(error.message);
  return true;
}
