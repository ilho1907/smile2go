import { useEffect, useState } from "react";

/* Yoga (Wunsch ilho, 06.12.2026)
   Kurze, ruhige Abfolgen zum Mitmachen — Schritt für Schritt mit Zeit.
   Bewusst Text statt Video: funktioniert sofort, ohne Ladezeit, auch offline.
   Sobald Coachinnen eigene Yoga-Videos einstellen, kommen sie hier dazu. */

const sans = "system-ui, sans-serif";
const serif = "Georgia, serif";

export const YOGA_FOLGEN = [
  { id: "morgen", icon: "🌅", t: "Sanft in den Tag", s: "Wach werden, ohne Eile", schritte: [
    { n: "Ankommen im Sitzen", h: "Setz dich bequem hin. Schließ die Augen und atme drei Mal tief durch die Nase.", sek: 45 },
    { n: "Katze & Kuh", h: "Im Vierfüßlerstand: einatmen, Rücken sanft durchhängen lassen. Ausatmen, rund werden.", sek: 60 },
    { n: "Herabschauender Hund", h: "Hände schulterbreit, Becken nach oben. Knie dürfen gebeugt bleiben.", sek: 45 },
    { n: "Vorbeuge im Stehen", h: "Füße hüftbreit, Oberkörper locker hängen lassen. Kopf und Nacken weich.", sek: 45 },
    { n: "Berghaltung", h: "Aufrecht stehen, Schultern sinken lassen. Spür beide Füße am Boden.", sek: 30 },
    { n: "Arme zum Himmel", h: "Einatmen, Arme weit nach oben. Ausatmen, Hände vor das Herz.", sek: 45 },
  ] },
  { id: "nacken", icon: "🕊️", t: "Nacken & Schultern", s: "Für lange Tage am Schreibtisch", schritte: [
    { n: "Schultern kreisen", h: "Im Sitzen: Schultern langsam nach hinten kreisen, dann nach vorn.", sek: 45 },
    { n: "Ohr zur Schulter", h: "Rechtes Ohr Richtung rechte Schulter sinken lassen. Nicht ziehen. Nach der Hälfte wechseln.", sek: 60 },
    { n: "Kinn zur Brust", h: "Kinn sanft senken, Nacken lang werden lassen. Ruhig weiteratmen.", sek: 40 },
    { n: "Adlerarme", h: "Arme vor dem Körper verschränken, Ellbogen leicht heben. Nach der Hälfte wechseln.", sek: 60 },
    { n: "Herz öffnen", h: "Hände hinter dem Rücken verschränken, Brust weit. Schultern weg von den Ohren.", sek: 40 },
  ] },
  { id: "ruecken", icon: "🌿", t: "Für den Rücken", s: "Lösen und stärken", schritte: [
    { n: "Kindhaltung", h: "Knie weit, Stirn zum Boden, Arme lang nach vorn. Atme in den Rücken.", sek: 60 },
    { n: "Katze & Kuh", h: "Im Vierfüßlerstand langsam zwischen rund und lang wechseln.", sek: 60 },
    { n: "Sphinx", h: "Auf dem Bauch, Unterarme am Boden, Brust sanft heben. Gesäß locker.", sek: 45 },
    { n: "Drehung im Liegen", h: "Auf dem Rücken: Knie zur einen Seite, Blick zur anderen. Nach der Hälfte wechseln.", sek: 80 },
    { n: "Knie zur Brust", h: "Beide Knie umarmen und sanft hin- und herwiegen.", sek: 45 },
  ] },
  { id: "abend", icon: "🌙", t: "Zur Ruhe kommen", s: "Vor dem Schlafen", schritte: [
    { n: "Vorbeuge im Sitzen", h: "Beine lang, Oberkörper weich nach vorn sinken lassen. Knie dürfen gebeugt sein.", sek: 60 },
    { n: "Schmetterling", h: "Fußsohlen aneinander, Knie fallen nach außen. Rücken lang.", sek: 60 },
    { n: "Beine an die Wand", h: "Leg dich hin und lehne die Beine an die Wand oder aufs Bett. Arme locker.", sek: 120 },
    { n: "Drehung im Liegen", h: "Knie zur einen Seite, Blick zur anderen. Nach der Hälfte wechseln.", sek: 80 },
    { n: "Endentspannung", h: "Auf dem Rücken liegen, Arme neben dem Körper. Lass alles los.", sek: 120 },
  ] },
  { id: "atem", icon: "🌬️", t: "Atem & Stille", s: "Wenn der Kopf zu laut ist", schritte: [
    { n: "Bauchatmung", h: "Eine Hand auf den Bauch. Einatmen: Bauch hebt sich. Ausatmen: er sinkt.", sek: 60 },
    { n: "Länger ausatmen", h: "Vier Zählzeiten ein, sechs Zählzeiten aus. Ohne Druck.", sek: 90 },
    { n: "Wechselatmung", h: "Rechtes Nasenloch zuhalten, links einatmen. Wechseln, rechts ausatmen. Ruhig weiter.", sek: 90 },
    { n: "Stille", h: "Lass den Atem von selbst fließen. Nichts tun, nur da sein.", sek: 60 },
  ] },
];

const minuten = (f) => Math.round(f.schritte.reduce((s, x) => s + x.sek, 0) / 60);
const uhr = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function Yoga({ C, addPunkte }) {
  const [folge, setFolge] = useState(null);
  const [nr, setNr] = useState(0);
  const [rest, setRest] = useState(0);
  const [laeuft, setLaeuft] = useState(false);
  const [fertig, setFertig] = useState(false);

  const schritt = folge?.schritte[nr];

  useEffect(() => {
    if (!laeuft || !schritt) return;
    if (rest <= 0) {
      if (nr + 1 < folge.schritte.length) { setNr(nr + 1); setRest(folge.schritte[nr + 1].sek); }
      else { setLaeuft(false); setFertig(true); addPunkte?.(5, `Yoga: ${folge.t}`); }
      return;
    }
    const t = setTimeout(() => setRest((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [laeuft, rest, nr, folge, schritt, addPunkte]);

  const starte = (f) => { setFolge(f); setNr(0); setRest(f.schritte[0].sek); setLaeuft(false); setFertig(false); };
  const gehe = (ziel) => { if (ziel < 0 || ziel >= folge.schritte.length) return; setNr(ziel); setRest(folge.schritte[ziel].sek); };

  const knopf = (voll) => ({ minHeight: 48, padding: "0 22px", borderRadius: 24, cursor: "pointer", fontFamily: sans, fontSize: 16, fontWeight: 600, border: voll ? "none" : `1.5px solid ${C.line}`, background: voll ? C.gold : C.card, color: voll ? "#fff" : C.plum || C.gold });

  /* ── Übersicht ── */
  if (!folge) {
    return (
      <div style={{ padding: "20px 20px 30px" }}>
        <div style={{ fontFamily: serif, fontSize: 28, color: C.espresso, lineHeight: 1.2 }}>Yoga</div>
        <p style={{ fontFamily: sans, fontSize: 16, color: C.ink, lineHeight: 1.6, margin: "6px 0 18px" }}>
          Kurze Abfolgen zum Mitmachen. Such dir aus, was heute passt — eine Matte oder ein Teppich genügt.
        </p>
        <div style={{ display: "grid", gap: 10 }}>
          {YOGA_FOLGEN.map((f) => (
            <button key={f.id} onClick={() => starte(f)} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", padding: "14px 16px", minHeight: 72, borderRadius: 18, border: `1px solid ${C.line}`, background: C.card, cursor: "pointer", textAlign: "left" }}>
              <span style={{ width: 48, height: 48, borderRadius: 14, background: C.goldPale, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 23, flexShrink: 0 }}>{f.icon}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontFamily: serif, fontSize: 19, color: C.espresso }}>{f.t}</span>
                <span style={{ display: "block", fontFamily: sans, fontSize: 14.5, color: C.ink, marginTop: 2 }}>{f.s} · {minuten(f)} Min · {f.schritte.length} Schritte</span>
              </span>
              <span style={{ color: C.gold, fontSize: 20 }}>›</span>
            </button>
          ))}
        </div>
        <p style={{ fontFamily: sans, fontSize: 13.5, color: C.ink, lineHeight: 1.55, margin: "18px 2px 0" }}>
          Geh nur so weit, wie es sich gut anfühlt, und atme ruhig weiter. Bei Schmerzen hör auf. Bei Beschwerden, in der Schwangerschaft oder nach Verletzungen sprich vorher mit deiner Ärztin.
        </p>
      </div>
    );
  }

  /* ── Geschafft ── */
  if (fertig) {
    return (
      <div style={{ padding: "50px 24px", textAlign: "center" }}>
        <div style={{ fontSize: 46, marginBottom: 12 }} aria-hidden="true">🙏</div>
        <div style={{ fontFamily: serif, fontSize: 26, color: C.espresso, marginBottom: 8 }}>Geschafft</div>
        <p style={{ fontFamily: sans, fontSize: 16.5, color: C.ink, lineHeight: 1.6, margin: "0 0 22px" }}>„{folge.t}“ — {minuten(folge)} Minuten nur für dich. +5 Lichtpunkte.</p>
        <button onClick={() => setFolge(null)} style={knopf(true)}>Zur Übersicht</button>
      </div>
    );
  }

  /* ── Abfolge ── */
  const anteil = 1 - rest / schritt.sek;
  return (
    <div style={{ padding: "18px 20px 30px" }}>
      <button onClick={() => { setLaeuft(false); setFolge(null); }} style={{ border: "none", background: "none", padding: "6px 0", cursor: "pointer", fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.gold }}>‹ Alle Abfolgen</button>
      <div style={{ fontFamily: sans, fontSize: 12.5, fontWeight: 700, letterSpacing: 1.6, textTransform: "uppercase", color: C.gold, margin: "12px 0 4px" }}>{folge.t} · Schritt {nr + 1} von {folge.schritte.length}</div>
      <div style={{ fontFamily: serif, fontSize: 27, color: C.espresso, lineHeight: 1.2 }}>{schritt.n}</div>
      <p style={{ fontFamily: sans, fontSize: 17.5, color: C.espresso, lineHeight: 1.65, margin: "12px 0 22px" }}>{schritt.h}</p>

      <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 20, padding: "22px 18px", textAlign: "center" }}>
        <div aria-live="off" style={{ fontFamily: serif, fontSize: 52, color: C.espresso, fontVariantNumeric: "tabular-nums" }}>{uhr(rest)}</div>
        <div style={{ height: 6, borderRadius: 3, background: C.beige, overflow: "hidden", margin: "14px 0 18px" }}>
          <div style={{ width: `${Math.round(anteil * 100)}%`, height: "100%", background: C.gold, transition: "width 1s linear" }} />
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <button onClick={() => gehe(nr - 1)} disabled={nr === 0} style={{ ...knopf(false), opacity: nr === 0 ? .4 : 1 }}>‹ Zurück</button>
          <button onClick={() => setLaeuft(!laeuft)} style={knopf(true)}>{laeuft ? "Pause" : rest < schritt.sek ? "Weiter" : "Start"}</button>
          <button onClick={() => { if (nr + 1 < folge.schritte.length) gehe(nr + 1); else { setLaeuft(false); setFertig(true); addPunkte?.(5, `Yoga: ${folge.t}`); } }} style={knopf(false)}>{nr + 1 < folge.schritte.length ? "Nächster ›" : "Fertig"}</button>
        </div>
      </div>

      <div style={{ marginTop: 20 }}>
        {folge.schritte.map((x, i) => (
          <button key={x.n + i} onClick={() => gehe(i)} style={{ display: "flex", justifyContent: "space-between", gap: 10, width: "100%", padding: "11px 4px", border: "none", borderTop: i ? `1px solid ${C.line}` : "none", background: "none", cursor: "pointer", textAlign: "left", fontFamily: sans, fontSize: 15.5, color: i === nr ? C.gold : C.ink, fontWeight: i === nr ? 700 : 400 }}>
            <span>{i < nr ? "✓ " : ""}{x.n}</span><span>{uhr(x.sek)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
