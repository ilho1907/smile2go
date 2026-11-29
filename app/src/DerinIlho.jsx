// DerinIlho.jsx — smile2go
// „Derin ilho": aus dem allgemeinen ilho wird IHR eigener Begleiter.
//
//   Fragen        Wie soll ilho sie nennen, wie soll ihr ilho heißen, in welchem
//                 Ton soll er sprechen, was gibt ihr Kraft, was fällt gerade schwer.
//   Einwilligung  Datenschutz, Nutzungsbedingungen, KI-Hinweis (Mistral AI, EU)
//                 und die Erlaubnis, ihre App-Daten zu nutzen — einzeln, mit Datum,
//                 jederzeit widerrufbar.
//   App-Wissen    Mit Erlaubnis kennt ihr ilho, was sie in der App tut: Journal,
//                 Ziele, Aufgaben, Energie, Rituale, Lichtpunkte, Challenge.
//
// Gespeichert wird alles in prefs.ilhoProfil.tief — beim restlichen App-Zustand.
import { useState } from "react";

export const TON = {
  sanft: "Sanft und behutsam",
  klar: "Klar und direkt",
  humor: "Warm, mit etwas Humor",
};
export const LAENGE = { kurz: "Kurz und knapp", ausfuehrlich: "Gern ausführlicher" };

export const tiefAktiv = (profil) => !!profil?.tief?.aktiv;

/* Der Zusatz zum System-Prompt, wenn Derin ilho aktiv ist. */
export function tiefKontext(profil, wissen = "") {
  const t = profil?.tief;
  if (!t?.aktiv) return "";
  const z = ["\n\nDERIN ILHO — SIE HAT DICH ZU IHREM EIGENEN BEGLEITER GEMACHT:"];
  if (t.ilhoName && t.ilhoName.toLowerCase() !== "ilho") {
    z.push(`– Sie hat dich „${t.ilhoName}" genannt. So heißt du in diesem Gespräch. Du bleibst trotzdem eine KI und sagst das offen, wenn es wichtig ist.`);
  }
  if (t.rufname) z.push(`– Sprich sie mit „${t.rufname}" an.`);
  if (TON[t.ton]) z.push(`– Gewünschter Ton: ${TON[t.ton]}.`);
  if (LAENGE[t.laenge]) z.push(`– Antwortlänge: ${LAENGE[t.laenge]}.`);
  if (t.kraft) z.push(`– Was ihr Kraft gibt: ${t.kraft.slice(0, 300)}`);
  if (t.schwer) z.push(`– Was ihr gerade schwerfällt: ${t.schwer.slice(0, 300)}`);
  if (t.wunsch) z.push(`– Wobei du sie begleiten sollst: ${t.wunsch.slice(0, 300)}`);
  if (t.einwilligung?.appDaten && wissen) {
    z.push(`\nWAS SIE IN DER APP TUT (mit ihrer Erlaubnis, echte Daten — nichts dazuerfinden, nicht aufzählen, nur nutzen, wenn es passt):\n${wissen}`);
  }
  return z.join("\n");
}

/* Fasst ihren App-Zustand in wenigen Zeilen zusammen. Defensiv: jede Quelle darf fehlen. */
export function appWissen(s = {}) {
  const z = [];
  const liste = (a) => (Array.isArray(a) ? a : []);
  const journal = liste(s.entries).slice(0, 5).map((e) => {
    const t = [e?.intention, ...liste(e?.items)].filter(Boolean).join(" · ");
    return t ? `  · ${e?.date || ""}: ${t}`.slice(0, 220) : null;
  }).filter(Boolean);
  if (journal.length) z.push(`Journal (neueste zuerst):\n${journal.join("\n")}`);
  const ziele = liste(s.ziele).map((g) => `${g?.titel}${typeof g?.fortschritt === "number" ? ` (${g.fortschritt} %)` : ""}`).filter((x) => x && !x.startsWith("undefined"));
  if (ziele.length) z.push(`Ziele: ${ziele.slice(0, 5).join("; ")}`);
  const offen = liste(s.aufgaben).filter((a) => a && !a.erledigt).map((a) => a.titel).filter(Boolean);
  if (offen.length) z.push(`Offene Aufgaben: ${offen.slice(0, 5).join("; ")}`);
  const ck = liste(s.checkins).slice(0, 3).map((c) => `${c?.datum}: ${c?.wert}/10`).filter(Boolean);
  if (ck.length) z.push(`Letzte Wochen-Check-ins: ${ck.join(", ")}`);
  if (s.energie) z.push(`Energie heute: ${s.energie.t || ""} ${s.energie.v ?? ""}/10`.trim());
  if (s.archetyp?.name) z.push(`Archetyp: ${s.archetyp.name}`);
  const zeichen = typeof s.meinZeichen === "string" ? s.meinZeichen : s.meinZeichen?.name || s.meinZeichen?.n;
  if (zeichen) z.push(`Sternzeichen: ${zeichen}`);
  const rit = [
    ["Dankbarkeit", s.dank], ["Achtsamkeit", s.achtsam], ["Qigong", s.qigong],
    ["Me-Time", s.metime], ["Loslassen", s.losgelassen],
  ].map(([n, a]) => (liste(a).length ? `${n} ${liste(a).length}×` : null)).filter(Boolean);
  if (rit.length) z.push(`Rituale bisher: ${rit.join(", ")}`);
  if (typeof s.punkte === "number") z.push(`Lichtpunkte: ${s.punkte}`);
  if (s.ch369?.tag && !s.ch369?.fertig) z.push(`Dankbarkeits-Challenge: Tag ${s.ch369.tag} von 21`);
  if (s.bindung?.coach_name) z.push(`Ihre Coachin: ${s.bindung.coach_name}`);
  return z.join("\n").slice(0, 2500);
}

const EINWILLIGUNGEN = [
  { k: "datenschutz", t: "Ich habe die Datenschutzerklärung gelesen und bin einverstanden.", link: ["datenschutz", "Datenschutzerklärung lesen"] },
  { k: "nutzung", t: "Ich akzeptiere die Nutzungsbedingungen von smile2go.", link: ["agb", "Nutzungsbedingungen lesen"] },
  { k: "ki", t: "Ich weiß: ilho ist eine künstliche Intelligenz — kein Mensch, keine Therapie, kein Ersatz für ärztliche oder psychotherapeutische Hilfe. Meine Nachrichten an ilho werden von Mistral AI (Frankreich, EU) verarbeitet." },
  { k: "appDaten", t: "Mein ilho darf meine Daten aus der App nutzen (Journal, Ziele, Aufgaben, Energie, Rituale, Lichtpunkte, Challenge), um mich persönlich zu begleiten." },
];

export function DerinIlho({ C, prefs = {}, setPrefs, name = "", go, oeffneIlho }) {
  const profil = prefs.ilhoProfil || {};
  const tief = profil.tief || {};
  const speichern = (neu) => setPrefs && setPrefs({ ...prefs, ilhoProfil: { ...profil, tief: neu } });

  const [schritt, setSchritt] = useState(tief.aktiv ? "fertig" : 0);
  const [f, setF] = useState({
    rufname: tief.rufname || name || "",
    ilhoName: tief.ilhoName || "ilho",
    wohnort: tief.wohnort || profil.ort || "",
    ton: tief.ton || "sanft",
    laenge: tief.laenge || "kurz",
    kraft: tief.kraft || "",
    schwer: tief.schwer || "",
    wunsch: tief.wunsch || profil.ziel || "",
  });
  const [ok, setOk] = useState({ datenschutz: false, nutzung: false, ki: false, appDaten: false, ...(tief.einwilligung || {}) });
  const alleOk = EINWILLIGUNGEN.every((e) => ok[e.k]);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  const sys = { fontFamily: "system-ui, sans-serif" };
  const label = { ...sys, display: "block", fontSize: 13.5, letterSpacing: 1.2, textTransform: "uppercase", fontWeight: 700, color: C.gold, margin: "16px 0 8px" };
  const feld = { ...sys, width: "100%", boxSizing: "border-box", fontSize: 17, lineHeight: 1.5, padding: "12px 14px", borderRadius: 14, border: `1.5px solid ${C.line}`, background: C.card, color: C.espresso, outline: "none" };
  const haupt = (aus) => ({ ...sys, width: "100%", minHeight: 52, border: "none", borderRadius: 26, fontSize: 17, fontWeight: 600, marginTop: 20, cursor: aus ? "default" : "pointer", color: "#fff", background: `linear-gradient(135deg, ${C.gold}, ${C.plum})`, opacity: aus ? 0.45 : 1 });
  const neben = { ...sys, display: "block", margin: "12px auto 0", background: "none", border: "none", color: C.ink, fontSize: 15, cursor: "pointer", textDecoration: "underline" };
  const wahl = (an) => ({ ...sys, fontSize: 15.5, padding: "11px 14px", borderRadius: 14, cursor: "pointer", textAlign: "left", border: `1.5px solid ${an ? C.gold : C.line}`, background: an ? C.goldPale : C.card, color: an ? C.plum : C.ink, fontWeight: an ? 600 : 500 });

  const SCHRITTE = 4;
  const Punkte = () => typeof schritt === "number" && schritt > 0 ? (
    <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 14 }}>
      {Array.from({ length: SCHRITTE }, (_, i) => (
        <span key={i} style={{ width: 8, height: 8, borderRadius: 4, background: i < schritt ? C.plum : C.line }} />
      ))}
    </div>
  ) : null;

  const erstellen = () => {
    if (!alleOk) return;
    setSchritt("entsteht");
    const jetzt = new Date().toISOString();
    speichern({
      ...f, rufname: f.rufname.trim(), ilhoName: (f.ilhoName || "ilho").trim().slice(0, 24) || "ilho",
      wohnort: f.wohnort.trim(), kraft: f.kraft.trim(), schwer: f.schwer.trim(), wunsch: f.wunsch.trim(),
      aktiv: true, erstellt: tief.erstellt || jetzt, geaendert: jetzt,
      einwilligung: { ...ok, zeit: jetzt, version: 1 },
    });
    setTimeout(() => setSchritt("fertig"), 2200);
  };

  const widerrufen = () => {
    speichern({ aktiv: false, einwilligung: null, widerrufen: new Date().toISOString() });
    setOk({ datenschutz: false, nutzung: false, ki: false, appDaten: false });
    setSchritt(0);
  };

  const ilhoName = (tief.aktiv ? tief.ilhoName : f.ilhoName) || "ilho";

  return (
    <div style={{ padding: "22px 20px 40px" }}>
      <Punkte />

      {schritt === 0 && (
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 46, marginBottom: 8 }}>✨</div>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 26, color: C.espresso, marginBottom: 10 }}>Derin ilho</div>
          <p style={{ ...sys, fontSize: 17, color: C.ink, lineHeight: 1.6, margin: "0 0 10px" }}>
            Mach ilho zu deinem ganz eigenen Begleiter. Du gibst ihm einen Namen, sagst, wie er mit dir sprechen soll — und erlaubst ihm, dich in der App wirklich zu kennen.
          </p>
          <p style={{ ...sys, fontSize: 15, color: C.ink, opacity: 0.8, lineHeight: 1.55, margin: 0 }}>
            Vier kurze Schritte. Du kannst alles jederzeit ändern oder zurücknehmen.
          </p>
          <button onClick={() => setSchritt(1)} style={haupt(false)}>Los geht's</button>
        </div>
      )}

      {schritt === 1 && (
        <div>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 22, color: C.espresso }}>Eure Namen</div>
          <label style={label}>Wie soll ich dich nennen?</label>
          <input value={f.rufname} onChange={(e) => set("rufname", e.target.value.slice(0, 30))} placeholder="Dein Name oder Spitzname" style={feld} />
          <label style={label}>Wie soll dein ilho heißen?</label>
          <input value={f.ilhoName} onChange={(e) => set("ilhoName", e.target.value.slice(0, 24))} placeholder="ilho" style={feld} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginTop: 10 }}>
            {["ilho", "Luna", "Sol", "Mira", "Lio"].map((n) => (
              <button key={n} onClick={() => set("ilhoName", n)} style={{ ...wahl(f.ilhoName === n), padding: "7px 13px", borderRadius: 18 }}>{n}</button>
            ))}
          </div>
          <label style={label}>Wo wohnst du? <span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 500, opacity: 0.7 }}>(freiwillig, für Wetter)</span></label>
          <input value={f.wohnort} onChange={(e) => set("wohnort", e.target.value.slice(0, 40))} placeholder="z. B. München" style={feld} />
          <button onClick={() => setSchritt(2)} disabled={!f.rufname.trim()} style={haupt(!f.rufname.trim())}>Weiter</button>
          <button onClick={() => setSchritt(0)} style={neben}>Zurück</button>
        </div>
      )}

      {schritt === 2 && (
        <div>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 22, color: C.espresso }}>Wie soll {ilhoName} mit dir sprechen?</div>
          <label style={label}>Ton</label>
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            {Object.entries(TON).map(([k, t]) => <button key={k} onClick={() => set("ton", k)} style={wahl(f.ton === k)}>{t}</button>)}
          </div>
          <label style={label}>Antworten</label>
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            {Object.entries(LAENGE).map(([k, t]) => <button key={k} onClick={() => set("laenge", k)} style={wahl(f.laenge === k)}>{t}</button>)}
          </div>
          <button onClick={() => setSchritt(3)} style={haupt(false)}>Weiter</button>
          <button onClick={() => setSchritt(1)} style={neben}>Zurück</button>
        </div>
      )}

      {schritt === 3 && (
        <div>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 22, color: C.espresso }}>Ein bisschen über dich</div>
          <p style={{ ...sys, fontSize: 15, color: C.ink, lineHeight: 1.5, margin: "6px 0 0" }}>Schreib nur, was du teilen möchtest. Alles ist freiwillig.</p>
          <label style={label}>Was gibt dir Kraft?</label>
          <textarea rows={2} value={f.kraft} onChange={(e) => set("kraft", e.target.value.slice(0, 300))} placeholder="z. B. Spaziergänge am Morgen, Musik, meine Freundinnen" style={{ ...feld, resize: "vertical" }} />
          <label style={label}>Was fällt dir gerade schwer?</label>
          <textarea rows={2} value={f.schwer} onChange={(e) => set("schwer", e.target.value.slice(0, 300))} placeholder="z. B. abschalten, Nein sagen, Grübeln am Abend" style={{ ...feld, resize: "vertical" }} />
          <label style={label}>Wobei soll {ilhoName} dich begleiten?</label>
          <textarea rows={2} value={f.wunsch} onChange={(e) => set("wunsch", e.target.value.slice(0, 300))} placeholder="z. B. mehr Ruhe, dranbleiben an meinen Ritualen" style={{ ...feld, resize: "vertical" }} />
          <button onClick={() => setSchritt(4)} style={haupt(false)}>Weiter</button>
          <button onClick={() => setSchritt(2)} style={neben}>Zurück</button>
        </div>
      )}

      {schritt === 4 && (
        <div>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 22, color: C.espresso, marginBottom: 6 }}>Deine Einwilligungen</div>
          <p style={{ ...sys, fontSize: 15, color: C.ink, lineHeight: 1.5, margin: "0 0 12px" }}>Damit {ilhoName} dich wirklich kennen darf, brauche ich deine Zustimmung. Du kannst sie jederzeit hier zurücknehmen.</p>
          {EINWILLIGUNGEN.map((e) => (
            <div key={e.k} style={{ background: C.card, border: `1px solid ${ok[e.k] ? C.gold : C.line}`, borderRadius: 14, padding: "12px 14px", marginBottom: 9 }}>
              <label style={{ ...sys, display: "flex", gap: 10, alignItems: "flex-start", fontSize: 15.5, color: C.espresso, lineHeight: 1.5, cursor: "pointer" }}>
                <input type="checkbox" checked={!!ok[e.k]} onChange={(x) => setOk((o) => ({ ...o, [e.k]: x.target.checked }))} style={{ marginTop: 4, width: 18, height: 18, flexShrink: 0 }} />
                <span>{e.t}</span>
              </label>
              {e.link && go && (
                <button onClick={() => go(e.link[0])} style={{ ...sys, background: "none", border: "none", color: C.plum, fontWeight: 600, fontSize: 14.5, padding: "6px 0 0 28px", cursor: "pointer", textDecoration: "underline" }}>{e.link[1]}</button>
              )}
            </div>
          ))}
          <button onClick={erstellen} disabled={!alleOk} style={haupt(!alleOk)}>✨ {ilhoName} erstellen</button>
          <button onClick={() => setSchritt(3)} style={neben}>Zurück</button>
        </div>
      )}

      {schritt === "entsteht" && (
        <div style={{ textAlign: "center", padding: "60px 10px" }}>
          <style>{`@keyframes derinPuls{0%,100%{transform:scale(1);opacity:.7}50%{transform:scale(1.18);opacity:1}}`}</style>
          <div style={{ width: 110, height: 110, margin: "0 auto 22px", borderRadius: "50%", background: `radial-gradient(circle, ${C.goldPale}, ${C.gold} 55%, ${C.plum})`, animation: "derinPuls 1.4s ease-in-out infinite", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44 }}>✨</div>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 22, color: C.espresso }}>Dein {ilhoName} entsteht …</div>
          <p style={{ ...sys, fontSize: 15.5, color: C.ink, marginTop: 8 }}>Ich lerne gerade alles, was du mir erlaubt hast.</p>
        </div>
      )}

      {schritt === "fertig" && tief.aktiv && (
        <div>
          <div style={{ textAlign: "center", marginBottom: 16 }}>
            <div style={{ fontSize: 44, marginBottom: 6 }}>✨</div>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 24, color: C.espresso }}>Dein {tief.ilhoName || "ilho"} ist da</div>
            <p style={{ ...sys, fontSize: 16, color: C.ink, lineHeight: 1.55, margin: "6px 0 0" }}>
              Hallo {tief.rufname || name} 🤍 Ich kenne jetzt, was du in der App tust, und begleite dich so, wie du es dir gewünscht hast.
            </p>
          </div>
          {oeffneIlho && <button onClick={oeffneIlho} style={{ ...haupt(false), marginTop: 4 }}>Mit {tief.ilhoName || "ilho"} sprechen</button>}
          <div style={{ ...sys, background: C.card, border: `1px solid ${C.line}`, borderRadius: 14, padding: "12px 14px", marginTop: 18, fontSize: 15, color: C.ink, lineHeight: 1.6 }}>
            <div style={{ fontWeight: 700, color: C.espresso, marginBottom: 4 }}>Was {tief.ilhoName || "ilho"} über dich weiß</div>
            <div><b style={{ fontWeight: 600 }}>Name:</b> {tief.rufname}</div>
            {tief.wohnort && <div><b style={{ fontWeight: 600 }}>Wohnort:</b> {tief.wohnort}</div>}
            <div><b style={{ fontWeight: 600 }}>Ton:</b> {TON[tief.ton]} · {LAENGE[tief.laenge]}</div>
            {tief.kraft && <div><b style={{ fontWeight: 600 }}>Kraft:</b> {tief.kraft}</div>}
            {tief.schwer && <div><b style={{ fontWeight: 600 }}>Gerade schwer:</b> {tief.schwer}</div>}
            {tief.wunsch && <div><b style={{ fontWeight: 600 }}>Begleiten bei:</b> {tief.wunsch}</div>}
            <div style={{ marginTop: 6, fontSize: 13.5, opacity: 0.75 }}>
              Einwilligung erteilt am {tief.einwilligung?.zeit ? new Date(tief.einwilligung.zeit).toLocaleDateString("de-DE") : "–"}
            </div>
          </div>
          <button onClick={() => setSchritt(1)} style={{ ...neben, color: C.plum, fontWeight: 600, textDecoration: "none", marginTop: 16 }}>Antworten ändern</button>
          <button onClick={widerrufen} style={neben}>Derin ilho beenden & Einwilligung widerrufen</button>
        </div>
      )}
    </div>
  );
}

/* Kleine Karte fürs Profil. */
export function DerinIlhoKarte({ C, prefs = {}, onOeffnen }) {
  const t = prefs.ilhoProfil?.tief;
  return (
    <div onClick={onOeffnen} role="button" style={{ cursor: "pointer", display: "flex", gap: 12, alignItems: "center", borderRadius: 16, padding: "14px 16px", margin: "4px 0 18px", background: `linear-gradient(135deg, ${C.goldPale}, ${C.roseSoft})`, border: `1.5px solid ${C.gold}` }}>
      <div style={{ width: 46, height: 46, borderRadius: "50%", flexShrink: 0, background: `linear-gradient(135deg, ${C.gold}, ${C.plum})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>✨</div>
      <div style={{ flex: 1, fontFamily: "system-ui, sans-serif" }}>
        <div style={{ fontFamily: "Georgia, serif", fontSize: 18, color: C.espresso }}>{t?.aktiv ? `Dein ${t.ilhoName || "ilho"}` : "Derin ilho"}</div>
        <div style={{ fontSize: 14.5, color: C.ink, lineHeight: 1.4 }}>{t?.aktiv ? "Kennt dich · Einstellungen & Einwilligungen" : "Mach ilho zu deinem eigenen Begleiter"}</div>
      </div>
      <span style={{ color: C.gold, fontSize: 22 }}>›</span>
    </div>
  );
}
