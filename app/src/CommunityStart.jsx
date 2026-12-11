import { useEffect, useState } from "react";
import { ladeFeed, schreibeBeitrag, herzSetzen, meldeBeitrag, empfehlungSenden, meineEmpfehlungen, merkeEinladung } from "./supabase";
import { FUF_PLAKATE } from "./media";
import { ZEITWEISE, zeitweiseAn } from "./zeitweise";
import { CHALLENGES } from "./challenges";
import { PROGRAMME } from "./programme";
import { AngebotsBild, Plakette, TageSpur, tageAus } from "./ChallengeBild";

/* Community-Start (Wunsch ilho, 06.12.2026)
   Reihenfolge oben in der Community:
     1 · Kanäle nebeneinander (Foren in der App + externe Kanäle)
     2 · Community-Neuigkeiten
     3 · Von unseren Expertinnen: Kurse, Angebote, Challenges, Programme
     4 · Foren: Austausch, Chat
     5 · Weiterempfehlen — persönlicher Link (07.12.2026, ersetzt „Kennst du eine Coachin?")
   Dazu das Mitglieder-Menü links (Schublade).
   Alle Teile bekommen die Farbpalette C von App.jsx, wie Expertinnen.jsx. */

const sans = "system-ui, sans-serif";
const serif = "Georgia, serif";

/* Foren in der App. Der Kanal steht in community_posts.kanal. */
export const FOREN = [
  // Ein Forum statt mehrerer Kanäle (06.12.2026): Beiträge bleiben lesbar und
  // auffindbar, auch wenn gerade niemand online ist. Kanäle „chat“ und
  // „fahrgemeinschaft“ gibt es weiter in der Datenbank, hier sind sie aus.
  { id: "allgemein", t: "Forum", s: "Fragen stellen, Mut machen, Erfahrungen teilen", icon: "🌸", platzhalter: "Was beschäftigt dich gerade?" },
];

/* Neuigkeiten — neueste zuerst. Neue Meldung einfach oben eintragen. */
export const NEUIGKEITEN = [
  { datum: "2026-12-07", t: "smile2go ist da", s: "Die App und die Community starten. Schön, dass du von Anfang an dabei bist.", ziel: null },
  { datum: "2026-12-01", t: "Der Adventskalender ist offen", s: "Jeden Tag ein Türchen mit einem kleinen Impuls.", ziel: "advent" },
  { datum: "2026-12-01", t: "Neu: Tagesfaden", s: "Ein Gedanke am Tag, der dich durch den Tag trägt.", ziel: "tagesfaden" },
  { datum: "2026-11-28", t: "Wir suchen Expertinnen", s: "Du kennst eine Coachin, die hierher passt? Schreib uns über „Nachricht ans Team“.", ziel: "team" },
].filter((n) => n.ziel !== "tagesfaden" || zeitweiseAn("tagesfaden")); // Tagesfaden zeitweise (zeitweise.js)

const datumKurz = (iso) => new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "short" });

export function Abschnitt({ C, children, rechts, onRechts }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, margin: "0 0 12px" }}>
      <span style={{ fontFamily: serif, fontSize: 21, color: C.espresso, letterSpacing: "-.015em", lineHeight: 1.2 }}>{children}</span>
      {rechts && (
        <button onClick={onRechts} style={{ flexShrink: 0, border: "none", background: "none", padding: "6px 0", cursor: "pointer", fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum }}>{rechts}</button>
      )}
    </div>
  );
}

/* ── Mitglieder-Menü: Schublade von links ── */
export function MenueKnopf({ C, onClick }) {
  return (
    <button onClick={onClick} aria-label="Mein Menü öffnen" style={{
      display: "inline-flex", alignItems: "center", gap: 8, minHeight: 42, padding: "0 14px 0 11px",
      borderRadius: 21, border: `1.5px solid ${C.line}`, background: C.card, cursor: "pointer",
      fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum, whiteSpace: "nowrap", flexShrink: 0,
    }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10" /></svg>
      Mein Menü
    </button>
  );
}

export function MitgliederMenue({ C, offen, zu, go, onForum, onEmpfehlen, onSeite, punkte = 0, name = "" }) {
  useEffect(() => {
    if (!offen) return;
    const taste = (e) => { if (e.key === "Escape") zu(); };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, [offen, zu]);
  if (!offen) return null;

  const gruppen = [
    { g: "Mein Bereich", items: [
      { t: "Meine Seite", icon: "🌸", auf: () => onSeite?.() },
      { t: "Profil & Einstellungen", icon: "👤", auf: () => go("profil") },
      { t: "Meine Coachin", icon: "🤝", auf: () => go("meinecoachin") },
      { t: "Favoriten", icon: "🤍", auf: () => go("favoriten") },
      { t: "Meine Dokumente", icon: "📁", auf: () => go("dokumente") },
    ] },
    { g: "Community", items: [
      // Forum aus der App entfernt (07.12.2026) — es kommt auf die Website.
      { t: "Weiterempfehlen", icon: "🎁", auf: onEmpfehlen },
    ] },
    { g: "Lernen & Wachsen", items: [
      { t: "Kurse", icon: "🎓", auf: () => go("kurse") },
      { t: "Challenges", icon: "🏆", auf: () => go("challenges") },
      { t: "Programme", icon: "🌱", auf: () => go("programme") },
      { t: "Termin buchen", icon: "📅", auf: () => go("buchen") },
    ] },
    { g: "Mehr", items: [
      { t: "smile2go Shop", icon: "🛍️", auf: () => go("shop") },
      { t: "Nachricht ans Team", icon: "✉️", auf: () => go("team") },
    ] },
  ];

  return (
    <div role="dialog" aria-modal="true" aria-label="Mein Menü" style={{ position: "fixed", inset: 0, zIndex: 60 }}>
      <div onClick={zu} style={{ position: "absolute", inset: 0, background: "rgba(30,16,30,.45)", animation: "fadeUp .2s ease" }} />
      <nav style={{
        position: "absolute", top: 0, bottom: 0, left: 0, width: "min(82vw, 320px)", overflowY: "auto",
        background: C.cream, boxShadow: "12px 0 40px -18px rgba(40,10,40,.6)",
        padding: "calc(env(safe-area-inset-top, 0px) + 20px) 18px 28px",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          <span style={{ fontFamily: sans, fontSize: 12.5, fontWeight: 700, letterSpacing: 1.8, textTransform: "uppercase", color: C.gold }}>Mitglied</span>
          <button onClick={zu} aria-label="Menü schließen" style={{ width: 38, height: 38, borderRadius: "50%", border: `1.5px solid ${C.line}`, background: C.card, cursor: "pointer", fontSize: 18, color: C.ink }}>×</button>
        </div>
        <div style={{ fontFamily: serif, fontSize: 24, color: C.espresso, lineHeight: 1.2 }}>{name ? `Hallo ${name}` : "Dein Menü"}</div>
        <div style={{ fontFamily: sans, fontSize: 14.5, color: C.ink, margin: "4px 0 18px" }}>{punkte} Lichtpunkte</div>

        {gruppen.map((gr) => (
          <div key={gr.g} style={{ marginBottom: 16 }}>
            <div style={{ fontFamily: sans, fontSize: 12.5, fontWeight: 700, letterSpacing: 1.4, textTransform: "uppercase", color: C.ink, margin: "0 0 6px 4px" }}>{gr.g}</div>
            {gr.items.map((it) => (
              <button key={it.t} onClick={() => { zu(); it.auf(); }} style={{
                display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 48, padding: "0 10px",
                border: "none", borderRadius: 13, background: "none", cursor: "pointer", textAlign: "left",
                fontFamily: sans, fontSize: 16.5, color: C.espresso,
              }}>
                <span style={{ width: 34, height: 34, borderRadius: 11, background: C.goldPale, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 17, flexShrink: 0 }}>{it.icon}</span>
                {it.t}
              </button>
            ))}
          </div>
        ))}
      </nav>
    </div>
  );
}

/* ── 1 · Unsere Kanäle (07.12.2026): nur WhatsApp, YouTube, Instagram mit Zeichen.
   Das Forum steht nicht mehr hier, es hat unten seinen eigenen Abschnitt. ── */
const KANAL_ZEICHEN = {
  whatsapp: { farbe: "#25D366", pfad: "M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.5-.3z" },
  youtube: { farbe: "#FF0000", pfad: "M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z" },
  instagram: { farbe: "linear-gradient(45deg, #F9CE34, #EE2A7B 55%, #6228D7)", pfad: "M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM12 3.6c2.7 0 3 0 4.1.1 2.7.1 4 1.4 4.1 4.1.1 1.1.1 1.4.1 4.1s0 3-.1 4.1c-.1 2.7-1.4 4-4.1 4.1-1.1.1-1.4.1-4.1.1s-3 0-4.1-.1c-2.7-.1-4-1.4-4.1-4.1C3.7 15 3.6 14.7 3.6 12s0-3 .1-4.1c.1-2.7 1.4-4 4.1-4.1C9 3.7 9.3 3.6 12 3.6zM12 2C9.3 2 8.9 2 7.9 2.1 4.2 2.2 2.2 4.2 2.1 7.9 2 8.9 2 9.3 2 12s0 3.1.1 4.1c.1 3.6 2.1 5.6 5.8 5.8 1 .1 1.4.1 4.1.1s3.1 0 4.1-.1c3.6-.1 5.6-2.1 5.8-5.8.1-1 .1-1.4.1-4.1s0-3.1-.1-4.1c-.1-3.6-2.1-5.6-5.8-5.8C15.1 2 14.7 2 12 2z" },
};

export function KanalZeichen({ art, groesse = 46 }) {
  const z = KANAL_ZEICHEN[art];
  if (!z) return null;
  return (
    <span aria-hidden="true" style={{ width: groesse, height: groesse, borderRadius: "50%", background: z.farbe, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg width={groesse * 0.52} height={groesse * 0.52} viewBox="0 0 24 24" fill="#fff"><path d={z.pfad} /></svg>
    </span>
  );
}

export function KanaeleLeiste({ C, kanaele = [] }) {
  const [hinweis, setHinweis] = useState("");
  const kachel = {
    flex: 1, minWidth: 0, minHeight: 48, display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, padding: "8px 6px",
    borderRadius: 14, border: `1px solid ${C.line}`, background: C.card, textDecoration: "none", cursor: "pointer",
    fontFamily: sans, fontSize: 13.5, fontWeight: 600, color: C.espresso,
  };
  return (
    <div style={{ marginBottom: 20 }}>
      <Abschnitt C={C}>Unsere Kanäle</Abschnitt>
      <div data-farbe-ok style={{ display: "flex", gap: 8 }}>
        {kanaele.map((k) => k.url ? (
          <a key={k.art} href={k.url} target="_blank" rel="noopener noreferrer" style={kachel}>
            <KanalZeichen art={k.art} groesse={26} />{k.t}
          </a>
        ) : (
          <button key={k.art} onClick={() => { setHinweis(`${k.t}: Der Link folgt in Kürze.`); setTimeout(() => setHinweis(""), 3000); }} style={{ ...kachel, opacity: .8 }}>
            <KanalZeichen art={k.art} groesse={26} />{k.t}
          </button>
        ))}
      </div>
      {hinweis && <div style={{ fontFamily: sans, fontSize: 14.5, color: C.plum, marginTop: 8 }}>{hinweis}</div>}
    </div>
  );
}

/* ── 2 · Neuigkeiten ──
   11.12.2026 (Wunsch ilho): Karten nebeneinander, die von links nach rechts laufen
   (Regal = LaufRegal aus App.jsx; ohne Regal seitlich wischbar). */
export function Neuigkeiten({ C, go, Regal = null }) {
  const karten = (kopie) => NEUIGKEITEN.map((n) => {
    const Tag = n.ziel ? "button" : "div";
    return (
      <Tag key={n.t + (kopie ? "k" : "")} onClick={n.ziel ? () => go(n.ziel) : undefined} aria-hidden={kopie || undefined} tabIndex={kopie && n.ziel ? -1 : undefined} style={{
        flex: "0 0 auto", width: 244, minHeight: 132, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 4, textAlign: "left",
        padding: "14px 16px", borderRadius: 18, border: `1px solid ${C.line}`, background: C.card,
        cursor: n.ziel ? "pointer" : "default", scrollSnapAlign: "start",
      }}>
        <span style={{ fontFamily: sans, fontSize: 12.5, fontWeight: 700, color: C.gold }}>{datumKurz(n.datum)}</span>
        <span style={{ fontFamily: sans, fontSize: 16, fontWeight: 600, color: C.espresso, lineHeight: 1.3 }}>{n.t}{n.ziel ? " ›" : ""}</span>
        <span style={{ fontFamily: sans, fontSize: 14.5, color: C.ink, lineHeight: 1.5 }}>{n.s}</span>
      </Tag>
    );
  });
  return (
    <div style={{ marginBottom: 14 }}>
      <Abschnitt C={C}>Community-Neuigkeiten</Abschnitt>
      {Regal
        ? <Regal laeuft={NEUIGKEITEN.length >= 3} zurueck tempo={0.3}>{karten}</Regal>
        : <div className="gem-regal" style={{ display: "flex", gap: 12, overflowX: "auto", margin: "0 -20px 14px", padding: "2px 20px 6px", WebkitOverflowScrolling: "touch" }}>{karten(false)}</div>}
    </div>
  );
}

/* ── 3 · Challenges ──
   11.12.2026 (Wunsch ilho): das Bild „Gemeinsam sind wir magisch“ und der Abschnitt
   „Kurse von Coachinnen & Expertinnen“ sind raus (Kurse stehen unter „Coachinnen &
   Expertinnen entdecken“). Die Überschrift „Challenges“ ist groß, und alle Challenges
   und Programme stehen untereinander — keine versteckt sich hinter dem Wischen. */
export function ExpertinnenAngebote({ C, go, stand = {} }) {
  // 11.12.2026 (Wunsch ilho): visueller — jede Karte beginnt mit einem Bild, darunter
  // Dauer, Lichtpunkte und die Tage als Punkte. `stand` = { [id]: geschaffte Tage }.
  const heute = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })();
  const karte = { display: "block", width: "100%", boxSizing: "border-box", padding: 0, borderRadius: 20, border: `1px solid ${C.line}`, background: C.card, textAlign: "left", cursor: "pointer", overflow: "hidden", boxShadow: "0 16px 30px -22px rgba(120,60,110,.55)" };
  const innen = { display: "block", padding: "14px 16px 16px" };
  const text = { display: "block", fontFamily: sans, fontSize: 15.5, color: C.ink, lineHeight: 1.5 };
  const reihe = { display: "flex", flexWrap: "wrap", gap: 8, margin: "12px 0 0" };
  const spurZeile = { display: "flex", alignItems: "center", gap: 10, marginTop: 14 };
  const spurText = { fontFamily: sans, fontSize: 13, fontWeight: 600, color: C.plum, whiteSpace: "nowrap" };
  const standText = (fertig, n) => (fertig >= n && n ? "Geschafft" : fertig ? `Tag ${fertig} von ${n}` : "Noch nicht begonnen");

  return (
    <div style={{ marginBottom: 28 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, margin: "0 0 12px" }}>
        <span style={{ fontFamily: serif, fontSize: 28, color: C.espresso, letterSpacing: "-.02em", lineHeight: 1.15 }}>Challenges</span>
        <button onClick={() => go("challenges")} style={{ flexShrink: 0, border: "none", background: "none", padding: "6px 0", minHeight: 44, cursor: "pointer", fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum }}>Alle ›</button>
      </div>
      <div style={{ display: "grid", gap: 16 }}>
        {CHALLENGES.map((ch) => {
          const n = tageAus(ch.dauer), fertig = stand[ch.id] || 0;
          const kommt = ch.start && ch.start > heute;
          const beendet = ch.ende && ch.ende < heute;
          const wann = kommt ? `Startet in ${restText(new Date(`${ch.start}T00:00:00`).getTime() - Date.now())}` : beendet ? "Beendet" : "Läuft gerade";
          return (
            <button key={ch.id} onClick={() => go("challenges")} style={karte}>
              <AngebotsBild bild={ch.bild} ikon={ch.ikon || "pokal"} etikett="Challenge" stand={wann} titel={ch.titel} />
              <span style={innen}>
                <span style={text}>{ch.beschreibung}</span>
                <span style={reihe}>
                  <Plakette C={C} ikon="uhr">{ch.dauer}</Plakette>
                  <Plakette C={C} ikon="funke">{(ch.punkte || "").split("·").pop().trim()}</Plakette>
                  <Plakette C={C} ikon="person">{ch.von}</Plakette>
                </span>
                {n > 0 && (
                  <span style={spurZeile}>
                    <TageSpur C={C} anzahl={n} erledigt={fertig} />
                    <span style={spurText}>{standText(fertig, n)}</span>
                  </span>
                )}
              </span>
            </button>
          );
        })}
        {PROGRAMME.map((p) => {
          const n = p.tage?.length || 0, fertig = stand[p.id] || 0;
          return (
            <button key={p.id} onClick={() => go("programme")} style={karte}>
              <AngebotsBild bild={p.bild} ikon={p.ikon || "blatt"} etikett="Programm" stand={n ? `${n} Tage · ein Schritt am Tag` : ""} titel={p.t} />
              <span style={innen}>
                <span style={text}>{p.s}</span>
                {n > 0 && (
                  <span style={spurZeile}>
                    <TageSpur C={C} anzahl={n} erledigt={fertig} />
                    <span style={spurText}>{standText(fertig, n)}</span>
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ── 4 · Foren ── */
export function ForenKarten({ C, onForum }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <Abschnitt C={C}>Forum</Abschnitt>
      <div style={{ display: "grid", gap: 10 }}>
        {FOREN.map((f) => (
          <button key={f.id} onClick={() => onForum(f.id)} style={{
            display: "flex", alignItems: "center", gap: 13, width: "100%", padding: "14px 16px", minHeight: 64,
            borderRadius: 17, border: `1px solid ${C.line}`, background: C.card, cursor: "pointer", textAlign: "left",
          }}>
            <span style={{ width: 44, height: 44, borderRadius: 13, background: C.goldPale, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 21, flexShrink: 0 }}>{f.icon}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontFamily: sans, fontSize: 17, fontWeight: 700, color: C.espresso }}>{f.t}</span>
              <span style={{ display: "block", fontFamily: sans, fontSize: 14.5, color: C.ink, marginTop: 2, lineHeight: 1.4 }}>{f.s}</span>
            </span>
            <span style={{ color: C.plum, fontSize: 20 }}>›</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const zeitVor = (iso) => {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 2) return "gerade eben";
  if (min < 60) return `vor ${min} Min`;
  if (min < 1440) return `vor ${Math.round(min / 60)} Std`;
  return new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "short" });
};

/* Ein Forum: Beiträge lesen und schreiben, im gewählten Kanal. */
/* Themen-Foren (11.12.2026): jedes Thema der Community hat sein eigenes Forum.
   Der Kanal heißt „thema-<id>“ (siehe Migration 20261211_forum_themen.sql). */
export const themaKanal = (id) => `thema-${id}`;

export function Forum({ C, kanal, wechseln, alias = "", anon = false, addPunkte, onMitglied, themen = [] }) {
  const thema = themen.find((t) => themaKanal(t.id) === kanal);
  const f = thema
    ? { id: kanal, t: thema.t, s: "Hier tauschst du dich mit Frauen aus, die das kennen", icon: thema.icon, platzhalter: "Was möchtest du dazu teilen?" }
    : FOREN.find((x) => x.id === kanal) || FOREN[0];
  const reiter = themen.length
    ? [{ id: FOREN[0].id, t: "Offener Austausch" }, ...themen.map((t) => ({ id: themaKanal(t.id), t: t.t }))]
    : FOREN.length > 1 ? FOREN.map((x) => ({ id: x.id, t: `${x.icon} ${x.t}` })) : [];
  const [posts, setPosts] = useState(null);
  const [neu, setNeu] = useState("");
  const [hinweis, setHinweis] = useState("");
  const [geherzt, setGeherzt] = useState({});
  const [meldeId, setMeldeId] = useState(null);
  const [grund, setGrund] = useState("");
  const name = anon ? "Anonym" : (alias?.trim() || "Anonym");

  useEffect(() => {
    let aktiv = true;
    setPosts(null);
    ladeFeed(80, f.id).then((d) => { if (aktiv) setPosts(d || []); });
    return () => { aktiv = false; };
  }, [f.id]);

  const kurz = (t) => { setHinweis(t); setTimeout(() => setHinweis(""), 3500); };

  const teilen = async () => {
    const text = neu.trim();
    if (!text) return;
    setNeu("");
    const post = await schreibeBeitrag(text, name, f.id);
    if (!post) { setNeu(text); kurz("Das hat nicht geklappt. Bist du angemeldet?"); return; }
    setPosts((ps) => [post, ...(ps || [])]);
    addPunkte?.(5, `Beitrag im Forum ${f.t}`);
  };

  const herz = async (id) => {
    if (geherzt[id]) return;
    setGeherzt((g) => ({ ...g, [id]: true }));
    setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, herzen: (p.herzen || 0) + 1 } : p)));
    await herzSetzen(id);
  };

  const melden = async () => {
    if (grund.trim().length < 3) return;
    const ok = await meldeBeitrag(meldeId, grund.trim());
    setMeldeId(null); setGrund("");
    kurz(ok ? "Danke — wir schauen uns den Beitrag an." : "Melden hat nicht geklappt.");
  };

  return (
    <div style={{ padding: "6px 20px 28px" }}>
      {/* Themen nebeneinander — Wechsel ohne Zurück */}
      {reiter.length > 0 && <div className="gem-regal" style={{ display: "flex", gap: 8, overflowX: "auto", margin: "0 -20px 18px", padding: "2px 20px 6px", WebkitOverflowScrolling: "touch" }}>
        {reiter.map((x) => {
          const an = x.id === f.id;
          return (
            <button key={x.id} onClick={() => wechseln(x.id)} aria-pressed={an} style={{
              flex: "0 0 auto", minHeight: 48, padding: "0 16px", borderRadius: 24, cursor: "pointer", whiteSpace: "nowrap",
              fontFamily: sans, fontSize: 15, fontWeight: an ? 700 : 500,
              border: an ? "none" : `1.5px solid ${C.line}`, background: an ? C.plum : C.card, color: an ? "#fff" : C.espresso,
            }}>{x.t}</button>
          );
        })}
      </div>}

      <div style={{ fontFamily: serif, fontSize: 26, color: C.espresso, lineHeight: 1.2 }}>{f.t}</div>
      <p style={{ fontFamily: sans, fontSize: 15.5, color: C.ink, lineHeight: 1.55, margin: "4px 0 16px" }}>
        {f.s}. Du schreibst als <strong>{name}</strong>.
      </p>

      {f.id === "fahrgemeinschaft" && (
        <div style={{ fontFamily: sans, fontSize: 14.5, color: C.ink, lineHeight: 1.55, background: C.goldPale, borderRadius: 13, padding: "11px 14px", marginBottom: 14 }}>
          Nenne Datum, Start, Ziel und freie Plätze. Telefonnummer oder Adresse bitte erst im privaten Gespräch teilen.
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        <textarea value={neu} onChange={(e) => setNeu(e.target.value)} rows={2} placeholder={f.platzhalter} style={{
          flex: 1, padding: "12px 14px", fontSize: 17, fontFamily: sans, border: `1.5px solid ${C.line}`,
          borderRadius: 13, background: C.card, color: C.espresso, outline: "none", resize: "vertical", minHeight: 50,
        }} />
        <button onClick={teilen} disabled={!neu.trim()} style={{
          alignSelf: "flex-end", minHeight: 48, padding: "0 18px", borderRadius: 24, border: "none",
          cursor: neu.trim() ? "pointer" : "default", opacity: neu.trim() ? 1 : .5,
          background: C.gold, color: C.aufGold || "#fff", fontFamily: sans, fontSize: 16, fontWeight: 700,
        }}>Senden</button>
      </div>

      {hinweis && <div style={{ fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum, background: C.roseSoft, borderRadius: 12, padding: "10px 14px", marginBottom: 12 }}>{hinweis}</div>}

      {posts === null && <p style={{ fontFamily: sans, fontSize: 16, color: C.ink }}>Lade Beiträge …</p>}
      {posts?.length === 0 && (
        <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 17, padding: 18, fontFamily: serif, fontStyle: "italic", fontSize: 17.5, color: C.ink, lineHeight: 1.6 }}>
          Hier ist es noch still. Magst du den ersten Beitrag schreiben?
        </div>
      )}
      {(posts || []).map((p) => (
        <div key={p.id} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 17, padding: "14px 16px", marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 7 }}>
            <span style={{ width: 32, height: 32, borderRadius: "50%", background: C.beige, display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: sans, fontWeight: 700, color: C.plum, flexShrink: 0 }}>{(p.alias || "A").charAt(0)}</span>
            {/* Anonyme Beiträge führen nie zu einer Seite. */}
            {p.alias && p.alias !== "Anonym" && p.user_id && onMitglied
              ? <button onClick={() => onMitglied(p.user_id)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer", fontFamily: sans, fontSize: 15.5, fontWeight: 700, color: C.plum }}>{p.alias}</button>
              : <span style={{ fontFamily: sans, fontSize: 15.5, fontWeight: 700, color: C.espresso }}>{p.alias}</span>}
            <span style={{ fontFamily: sans, fontSize: 13, color: C.ink, marginLeft: "auto" }}>{zeitVor(p.created_at)}</span>
          </div>
          <p style={{ fontFamily: serif, fontSize: 17, color: C.espresso, lineHeight: 1.6, margin: "0 0 8px", whiteSpace: "pre-wrap" }}>{p.text}</p>
          <div style={{ display: "flex", gap: 16 }}>
            <button onClick={() => herz(p.id)} style={{ background: "none", border: "none", padding: 0, minHeight: 34, cursor: "pointer", fontFamily: sans, fontSize: 15, fontWeight: 700, color: geherzt[p.id] ? C.plum : C.ink }}>{geherzt[p.id] ? "❤️" : "🤍"} {p.herzen || 0}</button>
            <button onClick={() => { setMeldeId(p.id); setGrund(""); }} style={{ background: "none", border: "none", padding: 0, minHeight: 34, cursor: "pointer", fontFamily: sans, fontSize: 14, color: C.ink, opacity: .7 }}>melden</button>
          </div>
          {meldeId === p.id && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
              <input value={grund} onChange={(e) => setGrund(e.target.value)} placeholder="Was stimmt mit diesem Beitrag nicht? (kurz)" maxLength={300} style={{ flex: "1 1 200px", minWidth: 0, padding: "10px 12px", fontSize: 16, fontFamily: sans, border: `1.5px solid ${C.line}`, borderRadius: 13, background: C.card, color: C.espresso, outline: "none" }} />
              <button onClick={melden} disabled={grund.trim().length < 3} style={{ minHeight: 40, padding: "0 15px", borderRadius: 20, border: "none", cursor: "pointer", background: C.gold, color: C.aufGold || "#fff", fontFamily: sans, fontSize: 15, fontWeight: 700, opacity: grund.trim().length < 3 ? .5 : 1 }}>Melden</button>
              <button onClick={() => setMeldeId(null)} style={{ minHeight: 40, padding: "0 15px", borderRadius: 20, border: `1.5px solid ${C.line}`, cursor: "pointer", background: C.card, color: C.plum, fontFamily: sans, fontSize: 15, fontWeight: 600 }}>Abbrechen</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ── 5 · Kennst du eine Coachin? — Empfehlung (seit 07.12.2026 nicht angezeigt).
   11.12.2026 (Wunsch ilho): ohne 10-€-Dankeschön — kein Geldversprechen in der App. ── */
const STATUS_TEXT = {
  empfohlen: "Empfohlen — wir melden uns bei ihr",
  mitglied: "Mitglied mit Paket — die 3 Monate laufen",
  faellig: "3 Monate geschafft — danke für deine Empfehlung!",
  ausgezahlt: "Danke für deine Empfehlung!",
  abgelehnt: "Diesmal kein Abschluss",
};

export function Empfehlung({ C, id = "empfehlen" }) {
  const [offen, setOffen] = useState(false);
  const [form, setForm] = useState({ coachin_name: "", kontakt: "", thema: "" });
  const [meine, setMeine] = useState([]);
  const [meldung, setMeldung] = useState("");
  const [sendet, setSendet] = useState(false);
  const [erlaubt, setErlaubt] = useState(false);

  useEffect(() => { meineEmpfehlungen().then(setMeine); }, []);

  const senden = async () => {
    if (form.coachin_name.trim().length < 2) { setMeldung("Bitte gib ihren Namen ein."); return; }
    setSendet(true);
    const r = await empfehlungSenden(form);
    setSendet(false);
    if (!r) { setMeldung("Das hat nicht geklappt. Bist du angemeldet?"); return; }
    setMeine((m) => [r, ...m]);
    setForm({ coachin_name: "", kontakt: "", thema: "" });
    setErlaubt(false);
    setOffen(false);
    setMeldung("Danke! Wir melden uns bei ihr und halten dich hier auf dem Laufenden.");
  };

  const feld = { width: "100%", boxSizing: "border-box", padding: "12px 14px", fontSize: 16.5, fontFamily: sans, border: `1.5px solid ${C.line}`, borderRadius: 13, background: C.card, color: C.espresso, outline: "none", marginBottom: 10 };

  return (
    <div id={id} style={{ marginBottom: 28, padding: "18px 18px 16px", borderRadius: 20, border: `1px solid ${C.line}`, background: `linear-gradient(135deg, ${C.card}, ${C.goldPale})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <span style={{ fontSize: 24 }} aria-hidden="true">🎁</span>
        <span style={{ fontFamily: serif, fontSize: 21, color: C.espresso, lineHeight: 1.2 }}>Kennst du eine Coachin?</span>
      </div>
      <p style={{ fontFamily: sans, fontSize: 16, color: C.ink, lineHeight: 1.6, margin: "0 0 12px" }}>
        Empfiehl sie weiter — wir melden uns bei ihr und erzählen ihr von smile2go.
      </p>

      {!offen ? (
        <button onClick={() => { setOffen(true); setMeldung(""); }} style={{ width: "100%", minHeight: 48, borderRadius: 24, border: "none", cursor: "pointer", background: C.gold, color: C.aufGold || "#fff", fontFamily: sans, fontSize: 16.5, fontWeight: 700 }}>
          Coachin weiterempfehlen
        </button>
      ) : (
        <div>
          <input value={form.coachin_name} onChange={(e) => setForm({ ...form, coachin_name: e.target.value })} placeholder="Ihr Name *" style={feld} maxLength={120} />
          <input value={form.kontakt} onChange={(e) => setForm({ ...form, kontakt: e.target.value })} placeholder="E-Mail, Instagram oder Website" style={feld} maxLength={200} />
          <input value={form.thema} onChange={(e) => setForm({ ...form, thema: e.target.value })} placeholder="Ihr Thema, z. B. Yoga, Trauer, Business" style={feld} maxLength={120} />
          <label style={{ display: "flex", alignItems: "flex-start", gap: 10, margin: "2px 0 10px", fontFamily: sans, fontSize: 15, color: C.espresso, lineHeight: 1.5 }}>
            <input type="checkbox" checked={erlaubt} onChange={(e) => setErlaubt(e.target.checked)} style={{ width: 20, height: 20, flexShrink: 0, marginTop: 2, accentColor: C.gold }} />
            Sie hat mir erlaubt, ihre Kontaktdaten weiterzugeben, und möchte von smile2go kontaktiert werden.
          </label>
          <p style={{ fontFamily: sans, fontSize: 13.5, color: C.ink, lineHeight: 1.5, margin: "0 0 12px" }}>
            Wir schreiben ihr genau einmal und nennen dich als Empfehlende. Meldet sie sich nicht, löschen wir ihre Kontaktdaten nach 30 Tagen.
          </p>
          <div style={{ display: "flex", gap: 9 }}>
            <button onClick={senden} disabled={sendet || !erlaubt} style={{ flex: 1, minHeight: 48, borderRadius: 24, border: "none", cursor: "pointer", background: C.gold, color: C.aufGold || "#fff", fontFamily: sans, fontSize: 16, fontWeight: 700, opacity: sendet || !erlaubt ? .6 : 1 }}>{sendet ? "Sende …" : "Empfehlen"}</button>
            <button onClick={() => setOffen(false)} style={{ flex: 1, minHeight: 48, borderRadius: 24, border: `1.5px solid ${C.line}`, cursor: "pointer", background: C.card, color: C.plum, fontFamily: sans, fontSize: 16, fontWeight: 600 }}>Abbrechen</button>
          </div>
        </div>
      )}

      {meldung && <div style={{ fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum, marginTop: 12 }}>{meldung}</div>}

      {meine.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div style={{ fontFamily: sans, fontSize: 12.5, fontWeight: 700, letterSpacing: 1.3, textTransform: "uppercase", color: C.ink, marginBottom: 6 }}>Deine Empfehlungen</div>
          {meine.map((m) => (
            <div key={m.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "9px 0", borderTop: `1px solid ${C.line}`, fontFamily: sans, fontSize: 15 }}>
              <span style={{ color: C.espresso, fontWeight: 600 }}>{m.coachin_name}</span>
              <span style={{ color: C.ink, textAlign: "right" }}>{STATUS_TEXT[m.status] || m.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


/* ── 5 · Weiterempfehlen (Wunsch ilho, 07.12.2026) ──
   Persönlicher Link zum Teilen, nach dem Vorbild „Freundin einladen“ in Claude.
   Regel (09.12.2026): Die neue Frau bekommt 20 Lichtpunkte, sobald sie sich über
   den Link anmeldet; die Empfehlende 50, sobald die neue Frau freigeschaltet ist
   (höchstens 10 Empfehlungen). Gutschrift in IlhoApp, Zählung serverseitig
   (Migration 20261209_empfehlung_belohnung.sql). ?von= merkt main.jsx. */
export const EMPFEHL_BONUS = { du: 50, sie: 20 };

const empfehlCode = () => {
  try {
    let c = localStorage.getItem("s2g_empfehlcode");
    if (!c) {
      c = Math.random().toString(36).slice(2, 8).toUpperCase();
      localStorage.setItem("s2g_empfehlcode", c);
    }
    return c;
  } catch { return "S2G"; }
};

export function Weiterempfehlen({ C, id = "empfehlen" }) {
  const [code] = useState(empfehlCode);
  const [meldung, setMeldung] = useState("");
  const link = `${window.location.origin}/?von=${code}`;
  const text = `Ich nutze smile2go – für meine Tageskarte, mein Journal und eine Community von Frauen, die einander stärken. Magst du mitmachen? ${link}`;
  const bild = FUF_PLAKATE.find((p) => p.key === "miteinander-wachsen")?.bild;

  const kurz = (t) => { setMeldung(t); setTimeout(() => setMeldung(""), 3500); };
  const kopieren = async () => {
    try { await navigator.clipboard.writeText(link); kurz("✓ Link kopiert"); merkeEinladung(code, "kopiert"); }
    catch { kurz("Kopieren ging nicht – halte den Link gedrückt."); }
  };
  const teilen = async () => {
    if (!navigator.share) { kopieren(); return; }
    try { await navigator.share({ title: "smile2go", text }); merkeEinladung(code, "share"); }
    catch { /* Abbruch durch die Nutzerin ist kein Fehler */ }
  };

  const schritt = (nr, t) => (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 11, padding: "7px 0" }}>
      <span style={{ width: 26, height: 26, borderRadius: "50%", background: C.goldPale, color: C.plum, display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: sans, fontSize: 14, fontWeight: 700, flexShrink: 0 }}>{nr}</span>
      <span style={{ fontFamily: sans, fontSize: 15.5, color: C.espresso, lineHeight: 1.5, paddingTop: 2 }}>{t}</span>
    </div>
  );

  return (
    <div id={id} style={{ marginBottom: 28, borderRadius: 20, border: `1px solid ${C.line}`, background: C.card, overflow: "hidden", boxShadow: "0 14px 30px -22px rgba(120,60,110,.55)" }}>
      {bild && <img src={bild} alt="Miteinander wachsen – Frauen unterstützen Frauen" style={{ display: "block", width: "100%", aspectRatio: "4 / 5", objectFit: "cover" }} />}
      <div style={{ padding: "18px 18px 16px" }}>
        <div style={{ fontFamily: serif, fontSize: 23, color: C.espresso, lineHeight: 1.2, marginBottom: 6 }}>Weiterempfehlen</div>
        <p style={{ fontFamily: sans, fontSize: 16, color: C.ink, lineHeight: 1.6, margin: "0 0 14px" }}>
          Kennst du eine Frau, der smile2go guttun würde? Schick ihr deinen persönlichen Link.
        </p>

        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 6px 6px 14px", borderRadius: 14, border: `1.5px solid ${C.line}`, background: C.cream, marginBottom: 10 }}>
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: sans, fontSize: 15, color: C.espresso }}>{link.replace(/^https?:\/\//, "")}</span>
          <button onClick={kopieren} style={{ flexShrink: 0, minHeight: 38, padding: "0 14px", borderRadius: 19, border: `1.5px solid ${C.line}`, background: C.card, cursor: "pointer", fontFamily: sans, fontSize: 14.5, fontWeight: 700, color: C.plum }}>Kopieren</button>
        </div>
        <button onClick={teilen} style={{ width: "100%", minHeight: 48, borderRadius: 24, border: "none", cursor: "pointer", background: C.gold, color: C.aufGold || "#fff", fontFamily: sans, fontSize: 16.5, fontWeight: 700 }}>
          ↗ Link teilen
        </button>
        {meldung && <div style={{ fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.plum, marginTop: 10 }}>{meldung}</div>}

        <div style={{ marginTop: 16, padding: "12px 14px 8px", borderRadius: 15, background: C.goldPale }}>
          <div style={{ fontFamily: sans, fontSize: 12.5, fontWeight: 700, letterSpacing: 1.3, textTransform: "uppercase", color: C.plum, marginBottom: 2 }}>So funktioniert's</div>
          {schritt(1, "Du teilst deinen Link – per WhatsApp, Nachricht oder E-Mail.")}
          {schritt(2, `Sie meldet sich über deinen Link an und bekommt ${EMPFEHL_BONUS.sie} Lichtpunkte zur Begrüßung.`)}
          {schritt(3, `Sobald sie freigeschaltet ist, bekommst du ${EMPFEHL_BONUS.du} Lichtpunkte – für bis zu 10 Freundinnen.`)}
        </div>
      </div>
    </div>
  );
}


/* ── Gemeinsam erleben (Wunsch ilho, 09.12.2026) ──
   Gemeinsame Flamme, Challenges und zeitweise Bereiche (Tagesfaden,
   Freundinnen-Kreis). Vor ihrem Datum verschlossen mit Countdown,
   danach offen. Me-Time gehört nicht hierher (Wunsch ilho, 09.12.2026):
   sie ist Zeit nur für dich und öffnet sich ab ihrem Datum in Entdecken. Daten stehen in zeitweise.js (ab) und challenges.js (start). */
const GEMEINSAM = [
  { art: "challenge", id: "dankbarkeit21", icon: "🏆" },
  { art: "zeitweise", k: "flamme", icon: "🕯️" },
  { art: "zeitweise", k: "tagesfaden", icon: "🧵" },
  { art: "zeitweise", k: "kreis", icon: "🤍" },
];

const restText = (ms) => {
  const min = Math.max(0, Math.floor(ms / 60000));
  const t = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
  if (t >= 2) return `${t} Tagen`;
  if (t === 1) return `1 Tag ${h} Std`;
  if (h >= 1) return `${h} Std ${m} Min`;
  return `${m} Min`;
};

/* Einträge mit Countdown — auch für das Regal „Demnächst“ in der Community. */
export function gemeinsamEintraege(jetzt = Date.now()) {
  return GEMEINSAM.map((g) => {
    if (g.art === "challenge") {
      const c = CHALLENGES.find((x) => x.id === g.id);
      if (!c) return null;
      return { key: c.id, icon: g.icon, t: c.titel, s: c.dauer ? `Challenge · ${c.dauer}` : "Challenge", ab: c.start, ziel: "challenges" };
    }
    const z = ZEITWEISE.find((x) => x.k === g.k);
    if (!z) return null;
    return { key: z.k, icon: g.icon, t: z.t, s: z.s, ab: z.ab, an: zeitweiseAn(z.k), ziel: z.tab };
  }).filter(Boolean).map((e) => {
    const start = e.ab ? new Date(`${e.ab}T00:00:00`).getTime() : 0;
    const offen = e.an || !e.ab || start <= jetzt;
    return { ...e, offen, rest: offen ? 0 : start - jetzt };
  }).sort((a, b) => (a.offen === b.offen ? a.rest - b.rest : a.offen ? -1 : 1));
}
export { restText };

export function GemeinsamErleben({ C, go }) {
  const [jetzt, setJetzt] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setJetzt(Date.now()), 60000); return () => clearInterval(t); }, []);
  const eintraege = gemeinsamEintraege(jetzt);

  const datum = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("de-DE", { day: "numeric", month: "long" });

  return (
    <div style={{ marginBottom: 26 }}>
      <Abschnitt C={C}>Gemeinsam erleben</Abschnitt>
      <div className="gem-regal" style={{ display: "flex", gap: 12, overflowX: "auto", margin: "0 -20px", padding: "2px 20px 6px", WebkitOverflowScrolling: "touch" }}>
        {eintraege.map((e) => (
          <button key={e.key} onClick={e.offen ? () => go(e.ziel) : undefined}
            aria-label={e.offen ? e.t : `${e.t}, öffnet am ${datum(e.ab)}`} style={{
              flex: "0 0 auto", width: 176, minHeight: 168, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6,
              padding: "14px 14px 13px", borderRadius: 18, textAlign: "left", cursor: e.offen ? "pointer" : "default",
              border: `1px solid ${C.line}`, background: e.offen ? C.card : C.beige,
              boxShadow: e.offen ? "0 12px 24px -20px rgba(120,60,110,.5)" : "none",
            }}>
            <span style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center" }}>
              <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 13, background: C.goldPale, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 20, opacity: e.offen ? 1 : .6 }}>{e.icon}</span>
              {!e.offen && <span aria-hidden="true" style={{ fontSize: 16 }}>🔒</span>}
            </span>
            <span style={{ fontFamily: serif, fontSize: 18, color: C.espresso, lineHeight: 1.25 }}>{e.t}</span>
            <span style={{ fontFamily: sans, fontSize: 14, color: C.ink, lineHeight: 1.4 }}>{e.s}</span>
            <span style={{ marginTop: "auto", fontFamily: sans, fontSize: 13.5, fontWeight: 700, color: C.plum }}>
              {e.offen ? "Jetzt offen ›" : `Öffnet in ${restText(e.rest)}`}
            </span>
            {!e.offen && <span style={{ fontFamily: sans, fontSize: 12.5, color: C.ink }}>am {datum(e.ab)}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/* „Deine Schatzkiste" — Text im weißen Kasten (Wunsch ilho, 11.12.2026).
   Zuerst nur Überschrift und erster Satz; „Weiterlesen" klappt den Rest auf. */
export function SchatzkisteText({ C }) {
  const [offen, setOffen] = useState(false);
  const sans = "system-ui, sans-serif";
  const absatz = { fontFamily: sans, fontSize: 14.5, color: C.ink, lineHeight: 1.45, margin: 0 };
  return (
    <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 15, padding: "12px 15px 0", marginBottom: 16 }}>
      <div style={{ fontFamily: "Georgia, serif", fontSize: 17, color: C.espresso, lineHeight: 1.25, marginBottom: 4 }}>Ein Geschenk für dich 🎁</div>
      <p style={absatz}>Jede Woche überraschen dich unsere Coachinnen und Expertinnen mit neuen Geschenken.</p>
      {offen && (
        <>
          <p style={{ ...absatz, marginTop: 10 }}>Ob Meditation, Workbook, Video oder ein Einblick in einen Online-Kurs – lass dich überraschen, entdecke Neues und lerne wundervolle Frauen kennen.</p>
          <p style={{ ...absatz, marginTop: 10, color: C.espresso, fontWeight: 600 }}>Denn gemeinsam wachsen macht einfach mehr Freude! ❤️</p>
        </>
      )}
      <button type="button" onClick={() => setOffen((v) => !v)} aria-expanded={offen}
        style={{ display: "block", minHeight: 44, border: "none", background: "none", padding: 0, cursor: "pointer", fontFamily: sans, fontSize: 14, fontWeight: 600, color: C.plum }}>
        {offen ? "Weniger anzeigen" : "Weiterlesen ›"}
      </button>
    </div>
  );
}
