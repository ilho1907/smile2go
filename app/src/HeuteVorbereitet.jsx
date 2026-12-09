// HeuteVorbereitet.jsx — smile2go
// Heute · „Heute für dich vorbereitet" (Wunsch ilho, 09.12.2026):
// vier Übungen als Kacheln — Entspannung, Atmung, Bewegung, Me-Time —
// und darunter die Challenges, bei denen sie mitmacht.
// Jeden Tag wechselt die Übung innerhalb einer Gruppe, damit Heute lebendig bleibt.
import { kachelStil, HOER_UEBUNG_AUDIOS } from "./media";
import { YOGA_FOLGEN } from "./Yoga";
import { CHALLENGES } from "./challenges";
import { Ikon } from "./Ikon";

const sans = "system-ui, sans-serif";
const serif = "Georgia, serif";
const heuteISO = () => new Date().toISOString().slice(0, 10);
const tagNr = () => Math.floor(Date.now() / 86400000);

/* b = Feld im Kachel-Sprite (media.js HEUTE_KACHELN). */
function gruppen() {
  // Hör-Übungen kommen erst dazu, wenn ihre Aufnahme da ist (sonst „Demnächst").
  const hoer = [
    { k: "autogen", t: "Autogenes Training", s: "Schwer, warm, ruhig" },
    { k: "bodyscan", t: "Body Scan", s: "Durch den Körper wandern" },
    { k: "erdung", t: "Erdung", s: "Boden unter den Füßen" },
  ].filter((x) => HOER_UEBUNG_AUDIOS?.[x.k]).map((x) => ({ ...x, ziel: x.k, b: 20 }));
  const yoga = (YOGA_FOLGEN || []).slice(0, 4).map((f, i) => ({
    t: f.t, s: `Yoga · ${Math.round(f.schritte.reduce((a, x) => a + x.sek, 0) / 60)} Min`, ziel: "yoga", b: [4, 5, 6, 7][i],
  }));
  return [
    { k: "entspannung", gruppe: "Entspannung", ikon: "mond", pool: [{ t: "Achtsamkeit", s: "Zurück in den Moment", ziel: "achtsamkeit", b: 20 }, ...hoer] },
    { k: "atmung", gruppe: "Atmung", ikon: "kerze", pool: [{ t: "2 Minuten Atem", s: "Ruhig werden, ankommen", ziel: "meditation", b: 10 }] },
    { k: "bewegung", gruppe: "Bewegung", ikon: "weg", pool: [...yoga, { t: "Qigong", s: "Die Acht Brokate", ziel: "qigong", b: 18 }] },
    { k: "metime", gruppe: "Me-Time", ikon: "herz", pool: [{ t: "Ein Termin mit dir", s: "Zeit nur für dich planen", ziel: "metime", b: 29 }] },
  ];
}

/* Challenges, bei denen sie dabei ist: per „Mitmachen" gemerkte (prefs.challengesDabei)
   und die Dankbarkeits-Challenge, sobald sie dort einen Tag geschrieben hat. */
export function angemeldeteChallenges(prefs, ch369) {
  const heute = heuteISO();
  const ids = new Set(prefs?.challengesDabei || []);
  const dankbarGestartet = !!(ch369 && !ch369.fertig && (ch369.letzterTag || Object.keys(ch369.archiv || {}).length || ch369.tag > 1));
  if (dankbarGestartet) ids.add("dankbarkeit21");
  return CHALLENGES.filter((c) => ids.has(c.id) && (!c.ende || c.ende >= heute)).map((c) => {
    if (c.id !== "dankbarkeit21") return { c, zeile: [c.dauer, c.thema].filter(Boolean).join(" · ") };
    const heuteErledigt = ch369?.letzterTag === new Date().toDateString();
    return { c, zeile: `Tag ${ch369?.tag || 1} von 21 · heute ${heuteErledigt ? "erledigt ✓" : "noch offen"}` };
  });
}

export default function HeuteVorbereitet({ C, go, metime, prefs, ch369 }) {
  const n = tagNr();
  const heute = heuteISO();
  const mt = (metime || []).find((t) => t.datum === heute && !t.erledigt);
  const kacheln = gruppen().map((g) => {
    const u = g.pool[n % g.pool.length];
    return g.k === "metime" && mt ? { ...g, u: { ...u, t: `Heute · ${mt.uhrzeit}`, s: mt.text || "Dein Termin mit dir" } } : { ...g, u };
  });
  const dabei = angemeldeteChallenges(prefs, ch369);

  return (
    <section aria-label="Heute für dich vorbereitet" style={{ marginTop: 18 }}>
      <div style={{ fontFamily: serif, fontSize: 23, letterSpacing: "-0.018em", lineHeight: 1.2, color: C.espresso, marginBottom: 4 }}>Heute für dich vorbereitet</div>
      <div style={{ fontFamily: sans, fontSize: 15, color: C.ink, lineHeight: 1.45, marginBottom: 12 }}>Deine Übungen für heute — jeden Tag neu zusammengestellt.</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {kacheln.map(({ k, gruppe, ikon, u }) => (
          <button key={k} type="button" onClick={() => go(u.ziel)} data-klickbar="1" className="s2g-card" style={{
            display: "flex", flexDirection: "column", textAlign: "left", padding: 0, overflow: "hidden", cursor: "pointer",
            borderRadius: 18, border: `1px solid ${C.line}`, background: C.card, minHeight: 48,
          }}>
            <span aria-hidden="true" style={{ display: "block", width: "100%", aspectRatio: "264 / 160", ...kachelStil(u.b) }} />
            <span style={{ display: "block", padding: "10px 12px 12px" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontFamily: sans, fontSize: 12, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.gold }}>
                <Ikon n={ikon} size={13} />{gruppe}
              </span>
              <span style={{ display: "block", fontFamily: serif, fontSize: 17, color: C.espresso, lineHeight: 1.2, marginTop: 4 }}>{u.t}</span>
              <span style={{ display: "block", fontFamily: sans, fontSize: 13.5, color: C.ink, lineHeight: 1.35, marginTop: 3 }}>{u.s}</span>
            </span>
          </button>
        ))}
      </div>

      <div style={{ fontFamily: serif, fontSize: 20, color: C.espresso, margin: "22px 0 10px" }}>Deine Challenge</div>
      {dabei.length ? (
        <div style={{ display: "grid", gap: 10 }}>
          {dabei.map(({ c, zeile }) => (
            <button key={c.id} type="button" onClick={() => (c.link?.nav ? go(c.link.nav) : go("challenges"))} data-klickbar="1" className="s2g-card" style={{
              display: "flex", alignItems: "center", gap: 14, width: "100%", minHeight: 72, padding: "12px 14px",
              borderRadius: 18, border: `1px solid ${C.line}`, background: C.card, cursor: "pointer", textAlign: "left",
            }}>
              <span style={{ flex: "0 0 auto", width: 46, height: 46, borderRadius: 14, background: `linear-gradient(150deg, ${C.goldPale}, ${C.roseSoft})`, color: C.gold, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Ikon n="pokal" size={22} /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontFamily: serif, fontSize: 18, color: C.espresso, lineHeight: 1.2 }}>{c.titel}</span>
                <span style={{ display: "block", fontFamily: sans, fontSize: 14, color: C.ink, marginTop: 4 }}>{zeile}</span>
              </span>
              <span style={{ fontFamily: sans, fontSize: 20, color: C.ink }}>›</span>
            </button>
          ))}
        </div>
      ) : (
        <button type="button" onClick={() => go("challenges")} data-klickbar="1" style={{
          display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 56, padding: "12px 14px",
          borderRadius: 18, border: `1px dashed ${C.line}`, background: "transparent", cursor: "pointer", textAlign: "left",
          fontFamily: sans, fontSize: 15, color: C.ink,
        }}>
          <span style={{ color: C.gold, display: "inline-flex" }}><Ikon n="pokal" size={20} /></span>
          <span style={{ flex: 1 }}>Du bist noch bei keiner Challenge dabei. Finde eine, die zu dir passt.</span>
          <span style={{ fontSize: 20 }}>›</span>
        </button>
      )}
    </section>
  );
}
