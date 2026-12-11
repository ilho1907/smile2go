// MehrReiter.jsx — smile2go
//
// 10.12.2026 (Wunsch ilho): Der Reiter „Coaching" in der unteren Leiste heißt
// jetzt „Mehr". Coachinnen & Expertinnen sind noch nicht offiziell gestartet,
// darum erklärt diese Seite kurz, was sie sind, und sammelt alles, was gerade
// geschlossen ist („Demnächst") — aus zeitweise.js. Was dort geöffnet wird
// (an: true oder ab-Datum erreicht), steht hier oben unter „Jetzt offen".
// Die alte Coaching-Seite (CoachingReiter in App.jsx) bleibt im Code.
// 11.12.2026 (Wunsch ilho): Die Orakel-Karte (Tageskarte, Reiter "orakel")
// steht auch hier fest — unter „Demnächst“ — zusätzlich zu ihren anderen Plätzen.

import { Ikon } from "./Ikon";
import { ZEITWEISE, istOffen } from "./zeitweise";
import { IMG } from "./media";

const sans = "system-ui, sans-serif";
const serif = "Georgia, serif";

const datum = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("de-DE", { day: "numeric", month: "long" });

const ROLLEN = [
  { i: "herz", t: "Coachin", s: "Begleitet dich persönlich über Wochen — in 1:1-Gesprächen, mit Zielen, kleinen Schritten und einem Ohr für das, was dich gerade bewegt." },
  { i: "hut", t: "Expertin", s: "Bringt ihr Wissen zu einem Thema mit — etwa Tarot, Yoga oder Ernährung — in Kursen, Workshops und Impulsen für alle." },
];

export default function MehrReiter({ C, go, bindung, demnaechst = null, ohne = [] }) {
  const offen = ZEITWEISE.filter(istOffen);
  // Was schon als Kachel im Regal „Demnächst“ steht (ohne), kommt nicht noch einmal in die Liste.
  const bald = ZEITWEISE.filter((z) => !istOffen(z) && !ohne.includes(z.tab)).sort((a, b) => (a.ab || "9999").localeCompare(b.ab || "9999"));

  const zeile = (z, aktiv) => { const Tag = aktiv ? "button" : "div"; return (
    // Verschlossene Zeilen sind kein <button disabled>: das blasse Disabled-Grau wäre zu kontrastarm.
    <Tag key={z.k} {...(aktiv ? { type: "button", onClick: () => go(z.tab) } : { "aria-label": `${z.t}: ${z.ab ? `ab ${datum(z.ab)}` : "demnächst"}` })}
      data-klickbar={aktiv ? "1" : undefined}
      style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 64, padding: "10px 14px", marginBottom: 8, borderRadius: 18,
        border: `1px solid ${C.line}`, background: C.card, textAlign: "left", boxSizing: "border-box", cursor: aktiv ? "pointer" : "default" }}>
      <span style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", background: aktiv ? C.goldPale : C.beige, color: C.plum }}>
        <Ikon n={aktiv ? "funke" : "schloss"} size={19} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontFamily: sans, fontSize: 16, fontWeight: 700, color: C.espresso }}>{z.t}</span>
        <span style={{ display: "block", fontFamily: sans, fontSize: 13.5, color: C.ink, marginTop: 2 }}>{z.s}</span>
      </span>
      {aktiv
        ? <span aria-hidden="true" style={{ fontSize: 20, color: C.plum }}>›</span>
        : <span style={{ flexShrink: 0, fontFamily: sans, fontSize: 12.5, fontWeight: 600, color: C.plum, background: C.goldPale, borderRadius: 999, padding: "4px 10px" }}>{z.ab ? `ab ${datum(z.ab)}` : "Demnächst"}</span>}
    </Tag>
  ); };

  const h2 = { fontFamily: serif, fontWeight: 400, fontSize: 23, color: C.espresso, margin: "26px 0 10px" };

  return (
    <div style={{ padding: "24px 20px 8px" }}>
      <h1 style={{ fontFamily: serif, fontWeight: 400, fontSize: 30, color: C.espresso, margin: "0 0 4px" }}>Mehr</h1>
      <p style={{ fontFamily: sans, fontSize: 15.5, color: C.ink, margin: 0, lineHeight: 1.5 }}>Was gerade entsteht — und was bald für dich aufgeht.</p>

      {/* Coachinnen & Expertinnen: noch nicht gestartet, darum erst die Erklärung. */}
      <div style={{ marginTop: 18, padding: "18px 16px", borderRadius: 22, background: `linear-gradient(135deg, ${C.goldPale}, ${C.roseSoft})`, border: `1px solid ${C.line}` }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <span style={{ fontFamily: serif, fontSize: 21, color: C.espresso }}>Coachinnen & Expertinnen</span>
          <span style={{ flexShrink: 0, fontFamily: sans, fontSize: 12.5, fontWeight: 700, color: "#fff", background: C.plum, borderRadius: 999, padding: "4px 10px" }}>Demnächst</span>
        </div>
        <p style={{ fontFamily: sans, fontSize: 14.5, color: C.ink, lineHeight: 1.5, margin: "8px 0 12px" }}>
          Bald begleiten dich hier echte Frauen mit Erfahrung. So unterscheiden sie sich:
        </p>
        {ROLLEN.map((r) => (
          <div key={r.t} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "10px 0", borderTop: `1px solid ${C.line}` }}>
            <span style={{ width: 38, height: 38, borderRadius: 12, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", background: C.card, color: C.plum }}><Ikon n={r.i} size={19} /></span>
            <span>
              <span style={{ display: "block", fontFamily: sans, fontSize: 16, fontWeight: 700, color: C.espresso }}>{r.t}</span>
              <span style={{ display: "block", fontFamily: sans, fontSize: 14, color: C.ink, lineHeight: 1.45, marginTop: 2 }}>{r.s}</span>
            </span>
          </div>
        ))}
        <p style={{ fontFamily: sans, fontSize: 13.5, color: C.ink, lineHeight: 1.45, margin: "8px 0 0" }}>
          Sobald es losgeht, sagen wir dir in der App Bescheid.
        </p>
      </div>

      {/* Wer schon über einen Code mit einer Coachin verbunden ist, behält den direkten Weg. */}
      {bindung?.coach_id && (
        <button type="button" onClick={() => go("meinecoachin")} data-klickbar="1"
          style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 64, marginTop: 12, padding: "10px 14px", borderRadius: 18, border: "none", background: `linear-gradient(90deg, ${C.plum}, ${C.goldSoft})`, color: "#fff", textAlign: "left", cursor: "pointer" }}>
          <Ikon n="sprechblase" size={21} />
          <span style={{ flex: 1, fontFamily: sans, fontSize: 16, fontWeight: 700 }}>Meine Coachin{bindung.coach_name ? ` · ${bindung.coach_name}` : ""}</span>
          <span aria-hidden="true" style={{ fontSize: 20 }}>›</span>
        </button>
      )}

      {offen.length > 0 && (<>
        <h2 style={h2}>Jetzt offen</h2>
        {offen.map((z) => zeile(z, true))}
      </>)}

      <h2 style={h2}>Demnächst</h2>
      {/* Kachel-Regal aus der Community (11.12.2026, Wunsch ilho) — mit der Liste darunter zusammengeführt. */}
      {demnaechst}
      {bald.map((z) => zeile(z, false))}

      {/* Orakel-Karte: bleibt fest im Reiter „Mehr“ (11.12.2026, Wunsch ilho), seit 11.12. abends unter „Demnächst“. */}
      <button type="button" onClick={() => go("orakel")} data-klickbar="1" aria-label="Orakel-Karte: Zieh deine Tageskarte"
        style={{ position: "relative", display: "block", width: "100%", height: 150, marginTop: 22, padding: 0, borderRadius: 22, overflow: "hidden", border: `1px solid ${C.line}`, background: C.card, cursor: "pointer", textAlign: "left" }}>
        <img src={IMG.orakel} alt="" loading="lazy" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        <span aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(40,24,30,.72) 0%, rgba(40,24,30,.35) 60%, rgba(40,24,30,0) 100%)" }} />
        <span style={{ position: "absolute", left: 16, right: 16, bottom: 14, display: "flex", alignItems: "flex-end", gap: 10, color: "#fff" }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontFamily: serif, fontSize: 24, lineHeight: 1.15 }}>Orakel-Karte</span>
            <span style={{ display: "block", fontFamily: sans, fontSize: 14.5, marginTop: 3, opacity: 0.95 }}>Zieh deine Tageskarte · Horoskop & Mystik</span>
          </span>
          <span aria-hidden="true" style={{ flexShrink: 0, width: 36, height: 36, borderRadius: 999, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,.22)", fontSize: 20 }}>›</span>
        </span>
      </button>
    </div>
  );
}
