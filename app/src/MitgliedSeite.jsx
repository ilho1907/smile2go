import { useEffect, useRef, useState } from "react";
import { ladeMitgliedSeite, speichereMitgliedSeite, ladeMitgliedSeiten, meineUserId, profilMedienUrl, profilFotoHochladen, profilFotoLoeschen } from "./supabase";

/* Mitglieder-Seite (Wunsch ilho, 06.12.2026)
   Jede Frau hat in der Community eine eigene Seite — ganz oben ihre
   Social-Media-Links, darunter Reiter: Profil · Fotos & Videos · Angebote ·
   Events · Homepage. Es geht um das, was sie zeigt und anbietet (Paket,
   Online-Kurs, Event) — bewusst keine Partnersuche, keine intimen Angaben. */

const sans = "system-ui, sans-serif";
const serif = "Georgia, serif";

const NETZE = [
  { k: "instagram", t: "Instagram", icon: "📸", basis: "https://instagram.com/" },
  { k: "tiktok", t: "TikTok", icon: "🎵", basis: "https://tiktok.com/@" },
  { k: "youtube", t: "YouTube", icon: "▶️", basis: "https://youtube.com/@" },
  { k: "facebook", t: "Facebook", icon: "👥", basis: "https://facebook.com/" },
  { k: "linkedin", t: "LinkedIn", icon: "💼", basis: "https://linkedin.com/in/" },
];
const ANGEBOT_TYP = { paket: "Paket", kurs: "Online-Kurs", event: "Event" };
const REITER = [["profil", "Profil"], ["medien", "Fotos & Videos"], ["angebote", "Angebote"], ["events", "Events"], ["homepage", "Homepage"]];

/* Nur http(s)-Adressen — nie javascript: oder Ähnliches. */
const adresse = (wert, basis = "https://") => {
  const w = String(wert || "").trim();
  if (!w) return "";
  if (/^https?:\/\//i.test(w)) return w;
  if (/^[a-z][a-z0-9+.-]*:/i.test(w)) return "";
  return basis === "https://" ? `https://${w}` : basis + w.replace(/^@/, "");
};
const datumText = (iso) => {
  if (!iso) return "Ohne Datum";
  const d = new Date(iso);
  return isNaN(d) ? "Ohne Datum" : d.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
};
const leer = () => ({ anzeigename: "", ort: "", spruch: "", ueber_mich: "", titelbild_pfad: null, links: {}, angebote: [], events: [], medien: [], sichtbar: true });

export default function MitgliedSeite({ C, userId = null, go, alias = "" }) {
  const [seite, setSeite] = useState(undefined);   // undefined = lädt, null = keine
  const [ich, setIch] = useState(null);
  const [reiter, setReiter] = useState("profil");
  const [bearbeite, setBearbeite] = useState(false);
  const [entwurf, setEntwurf] = useState(null);
  const [meldung, setMeldung] = useState("");
  const [arbeitet, setArbeitet] = useState(false);
  const titelRef = useRef(null);
  const fotoRef = useRef(null);

  useEffect(() => {
    let aktiv = true;
    setSeite(undefined); setBearbeite(false);
    Promise.all([meineUserId(), ladeMitgliedSeite(userId)]).then(([id, s]) => {
      if (!aktiv) return;
      setIch(id); setSeite(s || null);
    });
    return () => { aktiv = false; };
  }, [userId]);

  const eigene = !userId || userId === ich;
  const kurz = (t) => { setMeldung(t); setTimeout(() => setMeldung(""), 4000); };

  const starteBearbeiten = () => {
    setEntwurf(seite ? JSON.parse(JSON.stringify({ ...leer(), ...seite, links: seite.links || {} })) : { ...leer(), anzeigename: alias || "" });
    setBearbeite(true);
  };

  const speichern = async () => {
    if ((entwurf.anzeigename || "").trim().length < 2) { kurz("Bitte gib einen Namen ein."); return; }
    setArbeitet(true);
    const r = await speichereMitgliedSeite(entwurf);
    setArbeitet(false);
    if (r.fehler) { kurz(r.fehler); return; }
    setSeite(r.seite); setBearbeite(false); kurz("Gespeichert.");
  };

  const fotoWaehlen = async (e, ziel) => {
    const datei = e.target.files?.[0];
    e.target.value = "";
    if (!datei) return;
    setArbeitet(true);
    const r = await profilFotoHochladen(datei);
    setArbeitet(false);
    if (r.fehler) { kurz(r.fehler); return; }
    if (ziel === "titel") {
      if (entwurf.titelbild_pfad) profilFotoLoeschen(entwurf.titelbild_pfad);
      setEntwurf((x) => ({ ...x, titelbild_pfad: r.pfad }));
    } else {
      setEntwurf((x) => ({ ...x, medien: [...x.medien, { typ: "foto", pfad: r.pfad, titel: "" }] }));
    }
  };

  const knopf = (voll) => ({
    minHeight: 46, padding: "0 20px", borderRadius: 23, cursor: "pointer", fontFamily: sans, fontSize: 15.5, fontWeight: 600,
    border: voll ? "none" : `1.5px solid ${C.line}`, background: voll ? C.gold : C.card, color: voll ? (C.aufGold || "#fff") : C.plum,
  });
  const feld = { width: "100%", boxSizing: "border-box", padding: "12px 14px", fontSize: 16.5, fontFamily: sans, border: `1.5px solid ${C.line}`, borderRadius: 13, background: C.card, color: C.espresso, outline: "none", marginBottom: 10 };
  const karte = { background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: "14px 16px", marginBottom: 10 };
  const etikett = { fontFamily: sans, fontSize: 12.5, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: C.gold };
  const h2 = { fontFamily: serif, fontWeight: 400, fontSize: 21, color: C.espresso, margin: "22px 0 10px" };

  if (seite === undefined) return <div style={{ padding: 24, fontFamily: sans, fontSize: 16, color: C.ink }}>Lade Seite …</div>;

  /* ── Bearbeiten ── */
  if (bearbeite && entwurf) {
    const setze = (k, v) => setEntwurf((x) => ({ ...x, [k]: v }));
    const setzeLink = (k, v) => setEntwurf((x) => ({ ...x, links: { ...x.links, [k]: v } }));
    const listeAendern = (k, i, teil) => setEntwurf((x) => ({ ...x, [k]: x[k].map((e, n) => (n === i ? { ...e, ...teil } : e)) }));
    const listeWeg = (k, i) => setEntwurf((x) => {
      const weg = x[k][i];
      if (k === "medien" && weg?.pfad) profilFotoLoeschen(weg.pfad);
      return { ...x, [k]: x[k].filter((_, n) => n !== i) };
    });
    const weg = (k, i) => (
      <button onClick={() => listeWeg(k, i)} style={{ background: "none", border: "none", padding: "6px 0", cursor: "pointer", fontFamily: sans, fontSize: 14.5, color: C.ink, textDecoration: "underline" }}>Entfernen</button>
    );
    return (
      <div style={{ padding: "20px 20px 30px" }}>
        <div style={{ fontFamily: serif, fontSize: 26, color: C.espresso, marginBottom: 4 }}>Meine Seite bearbeiten</div>
        <p style={{ fontFamily: sans, fontSize: 14.5, color: C.ink, lineHeight: 1.55, margin: "0 0 16px" }}>
          Zeig, wer du bist und was du anbietest. Bitte keine intimen oder sexuellen Inhalte — dies ist ein geschützter Ort für Frauen.
        </p>

        <div style={etikett}>Titelbild</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "8px 0 16px" }}>
          <div style={{ width: 84, height: 84, borderRadius: 18, overflow: "hidden", background: C.beige, flexShrink: 0 }}>
            {entwurf.titelbild_pfad && <img src={profilMedienUrl(entwurf.titelbild_pfad)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
          </div>
          <button onClick={() => titelRef.current?.click()} style={knopf(false)} disabled={arbeitet}>{entwurf.titelbild_pfad ? "Foto ändern" : "Foto wählen"}</button>
          <input ref={titelRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => fotoWaehlen(e, "titel")} />
        </div>

        <div style={etikett}>Über dich</div>
        <div style={{ marginTop: 8 }}>
          <input value={entwurf.anzeigename} onChange={(e) => setze("anzeigename", e.target.value)} placeholder="Name auf deiner Seite *" maxLength={60} style={feld} />
          <input value={entwurf.ort || ""} onChange={(e) => setze("ort", e.target.value)} placeholder="Ort, z. B. München" maxLength={80} style={feld} />
          <input value={entwurf.spruch || ""} onChange={(e) => setze("spruch", e.target.value)} placeholder="Ein Spruch, der dich begleitet" maxLength={200} style={feld} />
          <textarea value={entwurf.ueber_mich || ""} onChange={(e) => setze("ueber_mich", e.target.value)} placeholder="Erzähl etwas über dich: was dich bewegt, was du tust." rows={5} maxLength={1500} style={{ ...feld, resize: "vertical" }} />
        </div>

        <div style={{ ...etikett, marginTop: 10 }}>Social Media & Homepage</div>
        <div style={{ marginTop: 8 }}>
          <input value={entwurf.links.homepage || ""} onChange={(e) => setzeLink("homepage", e.target.value)} placeholder="Homepage, z. B. www.meine-seite.de" maxLength={200} style={feld} />
          {NETZE.map((n) => (
            <input key={n.k} value={entwurf.links[n.k] || ""} onChange={(e) => setzeLink(n.k, e.target.value)} placeholder={`${n.t} — Name oder Link`} maxLength={200} style={feld} />
          ))}
        </div>

        <div style={h2}>Fotos & Videos</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 10 }}>
          {entwurf.medien.map((m, i) => (
            <div key={i} style={{ position: "relative", aspectRatio: "1 / 1", borderRadius: 13, overflow: "hidden", background: C.beige, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {m.typ === "foto" ? <img src={profilMedienUrl(m.pfad)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontFamily: sans, fontSize: 13, color: C.plum, padding: 6, textAlign: "center" }}>▶ {m.titel || "Video"}</span>}
              <button onClick={() => listeWeg("medien", i)} aria-label="Entfernen" style={{ position: "absolute", top: 5, right: 5, width: 28, height: 28, borderRadius: "50%", border: "none", background: "rgba(30,16,30,.7)", color: "#fff", cursor: "pointer" }}>×</button>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={() => fotoRef.current?.click()} style={knopf(false)} disabled={arbeitet}>+ Foto</button>
          <button onClick={() => {
            const url = adresse(window.prompt("Link zu deinem Video (YouTube, Instagram, TikTok):") || "");
            if (url) setEntwurf((x) => ({ ...x, medien: [...x.medien, { typ: "video", url, titel: "" }] }));
          }} style={knopf(false)}>+ Video-Link</button>
          <input ref={fotoRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => fotoWaehlen(e, "medien")} />
        </div>

        <div style={h2}>Meine Angebote</div>
        {entwurf.angebote.map((a, i) => (
          <div key={i} style={karte}>
            <select value={a.typ} onChange={(e) => listeAendern("angebote", i, { typ: e.target.value })} style={feld}>
              {Object.entries(ANGEBOT_TYP).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
            </select>
            <input value={a.titel || ""} onChange={(e) => listeAendern("angebote", i, { titel: e.target.value })} placeholder="Titel" maxLength={100} style={feld} />
            <textarea value={a.text || ""} onChange={(e) => listeAendern("angebote", i, { text: e.target.value })} placeholder="Kurz beschrieben" rows={2} maxLength={400} style={{ ...feld, resize: "vertical" }} />
            <input value={a.preis || ""} onChange={(e) => listeAendern("angebote", i, { preis: e.target.value })} placeholder="Preis, z. B. 49 € oder kostenlos" maxLength={40} style={feld} />
            <input value={a.link || ""} onChange={(e) => listeAendern("angebote", i, { link: e.target.value })} placeholder="Link zum Buchen" maxLength={200} style={feld} />
            {weg("angebote", i)}
          </div>
        ))}
        <button onClick={() => setEntwurf((x) => ({ ...x, angebote: [...x.angebote, { typ: "kurs", titel: "", text: "", preis: "", link: "" }] }))} style={knopf(false)}>+ Angebot</button>

        <div style={h2}>Events</div>
        {entwurf.events.map((ev, i) => (
          <div key={i} style={karte}>
            <select value={ev.art} onChange={(e) => listeAendern("events", i, { art: e.target.value })} style={feld}>
              <option value="eigen">Mein eigenes Event</option>
              <option value="teilnahme">Ich bin dabei</option>
            </select>
            <input value={ev.titel || ""} onChange={(e) => listeAendern("events", i, { titel: e.target.value })} placeholder="Titel" maxLength={100} style={feld} />
            <input type="date" value={ev.datum || ""} onChange={(e) => listeAendern("events", i, { datum: e.target.value })} style={feld} />
            <input value={ev.ort || ""} onChange={(e) => listeAendern("events", i, { ort: e.target.value })} placeholder="Ort oder „Online“" maxLength={80} style={feld} />
            <input value={ev.link || ""} onChange={(e) => listeAendern("events", i, { link: e.target.value })} placeholder="Link" maxLength={200} style={feld} />
            {weg("events", i)}
          </div>
        ))}
        <button onClick={() => setEntwurf((x) => ({ ...x, events: [...x.events, { art: "eigen", titel: "", datum: "", ort: "", link: "" }] }))} style={knopf(false)}>+ Event</button>

        <label style={{ display: "flex", alignItems: "center", gap: 10, margin: "24px 0 16px", fontFamily: sans, fontSize: 15.5, color: C.espresso }}>
          <input type="checkbox" checked={entwurf.sichtbar !== false} onChange={(e) => setze("sichtbar", e.target.checked)} style={{ width: 20, height: 20, accentColor: C.gold }} />
          Meine Seite ist für Mitglieder sichtbar
        </label>

        {meldung && <div style={{ fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum, marginBottom: 12 }}>{meldung}</div>}
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={speichern} disabled={arbeitet} style={{ ...knopf(true), flex: 1, opacity: arbeitet ? .6 : 1 }}>{arbeitet ? "Moment …" : "Speichern"}</button>
          <button onClick={() => setBearbeite(false)} style={{ ...knopf(false), flex: 1 }}>Abbrechen</button>
        </div>
      </div>
    );
  }

  /* ── Noch keine Seite ── */
  if (!seite) {
    return (
      <div style={{ padding: "30px 22px", textAlign: "center" }}>
        <div style={{ fontSize: 44, marginBottom: 10 }} aria-hidden="true">🌸</div>
        <div style={{ fontFamily: serif, fontSize: 25, color: C.espresso, marginBottom: 8 }}>{eigene ? "Deine eigene Seite" : "Diese Seite gibt es nicht"}</div>
        <p style={{ fontFamily: sans, fontSize: 16, color: C.ink, lineHeight: 1.6, margin: "0 auto 20px", maxWidth: 330 }}>
          {eigene
            ? "Stell dich der Community vor: Profil, Social-Media-Links, Fotos und Videos, deine Angebote und Events."
            : "Das Mitglied hat noch keine Seite angelegt oder sie ist nicht sichtbar."}
        </p>
        {eigene && <button onClick={starteBearbeiten} style={knopf(true)}>Seite anlegen</button>}
      </div>
    );
  }

  /* ── Ansicht ── */
  const links = seite.links || {};
  const homepage = adresse(links.homepage);
  const netze = NETZE.map((n) => ({ ...n, url: adresse(links[n.k], n.basis) })).filter((n) => n.url);
  const fotos = (seite.medien || []).filter((m) => m.typ === "foto" && m.pfad);
  const videos = (seite.medien || []).filter((m) => m.typ === "video" && adresse(m.url));
  const eigeneEvents = (seite.events || []).filter((e) => e.art !== "teilnahme" && e.titel);
  const teilnahme = (seite.events || []).filter((e) => e.art === "teilnahme" && e.titel);
  const angebote = (seite.angebote || []).filter((a) => a.titel);
  const chip = { display: "inline-flex", alignItems: "center", gap: 6, minHeight: 40, padding: "0 14px", borderRadius: 20, border: `1.5px solid ${C.line}`, background: C.card, fontFamily: sans, fontSize: 14.5, fontWeight: 600, color: C.plum, textDecoration: "none", whiteSpace: "nowrap", flex: "0 0 auto" };
  const nichts = (t) => <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: 17, color: C.ink, lineHeight: 1.6 }}>{t}</p>;
  const EventKarte = ({ ev }) => (
    <div style={karte}>
      <span style={etikett}>{ev.art === "teilnahme" ? "Ich bin dabei" : "Eigenes Event"}</span>
      <div style={{ fontFamily: serif, fontSize: 18.5, color: C.espresso, margin: "4px 0 4px" }}>{ev.titel}</div>
      <div style={{ fontFamily: sans, fontSize: 14.5, color: C.ink }}>📅 {datumText(ev.datum)}{ev.ort ? ` · 📍 ${ev.ort}` : ""}</div>
      {adresse(ev.link) && <a href={adresse(ev.link)} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 8, fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum }}>Zum Event ↗</a>}
    </div>
  );

  return (
    <div style={{ paddingBottom: 30 }}>
      {/* Kopf */}
      <div style={{ position: "relative", height: 280, background: `linear-gradient(160deg, ${C.plum}, ${C.gold})`, overflow: "hidden" }}>
        {seite.titelbild_pfad && <img src={profilMedienUrl(seite.titelbild_pfad)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(42,23,48,0) 35%, rgba(42,23,48,.85) 100%)" }} />
        {eigene && <button onClick={starteBearbeiten} aria-label="Seite bearbeiten" style={{ position: "absolute", top: 14, right: 14, minHeight: 40, padding: "0 15px", borderRadius: 20, border: "none", background: "rgba(255,253,254,.93)", color: C.plum, cursor: "pointer", fontFamily: sans, fontSize: 14.5, fontWeight: 700 }}>✎ Bearbeiten</button>}
        <div style={{ position: "absolute", left: 20, right: 20, bottom: 16, color: "#fff" }}>
          <h1 style={{ fontFamily: serif, fontWeight: 400, fontSize: 32, margin: 0 }}>{seite.anzeigename}</h1>
          <div style={{ fontFamily: sans, fontSize: 15, opacity: .9, marginTop: 3 }}>{[seite.ort, `Mitglied seit ${new Date(seite.created_at).toLocaleDateString("de-DE", { month: "long", year: "numeric" })}`].filter(Boolean).join(" · ")}</div>
        </div>
      </div>

      {/* Ganz oben: Social-Media-Links */}
      {(netze.length > 0 || homepage) && (
        <div className="gem-regal" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "14px 20px 2px" }}>
          {homepage && <a href={homepage} target="_blank" rel="noopener noreferrer" style={chip}>🌐 Homepage ↗</a>}
          {netze.map((n) => <a key={n.k} href={n.url} target="_blank" rel="noopener noreferrer" style={chip}>{n.icon} {n.t} ↗</a>)}
        </div>
      )}

      {/* Reiter */}
      <div className="gem-regal" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "14px 20px 6px" }}>
        {REITER.map(([k, t]) => {
          const an = reiter === k;
          return <button key={k} onClick={() => setReiter(k)} style={{ flex: "0 0 auto", minHeight: 40, padding: "0 16px", borderRadius: 20, cursor: "pointer", fontFamily: sans, fontSize: 15, fontWeight: an ? 700 : 500, border: an ? "none" : `1.5px solid ${C.line}`, background: an ? C.plum : C.card, color: an ? "#fff" : C.espresso }}>{t}</button>;
        })}
      </div>

      <div style={{ padding: "10px 20px 0" }}>
        {meldung && <div style={{ fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum, marginBottom: 10 }}>{meldung}</div>}
        {!seite.sichtbar && eigene && <div style={{ fontFamily: sans, fontSize: 14.5, color: C.ink, background: C.goldPale, borderRadius: 12, padding: "10px 14px", marginBottom: 12 }}>Deine Seite ist gerade nur für dich sichtbar.</div>}

        {reiter === "profil" && (
          <>
            {seite.spruch && <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: 21, color: C.espresso, lineHeight: 1.45, textAlign: "center", margin: "10px 6px 18px" }}>„{seite.spruch}“</p>}
            {seite.ueber_mich ? <p style={{ fontFamily: sans, fontSize: 16.5, color: C.espresso, lineHeight: 1.7, whiteSpace: "pre-wrap", margin: 0 }}>{seite.ueber_mich}</p> : nichts("Hier steht bald mehr.")}
            {angebote.length > 0 && <><div style={h2}>Angebote</div>{angebote.slice(0, 2).map((a, i) => <div key={i} style={karte}><span style={etikett}>{ANGEBOT_TYP[a.typ] || "Angebot"}</span><div style={{ fontFamily: serif, fontSize: 18.5, color: C.espresso, marginTop: 4 }}>{a.titel}</div></div>)}<button onClick={() => setReiter("angebote")} style={{ ...knopf(false), width: "100%" }}>Alle Angebote ansehen</button></>}
            {eigeneEvents.length + teilnahme.length > 0 && <><div style={h2}>Events</div>{[...eigeneEvents, ...teilnahme].slice(0, 2).map((ev, i) => <EventKarte key={i} ev={ev} />)}</>}
            {fotos.length > 0 && <><div style={h2}>Fotos</div><div className="gem-regal" style={{ display: "flex", gap: 8, overflowX: "auto", margin: "0 -20px", padding: "0 20px 4px" }}>{fotos.slice(0, 6).map((m, i) => <img key={i} src={profilMedienUrl(m.pfad)} alt="" onClick={() => setReiter("medien")} style={{ width: 130, height: 130, borderRadius: 14, objectFit: "cover", flex: "0 0 auto", cursor: "pointer" }} />)}</div></>}
          </>
        )}

        {reiter === "medien" && (
          <>
            {fotos.length === 0 && videos.length === 0 && nichts("Noch keine Fotos oder Videos.")}
            {fotos.length > 0 && <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8, marginBottom: 14 }}>{fotos.map((m, i) => <img key={i} src={profilMedienUrl(m.pfad)} alt="" style={{ width: "100%", aspectRatio: "1 / 1", borderRadius: 14, objectFit: "cover" }} />)}</div>}
            {videos.map((m, i) => <a key={i} href={adresse(m.url)} target="_blank" rel="noopener noreferrer" style={{ ...karte, display: "block", textDecoration: "none", fontFamily: sans, fontSize: 16, fontWeight: 600, color: C.plum }}>▶ {m.titel || "Video ansehen"} ↗</a>)}
          </>
        )}

        {reiter === "angebote" && (
          <>
            {angebote.length === 0 && nichts("Noch keine Angebote eingetragen.")}
            {angebote.map((a, i) => (
              <div key={i} style={karte}>
                <span style={etikett}>{ANGEBOT_TYP[a.typ] || "Angebot"}{a.preis ? ` · ${a.preis}` : ""}</span>
                <div style={{ fontFamily: serif, fontSize: 19, color: C.espresso, margin: "4px 0" }}>{a.titel}</div>
                {a.text && <p style={{ fontFamily: sans, fontSize: 15.5, color: C.ink, lineHeight: 1.6, margin: "0 0 8px", whiteSpace: "pre-wrap" }}>{a.text}</p>}
                {adresse(a.link) && <a href={adresse(a.link)} target="_blank" rel="noopener noreferrer" style={{ ...knopf(true), display: "inline-flex", alignItems: "center", textDecoration: "none" }}>Ansehen & buchen ↗</a>}
              </div>
            ))}
          </>
        )}

        {reiter === "events" && (
          <>
            {eigeneEvents.length === 0 && teilnahme.length === 0 && nichts("Noch keine Events eingetragen.")}
            {eigeneEvents.length > 0 && <><div style={{ ...h2, marginTop: 6 }}>Eigene Events</div>{eigeneEvents.map((ev, i) => <EventKarte key={i} ev={ev} />)}</>}
            {teilnahme.length > 0 && <><div style={h2}>Hier bin ich dabei</div>{teilnahme.map((ev, i) => <EventKarte key={i} ev={ev} />)}</>}
          </>
        )}

        {reiter === "homepage" && (
          homepage ? (
            <div style={{ ...karte, textAlign: "center", padding: "24px 18px" }}>
              <div style={{ fontSize: 34, marginBottom: 8 }} aria-hidden="true">🌐</div>
              <div style={{ fontFamily: sans, fontSize: 15.5, color: C.ink, wordBreak: "break-all", marginBottom: 14 }}>{homepage.replace(/^https?:\/\//, "")}</div>
              <a href={homepage} target="_blank" rel="noopener noreferrer" style={{ ...knopf(true), display: "inline-flex", alignItems: "center", textDecoration: "none" }}>Homepage öffnen ↗</a>
            </div>
          ) : nichts("Keine Homepage hinterlegt.")
        )}

        {!eigene && <p style={{ fontFamily: sans, fontSize: 13.5, color: C.ink, textAlign: "center", margin: "26px 0 0" }}>Etwas stimmt hier nicht? <button onClick={() => go("team")} style={{ border: "none", background: "none", padding: 0, cursor: "pointer", fontFamily: sans, fontSize: 13.5, fontWeight: 700, color: C.plum }}>Dem Team melden</button></p>}
      </div>
    </div>
  );
}

/* Mitglieder entdecken — Reihe in der Community. */
export function MitgliederRegal({ C, onOeffnen, onEigene }) {
  const [liste, setListe] = useState([]);
  useEffect(() => { ladeMitgliedSeiten(20).then(setListe); }, []);
  return (
    <div style={{ marginBottom: 28 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, margin: "0 0 12px" }}>
        <span style={{ fontFamily: serif, fontSize: 21, color: C.espresso }}>Mitglieder</span>
        <button onClick={onEigene} style={{ border: "none", background: "none", padding: "6px 0", cursor: "pointer", fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum }}>Meine Seite ›</button>
      </div>
      {liste.length === 0 ? (
        <button onClick={onEigene} style={{ width: "100%", textAlign: "left", padding: "16px 18px", borderRadius: 18, border: `1.5px dashed ${C.line}`, background: C.card, cursor: "pointer" }}>
          <span style={{ display: "block", fontFamily: serif, fontSize: 18.5, color: C.espresso }}>Sei die Erste mit einer eigenen Seite</span>
          <span style={{ display: "block", fontFamily: sans, fontSize: 14.5, color: C.ink, marginTop: 4, lineHeight: 1.5 }}>Profil, Social Media, Fotos, Angebote und Events — an einem Ort.</span>
        </button>
      ) : (
        <div className="gem-regal" style={{ display: "flex", gap: 12, overflowX: "auto", margin: "0 -20px", padding: "2px 20px 6px" }}>
          {liste.map((m) => (
            <button key={m.user_id} onClick={() => onOeffnen(m.user_id)} style={{ flex: "0 0 auto", width: 118, padding: 0, border: "none", background: "none", cursor: "pointer", textAlign: "center" }}>
              <span style={{ display: "block", width: 92, height: 92, margin: "0 auto", borderRadius: "50%", overflow: "hidden", background: `linear-gradient(135deg, ${C.gold}, ${C.rose})`, color: "#fff", fontFamily: serif, fontSize: 34, lineHeight: "92px" }}>
                {m.titelbild_pfad ? <img src={profilMedienUrl(m.titelbild_pfad)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : m.anzeigename.charAt(0)}
              </span>
              <span style={{ display: "block", fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.espresso, marginTop: 8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.anzeigename}</span>
              {m.ort && <span style={{ display: "block", fontFamily: sans, fontSize: 13, color: C.ink }}>{m.ort}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
