import { useEffect, useMemo, useState } from "react";
import { ladeMitgliedSeiten, profilMedienUrl } from "./supabase";
import { useExpertinnen } from "./Expertinnen";
import { Leer } from "./Zustand";

/* „Coachin & Expertin finden" (Wunsch ilho, 11.12.2026) — eigener Baustein, damit die
   Suche nach Coachinnen nicht mit dem Rest der Community vermischt wird.

   Aufbau:
     1. Suchfeld + Auswahl „Themen" (Pfeil nach unten, klappt die Themen auf)
     2. Die Frauen mit Foto und Namen — in EINEM Kasten, seitlich wischbar.
        „Alle" klappt den Kasten auf: dann stehen alle untereinander.
     3. Einmal aufs Foto tippen: Schwerpunkte als Stichpunkte + „Profil ansehen".
        „Profil ansehen" öffnet ihr smile2go-Profil.

   Daten: dieselben Coachinnen & Expertinnen wie überall (useExpertinnen).
   Hat eine von ihnen eine Mitglieder-Seite, kommen Profilfoto und Profil von dort.
   Ohne Supabase bleibt die feste Liste — die App läuft weiter. */

// Grundthemen — stehen immer in der Auswahl; was die Coachinnen selbst als
// Schwerpunkt eintragen, kommt automatisch dazu.
const GRUND_THEMEN = [
  "Achtsamkeit", "Beziehung", "Business", "Life Coaching", "Meditation",
  "Neuanfang", "Persönlichkeitsentwicklung", "Selbstwert", "Trauer", "Yoga",
];

const klein = (t) => (t || "").toLowerCase().trim();
const passtZuThema = (frau, thema) => {
  const th = klein(thema);
  return frau.themen.some((s) => { const k = klein(s); return k && (k.includes(th) || th.includes(k)); });
};

/* Coachinnen + Mitglieder-Seiten zu einer Liste: Foto und Profil-Ziel je Frau. */
export function useCoachinnen() {
  const expertinnen = useExpertinnen();
  const [seiten, setSeiten] = useState([]);
  useEffect(() => {
    let aktiv = true;
    ladeMitgliedSeiten(200).then((d) => { if (aktiv) setSeiten(d || []); });
    return () => { aktiv = false; };
  }, []);
  return useMemo(() => {
    const nachId = new Map(seiten.map((s) => [s.user_id, s]));
    return expertinnen.map((e) => {
      const seite = nachId.get(e.id) || null;
      const foto = seite?.profilbild_pfad ? profilMedienUrl(seite.profilbild_pfad) : null;
      const themen = e.schwerpunkte?.length ? e.schwerpunkte : (e.schwerpunkt && e.schwerpunkt !== "Coachin" ? [e.schwerpunkt] : []);
      return { ...e, themen, foto: foto || e.bild || null, echtesFoto: !!foto, ort: seite?.ort || "", seiteId: seite ? seite.user_id : null };
    });
  }, [expertinnen, seiten]);
}

function Karte({ C, frau, offen, onTippen, onProfil, breit }) {
  const sans = "system-ui, sans-serif";
  const [bildFehlt, setBildFehlt] = useState(false);   // Foto lädt nicht → Anfangsbuchstabe
  const rahmen = {
    position: "relative", display: "block", width: breit ? "100%" : 168, flex: breit ? undefined : "0 0 auto",
    aspectRatio: "3 / 4", padding: 0, border: "none", borderRadius: 18, overflow: "hidden",
    background: C.plum, cursor: "pointer", textAlign: "left", scrollSnapAlign: "start",
    boxShadow: offen ? `0 0 0 2.5px ${C.gold}` : "0 12px 26px -20px rgba(70,40,80,.55)",
  };
  const inhalt = (
    <>
      {frau.foto && !bildFehlt
        ? <img src={frau.foto} alt="" loading="lazy" onError={() => setBildFehlt(true)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        : <span aria-hidden="true" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, serif", fontSize: 64, color: "rgba(255,255,255,.85)" }}>{frau.name.charAt(0)}</span>}
      <span aria-hidden="true" style={{ position: "absolute", inset: 0, background: offen
        ? "linear-gradient(180deg, rgba(34,18,40,.15) 0%, rgba(34,18,40,.9) 62%)"
        : "linear-gradient(180deg, rgba(34,18,40,0) 52%, rgba(34,18,40,.82) 100%)", transition: "background .25s ease" }} />
    </>
  );
  const name = <span style={{ display: "block", fontFamily: "Georgia, serif", fontSize: 19, lineHeight: 1.2, color: "#fff", textShadow: "0 1px 6px rgba(0,0,0,.45)" }}>{frau.name}</span>;

  // Zu: die ganze Karte ist ein Knopf. Offen: Stichpunkte + echter Knopf „Profil ansehen".
  if (!offen) {
    return (
      <button type="button" onClick={onTippen} aria-expanded="false" aria-label={`${frau.name} — Schwerpunkte zeigen`} style={rahmen}>
        {inhalt}
        <span style={{ position: "absolute", left: 13, right: 13, bottom: 13 }}>{name}</span>
      </button>
    );
  }
  return (
    <div style={rahmen} onClick={onTippen}>
      {inhalt}
      <div style={{ position: "absolute", left: 12, right: 12, bottom: 12 }}>
        {name}
        {frau.ort && <span style={{ display: "block", fontFamily: sans, fontSize: 13, color: "rgba(255,255,255,.85)", marginTop: 2 }}>{frau.ort}</span>}
        {frau.themen.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5, margin: "8px 0 0" }}>
            {frau.themen.slice(0, 5).map((t) => (
              <span key={t} style={{ padding: "4px 9px", borderRadius: 11, background: "rgba(255,255,255,.22)", color: "#fff", fontFamily: sans, fontSize: 12.5, lineHeight: 1.25 }}>{t}</span>
            ))}
          </div>
        )}
        <button type="button" onClick={(ev) => { ev.stopPropagation(); onProfil(); }} style={{
          display: "block", width: "100%", minHeight: 48, marginTop: 10, borderRadius: 24, border: "none", cursor: "pointer",
          background: "#fff", color: C.plum, fontFamily: sans, fontSize: 15, fontWeight: 700, letterSpacing: ".02em",
        }}>Profil ansehen</button>
      </div>
    </div>
  );
}

export default function CoachinFinden({ C, suche, setSuche, openExpertin, openSeite, titel = "Coachin & Expertin finden", platzhalter = "Coachin oder Thema suchen", stil }) {
  const frauen = useCoachinnen();
  const [eigeneSuche, setEigeneSuche] = useState("");
  const q = suche ?? eigeneSuche;
  const setQ = setSuche ?? setEigeneSuche;
  const [thema, setThema] = useState("");
  const [alleOffen, setAlleOffen] = useState(false);
  const [offen, setOffen] = useState(null);       // id der angetippten Karte
  const sans = "system-ui, sans-serif";

  const themen = useMemo(() => {
    const aus = [...GRUND_THEMEN];
    frauen.forEach((f) => f.themen.forEach((t) => { if (t && !aus.some((x) => klein(x) === klein(t))) aus.push(t); }));
    return aus.sort((a, b) => a.localeCompare(b, "de"));
  }, [frauen]);

  const wort = klein(q);
  const gezeigt = frauen.filter((f) =>
    (!thema || passtZuThema(f, thema)) &&
    (!wort || [f.name, f.text, f.ort, ...f.themen].some((t) => klein(t).includes(wort)))
  );

  const profil = (f) => { if (f.seiteId && openSeite) openSeite(f.seiteId); else openExpertin?.(f); };
  const feld = { minHeight: 48, border: `1.5px solid ${C.line}`, borderRadius: 15, background: C.card, boxSizing: "border-box" };

  return (
    <section aria-label={titel} style={{ marginBottom: 24, ...stil }}>
      <style>{`.cf-reihe{scrollbar-width:none}.cf-reihe::-webkit-scrollbar{display:none}`}</style>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, margin: "0 0 12px" }}>
        <span style={{ fontFamily: "Georgia, serif", fontSize: 21, color: C.espresso, letterSpacing: "-.015em", lineHeight: 1.2 }}>{titel}</span>
        {gezeigt.length > 0 && (
          <button type="button" onClick={() => { setAlleOffen((v) => !v); setOffen(null); }} aria-expanded={alleOffen}
            style={{ flexShrink: 0, border: "none", background: "none", padding: "6px 0", cursor: "pointer", fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum }}>
            {alleOffen ? "‹ Weniger" : `Alle (${gezeigt.length}) ›`}
          </button>
        )}
      </div>

      {/* Suchfeld + Themen */}
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <label style={{ ...feld, flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 9, padding: "0 13px" }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.4" /><path d="m15.8 15.8 4.2 4.2" /></svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={platzhalter} autoComplete="off" aria-label={platzhalter}
            style={{ border: "none", background: "none", outline: "none", fontFamily: sans, fontSize: 16.5, color: C.espresso, width: "100%", padding: 0, minWidth: 0 }} />
        </label>
        <span style={{ position: "relative", flex: "0 0 auto", maxWidth: "44%" }}>
          <select value={thema} onChange={(e) => { setThema(e.target.value); setOffen(null); }} aria-label="Thema wählen" style={{
            ...feld, width: "100%", height: 48, padding: "0 36px 0 14px", appearance: "none", WebkitAppearance: "none", cursor: "pointer",
            fontFamily: sans, fontSize: 16, fontWeight: 600, color: thema ? "#fff" : C.espresso,
            background: thema ? C.plum : C.card, borderColor: thema ? C.plum : C.line, textOverflow: "ellipsis",
          }}>
            <option value="">Themen</option>
            {themen.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={thema ? "#fff" : C.espresso} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"
            style={{ position: "absolute", right: 13, top: 17, pointerEvents: "none" }}><path d="m5 9 7 7 7-7" /></svg>
        </span>
      </div>

      {/* Die Frauen — ein Kasten */}
      <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: 12 }}>
        {gezeigt.length === 0 ? (
          <Leer titel="Noch keine Coachin oder Expertin dazu" aktion={thema || wort ? "Alle zeigen" : undefined} onAktion={() => { setThema(""); setQ(""); }}>
            {thema ? `Für „${thema}" ist noch keine Coachin oder Expertin dabei — neue kommen laufend dazu.` : "Versuch ein anderes Wort oder wähle ein Thema."}
          </Leer>
        ) : alleOffen ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10 }}>
            {gezeigt.map((f) => <Karte key={f.id} C={C} frau={f} breit offen={offen === f.id} onTippen={() => setOffen(offen === f.id ? null : f.id)} onProfil={() => profil(f)} />)}
          </div>
        ) : (
          <div className="cf-reihe" style={{ display: "flex", gap: 10, overflowX: "auto", scrollSnapType: "x proximity", WebkitOverflowScrolling: "touch", borderRadius: 18 }}>
            {gezeigt.map((f) => <Karte key={f.id} C={C} frau={f} offen={offen === f.id} onTippen={() => setOffen(offen === f.id ? null : f.id)} onProfil={() => profil(f)} />)}
          </div>
        )}
      </div>
    </section>
  );
}
