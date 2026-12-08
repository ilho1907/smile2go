import { useEffect, useRef, useState } from "react";
import { ladeMitgliedSeite, speichereMitgliedSeite, ladeMitgliedSeiten, ladeMitgliedHerkunft, meineUserId, profilMedienUrl, profilFotoHochladen, profilFotoLoeschen, sendeTeamNachricht } from "./supabase";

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
/* Reiter unter dem Namen (Wunsch ilho, 08.12.2026). Mitgliedschaft,
   Lichtpunkte und ilho sieht nur die Frau selbst. */
const REITER_EIGEN = [["mitgliedschaft", "Mitgliedschaft"], ["lichtpunkte", "Lichtpunkte"], ["ueber", "Über mich"], ["fotos", "Fotos"], ["videos", "Videos"], ["aktuell", "Aktuell"], ["gruppen", "Gruppen"], ["forum", "Forum"], ["ilho", "Dein ilho"]];
const REITER_ANDERE = [["ueber", "Über mich"], ["fotos", "Fotos"], ["videos", "Videos"], ["aktuell", "Aktuell"], ["gruppen", "Gruppen"], ["forum", "Forum"]];
const ROLLEN = {
  coachin: { t: "Coachin", icon: "🤝", ok: true },
  expertin: { t: "Expertin", icon: "✦", ok: true },
  klientin: { t: "Klientin", icon: "🌿" },
  mitglied: { t: "Mitglied", icon: "🌸" },
};
const STUFEN = ["Erwachen", "Aufblühen", "Strahlen", "Fülle", "Göttin"];
const FORUM_URL = "https://starkefrauenwiedu.de/community/";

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
/* Grenzen wie in der Datenbank (mitglied_seiten). */
const MAX_MEDIEN = 40;
const MAX_ANGEBOTE = 20;
const MAX_EVENTS = 30;

/* Foto über ein Canvas neu als JPEG kodieren — dabei fallen EXIF und GPS weg.
   Liefert null, wenn das nicht klappt. */
const alsJpeg = (datei) => new Promise((fertig) => {
  const url = URL.createObjectURL(datei);
  const bild = new Image();
  bild.onload = () => {
    URL.revokeObjectURL(url);
    try {
      const faktor = Math.min(1, 1600 / Math.max(bild.naturalWidth, bild.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bild.naturalWidth * faktor);
      canvas.height = Math.round(bild.naturalHeight * faktor);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bild, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => fertig(blob ? new File([blob], "foto.jpg", { type: "image/jpeg" }) : null), "image/jpeg", 0.85);
    } catch { fertig(null); }
  };
  bild.onerror = () => { URL.revokeObjectURL(url); fertig(null); };
  bild.src = url;
});
const leer = () => ({ anzeigename: "", ort: "", spruch: "", ueber_mich: "", aktuell: "", interessen: [], titelbild_pfad: null, profilbild_pfad: null, links: {}, angebote: [], events: [], medien: [], sichtbar: true });

export default function MitgliedSeite({ C, userId = null, go, alias = "", avatar = null, punkte = 0, openPunkte = null, ilhoProfil = null, startBearbeiten = false, onAvatar = null }) {
  const [seite, setSeite] = useState(undefined);   // undefined = lädt, null = keine
  const [ich, setIch] = useState(null);
  const [reiter, setReiter] = useState("ueber");
  const [herkunft, setHerkunft] = useState(null);
  const [ladeFehler, setLadeFehler] = useState(false);
  const [neuLaden, setNeuLaden] = useState(0);
  const profilRef = useRef(null);
  const [bearbeite, setBearbeite] = useState(false);
  const [entwurf, setEntwurf] = useState(null);
  const [meldung, setMeldung] = useState("");
  const [arbeitet, setArbeitet] = useState(false);
  const titelRef = useRef(null);
  const fotoRef = useRef(null);
  // Dateien erst nach dem Speichern löschen; bei „Abbrechen“ nur die neu hochgeladenen.
  const zuLoeschen = useRef([]);
  const neuHochgeladen = useRef([]);
  const [grund, setGrund] = useState(null);        // null = Meldefeld zu
  const [meldeHinweis, setMeldeHinweis] = useState("");

  useEffect(() => {
    let aktiv = true;
    setSeite(undefined); setBearbeite(false); setGrund(null); setMeldeHinweis("");
    Promise.all([meineUserId(), ladeMitgliedSeite(userId), ladeMitgliedHerkunft(userId)]).then(([id, s, h]) => {
      if (!aktiv) return;
      setIch(id); setLadeFehler(s === false); setSeite(s || null); setHerkunft(h || null);
    });
    return () => { aktiv = false; };
  }, [userId, neuLaden]);

  const eigene = !userId || userId === ich;
  const kurz = (t) => { setMeldung(t); setTimeout(() => setMeldung(""), 4000); };

  const starteBearbeiten = () => {
    setEntwurf(seite ? JSON.parse(JSON.stringify({ ...leer(), ...seite, links: seite.links || {}, interessen: seite.interessen || [] })) : { ...leer(), anzeigename: alias || "" });
    zuLoeschen.current = []; neuHochgeladen.current = [];
    setBearbeite(true);
  };

  // Nach der Anmeldung direkt ins Bearbeiten (Hinweis „Profil erstellen“).
  const autoBearbeiten = useRef(false);
  useEffect(() => {
    if (startBearbeiten && !autoBearbeiten.current && seite !== undefined && ich && eigene) { autoBearbeiten.current = true; starteBearbeiten(); }
  }, [startBearbeiten, seite, ich]);

  const abbrechen = () => {
    neuHochgeladen.current.forEach((pfad) => profilFotoLoeschen(pfad));
    setBearbeite(false);
  };

  const melden = async () => {
    const r = await sendeTeamNachricht(`Meldung Mitglieder-Seite ${seite.anzeigename} (${userId}): ${grund.trim()}`);
    setGrund(null);
    setMeldeHinweis(r ? "Danke — wir schauen uns die Seite an." : "Melden hat nicht geklappt.");
  };

  const speichern = async () => {
    if ((entwurf.anzeigename || "").trim().length < 2) { kurz("Bitte gib einen Namen ein."); return; }
    setArbeitet(true);
    const r = await speichereMitgliedSeite(entwurf);
    setArbeitet(false);
    if (r.fehler) { kurz(r.fehler); return; }
    zuLoeschen.current.forEach((pfad) => profilFotoLoeschen(pfad));
    setSeite(r.seite); setBearbeite(false); kurz("Gespeichert.");
    // Profilfoto auch für Heute & Co. übernehmen (prefs.avatar).
    if (onAvatar && r.seite?.profilbild_pfad) onAvatar(profilMedienUrl(r.seite.profilbild_pfad));
  };

  const fotoWaehlen = async (e, ziel) => {
    const datei = e.target.files?.[0];
    e.target.value = "";
    if (!datei) return;
    setArbeitet(true);
    const jpeg = await alsJpeg(datei);
    if (!jpeg) { setArbeitet(false); kurz("Das Foto konnte nicht verarbeitet werden."); return; }
    const r = await profilFotoHochladen(jpeg);
    setArbeitet(false);
    if (r.fehler) { kurz(r.fehler); return; }
    neuHochgeladen.current.push(r.pfad);
    if (ziel === "profil") {
      if (entwurf.profilbild_pfad) zuLoeschen.current.push(entwurf.profilbild_pfad);
      setEntwurf((x) => ({ ...x, profilbild_pfad: r.pfad }));
    } else if (ziel === "titel") {
      if (entwurf.titelbild_pfad) zuLoeschen.current.push(entwurf.titelbild_pfad);
      setEntwurf((x) => ({ ...x, titelbild_pfad: r.pfad }));
    } else {
      setEntwurf((x) => ({ ...x, medien: [...x.medien, { typ: "foto", pfad: r.pfad, titel: "" }] }));
    }
  };

  const knopf = (voll) => ({
    // Design-Standard: Kapsel, 17 pt halbfett, Primär 52 hoch und ≥ 200 breit, Sekundär 48.
    minHeight: voll ? 52 : 48, minWidth: voll ? "min(200px, 100%)" : undefined, padding: "0 22px", borderRadius: 999, cursor: "pointer", fontFamily: sans, fontSize: 17, fontWeight: 600,
    border: voll ? "none" : `1.5px solid ${C.line}`, background: voll ? C.gold : C.card, color: voll ? (C.aufGold || "#fff") : C.plum,
  });
  const feld = { width: "100%", boxSizing: "border-box", padding: "12px 14px", fontSize: 16.5, fontFamily: sans, border: `1.5px solid ${C.line}`, borderRadius: 13, background: C.card, color: C.espresso, outline: "none", marginBottom: 10 };
  const karte = { background: C.card, border: `1px solid ${C.line}`, borderRadius: 20, padding: 20, marginBottom: 12 };
  const etikett = { fontFamily: sans, fontSize: 12.5, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: C.gold };
  const h2 = { fontFamily: serif, fontWeight: 400, fontSize: 21, color: C.espresso, margin: "22px 0 10px" };

  if (seite === undefined) return (
    <div aria-busy="true" style={{ paddingBottom: 20 }}>
      <div style={{ height: 200, background: C.beige }} />
      <div style={{ width: 120, height: 120, borderRadius: "50%", margin: "-60px auto 0", background: C.line, border: `4px solid ${C.cream}` }} />
      <div style={{ width: 160, height: 24, borderRadius: 8, margin: "14px auto 8px", background: C.line }} />
      <div style={{ width: 220, height: 14, borderRadius: 7, margin: "0 auto", background: C.beige }} />
    </div>
  );

  /* ── Bearbeiten ── */
  if (bearbeite && entwurf) {
    const setze = (k, v) => setEntwurf((x) => ({ ...x, [k]: v }));
    const setzeLink = (k, v) => setEntwurf((x) => ({ ...x, links: { ...x.links, [k]: v } }));
    const listeAendern = (k, i, teil) => setEntwurf((x) => ({ ...x, [k]: x[k].map((e, n) => (n === i ? { ...e, ...teil } : e)) }));
    const listeWeg = (k, i) => setEntwurf((x) => {
      const weg = x[k][i];
      if (k === "medien" && weg?.pfad) zuLoeschen.current.push(weg.pfad);
      return { ...x, [k]: x[k].filter((_, n) => n !== i) };
    });
    const weg = (k, i) => (
      <button onClick={() => listeWeg(k, i)} style={{ background: "none", border: "none", padding: "6px 0", cursor: "pointer", fontFamily: sans, fontSize: 14.5, color: C.ink, textDecoration: "underline" }}>Entfernen</button>
    );
    const medienVoll = entwurf.medien.length >= MAX_MEDIEN;
    const angeboteVoll = entwurf.angebote.length >= MAX_ANGEBOTE;
    const eventsVoll = entwurf.events.length >= MAX_EVENTS;
    const grenze = (t) => <p style={{ fontFamily: sans, fontSize: 13.5, color: C.ink, lineHeight: 1.5, margin: "8px 0 0" }}>{t}</p>;
    return (
      <div style={{ padding: "20px 20px 30px" }}>
        <div style={{ fontFamily: serif, fontSize: 26, color: C.espresso, marginBottom: 4 }}>Mein Profil bearbeiten</div>
        <p style={{ fontFamily: sans, fontSize: 14.5, color: C.ink, lineHeight: 1.55, margin: "0 0 16px" }}>
          Zeig, wer du bist und was du anbietest. Bitte keine intimen oder sexuellen Inhalte — dies ist ein geschützter Ort für Frauen.
        </p>

        <div style={etikett}>Profilfoto</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "8px 0 16px" }}>
          <div style={{ width: 84, height: 84, borderRadius: "50%", overflow: "hidden", background: C.beige, flexShrink: 0 }}>
            {entwurf.profilbild_pfad && <img src={profilMedienUrl(entwurf.profilbild_pfad)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
          </div>
          <button onClick={() => profilRef.current?.click()} style={knopf(false)} disabled={arbeitet}>{entwurf.profilbild_pfad ? "Foto ändern" : "Foto wählen"}</button>
          <input ref={profilRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => fotoWaehlen(e, "profil")} />
        </div>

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
          <input value={entwurf.aktuell || ""} onChange={(e) => setze("aktuell", e.target.value)} placeholder="Aktuell: was dich gerade bewegt" maxLength={200} style={feld} />
          <input value={(entwurf.interessen || []).join(", ")} onChange={(e) => setze("interessen", e.target.value.split(",").map((t) => t.trimStart()).slice(0, 12))} placeholder="Interessen, mit Komma getrennt: Qigong, Wandern, Journaling" maxLength={300} style={feld} />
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
          <button onClick={() => fotoRef.current?.click()} style={{ ...knopf(false), opacity: medienVoll ? .5 : 1 }} disabled={arbeitet || medienVoll}>+ Foto</button>
          <button onClick={() => {
            const url = adresse(window.prompt("Link zu deinem Video (YouTube, Instagram, TikTok):") || "");
            if (url) setEntwurf((x) => ({ ...x, medien: [...x.medien, { typ: "video", url, titel: "" }] }));
          }} style={{ ...knopf(false), opacity: medienVoll ? .5 : 1 }} disabled={medienVoll}>+ Video-Link</button>
          <input ref={fotoRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => fotoWaehlen(e, "medien")} />
        </div>
        {grenze("Nur Fotos, auf denen du selbst zu sehen bist oder für die du die Erlaubnis hast.")}
        {medienVoll && grenze(`Du hast ${MAX_MEDIEN} Fotos und Videos — mehr geht nicht.`)}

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
        <button onClick={() => setEntwurf((x) => ({ ...x, angebote: [...x.angebote, { typ: "kurs", titel: "", text: "", preis: "", link: "" }] }))} style={{ ...knopf(false), opacity: angeboteVoll ? .5 : 1 }} disabled={angeboteVoll}>+ Angebot</button>
        {angeboteVoll && grenze(`Du hast ${MAX_ANGEBOTE} Angebote — mehr geht nicht.`)}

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
        <button onClick={() => setEntwurf((x) => ({ ...x, events: [...x.events, { art: "eigen", titel: "", datum: "", ort: "", link: "" }] }))} style={{ ...knopf(false), opacity: eventsVoll ? .5 : 1 }} disabled={eventsVoll}>+ Event</button>
        {eventsVoll && grenze(`Du hast ${MAX_EVENTS} Events — mehr geht nicht.`)}

        <label style={{ display: "flex", alignItems: "center", gap: 10, margin: "24px 0 16px", fontFamily: sans, fontSize: 15.5, color: C.espresso }}>
          <input type="checkbox" checked={entwurf.sichtbar !== false} onChange={(e) => setze("sichtbar", e.target.checked)} style={{ width: 20, height: 20, accentColor: C.gold }} />
          Mein Profil ist für Mitglieder sichtbar
        </label>

        {meldung && <div style={{ fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum, marginBottom: 12 }}>{meldung}</div>}
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={speichern} disabled={arbeitet} style={{ ...knopf(true), flex: 1, opacity: arbeitet ? .6 : 1 }}>{arbeitet ? "Moment …" : "Speichern"}</button>
          <button onClick={abbrechen} style={{ ...knopf(false), flex: 1 }}>Abbrechen</button>
        </div>
      </div>
    );
  }

  /* ── Laden fehlgeschlagen: nicht das leere Formular anbieten ── */
  if (ladeFehler) {
    return (
      <div style={{ padding: "30px 22px", textAlign: "center" }}>
        <div style={{ fontFamily: serif, fontSize: 23, color: C.espresso, marginBottom: 8 }}>Profil konnte nicht geladen werden</div>
        <p style={{ fontFamily: sans, fontSize: 15.5, color: C.ink, lineHeight: 1.55, margin: "0 auto 16px", maxWidth: 320 }}>Prüfe deine Verbindung und versuche es noch einmal.</p>
        <button onClick={() => setNeuLaden((n) => n + 1)} style={knopf(true)}>Erneut versuchen</button>
      </div>
    );
  }

  /* ── Fremde Seite, die es nicht gibt ── */
  if (!seite && !eigene) {
    return (
      <div style={{ padding: "30px 22px", textAlign: "center" }}>
        <div style={{ fontSize: 44, marginBottom: 10 }} aria-hidden="true">🌸</div>
        <div style={{ fontFamily: serif, fontSize: 25, color: C.espresso, marginBottom: 8 }}>Dieses Profil gibt es nicht</div>
        <p style={{ fontFamily: sans, fontSize: 16, color: C.ink, lineHeight: 1.6, margin: "0 auto 20px", maxWidth: 330 }}>Das Mitglied hat noch kein Profil angelegt oder es ist nicht sichtbar.</p>
      </div>
    );
  }

  /* ── Ansicht im Community-Stil (Wunsch ilho, 08.12.2026) ── */
  const s = seite || { ...leer(), anzeigename: alias || "Mein Profil", created_at: null };
  const links = s.links || {};
  const homepage = adresse(links.homepage);
  const netze = NETZE.map((n) => ({ ...n, url: adresse(links[n.k], n.basis) })).filter((n) => n.url);
  const fotos = (s.medien || []).filter((m) => m.typ === "foto" && m.pfad);
  const videos = (s.medien || []).filter((m) => m.typ === "video" && adresse(m.url));
  const eigeneEvents = (s.events || []).filter((e) => e.art !== "teilnahme" && e.titel);
  const teilnahme = (s.events || []).filter((e) => e.art === "teilnahme" && e.titel);
  const angebote = (s.angebote || []).filter((a) => a.titel);
  const interessen = (s.interessen || []).filter(Boolean);
  const rolle = ROLLEN[herkunft?.rolle] || ROLLEN.mitglied;
  const seit = herkunft?.seit || s.created_at;
  const seitText = seit ? new Date(seit).toLocaleDateString("de-DE", { month: "long", year: "numeric" }) : "";
  const bild = s.profilbild_pfad ? profilMedienUrl(s.profilbild_pfad) : (eigene ? avatar : null);
  const reiterListe = eigene ? REITER_EIGEN : REITER_ANDERE;
  const aktiverReiter = reiterListe.some(([k]) => k === reiter) ? reiter : "ueber";
  const lvl = Math.min(5, Math.floor((punkte || 0) / 150) + 1);
  const naechste = lvl < 5 ? lvl * 150 : null;
  const chip = { display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, padding: "0 16px", borderRadius: 22, border: `1.5px solid ${C.line}`, background: C.card, fontFamily: sans, fontSize: 14.5, fontWeight: 600, color: C.plum, textDecoration: "none", whiteSpace: "nowrap", flex: "0 0 auto" };
  const tag = { display: "inline-block", margin: "0 6px 8px 0", padding: "7px 13px", borderRadius: 16, background: C.goldPale, color: C.plum, fontFamily: sans, fontSize: 14.5, fontWeight: 600 };
  const nichts = (t) => <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: 17, color: C.ink, lineHeight: 1.6 }}>{t}</p>;
  const zeile = (l, w) => <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "11px 0", borderBottom: `1px solid ${C.line}`, fontFamily: sans, fontSize: 15.5 }}><span style={{ color: C.ink }}>{l}</span><span style={{ color: C.espresso, fontWeight: 600, textAlign: "right" }}>{w}</span></div>;
  const EventKarte = ({ ev }) => (
    <div style={karte}>
      <span style={etikett}>{ev.art === "teilnahme" ? "Ich bin dabei" : "Eigenes Event"}</span>
      <div style={{ fontFamily: serif, fontSize: 18.5, color: C.espresso, margin: "4px 0 4px" }}>{ev.titel}</div>
      <div style={{ fontFamily: sans, fontSize: 14.5, color: C.ink }}>📅 {datumText(ev.datum)}{ev.ort ? ` · 📍 ${ev.ort}` : ""}</div>
      {adresse(ev.link) && <a href={adresse(ev.link)} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 8, fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum }}>Zum Event ↗</a>}
    </div>
  );
  const AngebotKarte = ({ a }) => (
    <div style={karte}>
      <span style={etikett}>{ANGEBOT_TYP[a.typ] || "Angebot"}{a.preis ? ` · ${a.preis}` : ""}</span>
      <div style={{ fontFamily: serif, fontSize: 19, color: C.espresso, margin: "4px 0" }}>{a.titel}</div>
      {a.text && <p style={{ fontFamily: sans, fontSize: 15.5, color: C.ink, lineHeight: 1.6, margin: "0 0 8px", whiteSpace: "pre-wrap" }}>{a.text}</p>}
      {adresse(a.link) && <a href={adresse(a.link)} target="_blank" rel="noopener noreferrer" style={{ ...knopf(true), display: "inline-flex", alignItems: "center", textDecoration: "none" }}>Ansehen & buchen ↗</a>}
    </div>
  );
  const zahlen = eigene
    ? [[punkte || 0, "Lichtpunkte"], [fotos.length, "Fotos"], [videos.length, "Videos"], [eigeneEvents.length + teilnahme.length, "Events"]]
    : [[fotos.length, "Fotos"], [videos.length, "Videos"], [angebote.length, "Angebote"], [eigeneEvents.length + teilnahme.length, "Events"]];
  const herkunftText = herkunft?.rolle === "klientin"
    ? (herkunft?.bei ? `Klientin bei ${herkunft.bei}` : "Klientin · über Einladungscode")
    : herkunft?.rolle === "coachin" ? "Coachin · bestätigt per Coach-Code"
    : herkunft?.rolle === "expertin" ? "Expertin · bestätigt per Code"
    : "Mitglied der smile2go Community";

  return (
    <div style={{ paddingBottom: 30 }}>
      {/* Titelbild */}
      <div style={{ position: "relative", height: 200, background: `linear-gradient(160deg, ${C.plum}, ${C.gold})`, overflow: "hidden" }}>
        {s.titelbild_pfad && <img src={profilMedienUrl(s.titelbild_pfad)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(42,23,48,.05), rgba(42,23,48,.4))" }} />
        {eigene && seite && <button onClick={starteBearbeiten} aria-label="Profil bearbeiten" style={{ position: "absolute", top: 14, right: 16, minHeight: 44, padding: "0 16px", borderRadius: 22, border: "none", background: "rgba(255,253,254,.82)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", color: "#8E1A47", cursor: "pointer", fontFamily: sans, fontSize: 14.5, fontWeight: 700 }}>✎ Bearbeiten</button>}
      </div>

      {/* Profilfoto, Name, Herkunft */}
      <div style={{ textAlign: "center", marginTop: -60, position: "relative", padding: "0 20px" }}>
        <div style={{ width: 120, height: 120, margin: "0 auto", borderRadius: "50%", padding: 4, background: `linear-gradient(135deg, ${C.gold}, ${C.rose})`, position: "relative" }}>
          <div style={{ width: "100%", height: "100%", borderRadius: "50%", overflow: "hidden", border: `3px solid ${C.cream}`, background: C.beige, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: serif, fontSize: 44, color: C.plum }}>
            {bild ? <img src={bild} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : (s.anzeigename || "?").charAt(0)}
          </div>
          {rolle.ok && <span title="Bestätigt" aria-label="Bestätigt" style={{ position: "absolute", right: 4, bottom: 6, width: 30, height: 30, borderRadius: "50%", background: C.gold, color: C.aufGold || "#fff", border: `3px solid ${C.cream}`, fontFamily: sans, fontSize: 15, fontWeight: 700, lineHeight: "24px" }}>✓</span>}
        </div>
        <h1 style={{ fontFamily: serif, fontWeight: 400, fontSize: 31, color: C.espresso, margin: "10px 0 2px" }}>{s.anzeigename}</h1>
        <div style={{ fontFamily: sans, fontSize: 14.5, color: C.ink }}>{[s.ort, seitText && `Mitglied seit ${seitText}`].filter(Boolean).join(" · ")}</div>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 7, marginTop: 10, padding: "6px 13px", borderRadius: 16, background: C.goldPale, color: C.plum, fontFamily: sans, fontSize: 14, fontWeight: 700 }}>{rolle.icon} {herkunftText}</div>
        {s.aktuell && <div style={{ margin: "10px auto 0", maxWidth: 340, padding: "7px 14px", borderRadius: 16, border: `1px solid ${C.line}`, background: C.card, fontFamily: sans, fontSize: 14.5, color: C.espresso }}>💬 {s.aktuell}</div>}
      </div>

      {eigene && !seite && (
        <div style={{ ...karte, margin: "16px 20px 0", textAlign: "center", border: `1.5px dashed ${C.gold}` }}>
          <div style={{ fontFamily: serif, fontSize: 20, color: C.espresso, marginBottom: 4 }}>Erstelle dein Profil</div>
          <p style={{ fontFamily: sans, fontSize: 15, color: C.ink, lineHeight: 1.55, margin: "0 0 12px" }}>Profilfoto, ein paar Sätze über dich, Interessen, Fotos und Videos — so lernen dich die anderen Frauen kennen.</p>
          <button onClick={starteBearbeiten} style={knopf(true)}>Profil erstellen</button>
        </div>
      )}

      {/* Zahlen */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", margin: "16px 20px 0", padding: "12px 4px", borderRadius: 18, border: `1px solid ${C.line}`, background: C.card, textAlign: "center" }}>
        {zahlen.map(([z, t]) => (
          <div key={t} style={{ fontFamily: sans, fontSize: 12.5, color: C.ink }}>
            <div style={{ fontFamily: serif, fontSize: 21, color: C.espresso }}>{z}</div>{t}
          </div>
        ))}
      </div>

      {/* Social-Media-Links */}
      {(netze.length > 0 || homepage) && (
        <div className="gem-regal" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "14px 20px 2px" }}>
          {homepage && <a href={homepage} target="_blank" rel="noopener noreferrer" style={chip}>🌐 Homepage ↗</a>}
          {netze.map((n) => <a key={n.k} href={n.url} target="_blank" rel="noopener noreferrer" style={chip}>{n.icon} {n.t} ↗</a>)}
        </div>
      )}

      {/* Reiter unter dem Namen */}
      <div className="gem-regal" role="tablist" style={{ display: "flex", gap: 6, overflowX: "auto", padding: "16px 20px 6px" }}>
        {reiterListe.map(([k, t]) => {
          const an = aktiverReiter === k;
          return <button key={k} role="tab" aria-selected={an} onClick={() => setReiter(k)} style={{ flex: "0 0 auto", minHeight: 44, padding: "0 16px", borderRadius: 22, cursor: "pointer", fontFamily: sans, fontSize: 15, fontWeight: an ? 700 : 500, border: an ? "none" : `1.5px solid ${C.line}`, background: an ? (C.tief || C.plum) : C.card, color: an ? "#fff" : C.espresso }}>{t}</button>;
        })}
      </div>

      <div style={{ padding: "10px 20px 0" }}>
        {meldung && <div style={{ fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum, marginBottom: 10 }}>{meldung}</div>}
        {seite && !seite.sichtbar && eigene && <div style={{ fontFamily: sans, fontSize: 14.5, color: C.ink, background: C.goldPale, borderRadius: 12, padding: "10px 14px", marginBottom: 12 }}>Dein Profil ist gerade nur für dich sichtbar.</div>}

        {aktiverReiter === "mitgliedschaft" && (
          <>
            <div style={{ ...karte, paddingTop: 4, paddingBottom: 4 }}>
              {zeile("Mitgliedschaft", rolle.t)}
              {zeile("Herkunft", herkunft?.rolle === "klientin" ? "Einladungscode deiner Coachin" : rolle.ok ? "Code von smile2go" : "Selbst registriert")}
              {herkunft?.bei && zeile("Meine Coachin", herkunft.bei)}
              {seitText && zeile("Dabei seit", seitText)}
              <div style={{ padding: "11px 0", fontFamily: sans, fontSize: 15.5, display: "flex", justifyContent: "space-between", gap: 12 }}><span style={{ color: C.ink }}>Paket</span><span style={{ color: C.espresso, fontWeight: 600 }}>smile2go Mitgliedschaft</span></div>
            </div>
            <p style={{ fontFamily: sans, fontSize: 14.5, color: C.ink, lineHeight: 1.55, margin: "4px 2px 12px" }}>Gebuchte Pakete und Kurse erscheinen hier, sobald du sie gebucht hast.</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button onClick={() => go?.("pakete")} style={knopf(true)}>Pakete ansehen</button>
              {herkunft?.rolle === "mitglied" && <button onClick={() => go?.("expertinnen")} style={knopf(false)}>Coachin finden</button>}
            </div>
          </>
        )}

        {aktiverReiter === "lichtpunkte" && (
          <div style={{ ...karte, textAlign: "center", padding: "22px 18px" }}>
            <div style={etikett}>✨ Deine Lichtpunkte</div>
            <div style={{ fontFamily: serif, fontSize: 48, color: C.espresso, margin: "6px 0 2px" }}>{punkte || 0}</div>
            <div style={{ fontFamily: sans, fontSize: 15.5, color: C.plum, fontWeight: 700 }}>Stufe {lvl} · {STUFEN[lvl - 1]}</div>
            <div style={{ height: 9, borderRadius: 5, background: C.beige, margin: "14px 0 8px", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${naechste ? Math.min(100, Math.round(((punkte || 0) / naechste) * 100)) : 100}%`, background: `linear-gradient(90deg, ${C.gold}, ${C.rose})` }} />
            </div>
            <div style={{ fontFamily: sans, fontSize: 14, color: C.ink, lineHeight: 1.5 }}>{naechste ? `Noch ${naechste - (punkte || 0)} bis „${STUFEN[lvl]}“ — sammle mit Karte, Journal, Challenges und Ritualen.` : "Höchste Stufe erreicht."}</div>
            {openPunkte && <button onClick={openPunkte} style={{ ...knopf(true), marginTop: 14 }}>Lichtpunkte einlösen</button>}
          </div>
        )}

        {aktiverReiter === "ueber" && (
          <>
            {s.spruch && <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: 21, color: C.plum, lineHeight: 1.45, textAlign: "center", margin: "8px 6px 16px" }}>„{s.spruch}“</p>}
            {s.ueber_mich ? <div style={karte}><p style={{ fontFamily: sans, fontSize: 16.5, color: C.espresso, lineHeight: 1.7, whiteSpace: "pre-wrap", margin: 0 }}>{s.ueber_mich}</p></div> : nichts(eigene ? `Erzähl hier etwas über dich — tippe auf „${seite ? "Bearbeiten" : "Profil erstellen"}“.` : "Hier steht bald mehr.")}
            {interessen.length > 0 && <><div style={h2}>Interessen</div><div>{interessen.map((t) => <span key={t} style={tag}>{t}</span>)}</div></>}
            {angebote.length > 0 && <><div style={h2}>Angebote</div>{angebote.slice(0, 3).map((a, i) => <AngebotKarte key={i} a={a} />)}</>}
          </>
        )}

        {aktiverReiter === "fotos" && (
          fotos.length === 0 ? nichts("Noch keine Fotos.") :
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>{fotos.map((m, i) => <img key={i} src={profilMedienUrl(m.pfad)} alt="" style={{ width: "100%", aspectRatio: "1 / 1", borderRadius: 12, objectFit: "cover" }} />)}</div>
        )}

        {aktiverReiter === "videos" && (
          videos.length === 0 ? nichts("Noch keine Videos.") :
          videos.map((m, i) => <a key={i} href={adresse(m.url)} target="_blank" rel="noopener noreferrer" style={{ ...karte, display: "block", textDecoration: "none", fontFamily: sans, fontSize: 16, fontWeight: 600, color: C.plum }}>▶ {m.titel || "Video ansehen"} ↗</a>)
        )}

        {aktiverReiter === "aktuell" && (
          <>
            {s.aktuell ? <div style={karte}><span style={etikett}>Gerade</span><p style={{ fontFamily: sans, fontSize: 16.5, color: C.espresso, lineHeight: 1.6, margin: "4px 0 0" }}>{s.aktuell}</p></div> : nichts(eigene ? "Was bewegt dich gerade? Trag es in deinem Profil bei „Aktuell“ ein." : "Gerade nichts Neues.")}
            {eigeneEvents.length > 0 && <><div style={h2}>Eigene Events</div>{eigeneEvents.map((ev, i) => <EventKarte key={i} ev={ev} />)}</>}
            {teilnahme.length > 0 && <><div style={h2}>Hier bin ich dabei</div>{teilnahme.map((ev, i) => <EventKarte key={i} ev={ev} />)}</>}
            {angebote.length > 0 && <><div style={h2}>Angebote</div>{angebote.map((a, i) => <AngebotKarte key={i} a={a} />)}</>}
          </>
        )}

        {aktiverReiter === "gruppen" && (
          <>
            <div style={karte}>
              <span style={etikett}>Community</span>
              <div style={{ fontFamily: serif, fontSize: 19, color: C.espresso, margin: "4px 0 4px" }}>smile2go Frauen-Community</div>
              <p style={{ fontFamily: sans, fontSize: 15, color: C.ink, lineHeight: 1.55, margin: "0 0 10px" }}>Austausch, Kreise und Challenges mit allen Frauen.</p>
              <button onClick={() => go?.("gemeinschaft")} style={knopf(false)}>Zur Community</button>
            </div>
            {eigene && herkunft?.bei && (
              <div style={karte}>
                <span style={etikett}>Mein Coaching-Kreis</span>
                <div style={{ fontFamily: serif, fontSize: 19, color: C.espresso, margin: "4px 0 10px" }}>Kreis von {herkunft.bei}</div>
                <button onClick={() => go?.("meinecoachin")} style={knopf(false)}>Zu meiner Coachin</button>
              </div>
            )}
            {eigene && <button onClick={() => go?.("kreis")} style={{ ...knopf(false), width: "100%" }}>Freundinnen-Kreis öffnen</button>}
          </>
        )}

        {aktiverReiter === "forum" && (
          <div style={{ ...karte, textAlign: "center", padding: "22px 18px" }}>
            <div style={{ fontSize: 32, marginBottom: 6 }} aria-hidden="true">💬</div>
            <div style={{ fontFamily: serif, fontSize: 20, color: C.espresso, marginBottom: 6 }}>Forum</div>
            <p style={{ fontFamily: sans, fontSize: 15, color: C.ink, lineHeight: 1.55, margin: "0 0 14px" }}>Das Forum liegt im Community-Bereich auf der Website. Du meldest dich dort mit deinem smile2go-Konto an.</p>
            <a href={FORUM_URL} target="_blank" rel="noopener noreferrer" style={{ ...knopf(true), display: "inline-flex", alignItems: "center", textDecoration: "none" }}>Zum Forum ↗</a>
          </div>
        )}

        {aktiverReiter === "ilho" && (
          <div style={karte}>
            <span style={etikett}>Dein ilho</span>
            <div style={{ fontFamily: serif, fontSize: 19, color: C.espresso, margin: "4px 0 8px" }}>{ilhoProfil?.fertig ? "ilho kennt dich" : "ilho kennenlernen"}</div>
            <div style={{ paddingBottom: 4 }}>
              {zeile("Themen", (ilhoProfil?.themen || []).length ? ilhoProfil.themen.join(", ") : "Noch keine")}
              {zeile("Merken erlaubt", ilhoProfil?.merken === false ? "Nein" : "Ja")}
              {zeile("Gemerkte Sätze", (ilhoProfil?.notizen || []).length)}
            </div>
            <p style={{ fontFamily: sans, fontSize: 14, color: C.ink, lineHeight: 1.5, margin: "10px 0 12px" }}>ilho ist eine KI. Sie ergänzt deine Coachin, ersetzt sie nie. Alles, was ilho sich merkt, kannst du einzeln ansehen und löschen.</p>
            <button onClick={() => go?.("derinilho")} style={knopf(true)}>ilho einstellen</button>
          </div>
        )}

        {!eigene && (
          <div style={{ textAlign: "center", margin: "26px 0 0" }}>
            {grund === null ? (
              <button onClick={() => { setGrund(""); setMeldeHinweis(""); }} style={{ border: "none", background: "none", padding: 0, cursor: "pointer", fontFamily: sans, fontSize: 13.5, fontWeight: 700, color: C.plum }}>Profil melden</button>
            ) : (
              <>
                <input value={grund} onChange={(e) => setGrund(e.target.value)} placeholder="Was stimmt hier nicht? (kurz)" maxLength={300} style={feld} />
                <div style={{ display: "flex", gap: 10 }}>
                  <button onClick={melden} disabled={grund.trim().length < 3} style={{ ...knopf(true), flex: 1, opacity: grund.trim().length < 3 ? .5 : 1 }}>Melden</button>
                  <button onClick={() => setGrund(null)} style={{ ...knopf(false), flex: 1 }}>Abbrechen</button>
                </div>
              </>
            )}
            {meldeHinweis && <div style={{ fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum, marginTop: 10 }}>{meldeHinweis}</div>}
          </div>
        )}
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
                {(m.profilbild_pfad || m.titelbild_pfad) ? <img src={profilMedienUrl(m.profilbild_pfad || m.titelbild_pfad)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : m.anzeigename.charAt(0)}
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

/* Nach der Anmeldung: einmal „Profil erstellen“ anbieten, solange es noch
   kein Profil gibt (Wunsch ilho, 08.12.2026). „Später“ blendet ihn aus. */
const HINWEIS_SCHLUESSEL = "s2g_profil_hinweis";
export function ProfilAnlegenHinweis({ C, onErstellen }) {
  const [zeigen, setZeigen] = useState(false);
  useEffect(() => {
    let aktiv = true;
    try { if (localStorage.getItem(HINWEIS_SCHLUESSEL)) return; } catch { return; }
    const t = setTimeout(async () => {
      const id = await meineUserId();
      if (!id) return;
      const s = await ladeMitgliedSeite(id);
      if (aktiv && s === null) setZeigen(true);
    }, 3500);
    return () => { aktiv = false; clearTimeout(t); };
  }, []);
  if (!zeigen) return null;
  const weg = () => { try { localStorage.setItem(HINWEIS_SCHLUESSEL, "1"); } catch {} setZeigen(false); };
  return (
    <div role="dialog" aria-modal="true" aria-label="Profil erstellen" style={{ position: "fixed", inset: 0, zIndex: 70, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div onClick={weg} style={{ position: "absolute", inset: 0, background: "rgba(30,16,30,.45)" }} />
      <div style={{ position: "relative", width: "100%", maxWidth: 480, background: C.cream, borderRadius: "26px 26px 0 0", padding: "26px 22px calc(env(safe-area-inset-bottom, 0px) + 22px)", textAlign: "center", boxShadow: "0 -20px 50px -20px rgba(40,10,40,.5)", animation: "fadeUp .3s ease" }}>
        <div style={{ width: 84, height: 84, margin: "0 auto 12px", borderRadius: "50%", background: `linear-gradient(135deg, ${C.gold}, ${C.rose})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 38 }} aria-hidden="true">🌸</div>
        <div style={{ fontFamily: serif, fontSize: 25, color: C.espresso, marginBottom: 6 }}>Erstelle dein Profil</div>
        <p style={{ fontFamily: sans, fontSize: 15.5, color: C.ink, lineHeight: 1.55, margin: "0 auto 18px", maxWidth: 340 }}>Profilfoto, ein paar Sätze über dich, deine Interessen, Fotos und Videos. Ob du als Klientin, Coachin oder Expertin dabei bist, zeigt dein Profil von selbst.</p>
        <button onClick={() => { weg(); onErstellen(); }} style={{ width: "100%", minHeight: 50, borderRadius: 25, border: "none", background: C.gold, color: C.aufGold || "#fff", fontFamily: sans, fontSize: 16.5, fontWeight: 700, cursor: "pointer", marginBottom: 8 }}>Profil erstellen</button>
        <button onClick={weg} style={{ width: "100%", minHeight: 46, borderRadius: 23, border: "none", background: "none", color: C.ink, fontFamily: sans, fontSize: 15.5, cursor: "pointer" }}>Später</button>
      </div>
    </div>
  );
}
