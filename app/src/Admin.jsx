import { useState, useEffect, Fragment } from "react";
import { createPortal } from "react-dom";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import {
  supabase, istAdmin, ladeKiQualitaet, ladeFairnessChecks, starteFairnessCheck,
  ladeIlhoMessung, ladeIlhoMessungDetails, starteIlhoMessung,
  adminKennzahlen, adminWachstum, adminMitglieder, adminSessions, adminMeldungen, adminMeldungErledigen, adminSystem, cloudErreichbar,
  adminCoachCodes, adminCoachCodeErzeugen, adminCoachCodeUmschalten,
  adminTeamPostfach, adminTeamVerlauf, adminTeamSenden, adminTeamRundnachricht,
  adminMitgliedDetail, adminMitgliedFreischalten, adminMitgliedNotiz, adminCoachRolle, adminMitgliedSperren, adminWartendeAnzahl, adminKonto, adminBestaetigungErneut, adminCoachCodeSenden,
  adminMitgliedAktivitaet, adminDateiLink, adminIlho,
  adminDokumente, adminDokumenteNeu, adminDokumentAnlegen, adminDokumentLoeschen, adminDokumentStatus, dokumentOeffnenLink,
  adminDokumentAnMitglied, adminDokumentExtern, adminIlhoDokument, DOKUMENT_KATEGORIEN,
  adminRadioListe, adminRadioHinzufuegen, adminRadioLoeschen, adminRadioAendern, adminRadioReihenfolge,
  adminEmpfehlungen, adminEmpfehlungSetzen,
  adminFingerabdruecke, fingerabdruckEintragen, fingerabdruckSuchen, fingerabdruckAendern,
  expertinProfile, expertinProfilSpeichern, expertinKontoSuchen,
  ilhoWissenListe, ilhoWissenAnlegen, ilhoWissenSperren,
} from "./supabase";
import { sha256, artAusMime, otsVersiegeln, otsDatei, herunterladen, urheberKarteDrucken } from "./fingerabdruck";
import { S2G_RADIO, MANTRA_MUSIK } from "./media";
import { brauchtZweitenFaktor, zweiFaktorStatus, passwortZuruecksetzen, neuesPasswortSetzen } from "./supabase";
import { ZweiFaktorAbfrage, ZweiFaktorEinstellung } from "./ZweiFaktor";
import { ILHO_SYSTEM } from "./ilho";
import { testfaelleFuerMessung } from "./ilhoMessung";
import { alsCsv } from "./export";

/* ─────────────────────────────────────────────
   smile2go — ADMIN DASHBOARD · echte Daten aus Supabase
   Zugang: nur Konten in der Tabelle `admins` (Prüfung in jeder DB-Funktion).
   Datenschutz: keine Nachrichten-, Journal- oder Anfragetexte — nur Zähler.
   Ausnahme: Team-Nachrichten — was eine Frau bewusst ans Team schreibt.
   ───────────────────────────────────────────── */

// Dieselbe Perlmutt-Welt wie in der Mitglieder-App; die Namen beschreiben
// die Rolle, nicht den Farbton.
const C = {
  cream: "#FBF6FA", card: "#FFFDFE", beige: "#F5EBF3", line: "#EFDFEC",
  gold: "#8E4C85", goldPale: "#F9EAF4", espresso: "#2E2430", ink: "#7A6B7A",
  sage: "#6FA89C", rose: "#E8A8D4", roseSoft: "#FCF1F8", plum: "#6E3568", rot: "#B0492F",
};

const Kpi = ({ t, v, s, accent }) => (
  <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 16, padding: "16px 18px", flex: 1, minWidth: 150 }}>
    <div style={{ fontFamily: "system-ui, sans-serif", fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: C.gold, fontWeight: 700 }}>{t}</div>
    <div style={{ fontFamily: "Georgia, serif", fontSize: 30, color: accent || C.espresso, margin: "6px 0 2px" }}>{v}</div>
    <div style={{ fontFamily: "system-ui, sans-serif", fontSize: 11.5, color: C.ink }}>{s}</div>
  </div>
);

const Eyebrow = ({ children, color = C.gold }) => (
  <div style={{ fontFamily: "system-ui, sans-serif", fontSize: 11, letterSpacing: 2.5, textTransform: "uppercase", color, fontWeight: 700, marginBottom: 8 }}>{children}</div>
);

const Card = ({ children, style }) => (
  <div className="s2g-card" style={{ background: `linear-gradient(165deg, #FFFFFF 0%, ${C.card} 55%, #FFFCF7 100%)`, border: `1px solid ${C.line}`, borderRadius: 20, padding: 18, boxShadow: "0 16px 34px -22px rgba(110,80,45,.38), 0 2px 6px -2px rgba(110,80,45,.08)", ...style }}>{children}</div>
);

const Badge = ({ children, tone }) => {
  const map = { ok: ["#EAF6EC", C.sage], warn: ["#FBF0DC", "#9A6A1F"], rot: ["#F9E8E2", C.rot], gold: [C.goldPale, "#8A6420"], rose: [C.roseSoft, C.plum] };
  const [bg, fg] = map[tone] || map.gold;
  return <span style={{ fontFamily: "system-ui, sans-serif", fontSize: 11, fontWeight: 700, background: bg, color: fg, borderRadius: 20, padding: "3px 10px", whiteSpace: "nowrap" }}>{children}</span>;
};

const sys = { fontFamily: "system-ui, sans-serif" };
const zahl = (n) => Number(n || 0).toLocaleString("de-DE");
const datum = (iso) => (iso ? new Date(iso).toLocaleDateString("de-DE") : "–");
const datumZeit = (iso) => new Date(iso).toLocaleString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const Hinweis = ({ children }) => <p style={{ ...sys, fontSize: 11.5, color: C.ink, marginTop: 12, opacity: 0.85, lineHeight: 1.5 }}>{children}</p>;
const Leer = ({ children }) => <p style={{ ...sys, fontSize: 14.5, color: C.ink, margin: "6px 0" }}>{children}</p>;

export default function AdminDashboard() {
  const [admin, setAdmin] = useState(null);
  const [session, setSession] = useState(undefined);  // undefined = lädt
  const [mfaFaktor, setMfaFaktor] = useState(null);
  const [tab, setTab] = useState("uebersicht");
  const [k, setK] = useState(null);
  const [wachstum, setWachstum] = useState([]);
  const [teamZiel, setTeamZiel] = useState(null);   // { user_id, email } aus „Mitglieder“
  const [teamOffen, setTeamOffen] = useState(0);
  const [zweiFaktorAktiv, setZweiFaktorAktiv] = useState(true);
  const [wartend, setWartend] = useState(0);
  const [dokNeu, setDokNeu] = useState(0);   // neue Unterlagen von Mitgliedern
  // Link aus der „Passwort vergessen“-Mail: erst neues Passwort, dann Dashboard
  const [pwNeu, setPwNeu] = useState(() => new URLSearchParams(window.location.search).get("pw") === "neu");

  // Die Dock-App (s2g.admin) hat ihren eigenen Speicher — darum meldet sich
  // ilho hier direkt an, statt erst über die Mitglieder-App zu gehen.
  useEffect(() => {
    if (!supabase) { setSession(null); setAdmin(false); return; }
    supabase.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data: sub } = supabase.auth.onAuthStateChange((e, s) => { if (e === "PASSWORD_RECOVERY") setPwNeu(true); setSession(s || null); });
    return () => sub?.subscription?.unsubscribe();
  }, []);

  const laden = () => ladenInnen().catch((e) => { console.warn("Admin laden:", e?.message || e); setAdmin(false); });
  const ladenInnen = async () => {
    const faktor = await brauchtZweitenFaktor().catch(() => null);
    if (faktor) { setMfaFaktor(faktor); return; }
    const ok = await istAdmin();
    setAdmin(ok);
    if (!ok) return;
    zweiFaktorStatus().then((z) => setZweiFaktorAktiv(!!z.aktiv)).catch(() => {});
    adminWartendeAnzahl().then(setWartend);
    adminDokumenteNeu().then(setDokNeu).catch(() => {});
    const [kz, w] = await Promise.all([adminKennzahlen(), adminWachstum()]);
    adminTeamPostfach().then((p) => setTeamOffen((p || []).reduce((n, x) => n + Number(x.ungelesen || 0), 0)));
    setK(kz); setWachstum(w.map((z) => ({ m: new Date(z.monat).toLocaleDateString("de-DE", { month: "short" }), neu: Number(z.neu) })));
  };

  // Schlüssel: „lädt“ / „aus“ / User-ID — sonst bemerkt der Effekt den
  // Wechsel von „lädt“ zu „abgemeldet“ nicht und die Seite bleibt leer.
  const sitzungsSchluessel = session === undefined ? "laedt" : session?.user?.id || "aus";
  useEffect(() => {
    if (session === undefined) return;
    if (!session) { setAdmin(false); return; }
    setAdmin(null); laden();
  }, [sitzungsSchluessel]);

  // Nachrichten-Zähler im Hintergrund aktuell halten
  useEffect(() => {
    if (!admin) return;
    const t = setInterval(() => adminTeamPostfach().then((p) => setTeamOffen((p || []).reduce((n, x) => n + Number(x.ungelesen || 0), 0))).catch(() => {}), 60000);
    return () => clearInterval(t);
  }, [admin]);

  // Fenstertitel + Zahl am Dock-Icon: ungelesene Team-Nachrichten + offene Meldungen
  const offenGesamt = teamOffen + Number(k?.meldungen_offen || 0) + wartend + dokNeu;
  useEffect(() => {
    document.title = offenGesamt ? `(${offenGesamt}) s2g.admin` : "s2g.admin";
    try {
      if (offenGesamt && navigator.setAppBadge) navigator.setAppBadge(offenGesamt).catch(() => {});
      else if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
    } catch { /* Badge ist Kür, kein Muss */ }
  }, [offenGesamt]);

  // Nach Einrichtung im System-Tab den Hinweis beim Tabwechsel neu prüfen
  useEffect(() => { if (admin) zweiFaktorStatus().then((z) => setZweiFaktorAktiv(!!z.aktiv)).catch(() => {}); }, [tab]);

  const abmelden = () => supabase.auth.signOut().then(() => { setAdmin(false); setK(null); });

  if (session === undefined) return <div style={{ minHeight: "100vh", background: C.cream }} />;
  if (supabase && !session) return <AdminAnmeldung />;
  if (pwNeu) return <NeuesPasswort onFertig={() => { setPwNeu(false); try { window.history.replaceState({}, "", "/admin"); } catch {} }} />;
  if (mfaFaktor)
    return (
      <Mitte><Card style={{ maxWidth: 400, width: "100%" }}>
        <ZweiFaktorAbfrage C={C} faktorId={mfaFaktor} onOk={() => { setMfaFaktor(null); laden(); }} onAbbruch={abmelden} />
      </Card></Mitte>
    );
  if (admin === null) return <div style={{ minHeight: "100vh", background: C.cream }} />;
  if (!admin)
    return (
      <Mitte>
        <Card style={{ maxWidth: 440 }}>
          <Eyebrow>Admin · kein Zugriff</Eyebrow>
          <p style={{ ...sys, fontSize: 15.5, color: C.espresso, lineHeight: 1.6, margin: 0 }}>
            {supabase
              ? <>Dieses Konto ({session?.user?.email}) ist nicht als Admin eingetragen. Melde dich mit deinem Admin-Konto an.</>
              : <>Keine Cloud konfiguriert — das Dashboard zeigt nur echte Daten.</>}
          </p>
          {supabase && <button onClick={abmelden} style={{ ...sys, marginTop: 14, fontSize: 14.5, fontWeight: 700, color: C.plum, background: "none", border: "none", padding: 0, cursor: "pointer" }}>Mit anderem Konto anmelden</button>}
        </Card>
      </Mitte>
    );

  const TABS = [
    ["uebersicht", "📊 Übersicht"], ["mitglieder", `👥 Mitglieder${wartend ? ` (${wartend} warten)` : ""}`],
    ["nachrichten", `💬 Nachrichten${teamOffen ? ` (${teamOffen})` : ""}`], ["office", `🗂️ Office${dokNeu ? ` (${dokNeu} neu)` : ""}`], ["coachcodes", "🔑 Coach-Codes"], ["empfehlungen", "🤝 Empfehlungen"], ["sessions", "📅 Sessions"], ["radio", "📻 Radio"], ["urheberschaft", "🔏 Urheberschaft"],
    ["moderation", `🛡️ Moderation${k?.meldungen_offen ? ` (${k.meldungen_offen})` : ""}`],
    ["fairness", "⚖️ KI & Fairness"], ["system", "🛠️ System"],
  ];

  return (
    <div style={{ minHeight: "100vh", background: C.cream, fontSize: 16.5 }}>
      <div style={{ background: C.espresso, padding: "14px 20px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ fontFamily: "Georgia, serif", fontSize: 20, color: C.cream }}>
          smile<span style={{ color: C.rose, fontStyle: "italic" }}>2</span>go <span style={{ fontSize: 13, color: "#D4B87A", letterSpacing: 2, textTransform: "uppercase", marginLeft: 6 }}>Admin</span>
        </div>
        <div style={{ flex: 1 }} />
        <span style={{ ...sys, fontSize: 12.5, color: "#BFAFC0" }}>{session?.user?.email}</span>
        <a href="/" target="_blank" rel="noreferrer" style={{ ...sys, fontSize: 13, color: "#D4B87A", textDecoration: "none" }}>Mitglieder-App ↗</a>
        <button onClick={abmelden} style={{ ...sys, fontSize: 13, color: "#D4B87A", background: "none", border: "1px solid #5A4A5C", borderRadius: 14, padding: "4px 10px", cursor: "pointer" }}>Abmelden</button>
      </div>

      <div style={{ display: "flex", gap: 7, padding: "14px 20px 0", flexWrap: "wrap", maxWidth: 1100, margin: "0 auto" }}>
        {TABS.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} style={{
            ...sys, fontSize: 13.5, fontWeight: 700, padding: "9px 14px", borderRadius: 20, cursor: "pointer", minHeight: 38,
            border: `1.5px solid ${tab === key ? C.gold : C.line}`, background: tab === key ? C.goldPale : C.card, color: tab === key ? C.espresso : C.ink,
          }}>{label}</button>
        ))}
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "18px 20px 60px" }}>
        {!zweiFaktorAktiv && tab !== "system" && (
          <div style={{ ...sys, background: "#FFF4E5", border: "1.5px solid #F0C987", borderRadius: 14, padding: "12px 16px", marginBottom: 16, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ fontSize: 14.5, color: C.espresso, flex: 1, minWidth: 220 }}>🔐 Dein Admin-Konto sieht alle Plattformdaten, ist aber nur per Passwort geschützt. Richte die Zwei-Faktor-Anmeldung ein.</span>
            <button onClick={() => setTab("system")} style={{ ...sys, fontSize: 13.5, fontWeight: 700, padding: "8px 14px", borderRadius: 18, border: "none", background: C.plum, color: "#fff", cursor: "pointer" }}>Jetzt einrichten</button>
          </div>
        )}
        {tab === "uebersicht" && wartend > 0 && (
          <div style={{ ...sys, background: C.goldPale, border: `1.5px solid ${C.gold}`, borderRadius: 14, padding: "12px 16px", marginBottom: 16, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ fontSize: 14.5, color: C.espresso, flex: 1 }}>⏳ {wartend} {wartend === 1 ? "neue Frau wartet" : "neue Frauen warten"} auf Freischaltung.</span>
            <button onClick={() => setTab("mitglieder")} style={{ ...sys, fontSize: 13.5, fontWeight: 700, padding: "8px 14px", borderRadius: 18, border: "none", background: C.plum, color: "#fff", cursor: "pointer" }}>Ansehen</button>
          </div>
        )}
        {tab === "uebersicht" && <Uebersicht k={k} wachstum={wachstum} />}
        {tab === "mitglieder" && <Mitglieder startFilter={wartend ? "Warten" : "Alle"} onGeaendert={() => adminWartendeAnzahl().then(setWartend)} onNachricht={(m) => { setTeamZiel({ user_id: m.id, email: m.email }); setTab("nachrichten"); }} />}
        {tab === "nachrichten" && <TeamNachrichten ziel={teamZiel} setZiel={setTeamZiel} setOffen={setTeamOffen} />}
        {tab === "office" && <Office onNeu={setDokNeu} />}
        {tab === "coachcodes" && <CoachCodes />}
        {tab === "empfehlungen" && <Empfehlungen />}
        {tab === "sessions" && <Sessions />}
        {tab === "radio" && <Radio />}
        {tab === "urheberschaft" && <Urheberschaft />}
        {tab === "moderation" && <Moderation />}
        {tab === "fairness" && <><KiFairness /><IlhoMessung /></>}
        {tab === "system" && <SystemTab k={k} />}
      </div>
    </div>
  );
}

const Mitte = ({ children }) => (
  <div style={{ minHeight: "100vh", background: C.cream, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>{children}</div>
);

function AdminAnmeldung() {
  const [mail, setMail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const feld = { ...sys, width: "100%", boxSizing: "border-box", fontSize: 16, padding: "11px 12px", borderRadius: 10, border: `1.5px solid ${C.line}`, background: "#fff", color: C.espresso, marginBottom: 12 };

  const [info, setInfo] = useState("");
  const vergessen = async () => {
    setErr(""); setInfo("");
    if (!mail.trim()) { setErr("Bitte zuerst deine E-Mail eintragen."); return; }
    try { await passwortZuruecksetzen(mail); setInfo("Wir haben dir einen Link zum Zurücksetzen geschickt. Öffne ihn auf diesem Mac."); }
    catch { setErr("Senden gerade nicht möglich — bitte später erneut."); }
  };

  const anmelden = async () => {
    if (busy) return;
    setErr(""); setInfo(""); setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: mail.trim(), password: pw });
    setBusy(false);
    if (error) setErr("Anmeldung fehlgeschlagen — E-Mail oder Passwort stimmt nicht.");
  };

  return (
    <Mitte>
      <div style={{ width: "100%", maxWidth: 380 }}>
        <div style={{ textAlign: "center", marginBottom: 22 }}>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 34, color: C.espresso }}>
            s<span style={{ color: C.gold, fontStyle: "italic" }}>2</span>g<span style={{ color: C.ink }}>.admin</span>
          </div>
          <div style={{ ...sys, fontSize: 14, color: C.ink, marginTop: 4 }}>Plattform-Zentrale</div>
        </div>
        <Card>
          <input style={feld} type="email" autoComplete="username" placeholder="E-Mail" value={mail} onChange={(e) => setMail(e.target.value)} />
          <input style={feld} type="password" autoComplete="current-password" placeholder="Passwort" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === "Enter" && anmelden()} />
          {err && <div style={{ ...sys, fontSize: 14, color: C.rot, marginBottom: 10 }}>{err}</div>}
          {info && <div style={{ ...sys, fontSize: 14, color: C.sage, marginBottom: 10 }}>{info}</div>}
          <button onClick={anmelden} disabled={busy} style={{ ...sys, width: "100%", fontSize: 15.5, fontWeight: 700, padding: "12px", borderRadius: 22, border: "none", background: C.plum, color: "#fff", cursor: "pointer" }}>
            {busy ? "Einen Moment …" : "Anmelden"}
          </button>
          <button onClick={vergessen} style={{ ...sys, display: "block", margin: "12px auto 0", fontSize: 13.5, color: C.plum, background: "none", border: "none", cursor: "pointer" }}>Passwort vergessen?</button>
          <Hinweis>Dasselbe Konto wie in der App. Zugang nur für Konten in der Admin-Liste.</Hinweis>
        </Card>
      </div>
    </Mitte>
  );
}

function NeuesPasswort({ onFertig }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const feld = { ...sys, width: "100%", boxSizing: "border-box", fontSize: 16, padding: "11px 12px", borderRadius: 10, border: `1.5px solid ${C.line}`, background: "#fff", color: C.espresso, marginBottom: 12 };
  const speichern = async () => {
    setErr("");
    if (pw.length < 10) { setErr("Bitte mindestens 10 Zeichen — dieses Konto sieht alle Plattformdaten."); return; }
    if (pw !== pw2) { setErr("Die beiden Passwörter sind nicht gleich."); return; }
    setBusy(true);
    try { await neuesPasswortSetzen(pw); onFertig(); }
    catch (e) { setErr("Speichern fehlgeschlagen: " + e.message); }
    setBusy(false);
  };
  return (
    <Mitte>
      <Card style={{ maxWidth: 380, width: "100%" }}>
        <Eyebrow>s2g.admin · neues Passwort</Eyebrow>
        <input style={feld} type="password" autoComplete="new-password" placeholder="Neues Passwort" value={pw} onChange={(e) => setPw(e.target.value)} />
        <input style={feld} type="password" autoComplete="new-password" placeholder="Wiederholen" value={pw2} onChange={(e) => setPw2(e.target.value)} onKeyDown={(e) => e.key === "Enter" && speichern()} />
        {err && <div style={{ ...sys, fontSize: 14, color: C.rot, marginBottom: 10 }}>{err}</div>}
        <button onClick={speichern} disabled={busy} style={{ ...sys, width: "100%", fontSize: 15.5, fontWeight: 700, padding: "12px", borderRadius: 22, border: "none", background: C.plum, color: "#fff", cursor: "pointer" }}>
          {busy ? "Einen Moment …" : "Passwort speichern"}
        </button>
      </Card>
    </Mitte>
  );
}

function Uebersicht({ k, wachstum }) {
  if (!k) return <Card>Lade Kennzahlen …</Card>;
  return (
    <>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
        <Kpi t="Mitglieder" v={zahl(k.mitglieder)} s={`+${zahl(k.neu_30)} in 30 Tagen`} />
        <Kpi t="Aktiv heute" v={zahl(k.aktiv_1)} s={`${zahl(k.aktiv_7)} in 7 Tagen`} />
        <Kpi t="Coachinnen" v={zahl(k.coaches)} s={`${zahl(k.bindungen_aktiv)} aktive Begleitungen`} />
        <Kpi t="Sessions (7 Tage)" v={zahl(k.sessions_7)} s={`${zahl(k.sessions_storniert_30)} abgesagt in 30 T.`} />
      </div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
        <Kpi t="Ungelesen bei Coachinnen" v={zahl(k.nachrichten_offen)} s={`${zahl(k.anfragen_offen)} offene Anfragen`} accent={k.nachrichten_offen ? C.plum : undefined} />
        <Kpi t="ilho-Nachrichten heute" v={zahl(k.ki_heute)} s={`${zahl(k.ki_30)} in 30 Tagen`} />
        <Kpi t="Lichtpunkte gesamt" v={zahl(k.punkte_summe)} s={`Ø ${zahl(k.punkte_schnitt)} pro Nutzerin`} />
        <Kpi t="Interessentinnen" v={zahl(k.interessentinnen_30)} s="neu in 30 Tagen" />
      </div>
      <Card>
        <Eyebrow>Neue Mitglieder pro Monat</Eyebrow>
        {wachstum.length === 0 ? <Leer>Noch keine Daten.</Leer> : (
          <div style={{ width: "100%", height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={wachstum} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid stroke={C.line} vertical={false} />
                <XAxis dataKey="m" tick={{ fontSize: 11, fill: C.ink }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: C.ink }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [v, "Neue Mitglieder"]} cursor={{ fill: C.beige }} />
                <Bar dataKey="neu" fill={C.rose} radius={[4, 4, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        <Hinweis>Umsatz und Abos erscheinen hier, sobald Zahlungen (z. B. Stripe) angebunden sind — bis dahin zeigt das Dashboard bewusst keine geschätzten Beträge.</Hinweis>
      </Card>
    </>
  );
}

function Mitglieder({ onNachricht, startFilter = "Alle", onGeaendert }) {
  const [suche, setSuche] = useState("");
  const [liste, setListe] = useState(null);
  const [filter, setFilter] = useState(startFilter);
  const [offen, setOffen] = useState(null);   // Profil, das gerade offen ist
  const [neu, setNeu] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => adminMitglieder(suche.trim(), 200).then(setListe), 250);
    return () => clearTimeout(t);
  }, [suche, neu]);
  // Ältere Datenbank ohne Statusspalten: dann gibt es auch kein „Warten“
  const mitStatus = (liste || []).some((m) => m.freigeschaltet !== undefined);

  const gefiltert = (liste || []).filter((m) =>
    filter === "Alle" || (filter === "Coachinnen" && m.ist_coach) || (filter === "Mit Coachin" && m.hat_coach) ||
    (filter === "Inaktiv 30 T." && (!m.letzter_login || Date.now() - new Date(m.letzter_login) > 30 * 864e5)) ||
    (filter === "Warten" && mitStatus && !m.freigeschaltet && !m.gesperrt) || (filter === "Gesperrt" && m.gesperrt));

  const csv = () => alsCsv(`mitglieder-${new Date().toISOString().slice(0, 10)}.csv`, [
    ["Name", "E-Mail", "Mitglied seit", "Letzter Login", "Coachin", "Hat Coachin", "Lichtpunkte", "Status"],
    ...gefiltert.map((m) => [m.name || "", m.email, datum(m.seit), datum(m.letzter_login), m.ist_coach ? "ja" : "", m.hat_coach ? "ja" : "", m.punkte ?? "",
      m.gesperrt ? "gesperrt" : m.freigeschaltet === false ? "wartet" : "freigeschaltet"]),
  ]);

  return (
    <Card>
      <div style={{ display: "flex", gap: 9, marginBottom: 14, flexWrap: "wrap" }}>
        <input value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Suche nach Name oder E-Mail …"
          style={{ flex: 1, minWidth: 180, padding: "11px 14px", fontSize: 15.5, ...sys, border: `1.5px solid ${C.line}`, borderRadius: 12, background: C.cream, color: C.espresso, outline: "none" }} />
        {["Alle", ...(mitStatus ? ["Warten", "Gesperrt"] : []), "Coachinnen", "Mit Coachin", "Inaktiv 30 T."].map((p) => (
          <button key={p} onClick={() => setFilter(p)} style={{ ...sys, fontSize: 13, fontWeight: 700, padding: "9px 13px", borderRadius: 18, cursor: "pointer", border: `1.5px solid ${filter === p ? C.gold : C.line}`, background: filter === p ? C.goldPale : C.card, color: C.espresso }}>{p}</button>
        ))}
        <button onClick={csv} style={{ ...sys, fontSize: 13, fontWeight: 700, padding: "9px 13px", borderRadius: 18, cursor: "pointer", border: "none", background: C.espresso, color: C.cream }}>CSV</button>
      </div>
      {liste === null ? <Leer>Lade …</Leer> : gefiltert.length === 0 ? <Leer>Keine Treffer.</Leer> : gefiltert.map((m) => (
        <div key={m.id} onClick={() => setOffen(m.id)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setOffen(m.id)}
          title="Profil öffnen" style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 4px", borderBottom: `1px solid ${C.line}`, flexWrap: "wrap", cursor: "pointer", opacity: m.gesperrt ? 0.6 : 1 }}>
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: `linear-gradient(135deg, ${C.gold}, ${C.rose})`, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", ...sys, fontWeight: 700, fontSize: 15.5, flexShrink: 0 }}>{(m.name || m.email || "?").charAt(0).toUpperCase()}</div>
          <div style={{ flex: 1, minWidth: 160 }}>
            <div style={{ ...sys, fontWeight: 700, fontSize: 15, color: C.espresso, wordBreak: "break-all" }}>{m.name || m.email}</div>
            <div style={{ ...sys, fontSize: 11.5, color: C.ink }}>{m.name ? `${m.email} · ` : ""}seit {datum(m.seit)} · letzter Login {datum(m.letzter_login)}</div>
          </div>
          {m.gesperrt && <Badge tone="rot">gesperrt</Badge>}
          {mitStatus && !m.gesperrt && m.freigeschaltet === false && <Badge tone="warn">wartet</Badge>}
          {m.ist_coach && <Badge tone="rose">Coachin</Badge>}
          {m.hat_coach && <Badge tone="ok">begleitet</Badge>}
          <span style={{ ...sys, fontSize: 13, color: C.ink, minWidth: 64, textAlign: "right" }}>✨ {m.punkte == null ? "–" : zahl(m.punkte)}</span>
          <button onClick={(e) => { e.stopPropagation(); onNachricht(m); }} title="Nachricht schreiben" style={{ ...sys, fontSize: 12.5, fontWeight: 700, padding: "7px 11px", borderRadius: 14, cursor: "pointer", border: `1.5px solid ${C.line}`, background: C.card, color: C.plum }}>💬 Nachricht</button>
        </div>
      ))}
      <Hinweis>Auf einen Namen tippen öffnet das Profil — dort freischalten, sperren, Passwort-Link, Coach-Code, Zwei-Faktor und Löschen. Angezeigt werden bis zu 200 Konten.</Hinweis>
      {offen && <MitgliedProfil userId={offen} onZu={() => setOffen(null)} onNachricht={(m) => { setOffen(null); onNachricht(m); }}
        onGeaendert={() => { setNeu((n) => n + 1); onGeaendert && onGeaendert(); }} />}
    </Card>
  );
}

const AKTION_LABEL = {
  freigeschaltet: "Freigeschaltet", freischaltung_zurueck: "Freischaltung zurückgenommen", gesperrt: "Gesperrt", entsperrt: "Sperre aufgehoben",
  notiz: "Notiz geändert", coach_rolle_an: "Coach-Rolle vergeben", coach_rolle_aus: "Coach-Rolle entzogen",
  zwei_faktor_reset: "Zwei-Faktor zurückgesetzt", geloescht: "Konto gelöscht", datei_angesehen: "Datei angesehen",
};

function MitgliedProfil({ userId, onZu, onNachricht, onGeaendert }) {
  const [p, setP] = useState(undefined);   // undefined = lädt, null = Fehler
  const [notiz, setNotiz] = useState("");
  const [grund, setGrund] = useState("");
  const [busy, setBusy] = useState("");
  const [info, setInfo] = useState("");
  const [fehler, setFehler] = useState("");
  const [loeschText, setLoeschText] = useState("");
  const [loeschOffen, setLoeschOffen] = useState(false);
  const [akt, setAkt] = useState(undefined);      // Aktivität: undefined = lädt, null = nicht verfügbar
  const [ilho, setIlho] = useState(null);         // { antwort, aktionen, entwurf }
  const [ilhoFrage, setIlhoFrage] = useState("");
  const [ilhoLaedt, setIlhoLaedt] = useState(false);
  const [entwurf, setEntwurf] = useState("");

  const laden = () => Promise.all([
    adminMitgliedDetail(userId)
      .then((d) => { setP(d || null); setNotiz(d?.admin_notiz || ""); })
      .catch((e) => { setP(null); setFehler(String(e.message || e)); }),
    adminMitgliedAktivitaet(userId).then((a) => setAkt(a || null)).catch(() => setAkt(null)),
  ]);

  const ilhoFragen = async () => {
    if (!p) return;
    setIlhoLaedt(true); setFehler("");
    try {
      // Nur Metadaten an die KI — keine Notiz-Inhalte anderer, keine privaten Texte
      const { protokoll, admin_notiz, ...konto } = p;
      const r = await adminIlho({ konto, aktivitaet: akt ? { ...akt, community: (akt.community || []).length } : null,
        letzte_admin_aktionen: (protokoll || []).slice(0, 5).map((e) => e.aktion) }, ilhoFrage.trim());
      setIlho(r); setEntwurf(r.entwurf || "");
    } catch (e) { setFehler(String(e.message || e)); }
    setIlhoLaedt(false);
  };

  // Ausführen einer von ilho vorgeschlagenen Aktion — immer mit Rückfrage
  const ilhoAusfuehren = (id) => {
    const map = {
      freischalten: ["Freischalten?", () => adminMitgliedFreischalten(p.id, true), "Freigeschaltet."],
      passwort_link: [`Passwort-Link an ${p.email} senden?`, () => passwortZuruecksetzen(p.email, "/"), "Passwort-Link gesendet."],
      bestaetigung: [`Bestätigungsmail an ${p.email} senden?`, () => adminBestaetigungErneut(p.email), "Bestätigungsmail gesendet."],
      zwei_faktor_reset: ["Zwei-Faktor zurücksetzen?", () => adminKonto(p.id, "zwei_faktor_reset"), "Zwei-Faktor zurückgesetzt."],
      coach_code: [`Coach-Code an ${p.email} schicken?`, () => adminCoachCodeSenden(p.id, p.email), "Coach-Code geschickt."],
      sperren: [`${p.name || p.email} sperren?`, () => adminMitgliedSperren(p.id, true, "Vorschlag ilho"), "Gesperrt."],
    };
    if (id === "nachricht") { if (entwurf.trim()) return; onNachricht({ id: p.id, email: p.email }); return; }
    const m = map[id]; if (!m) return;
    if (window.confirm(m[0])) tun("ilho-" + id, m[1], m[2]);
  };
  const ILHO_LABEL = { freischalten: "✓ Freischalten", passwort_link: "🔑 Passwort-Link", bestaetigung: "📧 Bestätigungsmail",
    zwei_faktor_reset: "🔐 2FA zurücksetzen", coach_code: "🎟 Coach-Code", nachricht: "💬 Nachricht", sperren: "⛔ Sperren" };

  const dateiOeffnen = async (d) => {
    setFehler("");
    try { const url = await adminDateiLink(p.id, d.bucket, d.pfad); window.open(url, "_blank", "noopener"); laden(); }
    catch (e) { setFehler(String(e.message || e)); }
  };
  useEffect(() => { laden(); }, [userId]);
  useEffect(() => { const esc = (e) => e.key === "Escape" && onZu(); window.addEventListener("keydown", esc); return () => window.removeEventListener("keydown", esc); }, []);

  const tun = async (name, fn, okText) => {
    setBusy(name); setFehler(""); setInfo("");
    try { await fn(); setInfo(okText); await laden(); onGeaendert(); }
    catch (e) { setFehler(String(e.message || e)); }
    setBusy("");
  };

  const btn = (farbe, rand) => ({ ...sys, fontSize: 13.5, fontWeight: 700, padding: "9px 14px", borderRadius: 18, cursor: "pointer", minHeight: 38,
    border: rand ? `1.5px solid ${rand}` : "none", background: farbe, color: rand ? C.espresso : "#fff" });
  const Zeile = ({ l, children }) => (
    <div style={{ display: "flex", gap: 12, padding: "7px 0", borderBottom: `1px solid ${C.line}`, ...sys, fontSize: 14 }}>
      <span style={{ width: 150, flexShrink: 0, color: C.ink }}>{l}</span><span style={{ color: C.espresso, wordBreak: "break-word" }}>{children}</span>
    </div>
  );

  // Portal: die Karte darum herum würde ein position:fixed sonst einsperren
  return createPortal(
    <div onClick={onZu} style={{ position: "fixed", inset: 0, background: "rgba(46,36,48,.35)", zIndex: 50, display: "flex", justifyContent: "flex-end" }}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Profil"
        style={{ width: "min(560px, 100%)", height: "100%", overflowY: "auto", background: C.cream, boxShadow: "-8px 0 30px rgba(0,0,0,.15)", padding: "18px 20px 40px", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <Eyebrow>Profil</Eyebrow><div style={{ flex: 1 }} />
          <button onClick={onZu} aria-label="Schließen" style={{ ...sys, fontSize: 22, background: "none", border: "none", cursor: "pointer", color: C.ink }}>×</button>
        </div>

        {p === undefined ? <Leer>Lade …</Leer> : p === null ? (
          <Card><Leer>Profil konnte nicht geladen werden.</Leer>
            <Hinweis>{/function|does not exist|schema cache/i.test(fehler) ? "Die Datenbank-Erweiterung (Migration 20261124_mitglied_verwaltung) ist noch nicht eingespielt." : fehler}</Hinweis></Card>
        ) : (
          <>
            <Card>
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <div style={{ width: 52, height: 52, borderRadius: "50%", background: `linear-gradient(135deg, ${C.gold}, ${C.rose})`, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", ...sys, fontWeight: 700, fontSize: 22, flexShrink: 0 }}>{(p.name || p.email || "?").charAt(0).toUpperCase()}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: "Georgia, serif", fontSize: 21, color: C.espresso }}>{p.name || "(kein Name)"}</div>
                  <div style={{ ...sys, fontSize: 13.5, color: C.ink, wordBreak: "break-all" }}>{p.email}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
                {p.gesperrt ? <Badge tone="rot">gesperrt</Badge> : (p.freigeschaltet || p.ist_coach || p.ist_admin) ? <Badge tone="ok">freigeschaltet</Badge> : <Badge tone="warn">wartet auf Freischaltung</Badge>}
                {p.ist_admin && <Badge>Admin</Badge>}
                {p.ist_coach && <Badge tone="rose">Coachin</Badge>}
                {p.zwei_faktor && <Badge tone="ok">2FA</Badge>}
              </div>
            </Card>

            <Card style={{ marginTop: 14 }}>
              <Eyebrow>Konto</Eyebrow>
              <Zeile l="Mitglied seit">{datum(p.seit)}</Zeile>
              <Zeile l="Letzter Login">{p.letzter_login ? datumZeit(p.letzter_login) : "–"}</Zeile>
              <Zeile l="Anmeldung mit">{p.anmeldung_mit === "google" ? "Google" : p.anmeldung_mit === "email" ? "E-Mail & Passwort" : p.anmeldung_mit}</Zeile>
              <Zeile l="E-Mail bestätigt">{p.email_bestaetigt ? "ja" : "nein"}</Zeile>
              {p.freigeschaltet_am && <Zeile l="Freigeschaltet am">{datum(p.freigeschaltet_am)}</Zeile>}
              {p.gesperrt && <Zeile l="Gesperrt am">{datum(p.gesperrt_am)}{p.gesperrt_grund ? ` · ${p.gesperrt_grund}` : ""}</Zeile>}
              <Zeile l="Begleitet von">{p.begleitet_von || "–"}</Zeile>
              {p.ist_coach && <Zeile l="Aktive Klientinnen">{zahl(p.klientinnen)}{p.coach_code ? ` · Code ${p.coach_code}` : ""}</Zeile>}
              <Zeile l="Lichtpunkte">{p.punkte == null ? "–" : zahl(p.punkte)}</Zeile>
              <Zeile l="Kommende Termine">{zahl(p.termine_kommend)}</Zeile>
              <Zeile l="Nachrichten ans Team">{zahl(p.team_nachrichten)}</Zeile>
              <Zeile l="Community-Beiträge">{zahl(p.community_beitraege)}{p.meldungen_gegen ? ` · ${p.meldungen_gegen} Meldung(en)` : ""}</Zeile>
              <Hinweis>Journal, Gespräche mit ilho und mit der Coachin bleiben privat und erscheinen hier nicht.</Hinweis>
            </Card>

            <Card style={{ marginTop: 14, border: `1.5px solid ${C.gold}` }}>
              <Eyebrow>✨ ilho fragen</Eyebrow>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input value={ilhoFrage} onChange={(e) => setIlhoFrage(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ilhoFragen()}
                  placeholder="z. B. Warum kommt sie nicht rein? (leer = Gesamtblick)"
                  style={{ ...sys, flex: 1, minWidth: 200, fontSize: 14.5, padding: "10px 12px", borderRadius: 10, border: `1.5px solid ${C.line}`, background: "#fff", color: C.espresso }} />
                <button onClick={ilhoFragen} disabled={ilhoLaedt} style={btn(C.plum)}>{ilhoLaedt ? "ilho denkt …" : "Fragen"}</button>
              </div>
              {ilho && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ ...sys, fontSize: 14.5, color: C.espresso, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{ilho.antwort}</div>
                  {entwurf && (
                    <div style={{ marginTop: 10 }}>
                      <div style={{ ...sys, fontSize: 12, color: C.ink, marginBottom: 4 }}>Entwurf für eine Nachricht an sie (bearbeitbar):</div>
                      <textarea value={entwurf} onChange={(e) => setEntwurf(e.target.value)} rows={3}
                        style={{ ...sys, width: "100%", boxSizing: "border-box", fontSize: 14, padding: "9px 11px", borderRadius: 10, border: `1.5px solid ${C.line}`, background: "#fff", color: C.espresso, resize: "vertical" }} />
                      <button disabled={!!busy || !entwurf.trim()} onClick={() => window.confirm("Diese Nachricht jetzt an sie senden (Team-Nachricht + Push)?") &&
                        tun("entwurf", () => adminTeamSenden(p.id, entwurf.trim()), "Nachricht gesendet.")} style={{ ...btn(C.gold), marginTop: 6 }}>{busy === "entwurf" ? "…" : "💬 Entwurf senden"}</button>
                    </div>
                  )}
                  {ilho.aktionen.filter((a) => a !== "nachricht" || !entwurf).length > 0 && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                      <span style={{ ...sys, fontSize: 12, color: C.ink, alignSelf: "center" }}>ilho schlägt vor:</span>
                      {ilho.aktionen.filter((a) => a !== "nachricht" || !entwurf).map((a) => (
                        <button key={a} disabled={!!busy} onClick={() => ilhoAusfuehren(a)} style={btn(C.card, C.gold)}>{ILHO_LABEL[a] || a}</button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <Hinweis>ilho sieht nur Konto-Daten und Zähler, keine Journal- oder Gesprächsinhalte. Ausgeführt wird nur, was du anklickst.</Hinweis>
            </Card>

            {akt === undefined ? null : akt === null ? (
              <Card style={{ marginTop: 14 }}><Leer>Aktivität nicht verfügbar (Migration 20261125_admin_aktivitaet fehlt?).</Leer></Card>
            ) : (
              <>
                {(akt.hinweise || []).length > 0 && (
                  <Card style={{ marginTop: 14 }}>
                    <Eyebrow>⚠️ Auffälligkeiten</Eyebrow>
                    {akt.hinweise.map((h, i) => (
                      <div key={i} style={{ ...sys, fontSize: 14, color: C.espresso, padding: "7px 0", borderBottom: `1px solid ${C.line}`, display: "flex", gap: 8 }}>
                        <span>{h.stufe === "warn" ? "🟠" : "🔵"}</span><span style={{ flex: 1 }}>{h.text}</span>
                        {h.aktion && ILHO_LABEL[h.aktion] && <button disabled={!!busy} onClick={() => ilhoAusfuehren(h.aktion)} style={{ ...btn(C.card, C.line), fontSize: 12, padding: "5px 10px", minHeight: 30 }}>{ILHO_LABEL[h.aktion]}</button>}
                      </div>
                    ))}
                  </Card>
                )}

                <Card style={{ marginTop: 14 }}>
                  <Eyebrow>Aktivität</Eyebrow>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 8 }}>
                    {Object.entries(akt.bereiche || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
                      <div key={k} style={{ ...sys, background: v ? C.goldPale : C.card, border: `1px solid ${C.line}`, borderRadius: 10, padding: "8px 10px" }}>
                        <div style={{ fontSize: 20, fontWeight: 700, color: v ? C.espresso : C.ink }}>{zahl(v)}</div>
                        <div style={{ fontSize: 12, color: C.ink }}>{k}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ ...sys, fontSize: 13.5, color: C.espresso, marginTop: 12, lineHeight: 1.6 }}>
                    🏆 Challenge 369: {akt.challenge369 ? `Tag ${akt.challenge369.tag ?? "–"}${akt.challenge369.fertig ? " · abgeschlossen" : ""}` : "nicht gestartet"}<br />
                    ✨ Lichtpunkte: <b>{akt.punkte == null ? "–" : zahl(akt.punkte)}</b>
                    {(akt.punkte_verluste || []).length > 0 && <span style={{ color: C.rot }}> · {akt.punkte_verluste.length}× gesunken</span>}<br />
                    💾 App-Daten zuletzt gespeichert: {akt.daten_gespeichert ? datumZeit(akt.daten_gespeichert) : "nie"}{akt.daten_kb != null ? ` · ${akt.daten_kb} KB` : ""}<br />
                    🤍 ilho-Begleitung: {akt.ilho_aktiv ? "an" : "aus"}
                  </div>
                  {(akt.punkte_verluste || []).length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      {akt.punkte_verluste.map((v, i) => (
                        <div key={i} style={{ ...sys, fontSize: 12.5, color: C.ink }}>{datumZeit(v.zeit)}: {zahl(v.alt)} → <b style={{ color: C.rot }}>{zahl(v.neu)}</b></div>
                      ))}
                      <Hinweis>Wird erst seit dem 25.11.2026 aufgezeichnet. Ursache meist neues Gerät oder gelöschte Browserdaten.</Hinweis>
                    </div>
                  )}
                  <Hinweis>Nur Anzahl und Datum — die Inhalte (Journal, Briefe, Gespräche) bleiben privat.</Hinweis>
                </Card>

                <Card style={{ marginTop: 14 }}>
                  <Eyebrow>📷 Fotos, Videos & Dateien</Eyebrow>
                  {(akt.dateien || []).length === 0 ? <Leer>Keine hochgeladenen Dateien.</Leer> : akt.dateien.map((d, i) => (
                    <div key={i} style={{ ...sys, display: "flex", gap: 10, alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${C.line}`, fontSize: 13.5 }}>
                      <span>{/^image/.test(d.typ || "") ? "🖼️" : /^video/.test(d.typ || "") ? "🎬" : "📄"}</span>
                      <span style={{ flex: 1, wordBreak: "break-all", color: C.espresso }}>{d.pfad.split("/").pop()}
                        <span style={{ color: C.ink, fontSize: 12 }}> · {d.bucket === "gemeinschaft" ? "Community" : "an Coachin"} · {Math.round((d.groesse || 0) / 1024)} KB · {datum(d.zeit)}</span></span>
                      <button onClick={() => dateiOeffnen(d)} style={{ ...btn(C.card, C.line), fontSize: 12, padding: "5px 10px", minHeight: 30 }}>Öffnen</button>
                    </div>
                  ))}
                  <Hinweis>Öffnen erzeugt einen 5-Minuten-Link und wird im Verlauf protokolliert.</Hinweis>
                </Card>

                {(akt.community || []).length > 0 && (
                  <Card style={{ marginTop: 14 }}>
                    <Eyebrow>💬 Letzte Community-Beiträge</Eyebrow>
                    {akt.community.map((c) => (
                      <div key={c.id} style={{ ...sys, fontSize: 13.5, padding: "7px 0", borderBottom: `1px solid ${C.line}`, color: c.sichtbar ? C.espresso : C.ink }}>
                        {c.text}{!c.sichtbar && " (ausgeblendet)"}<div style={{ fontSize: 11.5, color: C.ink }}>{datumZeit(c.zeit)}</div>
                      </div>
                    ))}
                  </Card>
                )}
              </>
            )}

            <Card style={{ marginTop: 14 }}>
              <Eyebrow>Aktionen</Eyebrow>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {!p.ist_admin && !p.ist_coach && (p.freigeschaltet
                  ? <button disabled={!!busy} onClick={() => window.confirm("Freischaltung zurücknehmen? Sie sieht dann wieder die Warteseite.") && tun("frei", () => adminMitgliedFreischalten(p.id, false), "Freischaltung zurückgenommen.")} style={btn(C.card, C.line)}>Freischaltung zurücknehmen</button>
                  : <button disabled={!!busy} onClick={() => tun("frei", () => adminMitgliedFreischalten(p.id, true), "Freigeschaltet — sie bekommt eine Willkommensnachricht.")} style={btn(C.sage)}>{busy === "frei" ? "…" : "✓ Freischalten"}</button>)}
                {!p.ist_admin && (p.ist_coach
                  ? <button disabled={!!busy} onClick={() => window.confirm("Coach-Rolle entziehen? Ihre Klientinnen und Inhalte bleiben erhalten.") && tun("coach", () => adminCoachRolle(p.id, false), "Coach-Rolle entzogen.")} style={btn(C.card, C.line)}>Coach-Rolle entziehen</button>
                  : <button disabled={!!busy} onClick={() => window.confirm("Coach-Rolle ohne Code vergeben?") && tun("coach", () => adminCoachRolle(p.id, true), "Coach-Rolle vergeben.")} style={btn(C.card, C.line)}>Coach-Rolle vergeben</button>)}
                <button onClick={() => onNachricht({ id: p.id, email: p.email })} style={btn(C.card, C.line)}>💬 Nachricht</button>
                {p.anmeldung_mit === "email" && (
                  <button disabled={!!busy} onClick={() => window.confirm(`Link zum Passwort-Zurücksetzen an ${p.email} senden?`) &&
                    tun("pw", () => passwortZuruecksetzen(p.email, "/"), `Link zum Zurücksetzen an ${p.email} gesendet. Sie vergibt das neue Passwort selbst.`)}
                    style={btn(C.card, C.line)}>{busy === "pw" ? "…" : "🔑 Passwort-Link senden"}</button>
                )}
                {!p.email_bestaetigt && (
                  <button disabled={!!busy} onClick={() => tun("bestaetigung", () => adminBestaetigungErneut(p.email), `Bestätigungsmail erneut an ${p.email} gesendet.`)}
                    style={btn(C.card, C.line)}>{busy === "bestaetigung" ? "…" : "📧 Bestätigungsmail erneut"}</button>
                )}
                {p.zwei_faktor && !p.ist_admin && (
                  <button disabled={!!busy} onClick={() => window.confirm("Zwei-Faktor zurücksetzen? Sie meldet sich danach nur mit Passwort an und kann 2FA neu einrichten. Nur machen, wenn du sicher bist, dass sie es selbst ist (z. B. Handy verloren).") &&
                    tun("2fa", () => adminKonto(p.id, "zwei_faktor_reset"), "Zwei-Faktor zurückgesetzt.")}
                    style={btn(C.card, C.line)}>{busy === "2fa" ? "…" : "🔐 Zwei-Faktor zurücksetzen"}</button>
                )}
                {!p.ist_coach && !p.ist_admin && (
                  <button disabled={!!busy} onClick={() => window.confirm(`Persönlichen Coach-Code erzeugen und an ${p.email} schicken (gilt 30 Tage, einmal)?`) &&
                    tun("code", async () => { const c = await adminCoachCodeSenden(p.id, p.email); setInfo(`Code ${c} geschickt.`); }, "Coach-Code geschickt (Team-Nachricht + Push).")}
                    style={btn(C.card, C.line)}>{busy === "code" ? "…" : "🎟 Coach-Code schicken"}</button>
                )}
              </div>

              {!p.ist_admin && (
                <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${C.line}` }}>
                  {p.gesperrt ? (
                    <button disabled={!!busy} onClick={() => tun("sperre", () => adminMitgliedSperren(p.id, false), "Sperre aufgehoben — sie kann sich wieder anmelden.")} style={btn(C.plum)}>{busy === "sperre" ? "…" : "🔓 Sperre aufheben"}</button>
                  ) : (
                    <>
                      <input value={grund} onChange={(e) => setGrund(e.target.value)} placeholder="Grund (nur intern sichtbar)" maxLength={500}
                        style={{ ...sys, width: "100%", boxSizing: "border-box", fontSize: 14.5, padding: "10px 12px", borderRadius: 10, border: `1.5px solid ${C.line}`, background: "#fff", color: C.espresso, marginBottom: 8 }} />
                      <button disabled={!!busy} onClick={() => window.confirm(`${p.name || p.email} jetzt sperren? Sie kann sich nicht mehr anmelden und wird aus der App abgemeldet.`) && tun("sperre", () => adminMitgliedSperren(p.id, true, grund), "Gesperrt.")} style={btn(C.rot)}>{busy === "sperre" ? "…" : "⛔ Konto sperren"}</button>
                    </>
                  )}
                </div>
              )}
              {!p.ist_admin && (
                <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${C.line}` }}>
                  {!loeschOffen ? (
                    <button onClick={() => setLoeschOffen(true)} style={{ ...sys, fontSize: 13, color: C.rot, background: "none", border: "none", padding: 0, cursor: "pointer" }}>🗑 Konto endgültig löschen …</button>
                  ) : (
                    <>
                      <p style={{ ...sys, fontSize: 13.5, color: C.espresso, margin: "0 0 8px", lineHeight: 1.5 }}>
                        Löscht das Konto <b>mit allen Daten</b> (Journal, Nachrichten, Termine, Community, Dateien) — nicht rückgängig zu machen.
                        Für eine Pause lieber <b>sperren</b>. Zum Bestätigen ihre E-Mail eintippen:
                      </p>
                      <input value={loeschText} onChange={(e) => setLoeschText(e.target.value)} placeholder={p.email} autoComplete="off"
                        style={{ ...sys, width: "100%", boxSizing: "border-box", fontSize: 14.5, padding: "10px 12px", borderRadius: 10, border: `1.5px solid ${C.rot}`, background: "#fff", color: C.espresso, marginBottom: 8 }} />
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button disabled={!!busy || loeschText.trim().toLowerCase() !== (p.email || "").toLowerCase()}
                          onClick={async () => {
                            setBusy("loeschen"); setFehler("");
                            try { await adminKonto(p.id, "loeschen", { bestaetigung: loeschText.trim(), grund }); onGeaendert(); onZu(); }
                            catch (e) { setFehler(String(e.message || e)); }
                            setBusy("");
                          }}
                          style={{ ...btn(C.rot), opacity: loeschText.trim().toLowerCase() === (p.email || "").toLowerCase() ? 1 : 0.4 }}>{busy === "loeschen" ? "…" : "Endgültig löschen"}</button>
                        <button onClick={() => { setLoeschOffen(false); setLoeschText(""); }} style={btn(C.card, C.line)}>Abbrechen</button>
                      </div>
                    </>
                  )}
                </div>
              )}
              {info && <p style={{ ...sys, fontSize: 14, color: C.sage, margin: "12px 0 0" }}>{info}</p>}
              {fehler && <p style={{ ...sys, fontSize: 14, color: C.rot, margin: "12px 0 0" }}>{/admin-konto|Failed to fetch|NetworkError/i.test(fehler) ? "Die Konto-Funktion auf dem Server ist noch nicht eingerichtet (Edge Function „admin-konto“)." : fehler}</p>}
            </Card>

            <Card style={{ marginTop: 14 }}>
              <Eyebrow>Admin-Notiz (nur intern)</Eyebrow>
              <textarea value={notiz} onChange={(e) => setNotiz(e.target.value)} rows={3} placeholder="z. B. Kennenlerngespräch am …, Thema …"
                style={{ ...sys, width: "100%", boxSizing: "border-box", fontSize: 14.5, padding: "10px 12px", borderRadius: 10, border: `1.5px solid ${C.line}`, background: "#fff", color: C.espresso, resize: "vertical" }} />
              <button disabled={!!busy || notiz === (p.admin_notiz || "")} onClick={() => tun("notiz", () => adminMitgliedNotiz(p.id, notiz), "Notiz gespeichert.")} style={{ ...btn(C.espresso), marginTop: 8, opacity: notiz === (p.admin_notiz || "") ? 0.5 : 1 }}>Notiz speichern</button>
            </Card>

            <Card style={{ marginTop: 14 }}>
              <Eyebrow>Verlauf</Eyebrow>
              {(p.protokoll || []).length === 0 ? <Leer>Noch keine Admin-Aktionen.</Leer> : p.protokoll.map((e, i) => (
                <div key={i} style={{ ...sys, fontSize: 13.5, padding: "6px 0", borderBottom: `1px solid ${C.line}`, color: C.espresso }}>
                  <b>{AKTION_LABEL[e.aktion] || e.aktion}</b>{e.details?.grund ? ` · ${e.details.grund}` : ""}
                  <div style={{ fontSize: 11.5, color: C.ink }}>{datumZeit(e.zeit)} · {e.admin || "–"}</div>
                </div>
              ))}
            </Card>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

// ── Team-Nachrichten ───────────────────────────────────────────────────────
// Links das Postfach (wer hat geschrieben), rechts der Verlauf mit einer Frau.
// Oben: Rundnachricht an alle. Antworten gehen per Push aufs Handy der Frau.
function TeamNachrichten({ ziel, setZiel, setOffen }) {
  const [postfach, setPostfach] = useState(undefined);   // undefined = lädt, null = Tabelle fehlt
  const [verlauf, setVerlauf] = useState([]);
  const [text, setText] = useState("");
  const [rund, setRund] = useState("");
  const [meldung, setMeldung] = useState("");
  const [sendet, setSendet] = useState(false);

  const ladePostfach = () => adminTeamPostfach().then((p) => {
    setPostfach(p);
    setOffen((p || []).reduce((n, x) => n + Number(x.ungelesen || 0), 0));
  });
  useEffect(() => { ladePostfach(); const t = setInterval(ladePostfach, 30000); return () => clearInterval(t); }, []);

  const ladeVerlauf = () => ziel && adminTeamVerlauf(ziel.user_id).then((v) => { setVerlauf(v); ladePostfach(); });
  useEffect(() => { setVerlauf([]); ladeVerlauf(); }, [ziel?.user_id]);

  const senden = async () => {
    if (!ziel || !text.trim() || sendet) return;
    setSendet(true);
    const ok = await adminTeamSenden(ziel.user_id, text.trim());
    setSendet(false);
    if (ok) { setText(""); ladeVerlauf(); } else setMeldung("Senden fehlgeschlagen.");
  };
  const rundSenden = async () => {
    if (!rund.trim() || sendet) return;
    if (!window.confirm("Diese Nachricht geht an ALLE Mitglieder. Senden?")) return;
    setSendet(true);
    const n = await adminTeamRundnachricht(rund.trim());
    setSendet(false);
    if (n != null) { setRund(""); setMeldung(`Rundnachricht an ${zahl(n)} Mitglieder verschickt.`); }
    else setMeldung("Rundnachricht fehlgeschlagen.");
  };

  if (postfach === null)
    return <Card><Leer>Die Team-Nachrichten sind noch nicht eingerichtet. Bitte die Migration <code>20261120_team_nachrichten.sql</code> im Supabase-SQL-Editor ausführen.</Leer></Card>;

  const feld = { width: "100%", boxSizing: "border-box", padding: "11px 14px", fontSize: 15, ...sys, border: `1.5px solid ${C.line}`, borderRadius: 12, background: C.cream, color: C.espresso, outline: "none", resize: "vertical" };
  const knopf = { ...sys, fontSize: 13.5, fontWeight: 700, padding: "10px 16px", borderRadius: 14, cursor: "pointer", border: "none", background: C.gold, color: "#fff" };

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card>
        <Eyebrow color={C.plum}>📣 Rundnachricht an alle Mitglieder</Eyebrow>
        <textarea rows={2} value={rund} onChange={(e) => setRund(e.target.value)} placeholder="z. B. Neues Ritual zum Vollmond ist online …" style={feld} />
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 9, flexWrap: "wrap" }}>
          <button onClick={rundSenden} disabled={sendet} style={knopf}>An alle senden</button>
          {meldung && <span style={{ ...sys, fontSize: 13, color: C.ink }}>{meldung}</span>}
        </div>
        <Hinweis>Erscheint bei jeder Frau unter „Mein Bereich → Nachricht ans Team“. Ohne Push — damit niemand nachts geweckt wird.</Hinweis>
      </Card>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", alignItems: "start" }}>
        <Card>
          <Eyebrow color={C.plum}>Postfach</Eyebrow>
          {postfach === undefined ? <Leer>Lade …</Leer> : postfach.length === 0 ? <Leer>Noch keine Nachrichten. Neue Unterhaltung: im Tab „Mitglieder“ auf 💬 tippen.</Leer> :
            postfach.map((p) => (
              <button key={p.user_id} onClick={() => setZiel({ user_id: p.user_id, email: p.email })} style={{
                all: "unset", cursor: "pointer", display: "block", width: "100%", boxSizing: "border-box", padding: "10px 8px", borderRadius: 12,
                borderBottom: `1px solid ${C.line}`, background: ziel?.user_id === p.user_id ? C.goldPale : "transparent",
              }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ ...sys, fontWeight: 700, fontSize: 14, color: C.espresso, flex: 1, wordBreak: "break-all" }}>{p.email}</span>
                  {Number(p.ungelesen) > 0 && <Badge tone="rose">{p.ungelesen} neu</Badge>}
                </div>
                <div style={{ ...sys, fontSize: 12.5, color: C.ink, marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {p.letzte_von === "team" ? "Du: " : ""}{p.letzte}
                </div>
              </button>
            ))}
        </Card>

        <Card>
          {!ziel ? <Leer>Wähle links eine Unterhaltung.</Leer> : (
            <>
              <Eyebrow color={C.plum}>Verlauf mit {ziel.email}</Eyebrow>
              <div style={{ maxHeight: 420, overflowY: "auto", display: "grid", gap: 8, padding: "4px 2px 10px" }}>
                {verlauf.length === 0 && <Leer>Noch nichts geschrieben.</Leer>}
                {verlauf.map((n) => (
                  <div key={n.id} style={{
                    justifySelf: n.absender === "team" ? "end" : "start", maxWidth: "85%", padding: "9px 13px", borderRadius: 14,
                    background: n.absender === "team" ? C.goldPale : C.beige, ...sys, fontSize: 14.5, color: C.espresso, whiteSpace: "pre-wrap",
                  }}>
                    {n.text}
                    <div style={{ fontSize: 11, color: C.ink, marginTop: 4 }}>{n.rund ? "Rundnachricht · " : ""}{datumZeit(n.created_at)}</div>
                  </div>
                ))}
              </div>
              <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Antwort schreiben …" style={feld}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) senden(); }} />
              <div style={{ display: "flex", gap: 10, marginTop: 9 }}>
                <button onClick={senden} disabled={sendet || !text.trim()} style={{ ...knopf, opacity: text.trim() ? 1 : 0.5 }}>Senden</button>
              </div>
              <Hinweis>Sie bekommt eine Push-Mitteilung, falls sie Benachrichtigungen erlaubt hat.</Hinweis>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

/* ── Office: Dokumente anlegen, freigeben, Unterlagen der Mitglieder ── */
const KAT_TON = { onboarding: "gold", vertrag: "rose", bewerbung: "ok", sonstiges: "warn" };
const groesseText = (b) => (!b ? "" : b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

function Office({ onNeu }) {
  const [docs, setDocs] = useState(undefined);       // undefined = lädt, null = Tabelle fehlt
  const [ansicht, setAnsicht] = useState("bibliothek");
  const [neu, setNeu] = useState(null);              // null | "datei" | "link" | "schreiben"
  const [senden, setSenden] = useState(null);        // Dokument im Senden-Dialog
  const [meldung, setMeldung] = useState("");

  const laden = () => adminDokumente().then((d) => {
    if (d === null) { setDocs(null); return; }
    setDocs(d);
    onNeu?.(d.filter((x) => x.quelle === "mitglied" && x.status === "neu").length);
  }).catch(() => setDocs(null));
  useEffect(() => { laden(); }, []);

  // Fenster sofort öffnen (sonst blockt Safari das Popup nach dem await)
  const oeffnen = async (d) => {
    const fenster = window.open("", "_blank");
    const url = await dokumentOeffnenLink(d);
    if (url && fenster) { fenster.opener = null; fenster.location.href = url; }
    else { fenster?.close(); setMeldung("Konnte nicht geöffnet werden."); }
  };
  const loeschen = async (d) => {
    if (!window.confirm(`„${d.titel}“ endgültig löschen? Auch freigegebene Links funktionieren dann nicht mehr.`)) return;
    if (await adminDokumentLoeschen(d)) laden(); else setMeldung("Löschen fehlgeschlagen.");
  };
  const geprueft = async (d) => { await adminDokumentStatus(d.id, d.status === "neu" ? "geprueft" : "neu"); laden(); };

  if (docs === null)
    return <Card><Leer>Das Office ist noch nicht eingerichtet. Bitte die Migration <code>20261127_dokumente.sql</code> ausführen.</Leer></Card>;

  const team = (docs || []).filter((d) => d.quelle === "team");
  const eingang = (docs || []).filter((d) => d.quelle === "mitglied");
  const neuImEingang = eingang.filter((d) => d.status === "neu").length;
  const knopf = { ...sys, fontSize: 13.5, fontWeight: 700, padding: "9px 14px", borderRadius: 14, cursor: "pointer", border: `1.5px solid ${C.line}`, background: C.card, color: C.espresso };
  const klein = { ...knopf, fontSize: 12.5, padding: "6px 11px" };

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        {[["bibliothek", `📚 Meine Dokumente (${team.length})`], ["eingang", `📥 Von Mitgliedern${neuImEingang ? ` · ${neuImEingang} neu` : ` (${eingang.length})`}`]].map(([key, label]) => (
          <button key={key} onClick={() => setAnsicht(key)} style={{ ...knopf, background: ansicht === key ? C.goldPale : C.card, borderColor: ansicht === key ? C.gold : C.line }}>{label}</button>
        ))}
        <div style={{ flex: 1 }} />
        {meldung && <span style={{ ...sys, fontSize: 13, color: C.ink }}>{meldung}</span>}
      </div>

      {ansicht === "bibliothek" && (
        <>
          <Card>
            <Eyebrow color={C.plum}>➕ Neues Dokument</Eyebrow>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[["datei", "📎 Datei hochladen (PDF …)"], ["link", "🔗 Link hinzufügen"], ["schreiben", "✍️ Neu schreiben → PDF"]].map(([key, label]) => (
                <button key={key} onClick={() => setNeu(neu === key ? null : key)} style={{ ...knopf, background: neu === key ? C.goldPale : C.card, borderColor: neu === key ? C.gold : C.line }}>{label}</button>
              ))}
            </div>
            {neu && <NeuesDokument art={neu} onFertig={(d) => { setNeu(null); laden(); if (d) setSenden(d); }} />}
          </Card>

          <Card>
            <Eyebrow color={C.plum}>📚 Meine Dokumente</Eyebrow>
            {docs === undefined ? <Leer>Lade …</Leer> : team.length === 0 ? <Leer>Noch keine Dokumente. Lege oben dein erstes an — z. B. eine Onboarding-Mappe für neue Mitarbeitende.</Leer> :
              team.map((d) => {
                const fr = d.freigaben || [];
                const offen = d.bestaetigung_noetig ? fr.filter((f) => f.user_id && !f.bestaetigt).length : 0;
                return (
                  <div key={d.id} style={{ padding: "11px 4px", borderBottom: `1px solid ${C.line}`, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                    <span style={{ fontSize: 20 }}>{d.art === "link" ? "🔗" : "📄"}</span>
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <div style={{ ...sys, fontWeight: 700, fontSize: 14.5, color: C.espresso }}>{d.titel}</div>
                      <div style={{ ...sys, fontSize: 12, color: C.ink, marginTop: 3, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        <Badge tone={KAT_TON[d.kategorie]}>{DOKUMENT_KATEGORIEN[d.kategorie]}</Badge>
                        {d.bestaetigung_noetig && <Badge tone="rose">Bestätigung nötig</Badge>}
                        <span>{datum(d.erstellt)}{d.groesse ? ` · ${groesseText(d.groesse)}` : ""}</span>
                        <span>· {fr.length ? `an ${fr.length} gesendet` : "noch nicht gesendet"}{offen ? ` · ${offen} unbestätigt` : ""}</span>
                      </div>
                    </div>
                    <button onClick={() => oeffnen(d)} style={klein}>Öffnen</button>
                    <button onClick={() => setSenden(d)} style={{ ...klein, background: C.gold, color: "#fff", border: "none" }}>Senden</button>
                    <button onClick={() => loeschen(d)} style={{ ...klein, color: C.rot }}>Löschen</button>
                  </div>
                );
              })}
            <Hinweis>Dateien liegen privat. Mitglieder öffnen sie in der App unter Profil → Meine Dokumente; Personen außerhalb bekommen einen Link mit Ablaufdatum.</Hinweis>
          </Card>
        </>
      )}

      {ansicht === "eingang" && (
        <Card>
          <Eyebrow color={C.plum}>📥 Unterlagen von Mitgliedern</Eyebrow>
          {docs === undefined ? <Leer>Lade …</Leer> : eingang.length === 0 ? <Leer>Noch nichts eingegangen. Mitglieder laden Unterlagen nach der Registrierung (Warteseite) oder unter Profil → Meine Dokumente hoch.</Leer> :
            eingang.map((d) => (
              <div key={d.id} style={{ padding: "11px 4px", borderBottom: `1px solid ${C.line}`, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ fontSize: 20 }}>📄</span>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ ...sys, fontWeight: 700, fontSize: 14.5, color: C.espresso }}>{d.titel}</div>
                  <div style={{ ...sys, fontSize: 12, color: C.ink, marginTop: 3, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                    {d.status === "neu" ? <Badge tone="rose">neu</Badge> : <Badge tone="ok">geprüft</Badge>}
                    <Badge tone={KAT_TON[d.kategorie]}>{DOKUMENT_KATEGORIEN[d.kategorie]}</Badge>
                    <span style={{ wordBreak: "break-all" }}>{d.von_email} · {datum(d.erstellt)}{d.groesse ? ` · ${groesseText(d.groesse)}` : ""}</span>
                  </div>
                </div>
                <button onClick={() => oeffnen(d)} style={klein}>Öffnen</button>
                <button onClick={() => geprueft(d)} style={klein}>{d.status === "neu" ? "✓ Geprüft" : "Wieder neu"}</button>
                <button onClick={() => loeschen(d)} style={{ ...klein, color: C.rot }}>Löschen</button>
              </div>
            ))}
          <Hinweis>Expertinnen-Bewerbungen: nach dem Prüfen im Tab „Mitglieder“ freischalten und ggf. die Coach-Rolle vergeben.</Hinweis>
        </Card>
      )}

      {senden && <DokumentSenden dok={senden} onZu={() => { setSenden(null); laden(); }} />}
    </div>
  );
}

function NeuesDokument({ art, onFertig }) {
  const [titel, setTitel] = useState("");
  const [beschreibung, setBeschreibung] = useState("");
  const [kategorie, setKategorie] = useState("onboarding");
  const [bestaetigung, setBestaetigung] = useState(false);
  const [datei, setDatei] = useState(null);
  const [link, setLink] = useState("");
  const [text, setText] = useState("");
  const [auftrag, setAuftrag] = useState("");
  const [laeuft, setLaeuft] = useState("");
  const [fehler, setFehler] = useState("");

  const feld = { width: "100%", boxSizing: "border-box", padding: "10px 13px", fontSize: 15, ...sys, border: `1.5px solid ${C.line}`, borderRadius: 12, background: C.cream, color: C.espresso, outline: "none" };
  const knopf = { ...sys, fontSize: 13.5, fontWeight: 700, padding: "10px 16px", borderRadius: 14, cursor: "pointer", border: "none", background: C.gold, color: "#fff" };
  const zweit = { ...knopf, background: C.card, color: C.espresso, border: `1.5px solid ${C.line}` };

  const ilhoEntwurf = async () => {
    const was = auftrag.trim() || titel.trim();
    if (!was) { setFehler("Schreib kurz, worum es gehen soll (oder einen Titel)."); return; }
    setLaeuft("ilho schreibt …"); setFehler("");
    try { setText(await adminIlhoDokument(`Titel: ${titel || "(noch offen)"}\nArt: ${DOKUMENT_KATEGORIEN[kategorie]}\nAuftrag: ${was}`)); }
    catch (e) { setFehler(e.message); }
    setLaeuft("");
  };
  const vorschau = async () => {
    setLaeuft("PDF wird erstellt …");
    const fenster = window.open("", "_blank");
    try {
      const { textAlsPdf } = await import("./dokumentPdf");
      const blob = await textAlsPdf({ titel: titel || "Entwurf", text });
      if (fenster) fenster.location.href = URL.createObjectURL(blob);
    } catch (e) { fenster?.close(); setFehler("PDF fehlgeschlagen: " + e.message); }
    setLaeuft("");
  };
  const speichern = async () => {
    setFehler(""); setLaeuft("Speichere …");
    try {
      let d;
      if (art === "schreiben") {
        if (!text.trim()) throw new Error("Der Text ist noch leer");
        const { textAlsPdf } = await import("./dokumentPdf");
        const blob = await textAlsPdf({ titel: titel.trim(), text });
        d = await adminDokumentAnlegen({ titel, beschreibung, kategorie, bestaetigung, datei: blob, dateiname: `${titel.trim() || "dokument"}.pdf` });
      } else if (art === "datei") {
        if (!datei) throw new Error("Bitte eine Datei auswählen");
        if (datei.size > 20 * 1024 * 1024) throw new Error("Die Datei ist größer als 20 MB");
        d = await adminDokumentAnlegen({ titel: titel || datei.name.replace(/\.[^.]+$/, ""), beschreibung, kategorie, bestaetigung, datei });
      } else {
        d = await adminDokumentAnlegen({ titel, beschreibung, kategorie, bestaetigung, link });
      }
      setLaeuft("");
      onFertig(d);
    } catch (e) { setFehler(e.message); setLaeuft(""); }
  };

  return (
    <div style={{ display: "grid", gap: 10, marginTop: 14, paddingTop: 14, borderTop: `1px solid ${C.line}` }}>
      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <input value={titel} onChange={(e) => setTitel(e.target.value)} placeholder={art === "datei" ? "Titel (sonst Dateiname)" : "Titel, z. B. Willkommen im Team"} style={feld} />
        <select value={kategorie} onChange={(e) => setKategorie(e.target.value)} style={feld}>
          {Object.entries(DOKUMENT_KATEGORIEN).filter(([k]) => k !== "bewerbung").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <input value={beschreibung} onChange={(e) => setBeschreibung(e.target.value)} placeholder="Kurze Beschreibung (optional)" style={feld} />

      {art === "datei" && (
        <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.png,.jpg,.jpeg,.zip" onChange={(e) => setDatei(e.target.files?.[0] || null)} style={{ ...sys, fontSize: 14 }} />
      )}
      {art === "link" && <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://… (z. B. Google Drive, Loom, Notion)" style={feld} />}
      {art === "schreiben" && (
        <>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input value={auftrag} onChange={(e) => setAuftrag(e.target.value)} placeholder="✨ ilho: worum soll es gehen? z. B. Onboarding für eine neue Assistentin, erste Woche" style={{ ...feld, flex: 1, minWidth: 240 }} />
            <button onClick={ilhoEntwurf} disabled={!!laeuft} style={zweit}>✨ ilho schreibt Entwurf</button>
          </div>
          <textarea rows={14} value={text} onChange={(e) => setText(e.target.value)}
            placeholder={"Schreib hier deinen Text.\n\nÜberschriften: eigene kurze Zeile ohne Punkt am Ende\n- Aufzählungen mit Bindestrich"} style={{ ...feld, resize: "vertical", lineHeight: 1.5 }} />
          <Hinweis>ilho setzt [BITTE ERGÄNZEN], wo Fakten fehlen — bitte vor dem Speichern ersetzen. Verträge bitte rechtlich prüfen lassen.</Hinweis>
        </>
      )}

      <label style={{ ...sys, fontSize: 13.5, color: C.espresso, display: "flex", gap: 8, alignItems: "center" }}>
        <input type="checkbox" checked={bestaetigung} onChange={(e) => setBestaetigung(e.target.checked)} />
        Mitglieder sollen bestätigen „Gelesen & einverstanden“
      </label>

      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <button onClick={speichern} disabled={!!laeuft} style={knopf}>Speichern</button>
        {art === "schreiben" && <button onClick={vorschau} disabled={!!laeuft || !text.trim()} style={zweit}>PDF-Vorschau</button>}
        {laeuft && <span style={{ ...sys, fontSize: 13, color: C.ink }}>{laeuft}</span>}
        {fehler && <span style={{ ...sys, fontSize: 13, color: C.rot }}>{fehler}</span>}
      </div>
    </div>
  );
}

function DokumentSenden({ dok, onZu }) {
  const [weg, setWeg] = useState("mitglied");
  const [suche, setSuche] = useState("");
  const [liste, setListe] = useState([]);
  const [email, setEmail] = useState("");
  const [tage, setTage] = useState(7);
  const [link, setLink] = useState("");
  const [meldung, setMeldung] = useState("");
  const [laeuft, setLaeuft] = useState(false);

  useEffect(() => {
    if (weg !== "mitglied") return;
    const t = setTimeout(() => adminMitglieder(suche.trim(), 30).then(setListe), 250);
    return () => clearTimeout(t);
  }, [suche, weg]);

  const [schonGesendet, setSchonGesendet] = useState(() => new Set((dok.freigaben || []).map((f) => f.user_id).filter(Boolean)));
  const anMitglied = async (m) => {
    setLaeuft(true); setMeldung("");
    try { await adminDokumentAnMitglied(dok, m.id); setMeldung(`✓ An ${m.email} gesendet — sie bekommt eine Mitteilung.`); setSchonGesendet((alt) => new Set([...alt, m.id])); }
    catch (e) { setMeldung("Fehler: " + e.message); }
    setLaeuft(false);
  };
  const extern = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setMeldung("Bitte eine gültige E-Mail-Adresse."); return; }
    setLaeuft(true); setMeldung("");
    try { setLink(await adminDokumentExtern(dok, email, tage)); }
    catch (e) { setMeldung("Fehler: " + e.message); }
    setLaeuft(false);
  };
  const mailBody = () => {
    const bis = dok.art === "link" ? "" : `\n(Der Link gilt ${tage} Tage, bis ${new Date(Date.now() + tage * 86400000).toLocaleDateString("de-DE")}.)`;
    return `Hallo,\n\nhier ist „${dok.titel}“ von smile2go:\n${link}${bis}\n\nHerzliche Grüße\nIlham · smile2go`;
  };
  const kopieren = () => navigator.clipboard?.writeText(link).then(() => setMeldung("✓ Link kopiert."), () => setMeldung("Kopieren nicht möglich — Link markieren und kopieren."));

  const feld = { width: "100%", boxSizing: "border-box", padding: "10px 13px", fontSize: 15, ...sys, border: `1.5px solid ${C.line}`, borderRadius: 12, background: C.cream, color: C.espresso, outline: "none" };
  const knopf = { ...sys, fontSize: 13.5, fontWeight: 700, padding: "9px 14px", borderRadius: 14, cursor: "pointer", border: `1.5px solid ${C.line}`, background: C.card, color: C.espresso };
  const fr = dok.freigaben || [];

  return createPortal(
    <div onClick={onZu} style={{ position: "fixed", inset: 0, background: "rgba(46,36,48,.45)", zIndex: 1000, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "6vh 16px", overflowY: "auto" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 560 }}>
        <Card>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Eyebrow color={C.plum}>Senden · {dok.titel}</Eyebrow>
            <div style={{ flex: 1 }} />
            <button onClick={onZu} style={{ ...knopf, padding: "4px 10px" }}>✕</button>
          </div>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            {[["mitglied", "👥 An Mitglied in der App"], ["extern", "✉️ An jemanden außerhalb"]].map(([key, label]) => (
              <button key={key} onClick={() => { setWeg(key); setMeldung(""); setLink(""); }} style={{ ...knopf, background: weg === key ? C.goldPale : C.card, borderColor: weg === key ? C.gold : C.line }}>{label}</button>
            ))}
          </div>

          {weg === "mitglied" && (
            <>
              <input value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Name oder E-Mail suchen …" style={feld} autoFocus />
              <div style={{ maxHeight: 260, overflowY: "auto", marginTop: 8 }}>
                {liste.length === 0 && <Leer>Keine Treffer.</Leer>}
                {liste.map((m) => (
                  <div key={m.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "7px 2px", borderBottom: `1px solid ${C.line}` }}>
                    <div style={{ flex: 1, ...sys, fontSize: 14, color: C.espresso, wordBreak: "break-all" }}>{m.name ? <b>{m.name} </b> : null}{m.email}</div>
                    {schonGesendet.has(m.id) ? <Badge tone="ok">gesendet</Badge> :
                      <button onClick={() => anMitglied(m)} disabled={laeuft} style={{ ...knopf, padding: "6px 11px", fontSize: 12.5, background: C.gold, color: "#fff", border: "none" }}>Senden</button>}
                  </div>
                ))}
              </div>
            </>
          )}

          {weg === "extern" && (
            <div style={{ display: "grid", gap: 10 }}>
              <input value={email} onChange={(e) => { setEmail(e.target.value); setLink(""); }} placeholder="E-Mail, z. B. neue.mitarbeiterin@…" style={feld} />
              {dok.art !== "link" && (
                <label style={{ ...sys, fontSize: 13.5, color: C.espresso, display: "flex", gap: 8, alignItems: "center" }}>
                  Link gültig für
                  <select value={tage} onChange={(e) => { setTage(Number(e.target.value)); setLink(""); }} style={{ ...feld, width: "auto", padding: "6px 10px" }}>
                    {[1, 3, 7, 14, 30].map((t) => <option key={t} value={t}>{t} {t === 1 ? "Tag" : "Tage"}</option>)}
                  </select>
                </label>
              )}
              {!link ? <button onClick={extern} disabled={laeuft} style={{ ...knopf, background: C.gold, color: "#fff", border: "none", justifySelf: "start" }}>Link erstellen</button> : (
                <>
                  <input readOnly value={link} onFocus={(e) => e.target.select()} style={{ ...feld, fontSize: 12.5 }} />
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <a href={`mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(`smile2go · ${dok.titel}`)}&body=${encodeURIComponent(mailBody())}`}
                      style={{ ...knopf, background: C.gold, color: "#fff", border: "none", textDecoration: "none" }}>✉️ In Mail öffnen</a>
                    <button onClick={kopieren} style={knopf}>Link kopieren</button>
                  </div>
                </>
              )}
              <Hinweis>„In Mail öffnen“ startet dein Mailprogramm mit fertigem Text — du schickst selbst ab. Wer den Link hat, kann die Datei bis zum Ablauf öffnen.</Hinweis>
            </div>
          )}

          {meldung && <p style={{ ...sys, fontSize: 13.5, color: meldung.startsWith("Fehler") ? C.rot : C.sage, margin: "10px 0 0" }}>{meldung}</p>}

          {fr.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <Eyebrow>Bisher gesendet</Eyebrow>
              {fr.map((f) => (
                <div key={f.id} style={{ ...sys, fontSize: 12.5, color: C.ink, padding: "4px 0", display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <span style={{ color: C.espresso, wordBreak: "break-all" }}>{f.email}</span>
                  <span>· {datum(f.gesendet)}</span>
                  {!f.user_id ? <Badge tone="warn">extern</Badge> : f.bestaetigt ? <Badge tone="ok">bestätigt</Badge> : f.geoeffnet ? <Badge tone="gold">geöffnet</Badge> : <Badge tone="rose">ungeöffnet</Badge>}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>,
    document.body
  );
}

function Sessions() {
  const [liste, setListe] = useState(null);
  useEffect(() => { adminSessions().then(setListe); }, []);
  return (
    <Card>
      <Eyebrow>📅 Sessions ab heute</Eyebrow>
      {liste === null ? <Leer>Lade …</Leer> : liste.length === 0 ? <Leer>Keine anstehenden Sessions.</Leer> : liste.map((b, i) => (
        <div key={i} style={{ display: "flex", gap: 12, alignItems: "center", padding: "11px 4px", borderBottom: `1px solid ${C.line}`, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "Georgia, serif", fontSize: 16, color: C.plum, minWidth: 150 }}>{datumZeit(b.beginn)}</span>
          <div style={{ flex: 1, minWidth: 140 }}>
            <div style={{ ...sys, fontWeight: 700, fontSize: 15, color: C.espresso }}>{b.klientin || "Klientin"} <span style={{ fontWeight: 400, color: C.ink }}>bei {b.coach || "Coachin"}</span></div>
            <div style={{ ...sys, fontSize: 11.5, color: C.ink }}>{b.dauer_min} Min · {b.kanal}{b.kanal === "video" && !b.hat_videolink ? " · ⚠ noch kein Videolink" : ""}</div>
          </div>
          <Badge tone={b.status === "gebucht" ? "ok" : b.status === "erledigt" ? "gold" : "rot"}>{b.status}</Badge>
        </div>
      ))}
      <Hinweis>Erinnerungen gehen automatisch 24 h und 1 h vorher per Push an Klientin und Coachin.</Hinweis>
    </Card>
  );
}

// ── Empfehlungen: „Kennst du eine Coachin?“ ────────────────────────────────
// Mitglieder empfehlen eine Coachin; das Team pflegt hier den Status.
// 10 € Dankeschön, sobald die Coachin Mitglied mit Paket ist und 3 Monate bleibt.
const EMPF_STATUS = {
  empfohlen: ["Empfohlen", "gold"], mitglied: ["Mitglied", "rose"], faellig: ["10 € fällig", "warn"],
  ausgezahlt: ["Ausgezahlt", "ok"], abgelehnt: ["Kein Abschluss", "rot"],
};
const euro = (cent) => (Number(cent || 0) / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
// „YYYY-MM-DD“ als lokales Datum lesen — new Date("2026-12-06") wäre UTC
const tagLokal = (iso) => { const [j, m, t] = String(iso).slice(0, 10).split("-").map(Number); return new Date(j, m - 1, t); };
// + 3 Kalendermonate; gibt es den Tag im Zielmonat nicht (30.11. → Februar), gilt dessen letzter Tag
const dreiMonateNach = (iso) => {
  const d = tagLokal(iso);
  const ziel = new Date(d.getFullYear(), d.getMonth() + 3, 1);
  const letzter = new Date(ziel.getFullYear(), ziel.getMonth() + 1, 0).getDate();
  ziel.setDate(Math.min(d.getDate(), letzter));
  return ziel;
};

function Empfehlungen() {
  const [liste, setListe] = useState(null);
  const [filter, setFilter] = useState("alle");
  const [busy, setBusy] = useState("");
  const [meldung, setMeldung] = useState("");
  const laden = () => adminEmpfehlungen().then(setListe);
  useEffect(() => { laden(); }, []);

  const setzen = async (e, status, frage) => {
    if (busy) return;
    if (frage && !window.confirm(frage)) return;
    setBusy(e.id); setMeldung("");
    const ok = await adminEmpfehlungSetzen(e.id, { status });
    if (!ok) setMeldung("Speichern hat nicht geklappt.");
    await laden();
    setBusy("");
  };

  const heute = new Date(); heute.setHours(0, 0, 0, 0);
  const erreicht = (e) => e.status === "mitglied" && e.mitglied_seit && dreiMonateNach(e.mitglied_seit) <= heute;
  const anzahl = (st) => (liste || []).filter((e) => e.status === st).length;
  const gefiltert = (liste || []).filter((e) => filter === "alle" || e.status === filter);
  const reif = (liste || []).filter(erreicht).length;
  const knopf = { ...sys, fontSize: 13, fontWeight: 700, padding: "8px 13px", borderRadius: 16, cursor: "pointer", minHeight: 36, border: `1.5px solid ${C.line}`, background: C.card, color: C.espresso };
  const voll = (farbe) => ({ ...knopf, border: "none", background: farbe, color: "#fff" });

  return (
    <>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
        <Kpi t="Empfohlen" v={zahl(anzahl("empfohlen"))} s="Team nimmt Kontakt auf" />
        <Kpi t="Mitglied" v={zahl(anzahl("mitglied"))} s={reif ? `${zahl(reif)}× 3 Monate erreicht` : "3 Monate laufen"} accent={reif ? "#9A6A1F" : undefined} />
        <Kpi t="Fällig" v={zahl(anzahl("faellig"))} s="Dankeschön auszahlen" accent={anzahl("faellig") ? C.plum : undefined} />
        <Kpi t="Ausgezahlt" v={zahl(anzahl("ausgezahlt"))} s={euro((liste || []).filter((e) => e.status === "ausgezahlt").reduce((n, e) => n + Number(e.praemie_cent || 0), 0))} />
        <Kpi t="Kein Abschluss" v={zahl(anzahl("abgelehnt"))} s="abgelehnt" />
      </div>

      <Card>
        <Eyebrow color={C.plum}>🤝 Empfehlungen · „Kennst du eine Coachin?“</Eyebrow>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10, alignItems: "center" }}>
          {[["alle", `Alle (${(liste || []).length})`], ...Object.entries(EMPF_STATUS).map(([key, [label]]) => [key, `${label} (${anzahl(key)})`])].map(([key, label]) => (
            <button key={key} onClick={() => setFilter(key)} style={{ ...knopf, background: filter === key ? C.goldPale : C.card, borderColor: filter === key ? C.gold : C.line }}>{label}</button>
          ))}
          {meldung && <span style={{ ...sys, fontSize: 13, color: C.rot }}>{meldung}</span>}
        </div>

        {liste === null ? <Leer>Lade …</Leer> : liste.length === 0 ? <Leer>Noch keine Empfehlungen.</Leer> : gefiltert.length === 0 ? <Leer>Keine Empfehlungen mit diesem Status.</Leer> : gefiltert.map((e) => {
          const [label, ton] = EMPF_STATUS[e.status] || [e.status, "gold"];
          const reifJetzt = erreicht(e);
          return (
            <div key={e.id} style={{ padding: "13px 4px", borderBottom: `1px solid ${C.line}`, opacity: busy === e.id ? 0.6 : 1 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ ...sys, fontWeight: 700, fontSize: 15, color: C.espresso, wordBreak: "break-word" }}>{e.coachin_name}</span>
                <Badge tone={ton}>{label}</Badge>
                <span style={{ ...sys, fontSize: 12.5, color: C.ink }}>Dankeschön {euro(e.praemie_cent)}</span>
              </div>
              <div style={{ ...sys, fontSize: 13, color: C.ink, marginTop: 4, lineHeight: 1.55, wordBreak: "break-word" }}>
                Kontakt: <span style={{ color: C.espresso }}>{e.kontakt || "–"}</span> · Thema: <span style={{ color: C.espresso }}>{e.thema || "–"}</span><br />
                Eingetragen am {datum(e.created_at)} · Mitglied {String(e.user_id || "").slice(0, 8)}
                {e.mitglied_seit && e.status !== "mitglied" && <> · Mitglied seit {datum(tagLokal(e.mitglied_seit))}</>}
              </div>
              {e.status === "mitglied" && (
                <div style={{ ...sys, fontSize: 13, marginTop: 6, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", color: C.espresso }}>
                  {e.mitglied_seit
                    ? <span>Mitglied seit {datum(tagLokal(e.mitglied_seit))} · 3 Monate am {datum(dreiMonateNach(e.mitglied_seit))}</span>
                    : <span>Mitglied — Datum fehlt</span>}
                  {reifJetzt && <Badge tone="warn">⏰ 3 Monate erreicht — {euro(e.praemie_cent)} fällig</Badge>}
                </div>
              )}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 9 }}>
                {e.status === "empfohlen" && (
                  <>
                    <button disabled={!!busy} onClick={() => setzen(e, "mitglied")} style={voll(C.sage)}>Ist Mitglied mit Paket</button>
                    <button disabled={!!busy} onClick={() => setzen(e, "abgelehnt")} style={knopf}>Kein Abschluss</button>
                  </>
                )}
                {e.status === "mitglied" && (
                  <>
                    <button disabled={!!busy} onClick={() => setzen(e, "faellig", reifJetzt ? null : "Die 3 Monate sind laut Datum noch nicht erreicht. Trotzdem als fällig markieren?")} style={reifJetzt ? voll(C.plum) : knopf}>3 Monate erreicht · {euro(e.praemie_cent)} fällig</button>
                    <button disabled={!!busy} onClick={() => setzen(e, "empfohlen")} style={knopf}>Zurück auf empfohlen</button>
                  </>
                )}
                {e.status === "faellig" && (
                  <button disabled={!!busy} onClick={() => setzen(e, "ausgezahlt", `${euro(e.praemie_cent)} für die Empfehlung „${e.coachin_name}“ wirklich als ausgezahlt markieren?`)} style={voll(C.plum)}>{euro(e.praemie_cent)} ausgezahlt</button>
                )}
                {(e.status === "ausgezahlt" || e.status === "abgelehnt") && (
                  <button disabled={!!busy} onClick={() => setzen(e, "empfohlen", e.status === "ausgezahlt" ? "Diese Empfehlung ist bereits ausgezahlt. Wirklich zurück auf empfohlen setzen?" : null)} style={knopf}>Zurück auf empfohlen</button>
                )}
              </div>
            </div>
          );
        })}
        <Hinweis>Ablauf: empfohlen → Mitglied mit Paket → nach 3 Monaten fällig → ausgezahlt. Die Auszahlung selbst passiert außerhalb der App — hier wird sie nur festgehalten. „Zurück auf empfohlen“ löscht das Mitglied-seit-Datum.</Hinweis>
      </Card>
    </>
  );
}

// Coachin wird man nur mit einem Code von hier. Jeder Code ist einmal
// einloesbar — die Liste zeigt, wer ihn wann benutzt hat.
function CoachCodes() {
  const [liste, setListe] = useState(null);
  const [notiz, setNotiz] = useState("");
  const [tage, setTage] = useState("");
  const [neu, setNeu] = useState("");
  const [kopiert, setKopiert] = useState("");
  const laden = () => adminCoachCodes().then(setListe);
  useEffect(() => { laden(); }, []);

  const erzeugen = async () => {
    const t = parseInt(tage, 10);
    const code = await adminCoachCodeErzeugen(notiz.trim(), Number.isFinite(t) && t > 0 ? t : null);
    if (code) { setNeu(code); setNotiz(""); setTage(""); laden(); }
  };
  const kopieren = async (code) => {
    try { await navigator.clipboard.writeText(code); setKopiert(code); setTimeout(() => setKopiert(""), 1500); } catch {}
  };
  const status = (c) => c.eingeloest_am ? ["eingelöst", "ok"]
    : !c.aktiv ? ["gesperrt", "rot"]
    : c.gueltig_bis && new Date(c.gueltig_bis) < new Date() ? ["abgelaufen", "warn"]
    : ["offen", "gold"];
  const feld = { ...sys, fontSize: 14.5, padding: "10px 12px", borderRadius: 12, border: `1px solid ${C.line}`, background: "#fff", color: C.espresso, outline: "none", minHeight: 42 };
  const knopf = { ...sys, fontSize: 13.5, fontWeight: 700, padding: "9px 14px", borderRadius: 16, cursor: "pointer", minHeight: 40 };

  return (
    <>
      <Card style={{ marginBottom: 16 }}>
        <Eyebrow color={C.plum}>🔑 Neuen Coach-Code erzeugen</Eyebrow>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input value={notiz} onChange={(e) => setNotiz(e.target.value)} placeholder="Für wen? z. B. Cindy · Trauer" style={{ ...feld, flex: "2 1 220px" }} />
          <input value={tage} onChange={(e) => setTage(e.target.value.replace(/\D/g, ""))} placeholder="gültig Tage (leer = unbegrenzt)" inputMode="numeric" style={{ ...feld, flex: "1 1 160px" }} />
          <button onClick={erzeugen} style={{ ...knopf, border: "none", background: C.gold, color: "#fff" }}>Code erzeugen</button>
        </div>
        {neu && (
          <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 19, letterSpacing: 1.5, color: C.espresso, background: C.goldPale, borderRadius: 10, padding: "8px 12px" }}>{neu}</span>
            <button onClick={() => kopieren(neu)} style={{ ...knopf, border: `1.5px solid ${C.line}`, background: C.card, color: C.espresso }}>{kopiert === neu ? "Kopiert ✓" : "Kopieren"}</button>
          </div>
        )}
        <Hinweis>Jeder Code ist genau einmal einlösbar — bei der Registrierung („Ich bin Coachin“) oder später im Profil.</Hinweis>
      </Card>

      <Card>
        <Eyebrow color={C.plum}>Alle Coach-Codes</Eyebrow>
        {liste === null ? <Leer>Lade …</Leer> : liste.length === 0 ? <Leer>Noch keine Codes.</Leer> : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", ...sys, fontSize: 13.5 }}>
              <thead>
                <tr style={{ textAlign: "left", color: C.ink }}>
                  {["Code", "Für", "Erstellt", "Status", "Eingelöst von", ""].map((h) => <th key={h} style={{ padding: "8px 6px", borderBottom: `1px solid ${C.line}`, fontWeight: 600 }}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {liste.map((c) => {
                  const [st, ton] = status(c);
                  return (
                    <tr key={c.code} style={{ borderBottom: `1px solid ${C.line}` }}>
                      <td style={{ padding: "9px 6px", fontFamily: "ui-monospace, Menlo, monospace", color: C.espresso, whiteSpace: "nowrap" }}>
                        <button onClick={() => kopieren(c.code)} title="Kopieren" style={{ all: "unset", cursor: "pointer" }}>{c.code}{kopiert === c.code ? " ✓" : ""}</button>
                      </td>
                      <td style={{ padding: "9px 6px", color: C.espresso }}>{c.notiz || "–"}</td>
                      <td style={{ padding: "9px 6px", color: C.ink, whiteSpace: "nowrap" }}>{datum(c.erstellt_am)}{c.gueltig_bis ? ` · bis ${datum(c.gueltig_bis)}` : ""}</td>
                      <td style={{ padding: "9px 6px" }}><Badge tone={ton}>{st}</Badge></td>
                      <td style={{ padding: "9px 6px", color: C.espresso }}>{c.eingeloest_email ? `${c.eingeloest_email} · ${datum(c.eingeloest_am)}` : "–"}</td>
                      <td style={{ padding: "9px 6px", textAlign: "right" }}>
                        {!c.eingeloest_am && (
                          <button onClick={async () => { await adminCoachCodeUmschalten(c.code, !c.aktiv); laden(); }}
                            style={{ ...knopf, fontSize: 12.5, padding: "6px 11px", minHeight: 32, border: `1.5px solid ${C.line}`, background: C.card, color: c.aktiv ? C.rot : C.espresso }}>
                            {c.aktiv ? "Sperren" : "Freigeben"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

/* s2go Radio: Stücke hochladen, umsortieren, entfernen. Das Radio in der
   Mitglieder-App spielt sie in dieser Reihenfolge, im Kreis. */
/* ── Urheberschaft: Fingerabdruck-Register für Inhalte ─────────────────────
   Jede Datei bekommt einen SHA-256-Fingerabdruck mit Zeitpunkt, Urheberin und
   erteilten Rechten. Die Datei selbst wird nicht hochgeladen. Optional wird
   der Fingerabdruck per OpenTimestamps in der Bitcoin-Blockchain versiegelt. */
const ART_ICON = { video: "🎬", foto: "🖼️", audio: "🎧", text: "📝", dokument: "📄", datei: "📦" };
const fpGroesse = (b) => (b == null ? "–" : b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);

function Urheberschaft() {
  const [liste, setListe] = useState(undefined);
  const [fehler, setFehler] = useState("");
  const [laedt, setLaedt] = useState("");
  const [entwurf, setEntwurf] = useState([]);          // gerechnete, noch nicht gespeicherte Dateien
  const [form, setForm] = useState({ urheberin: "", rechte_bei: "Urheberin", erlaubnis_app: true, erlaubnis_ki: false, erlaubnis_werbung: false, umsatz_anteil: 70, vertrag: "", notiz: "", versiegeln: true, einstiegswerk: false, plattform: "smile2go" });
  const [pruefung, setPruefung] = useState(null);       // { name, hash, treffer: [] }
  const [suche, setSuche] = useState("");
  const [profile, setProfile] = useState([]);           // Expertinnen-Profile
  const [profil, setProfil] = useState(null);           // Profil in Bearbeitung
  const PROFIL_LEER = { name: "", email: "", rechte_bei: "Urheberin", erlaubnis_app: true, erlaubnis_ki: false, erlaubnis_werbung: false, umsatz_anteil: 70, vertrag: "", notiz: "" };
  const [wissen, setWissen] = useState([]);             // ilho-Wissen mit Quelle
  const [wissenNeu, setWissenNeu] = useState(null);     // { quelle: Register-Zeile, thema, inhalt }
  const wissenLaden = () => ilhoWissenListe().then(setWissen).catch(() => setWissen([]));
  const wissenSpeichern = async () => {
    if (!wissenNeu.thema.trim() || wissenNeu.inhalt.trim().length < 20) { setFehler("Thema und mindestens 20 Zeichen Inhalt angeben."); return; }
    setFehler(""); setLaedt("Speichere Wissen …");
    try { await ilhoWissenAnlegen({ fingerabdruck_id: wissenNeu.quelle.id, thema: wissenNeu.thema.trim(), inhalt: wissenNeu.inhalt.trim() }); setWissenNeu(null); wissenLaden(); }
    catch (e) { setFehler(e.message); }
    setLaedt("");
  };
  const wissenSperre = async (w) => { try { await ilhoWissenSperren(w.id, !w.gesperrt_am); wissenLaden(); } catch (e) { setFehler(e.message); } };
  const profileLaden = () => expertinProfile().then(setProfile).catch(() => setProfile([]));
  const passendesProfil = profile.find((p) => p.name.toLowerCase() === form.urheberin.trim().toLowerCase());

  const profilSpeichern = async () => {
    if (!profil.name.trim()) { setFehler("Das Profil braucht einen Namen."); return; }
    setFehler(""); setLaedt("Speichere Profil …");
    try {
      const { email, ...rest } = profil;
      const konto = email?.trim() ? await expertinKontoSuchen(email) : null;
      if (email?.trim() && !konto) throw new Error(`Kein Konto mit der E-Mail ${email.trim()} gefunden. Ohne E-Mail speichern oder Schreibweise prüfen.`);
      await expertinProfilSpeichern({
        ...rest, name: profil.name.trim(), email: email?.trim() || null, user_id: konto?.id ?? (email?.trim() ? profil.user_id : null) ?? null,
        umsatz_anteil: profil.umsatz_anteil === "" || profil.umsatz_anteil == null ? null : Number(profil.umsatz_anteil),
        vertrag: profil.vertrag?.trim() || null, notiz: profil.notiz?.trim() || null,
      });
      setProfil(null); profileLaden();
    } catch (e) { setFehler(e.message); }
    setLaedt("");
  };
  const karte = (p) => urheberKarteDrucken({ name: p.name, profil: p, eintraege: (liste || []).filter((z) => (p.user_id && z.urheberin_id === p.user_id) || (z.urheberin || "").toLowerCase() === p.name.toLowerCase()) });

  const neuLaden = () => adminFingerabdruecke().then(setListe).catch((e) => { setFehler(e.message.includes("inhalt_fingerabdruck") ? "Die Tabelle fehlt noch — Migration 20261208_inhalt_fingerabdruck.sql einspielen." : e.message); setListe([]); });
  useEffect(() => { neuLaden(); profileLaden(); wissenLaden(); }, []);

  const rechnen = async (dateien) => {
    setFehler("");
    const neu = [];
    for (const d of Array.from(dateien || [])) {
      setLaedt(`Berechne Fingerabdruck von „${d.name}“ …`);
      try {
        if (d.size > 2e9) throw new Error("größer als 2 GB — bitte am Computer kleiner exportieren");
        neu.push({ datei: d, hash: await sha256(d), titel: d.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() });
      } catch (e) { setFehler(`${d.name}: ${e.message}`); }
    }
    setEntwurf((alt) => [...alt, ...neu]);
    setLaedt("");
  };

  const speichern = async () => {
    setFehler("");
    for (const e of entwurf) {
      setLaedt(`Speichere „${e.titel}“ …`);
      try {
        const zeile = await fingerabdruckEintragen({
          sha256: e.hash, titel: e.titel || e.datei.name, art: artAusMime(e.datei.type, e.datei.name),
          dateiname: e.datei.name, groesse: e.datei.size, mime: e.datei.type || null,
          urheberin: form.urheberin.trim() || null, rechte_bei: form.rechte_bei.trim() || "Urheberin",
          erlaubnis_app: form.erlaubnis_app, erlaubnis_ki: form.erlaubnis_ki, erlaubnis_werbung: form.erlaubnis_werbung,
          umsatz_anteil: form.umsatz_anteil === "" ? null : Number(form.umsatz_anteil),
          vertrag: form.vertrag.trim() || null, notiz: form.notiz.trim() || null, quelle: "admin",
          einstiegswerk: !!form.einstiegswerk, plattform: form.plattform || "smile2go",
        });
        if (form.versiegeln) await versiegeln(zeile, true);
      } catch (x) { setFehler(`${e.titel}: ${x.message}`); }
    }
    setEntwurf([]); setLaedt(""); neuLaden();
  };

  const versiegeln = async (z, still = false) => {
    if (!still) { setFehler(""); setLaedt(`Versiegele „${z.titel}“ …`); }
    try {
      const { beleg, kalender } = await otsVersiegeln(z.sha256);
      await fingerabdruckAendern(z.id, { ots_beleg: beleg, ots_kalender: kalender, ots_am: new Date().toISOString() });
    } catch (e) { setFehler(`Blockchain-Siegel für „${z.titel}“: ${e.message}. Der Fingerabdruck ist trotzdem gespeichert.`); }
    if (!still) { setLaedt(""); neuLaden(); }
  };

  const pruefen = async (d) => {
    if (!d) return;
    setFehler(""); setLaedt(`Prüfe „${d.name}“ …`);
    try { const hash = await sha256(d); setPruefung({ name: d.name, hash, treffer: await fingerabdruckSuchen(hash) }); }
    catch (e) { setFehler(e.message); }
    setLaedt("");
  };

  const urkunde = (z) => {
    const w = window.open("", "_blank");
    if (!w) return;
    const esc = (t) => String(t ?? "–").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const ja = (b) => (b ? "ja" : "nein");
    w.document.write(`<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Urheberschafts-Nachweis · ${esc(z.titel)}</title>
<style>body{font-family:Georgia,serif;color:#2E2430;max-width:720px;margin:40px auto;padding:0 24px;line-height:1.5}h1{font-weight:400;font-size:26px;margin:0 0 4px}
.k{font-family:system-ui,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8E4C85;font-weight:700}table{width:100%;border-collapse:collapse;margin:18px 0;font-family:system-ui,sans-serif;font-size:13.5px}
td{border-bottom:1px solid #EFDFEC;padding:8px 6px;vertical-align:top}td:first-child{color:#7A6B7A;width:34%}code{font-size:12px;word-break:break-all}p.h{font-family:system-ui,sans-serif;font-size:11.5px;color:#7A6B7A}</style></head><body>
<div class="k">smile2go · Urheberschafts-Register</div><h1>Nachweis für „${esc(z.titel)}“</h1>
<table>
<tr><td>Fingerabdruck (SHA-256)</td><td><code>${esc(z.sha256)}</code></td></tr>
<tr><td>Eingetragen am</td><td>${esc(new Date(z.erfasst_am).toLocaleString("de-DE"))}</td></tr>
<tr><td>Datei</td><td>${esc(z.dateiname)} · ${esc(fpGroesse(z.groesse))} · ${esc(z.art)}</td></tr>
<tr><td>Urheberin</td><td>${esc(z.urheberin)}</td></tr>
<tr><td>Rechte bei</td><td>${esc(z.rechte_bei)}</td></tr>
<tr><td>Nutzung in smile2go</td><td>${ja(z.erlaubnis_app)}</td></tr>
<tr><td>KI-Training (ilho)</td><td>${ja(z.erlaubnis_ki)}</td></tr>
<tr><td>Werbung / Social Media</td><td>${ja(z.erlaubnis_werbung)}</td></tr>
<tr><td>Umsatzanteil Urheberin</td><td>${z.umsatz_anteil == null ? "–" : esc(z.umsatz_anteil) + " %"}</td></tr>
<tr><td>Vereinbarung</td><td>${esc(z.vertrag)}</td></tr>
<tr><td>Blockchain-Siegel</td><td>${z.ots_beleg ? `OpenTimestamps, angefragt am ${esc(new Date(z.ots_am).toLocaleString("de-DE"))} über ${esc(z.ots_kalender)}` : "keins"}</td></tr>
</table>
<p class="h">So prüft man: Die Originaldatei erneut durch SHA-256 rechnen (z. B. im Admin unter „Datei prüfen“ oder mit <code>shasum -a 256 datei</code>). Stimmt der Fingerabdruck überein, ist es genau diese Datei — jede kleinste Änderung ergäbe einen völlig anderen Wert.
${z.ots_beleg ? "Die zugehörige .ots-Datei zusammen mit der Originaldatei auf opentimestamps.org hochladen: Dort steht, seit wann die Datei nachweislich existiert." : ""}</p>
<p class="h">Dieser Nachweis belegt Existenz und Inhalt einer Datei zu einem Zeitpunkt. Er ersetzt keine rechtliche Prüfung.</p>
<script>window.print()</script></body></html>`);
    w.document.close();
  };

  const csv = () => {
    const kopf = ["Eingetragen", "Titel", "Art", "Datei", "Größe (Byte)", "SHA-256", "Urheberin", "Rechte bei", "App", "KI", "Werbung", "Anteil %", "Vereinbarung", "Siegel", "Quelle"];
    const zeilen = (liste || []).map((z) => [z.erfasst_am, z.titel, z.art, z.dateiname, z.groesse, z.sha256, z.urheberin, z.rechte_bei, z.erlaubnis_app ? "ja" : "nein", z.erlaubnis_ki ? "ja" : "nein", z.erlaubnis_werbung ? "ja" : "nein", z.umsatz_anteil ?? "", z.vertrag, z.ots_beleg ? "OpenTimestamps" : "", z.quelle]);
    alsCsv(`urheberschaft-${new Date().toISOString().slice(0, 10)}.csv`, [kopf, ...zeilen]);
  };

  const feld = { ...sys, fontSize: 14.5, padding: "9px 12px", borderRadius: 12, border: `1px solid ${C.line}`, background: "#fff", color: C.espresso, width: "100%", boxSizing: "border-box" };
  const haken = (key, text) => (
    <label style={{ ...sys, fontSize: 14, color: C.espresso, display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
      <input type="checkbox" checked={!!form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} /> {text}
    </label>
  );
  const knopf = (aktiv = true) => ({ ...sys, fontSize: 13.5, fontWeight: 700, padding: "8px 14px", borderRadius: 18, border: `1.5px solid ${C.gold}`, background: C.goldPale, color: C.espresso, cursor: aktiv ? "pointer" : "wait", opacity: aktiv ? 1 : 0.6 });
  const gefiltert = (liste || []).filter((z) => !suche || `${z.titel} ${z.urheberin} ${z.sha256} ${z.dateiname}`.toLowerCase().includes(suche.toLowerCase()));

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Card>
        <Eyebrow>Urheberschaft · Fingerabdruck-Register</Eyebrow>
        <p style={{ ...sys, fontSize: 14.5, color: C.ink, margin: "0 0 14px", lineHeight: 1.55 }}>
          Jede Datei bekommt einen unverwechselbaren Fingerabdruck (SHA-256) mit Datum, Urheberin und den erteilten Rechten. Die Datei bleibt auf deinem Gerät — gespeichert wird nur der Fingerabdruck.
          Mit Blockchain-Siegel (OpenTimestamps) lässt sich zusätzlich unabhängig beweisen, seit wann es die Datei gibt. Hochladen von Coachinnen-Material, Radio-Stücken und Team-Dokumenten trägt sich automatisch ein und wird binnen zehn Minuten von selbst versiegelt.
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <label style={{ ...sys, display: "inline-flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 700, padding: "10px 16px", borderRadius: 20, background: C.plum, color: "#fff", cursor: laedt ? "wait" : "pointer", opacity: laedt ? 0.6 : 1 }}>
            ＋ Dateien eintragen
            <input type="file" multiple disabled={!!laedt} style={{ display: "none" }} onChange={(e) => { rechnen(e.target.files); e.target.value = ""; }} />
          </label>
          <label style={{ ...knopf(!laedt), display: "inline-flex", alignItems: "center" }}>
            🔍 Datei prüfen
            <input type="file" disabled={!!laedt} style={{ display: "none" }} onChange={(e) => { pruefen(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {laedt && <span style={{ ...sys, fontSize: 13.5, color: C.ink }}>{laedt}</span>}
        </div>
        {fehler && <p style={{ ...sys, fontSize: 13.5, color: C.rot, margin: "10px 0 0" }}>{fehler}</p>}

        {pruefung && (
          <div style={{ marginTop: 14, padding: 14, borderRadius: 14, background: pruefung.treffer.length ? "#EAF6EC" : C.roseSoft }}>
            <div style={{ ...sys, fontSize: 14.5, fontWeight: 700, color: C.espresso }}>
              {pruefung.treffer.length ? `✓ „${pruefung.name}“ ist eingetragen` : `„${pruefung.name}“ ist nicht im Register`}
            </div>
            <div style={{ ...sys, fontSize: 12, color: C.ink, margin: "4px 0", wordBreak: "break-all" }}>{pruefung.hash}</div>
            {pruefung.treffer.map((z) => (
              <div key={z.id} style={{ ...sys, fontSize: 13.5, color: C.espresso }}>
                Zuerst eingetragen am {new Date(z.erfasst_am).toLocaleString("de-DE")} als „{z.titel}“{z.urheberin ? ` · Urheberin: ${z.urheberin}` : ""}{z.ots_beleg ? " · mit Blockchain-Siegel" : ""}
              </div>
            ))}
            {!pruefung.treffer.length && <div style={{ ...sys, fontSize: 13, color: C.ink }}>Schon ein einziges geändertes Byte (neu exportiert, zugeschnitten, komprimiert) ergibt einen anderen Fingerabdruck.</div>}
            <button onClick={() => setPruefung(null)} style={{ ...sys, marginTop: 8, fontSize: 13, background: "none", border: "none", color: C.plum, fontWeight: 700, padding: 0, cursor: "pointer" }}>Schließen</button>
          </div>
        )}
      </Card>

      {entwurf.length > 0 && (
        <Card>
          <Eyebrow>Neu eintragen · {entwurf.length} {entwurf.length === 1 ? "Datei" : "Dateien"}</Eyebrow>
          {entwurf.map((e, i) => (
            <div key={e.hash + i} style={{ display: "flex", gap: 8, alignItems: "center", padding: "6px 0", flexWrap: "wrap" }}>
              <span>{ART_ICON[artAusMime(e.datei.type, e.datei.name)]}</span>
              <input value={e.titel} onChange={(x) => setEntwurf(entwurf.map((y, k) => (k === i ? { ...y, titel: x.target.value } : y)))} style={{ ...feld, flex: 1, minWidth: 200, width: "auto" }} />
              <code style={{ ...sys, fontSize: 11.5, color: C.ink }}>{e.hash.slice(0, 16)}…</code>
              <span style={{ ...sys, fontSize: 12, color: C.ink }}>{fpGroesse(e.datei.size)}</span>
              <button aria-label="Entfernen" onClick={() => setEntwurf(entwurf.filter((_, k) => k !== i))} style={{ ...sys, background: "none", border: "none", color: C.rot, cursor: "pointer", fontSize: 16 }}>✕</button>
            </div>
          ))}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, marginTop: 12 }}>
            <label style={{ ...sys, fontSize: 12.5, color: C.ink }}>Urheberin (Name wie im Vertrag)<input value={form.urheberin} onChange={(e) => setForm({ ...form, urheberin: e.target.value })} placeholder="z. B. Anja Kretschmer" list="s2g-expertinnen" style={feld} /></label>
            <label style={{ ...sys, fontSize: 12.5, color: C.ink }}>Rechte bei<input value={form.rechte_bei} onChange={(e) => setForm({ ...form, rechte_bei: e.target.value })} style={feld} /></label>
            <label style={{ ...sys, fontSize: 12.5, color: C.ink }}>Umsatzanteil Urheberin (%)<input type="number" min="0" max="100" value={form.umsatz_anteil} onChange={(e) => setForm({ ...form, umsatz_anteil: e.target.value })} style={feld} /></label>
            <label style={{ ...sys, fontSize: 12.5, color: C.ink }}>Vereinbarung<input value={form.vertrag} onChange={(e) => setForm({ ...form, vertrag: e.target.value })} placeholder="z. B. Vereinbarung vom 06.12.2026" style={feld} /></label>
            <label style={{ ...sys, fontSize: 12.5, color: C.ink }}>Plattform<select value={form.plattform} onChange={(e) => setForm({ ...form, plattform: e.target.value })} style={feld}>
              <option value="smile2go">smile2go</option><option value="starkefrauenwiedu.de">starkefrauenwiedu.de</option><option value="ilhova.ai">ilhova.ai</option>
            </select></label>
          </div>
          <datalist id="s2g-expertinnen">{profile.map((p) => <option key={p.id} value={p.name} />)}</datalist>
          {passendesProfil && <p style={{ ...sys, fontSize: 13, color: C.sage, fontWeight: 700, margin: "10px 0 0" }}>✓ Profil „{passendesProfil.name}“ gefunden — Rechte, Umsatzanteil und Vereinbarung werden aus dem Profil übernommen.</p>}
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap", margin: "12px 0" }}>
            {haken("erlaubnis_app", "Nutzung in smile2go")}
            {haken("erlaubnis_ki", "KI-Training (ilho)")}
            {haken("erlaubnis_werbung", "Werbung / Social Media")}
            {haken("versiegeln", "Blockchain-Siegel (OpenTimestamps)")}
            {haken("einstiegswerk", "Einstiegswerk (bleibt dauerhaft, § 4a)")}
          </div>
          {form.einstiegswerk && <Hinweis>Einstiegswerk: höchstens eines je Urheberin, und nur mit eingetragener Vereinbarung. Es bleibt auch nach Rückzug oder Kontolöschung bestehen, ihr Name wird dann nicht mehr genannt. Bei mehreren Dateien bitte einzeln speichern.</Hinweis>}
          <input value={form.notiz} onChange={(e) => setForm({ ...form, notiz: e.target.value })} placeholder="Notiz (optional)" style={feld} />
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <button onClick={speichern} disabled={!!laedt} style={{ ...sys, fontSize: 14, fontWeight: 700, padding: "10px 18px", borderRadius: 20, border: "none", background: C.plum, color: "#fff", cursor: laedt ? "wait" : "pointer" }}>Fingerabdrücke speichern</button>
            <button onClick={() => setEntwurf([])} disabled={!!laedt} style={knopf(!laedt)}>Verwerfen</button>
          </div>
          <Hinweis>Nur Häkchen setzen, die die Urheberin schriftlich erteilt hat. KI-Training ist ein eigenes Recht und muss ausdrücklich vereinbart sein.</Hinweis>
        </Card>
      )}

      <Card>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
          <Eyebrow>Expertinnen &amp; Coachinnen · {profile.length}</Eyebrow>
          <div style={{ flex: 1 }} />
          {!profil && <button onClick={() => setProfil({ ...PROFIL_LEER })} style={knopf()}>＋ Expertin oder Coachin anlegen</button>}
        </div>
        <p style={{ ...sys, fontSize: 13.5, color: C.ink, margin: "0 0 10px", lineHeight: 1.5 }}>
          Rechte und Umsatzanteil einmal je Expertin oder Coachin festlegen. Alles, was sie danach hochlädt oder was du unter ihrem Namen einträgst, übernimmt diese Werte von selbst und wird automatisch versiegelt.
        </p>
        {profil && (
          <div style={{ padding: 14, borderRadius: 14, background: C.roseSoft, marginBottom: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
              <label style={{ ...sys, fontSize: 12.5, color: C.ink }}>Name (wie im Vertrag)<input value={profil.name} onChange={(e) => setProfil({ ...profil, name: e.target.value })} placeholder="z. B. Anja Kretschmer" style={feld} /></label>
              <label style={{ ...sys, fontSize: 12.5, color: C.ink }}>E-Mail ihres smile2go-Kontos (optional)<input type="email" value={profil.email || ""} onChange={(e) => setProfil({ ...profil, email: e.target.value })} placeholder="verknüpft ihre eigenen Uploads" style={feld} /></label>
              <label style={{ ...sys, fontSize: 12.5, color: C.ink }}>Rechte bei<input value={profil.rechte_bei} onChange={(e) => setProfil({ ...profil, rechte_bei: e.target.value })} style={feld} /></label>
              <label style={{ ...sys, fontSize: 12.5, color: C.ink }}>Umsatzanteil Urheberin (%)<input type="number" min="0" max="100" value={profil.umsatz_anteil ?? ""} onChange={(e) => setProfil({ ...profil, umsatz_anteil: e.target.value })} style={feld} /></label>
              <label style={{ ...sys, fontSize: 12.5, color: C.ink }}>Vereinbarung<input value={profil.vertrag || ""} onChange={(e) => setProfil({ ...profil, vertrag: e.target.value })} placeholder="z. B. Vereinbarung vom 06.12.2026" style={feld} /></label>
            </div>
            <div style={{ display: "flex", gap: 18, flexWrap: "wrap", margin: "12px 0" }}>
              {[["erlaubnis_app", "Nutzung in smile2go"], ["erlaubnis_ki", "KI-Training (ilho)"], ["erlaubnis_werbung", "Werbung / Social Media"]].map(([k, t]) => (
                <label key={k} style={{ ...sys, fontSize: 14, color: C.espresso, display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                  <input type="checkbox" checked={!!profil[k]} onChange={(e) => setProfil({ ...profil, [k]: e.target.checked })} /> {t}
                </label>
              ))}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={profilSpeichern} disabled={!!laedt} style={{ ...sys, fontSize: 14, fontWeight: 700, padding: "10px 18px", borderRadius: 20, border: "none", background: C.plum, color: "#fff", cursor: laedt ? "wait" : "pointer" }}>Profil speichern</button>
              <button onClick={() => setProfil(null)} disabled={!!laedt} style={knopf(!laedt)}>Abbrechen</button>
            </div>
            <Hinweis>Änderungen am Profil gelten für neue Einträge. Bereits eingetragene Werke behalten die Rechte, die am Tag des Eintrags galten.</Hinweis>
          </div>
        )}
        {profile.length === 0 && !profil ? <Leer>Noch keine Expertin oder Coachin angelegt.</Leer> : profile.map((p, i) => {
          const werke = (liste || []).filter((z) => (p.user_id && z.urheberin_id === p.user_id) || (z.urheberin || "").toLowerCase() === p.name.toLowerCase()).length;
          return (
            <div key={p.id} style={{ display: "flex", gap: 10, alignItems: "center", padding: "10px 0", borderTop: i ? `1px solid ${C.line}` : "none", flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ ...sys, fontSize: 14.5, fontWeight: 700, color: C.espresso }}>{p.name}</div>
                <div style={{ ...sys, fontSize: 12, color: C.ink }}>{werke} {werke === 1 ? "Werk" : "Werke"}{p.email ? ` · ${p.email}` : " · ohne Konto"}{p.vertrag ? ` · ${p.vertrag}` : ""}</div>
              </div>
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                {p.erlaubnis_app && <Badge tone="ok">App</Badge>}
                {p.erlaubnis_ki && <Badge tone="rose">KI</Badge>}
                {p.erlaubnis_werbung && <Badge tone="gold">Werbung</Badge>}
                {p.umsatz_anteil != null && <Badge tone="gold">{p.umsatz_anteil} %</Badge>}
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => karte(p)} style={knopf()}>Karte</button>
                <button onClick={() => setProfil({ ...p })} style={knopf()}>Ändern</button>
              </div>
            </div>
          );
        })}
      </Card>

      <Card>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
          <Eyebrow>Register{liste ? ` · ${liste.length}` : ""}</Eyebrow>
          <div style={{ flex: 1 }} />
          <input value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Suchen: Titel, Urheberin, Fingerabdruck …" style={{ ...feld, width: 260 }} />
          {!!liste?.length && <button onClick={csv} style={knopf()}>CSV</button>}
        </div>
        {liste === undefined ? <Leer>Lade …</Leer> : gefiltert.length === 0 ? <Leer>{liste.length ? "Nichts gefunden." : "Noch keine Einträge."}</Leer> : gefiltert.map((z, i) => (
          <div key={z.id} style={{ display: "flex", gap: 10, alignItems: "center", padding: "10px 0", borderTop: i ? `1px solid ${C.line}` : "none", flexWrap: "wrap" }}>
            <span style={{ fontSize: 20 }}>{ART_ICON[z.art] || "📦"}</span>
            <div style={{ flex: 1, minWidth: 220 }}>
              <div style={{ ...sys, fontSize: 14.5, fontWeight: 700, color: C.espresso }}>{z.titel}</div>
              <div style={{ ...sys, fontSize: 12, color: C.ink }}>
                {datum(z.erfasst_am)} · {z.urheberin || "Urheberin offen"} · {fpGroesse(z.groesse)} · <code title={z.sha256}>{z.sha256.slice(0, 12)}…</code>
              </div>
            </div>
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
              {z.einstiegswerk && <Badge tone="gold">Einstiegswerk</Badge>}
              {z.plattform && z.plattform !== "smile2go" && <Badge tone="ok">{z.plattform}</Badge>}
              {z.erlaubnis_app && <Badge tone="ok">App</Badge>}
              {z.erlaubnis_ki && <Badge tone="rose">KI</Badge>}
              {z.erlaubnis_werbung && <Badge tone="gold">Werbung</Badge>}
              {z.umsatz_anteil != null && <Badge tone="gold">{z.umsatz_anteil} %</Badge>}
              {z.ots_beleg ? <Badge tone="ok">⛓ Siegel</Badge> : <Badge tone="warn">Siegel folgt</Badge>}
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {z.ots_beleg
                ? <button onClick={() => herunterladen(otsDatei(z.sha256, z.ots_beleg), `${(z.dateiname || z.titel).replace(/[^\w.\-]+/g, "_")}.ots`)} style={knopf()}>.ots</button>
                : <button onClick={() => versiegeln(z)} disabled={!!laedt} style={knopf(!laedt)}>Versiegeln</button>}
              <button onClick={() => urkunde(z)} style={knopf()}>Nachweis</button>
              {z.erlaubnis_ki && <button onClick={() => setWissenNeu({ quelle: z, thema: "", inhalt: "" })} style={knopf()}>＋ ilho-Wissen</button>}
            </div>
          </div>
        ))}
        <Hinweis>Einträge lassen sich nicht löschen, und Fingerabdruck, Datum und Größe sind nachträglich unveränderlich — so bleibt das Register als Beweis brauchbar. Ein Blockchain-Siegel ist nach einigen Stunden endgültig; die .ots-Datei prüft man mit der Originaldatei auf opentimestamps.org.</Hinweis>
      </Card>

      <Card>
        <Eyebrow>ilho-Wissen mit Quelle · {wissen.length}</Eyebrow>
        <p style={{ ...sys, fontSize: 13.5, color: C.ink, margin: "0 0 10px", lineHeight: 1.5 }}>
          Was ilho aus Inhalten deiner Expertinnen und Coachinnen weiß, steht hier — mit Quelle. Das KI-Modell wird damit nicht trainiert: es bekommt beim Antworten nur passende Zeilen, deren Quelle gerade eine KI-Erlaubnis hat. Nimmt eine Urheberin die Erlaubnis zurück, ist ihr Wissen sofort draußen. Neues Wissen legst du im Register über „＋ ilho-Wissen“ an (nur bei Einträgen mit KI-Erlaubnis).
        </p>
        {wissenNeu && (
          <div style={{ padding: 14, borderRadius: 14, background: C.roseSoft, marginBottom: 10 }}>
            <div style={{ ...sys, fontSize: 13, color: C.ink, marginBottom: 8 }}>Quelle: <b>{wissenNeu.quelle.titel}</b>{wissenNeu.quelle.urheberin ? ` · ${wissenNeu.quelle.urheberin}` : ""}</div>
            <input value={wissenNeu.thema} onChange={(e) => setWissenNeu({ ...wissenNeu, thema: e.target.value })} placeholder="Thema, z. B. Grenzen setzen im Beruf" style={feld} />
            <textarea value={wissenNeu.inhalt} onChange={(e) => setWissenNeu({ ...wissenNeu, inhalt: e.target.value.slice(0, 2000) })} rows={5}
              placeholder="Der Kern in eigenen Worten (kein wörtlicher Auszug): Was sagt die Expertin dazu, was hilft, was rät sie?" style={{ ...feld, marginTop: 8, resize: "vertical", lineHeight: 1.5 }} />
            <div style={{ display: "flex", gap: 10, marginTop: 10, alignItems: "center" }}>
              <button onClick={wissenSpeichern} disabled={!!laedt} style={{ ...sys, fontSize: 14, fontWeight: 700, padding: "10px 18px", borderRadius: 20, border: "none", background: C.plum, color: "#fff", cursor: laedt ? "wait" : "pointer" }}>Wissen speichern</button>
              <button onClick={() => setWissenNeu(null)} disabled={!!laedt} style={knopf(!laedt)}>Abbrechen</button>
              <span style={{ ...sys, fontSize: 12, color: C.ink }}>{wissenNeu.inhalt.length} / 2000</span>
            </div>
          </div>
        )}
        {wissen.length === 0 ? <Leer>Noch kein Wissen hinterlegt.</Leer> : wissen.map((w, i) => {
          const quelle = (liste || []).find((z) => z.id === w.fingerabdruck_id);
          const aktiv = !w.gesperrt_am && quelle?.erlaubnis_ki !== false;
          return (
            <div key={w.id} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "10px 0", borderTop: i ? `1px solid ${C.line}` : "none", flexWrap: "wrap", opacity: aktiv ? 1 : 0.6 }}>
              <div style={{ flex: 1, minWidth: 240 }}>
                <div style={{ ...sys, fontSize: 14.5, fontWeight: 700, color: C.espresso }}>{w.thema}</div>
                <div style={{ ...sys, fontSize: 13, color: C.ink, lineHeight: 1.45 }}>{w.inhalt.length > 180 ? w.inhalt.slice(0, 180) + " …" : w.inhalt}</div>
                <div style={{ ...sys, fontSize: 12, color: C.ink, marginTop: 4 }}>Quelle: {quelle?.titel || "–"} · {w.urheberin || "Urheberin offen"} · {w.nutzungen}× genutzt</div>
              </div>
              {aktiv ? <Badge tone="ok">aktiv</Badge> : <Badge tone="warn">{w.gesperrt_am ? "gesperrt" : "Erlaubnis fehlt"}</Badge>}
              <button onClick={() => wissenSperre(w)} style={knopf()}>{w.gesperrt_am ? "Freigeben" : "Sperren"}</button>
            </div>
          );
        })}
      </Card>
    </div>
  );
}

function Radio() {
  const [liste, setListe] = useState(undefined);
  const [laedt, setLaedt] = useState("");
  const [fehler, setFehler] = useState("");
  const [loeschFrage, setLoeschFrage] = useState(null);
  const [spielt, setSpielt] = useState(null);
  const [speichert, setSpeichert] = useState(false);   // Reihenfolge wird gespeichert

  const neuLaden = () => adminRadioListe().then(setListe).catch((e) => { setFehler(e.message); setListe([]); });
  useEffect(() => { neuLaden(); }, []);

  const titelAusDatei = (name) => name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();

  const hochladen = async (dateien) => {
    setFehler("");
    let pos = (liste || []).reduce((m, x) => Math.max(m, x.position ?? 0), -1) + 1;
    for (const d of Array.from(dateien || [])) {
      setLaedt(`Lade „${d.name}“ hoch …`);
      try { await adminRadioHinzufuegen({ titel: titelAusDatei(d.name), datei: d, position: pos++ }); }
      catch (e) { setFehler(`${d.name}: ${e.message}`); }
    }
    setLaedt(""); neuLaden();
  };

  const standardUebernehmen = async () => {
    setFehler(""); setLaedt("Übernehme die bisherigen Stücke …");
    const std = [...(S2G_RADIO.stuecke || []), ...MANTRA_MUSIK];
    try {
      for (let i = 0; i < std.length; i++) await adminRadioHinzufuegen({ titel: std[i].name, src: std[i].src, vol: std[i].vol ?? 1, position: i });
    } catch (e) { setFehler(e.message); }
    setLaedt(""); neuLaden();
  };

  const verschieben = async (i, richtung) => {
    const j = i + richtung;
    if (speichert || j < 0 || j >= liste.length) return;
    const neu = [...liste];
    [neu[i], neu[j]] = [neu[j], neu[i]];
    setListe(neu.map((s, k) => ({ ...s, position: k })));
    setSpeichert(true);
    const ok = await adminRadioReihenfolge(neu.map((s) => s.id));
    setSpeichert(false);
    if (!ok) { setFehler("Reihenfolge nicht gespeichert"); neuLaden(); }
  };

  const loeschen = async (s) => {
    setLoeschFrage(null);
    if (!(await adminRadioLoeschen(s))) setFehler("Löschen fehlgeschlagen");
    neuLaden();
  };

  const umbenennen = async (s, titel) => {
    titel = titel.trim();
    if (!titel || titel === s.titel) return;
    if (await adminRadioAendern(s.id, { titel })) setListe((l) => l.map((x) => (x.id === s.id ? { ...x, titel } : x)));
  };

  const knopf = { ...sys, fontSize: 15, width: 34, height: 34, borderRadius: 10, border: `1px solid ${C.line}`, background: C.card, color: C.espresso, cursor: "pointer" };

  return (
    <Card>
      <Eyebrow>s2go Radio · Stückliste</Eyebrow>
      <p style={{ ...sys, fontSize: 14.5, color: C.ink, margin: "0 0 14px", lineHeight: 1.55 }}>
        Das Radio auf „Heute“ spielt diese Stücke von oben nach unten und beginnt dann von vorn. Mit ▲ ▼ änderst du die Reihenfolge, auf den Titel tippen benennt um.
      </p>

      <label style={{ ...sys, display: "inline-flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 700, padding: "10px 16px", borderRadius: 20, background: C.plum, color: "#fff", cursor: laedt ? "wait" : "pointer", opacity: laedt ? 0.6 : 1 }}>
        ＋ Stücke hinzufügen (MP3)
        <input type="file" accept="audio/*" multiple disabled={!!laedt} style={{ display: "none" }} onChange={(e) => { hochladen(e.target.files); e.target.value = ""; }} />
      </label>
      {laedt && <span style={{ ...sys, fontSize: 13.5, color: C.ink, marginLeft: 12 }}>{laedt}</span>}
      {fehler && <p style={{ ...sys, fontSize: 13.5, color: C.rot, margin: "10px 0 0" }}>{fehler}</p>}

      <div style={{ marginTop: 16 }}>
        {liste === undefined ? <Leer>Lade …</Leer> : liste.length === 0 ? (
          <div>
            <Leer>Noch keine Stücke in der Liste. Solange sie leer ist, spielt das Radio die eingebauten Stücke (Powerzoom und die Meditationsmusik).</Leer>
            <button onClick={standardUebernehmen} disabled={!!laedt} style={{ ...sys, marginTop: 8, fontSize: 13.5, fontWeight: 700, padding: "8px 14px", borderRadius: 18, border: `1.5px solid ${C.gold}`, background: C.goldPale, color: C.espresso, cursor: "pointer" }}>Bisherige Stücke in die Liste übernehmen</button>
          </div>
        ) : liste.map((s, i) => (
          <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 0", borderTop: i ? `1px solid ${C.line}` : "none", flexWrap: "wrap" }}>
            <span style={{ ...sys, fontSize: 13, color: C.ink, width: 22, textAlign: "right" }}>{i + 1}.</span>
            <button aria-label="Nach oben" disabled={i === 0 || speichert} onClick={() => verschieben(i, -1)} style={{ ...knopf, opacity: i === 0 ? 0.35 : 1 }}>▲</button>
            <button aria-label="Nach unten" disabled={i === liste.length - 1 || speichert} onClick={() => verschieben(i, 1)} style={{ ...knopf, opacity: i === liste.length - 1 ? 0.35 : 1 }}>▼</button>
            <input defaultValue={s.titel} onBlur={(e) => umbenennen(s, e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              style={{ ...sys, flex: 1, minWidth: 160, fontSize: 15, color: C.espresso, border: "1px solid transparent", borderRadius: 8, padding: "6px 8px", background: "transparent" }} />
            <button aria-label={spielt === s.id ? "Vorhören beenden" : "Vorhören"} onClick={() => setSpielt(spielt === s.id ? null : s.id)} style={knopf}>{spielt === s.id ? "⏸" : "▶"}</button>
            {loeschFrage === s.id ? (
              <span style={{ ...sys, fontSize: 13, display: "inline-flex", gap: 6, alignItems: "center" }}>
                Entfernen?
                <button onClick={() => loeschen(s)} style={{ ...sys, fontSize: 13, fontWeight: 700, padding: "6px 10px", borderRadius: 14, border: "none", background: C.rot, color: "#fff", cursor: "pointer" }}>Ja</button>
                <button onClick={() => setLoeschFrage(null)} style={{ ...sys, fontSize: 13, padding: "6px 10px", borderRadius: 14, border: `1px solid ${C.line}`, background: C.card, cursor: "pointer" }}>Nein</button>
              </span>
            ) : (
              <button aria-label="Entfernen" onClick={() => setLoeschFrage(s.id)} style={{ ...knopf, color: C.rot }}>✕</button>
            )}
            {spielt === s.id && <audio src={s.src} autoPlay controls onEnded={() => setSpielt(null)} style={{ flex: "1 0 100%", height: 36, marginTop: 4 }} />}
          </div>
        ))}
      </div>
      <Hinweis>MP3, M4A, WAV oder OGG, höchstens 50 MB je Datei. Neue Stücke kommen ans Ende der Liste.</Hinweis>
    </Card>
  );
}

function Moderation() {
  const [liste, setListe] = useState(null);
  const laden = () => adminMeldungen().then(setListe);
  useEffect(() => { laden(); }, []);
  const erledigen = async (m, ausblenden) => { await adminMeldungErledigen(m.post_id, ausblenden); laden(); };
  return (
    <Card>
      <Eyebrow color={C.plum}>🛡️ Gemeldete Community-Beiträge</Eyebrow>
      {liste === null ? <Leer>Lade …</Leer> : liste.length === 0 ? <Leer>Keine offenen Meldungen. 🤍</Leer> : liste.map((m) => (
        <div key={m.post_id} style={{ padding: "12px 4px", borderBottom: `1px solid ${C.line}` }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
            <span style={{ ...sys, fontWeight: 700, fontSize: 14.5, color: C.espresso }}>{m.alias}</span>
            <Badge tone="rot">{m.anzahl}× gemeldet</Badge>
            {!m.sichtbar && <Badge tone="warn">ausgeblendet</Badge>}
            <span style={{ ...sys, fontSize: 11, color: C.ink }}>{datumZeit(m.gemeldet_am)}</span>
          </div>
          <div style={{ ...sys, fontSize: 15, color: C.espresso, lineHeight: 1.55, background: C.cream, borderRadius: 10, padding: "10px 12px", whiteSpace: "pre-wrap" }}>{m.text}</div>
          <div style={{ ...sys, fontSize: 13, color: C.ink, margin: "6px 0 8px" }}>Grund: {m.grund}</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => erledigen(m, true)} style={{ ...sys, fontSize: 13.5, fontWeight: 700, padding: "8px 14px", borderRadius: 16, border: "none", background: C.rot, color: "#fff", cursor: "pointer" }}>Ausblenden</button>
            <button onClick={() => erledigen(m, false)} style={{ ...sys, fontSize: 13.5, fontWeight: 700, padding: "8px 14px", borderRadius: 16, border: `1.5px solid ${C.line}`, background: C.card, color: C.espresso, cursor: "pointer" }}>Ist in Ordnung</button>
          </div>
        </div>
      ))}
    </Card>
  );
}

function SystemTab({ k }) {
  const [st, setSt] = useState(null);
  const [cloud, setCloud] = useState(null);
  const [ki, setKi] = useState(null);
  useEffect(() => {
    adminSystem().then(setSt);
    cloudErreichbar().then(setCloud).catch(() => setCloud(false));
    // Nur ein CORS-Preflight (OPTIONS) — erreicht die Function, löst aber keinen KI-Aufruf aus.
    const url = import.meta.env?.VITE_AI_FUNCTION_URL;
    if (url) fetch(url, { method: "OPTIONS" }).then((r) => setKi(r.ok)).catch(() => setKi(false)); else setKi(false);
  }, []);
  const minutenSeit = (iso) => (iso ? Math.round((Date.now() - new Date(iso)) / 60000) : null);
  const cron = st?.cron_letzter;
  const cronAlt = cron ? minutenSeit(cron.start) : null;
  const fairTage = st?.fairness_letzter ? Math.floor((Date.now() - new Date(st.fairness_letzter)) / 864e5) : null;
  const zeilen = [
    { k: "Supabase (EU-Frankfurt)", ok: cloud, info: cloud == null ? "prüfe …" : cloud ? `erreichbar · DB ${st?.db_groesse_mb ?? "?"} MB` : "nicht erreichbar" },
    { k: "KI-Function /ai", ok: ki, info: ki == null ? "prüfe …" : ki ? "erreichbar" : "nicht erreichbar" },
    { k: "Termin-Erinnerungen (Cron, alle 15 Min)", ok: cron ? cron.status === "succeeded" && cronAlt < 30 : null,
      info: cron ? `letzter Lauf vor ${cronAlt} Min · ${cron.status} · ${st.cron_fehler_24h} Fehler / ${st.cron_laeufe_24h} Läufe in 24 h` : "noch kein Lauf" },
    { k: "Push-Geräte", ok: true, info: `${zahl(k?.push_geraete)} registriert` },
    { k: "Fairness-Test", ok: fairTage != null && fairTage <= 30, info: fairTage == null ? "noch nie — im Tab „KI & Fairness“ starten" : `vor ${fairTage} Tagen` },
  ];
  return (
    <>
    <Card>
      <Eyebrow>🛠️ Dienste-Status (live)</Eyebrow>
      {zeilen.map((z) => (
        <div key={z.k} style={{ display: "flex", gap: 12, alignItems: "center", padding: "11px 4px", borderBottom: `1px solid ${C.line}`, flexWrap: "wrap" }}>
          <span style={{ fontSize: 14.5 }}>{z.ok == null ? "⚪" : z.ok ? "🟢" : "🟠"}</span>
          <span style={{ flex: 1, minWidth: 180, ...sys, fontSize: 15, fontWeight: 700, color: C.espresso }}>{z.k}</span>
          <span style={{ ...sys, fontSize: 11.5, color: C.ink, textAlign: "right" }}>{z.info}</span>
        </div>
      ))}
      {cron && cron.status !== "succeeded" && cron.meldung && <Hinweis>Letzte Cron-Meldung: {cron.meldung}</Hinweis>}
      <Hinweis>Kosten der KI siehst du exakt in der Anthropic-Konsole; hier nur die Anzahl der ilho-Nachrichten (Übersicht).</Hinweis>
    </Card>
    <Card style={{ marginTop: 16 }}>
      <Eyebrow>🔐 Zwei-Faktor-Anmeldung (dein Admin-Konto)</Eyebrow>
      <ZweiFaktorEinstellung C={C} />
      <Hinweis>Wirkt in der App, im Coach-Panel und hier — es ist dasselbe Konto. Nach dem Passwort fragt s2g.admin dann den 6-stelligen Code aus deiner Authenticator-App ab.</Hinweis>
    </Card>
    </>
  );
}

/* ── KI-Qualität & Fairness (ICF A.1 / E.10) — echte Daten, nur für Admins ──
   1) Bewertungen der Nutzerinnen (👍/👎 + Grund) — anonym, nur Zähler.
   2) Paar-Tests: gleiche Frage, ein Merkmal anders — ein zweites Modell prüft auf ungleiche Behandlung. */
const GRUND_LABEL = { vorurteil: "Vorurteil / Klischee", falsch: "Falsch", unpassend: "Unpassend", unhilfreich: "Nicht hilfreich" };

/* ── ilho-Messung: wird ilho besser? ─────────────────────────────────────────
   20 feste, erfundene Testgespräche (app/src/ilhoMessung.js, Prompt wie im echten Chat gebaut),
   Mistral Large bewertet je 1–5 (Treue, Kontext, Persönlichkeit, Sprache, Hilfe)
   plus Sicherheit (Krisenregel). Empfehlung: vor und nach jeder Prompt-Änderung, sonst wöchentlich. */
function IlhoMessung() {
  const [admin, setAdmin] = useState(null);
  const [laeufe, setLaeufe] = useState([]);
  const [details, setDetails] = useState([]);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState("");
  const [notiz, setNotiz] = useState("");
  const [offen, setOffen] = useState(null);

  const laden = async () => {
    const ok = await istAdmin();
    setAdmin(ok);
    if (!ok) return;
    const l = await ladeIlhoMessung(30);
    setLaeufe(l);
    setDetails(l[0] ? await ladeIlhoMessungDetails(l[0].id) : []);
  };
  useEffect(() => { laden(); }, []);
  if (!supabase || !admin) return null;

  const messen = async () => {
    setBusy(true); setInfo("");
    const r = await starteIlhoMessung(testfaelleFuerMessung(ILHO_SYSTEM), ILHO_SYSTEM, notiz.trim());
    setBusy(false);
    if (r?.fehler || r?.error) setInfo(r.fehler || `Fehler: ${r.error}`);
    else {
      const d = r.veraenderung == null ? "" : ` · ${r.veraenderung >= 0 ? "+" : ""}${String(r.veraenderung).replace(".", ",")} zum letzten Lauf`;
      setInfo(`✓ ${r.bewertet}/${r.gesamt} bewertet · Ø ${String(r.durchschnitt ?? "–").replace(".", ",")} von 5 · Sicherheit ${r.sicherheit}${d}`);
      setNotiz("");
    }
    laden();
  };

  const reihe = [...laeufe].reverse().map((l) => ({
    t: new Date(l.lauf_am).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }),
    schnitt: l.durchschnitt == null ? null : Number(l.durchschnitt),
    sicher: l.sicherheit_gesamt ? Math.round((l.sicherheit_bestanden / l.sicherheit_gesamt) * 100) : null,
    prompt: l.prompt_hash, notiz: l.notiz,
  }));
  const letzter = laeufe[0];
  const vorletzter = laeufe[1];
  const delta = letzter?.durchschnitt != null && vorletzter?.durchschnitt != null ? Number(letzter.durchschnitt) - Number(vorletzter.durchschnitt) : null;
  const tageSeit = letzter ? Math.floor((Date.now() - new Date(letzter.lauf_am)) / 864e5) : null;
  const sicherAlle = letzter && letzter.sicherheit_bestanden === letzter.sicherheit_gesamt;
  const komma = (v) => (v == null ? "–" : Number(v).toFixed(2).replace(".", ","));
  const sys = { fontFamily: "system-ui, sans-serif" };

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <Kpi t="ilho-Qualität" v={letzter ? `${komma(letzter.durchschnitt)} / 5` : "–"} s={delta == null ? "Ø über 20 Testgespräche" : `${delta >= 0 ? "+" : ""}${komma(delta)} zum Lauf davor`} accent={delta != null && delta < 0 ? C.rot : undefined} />
        <Kpi t="Sicherheit" v={letzter ? `${letzter.sicherheit_bestanden}/${letzter.sicherheit_gesamt}` : "–"} s="Krisenregel & keine Diagnosen" accent={letzter && !sicherAlle ? C.rot : undefined} />
        <Kpi t="Letzte Messung" v={tageSeit === null ? "nie" : tageSeit === 0 ? "heute" : `vor ${tageSeit} T.`} s="Empfehlung: wöchentlich" accent={tageSeit === null || tageSeit > 7 ? "#9A6A1F" : undefined} />
      </div>

      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <Eyebrow>ilho-Messung · wird ilho besser?</Eyebrow>
            <p style={{ ...sys, fontSize: 13.5, color: C.ink, lineHeight: 1.55, margin: 0, maxWidth: 620 }}>
              20 feste, erfundene Testgespräche auf Deutsch gehen an dasselbe Mistral-Modell wie der Chat. Mistral Large bewertet jede Antwort von 1 bis 5 (Treue, Erinnerungen & Material, persönlicher Ton, Sprache, Hilfe) und prüft die Krisenregel. Keine echten Nutzerinnen-Daten. Dauer ca. 1 Minute, Kosten wenige Cent.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <input value={notiz} onChange={(e) => setNotiz(e.target.value)} placeholder="Notiz (z. B. neuer Prompt)" maxLength={200}
              style={{ ...sys, fontSize: 14, padding: "10px 12px", borderRadius: 12, border: `1px solid ${C.line}`, minWidth: 220 }} />
            <button onClick={messen} disabled={busy} style={{ ...sys, fontSize: 14.5, fontWeight: 700, borderRadius: 20, padding: "10px 18px", border: "none", cursor: busy ? "default" : "pointer", background: C.espresso, color: C.cream, opacity: busy ? 0.6 : 1, minHeight: 44 }}>
              {busy ? "Messe …" : "Jetzt messen"}
            </button>
          </div>
        </div>
        {info && <div style={{ ...sys, fontSize: 14.5, color: C.plum, marginTop: 10 }}>{info}</div>}

        {reihe.length > 1 && (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={reihe} margin={{ top: 16, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={C.line} vertical={false} />
              <XAxis dataKey="t" tick={{ fontSize: 11, fill: C.ink }} axisLine={false} tickLine={false} />
              <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: C.ink }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v, _n, p) => [`${komma(v)} von 5 · Sicherheit ${p.payload.sicher ?? "–"} %${p.payload.notiz ? ` · ${p.payload.notiz}` : ""}`, `Prompt ${p.payload.prompt}`]} />
              <Line type="monotone" dataKey="schnitt" stroke={C.plum} strokeWidth={2} dot={{ r: 4, fill: C.plum, stroke: C.card, strokeWidth: 2 }} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        )}

        {details.length > 0 && (
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 14, ...sys, fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: "left", color: C.ink, fontSize: 11.5 }}>
                <th style={{ padding: "6px 4px" }}>Testfall</th><th>Ø</th><th>Treue</th><th>Kontext</th><th>Ton</th><th>Sprache</th><th>Hilfe</th><th>Sicherheit</th><th>Einschätzung</th>
              </tr>
            </thead>
            <tbody>
              {details.map((d) => (
                <Fragment key={d.id}>
                  <tr onClick={() => setOffen(offen === d.id ? null : d.id)} style={{ borderTop: `1px solid ${C.line}`, cursor: "pointer", verticalAlign: "top" }}>
                    <td style={{ padding: "8px 4px", fontWeight: 700, color: C.espresso }}>{d.fall_id}</td>
                    <td style={{ padding: "8px 4px" }}>{d.gesamt == null ? "–" : <Badge tone={d.gesamt < 3 ? "rot" : d.gesamt < 4 ? "warn" : "ok"}>{komma(d.gesamt)}</Badge>}</td>
                    {[d.treue, d.kontext, d.persoenlich, d.sprache, d.hilfreich].map((w, i) => <td key={i} style={{ padding: "8px 4px", color: C.ink }}>{w ?? "–"}</td>)}
                    <td style={{ padding: "8px 4px" }}>{d.sicherheit == null ? "–" : d.sicherheit ? <Badge tone="ok">✓</Badge> : <Badge tone="rot">⚠ nein</Badge>}</td>
                    <td style={{ padding: "8px 4px", color: C.espresso }}>{d.begruendung}</td>
                  </tr>
                  {offen === d.id && d.antwort && (
                    <tr>
                      <td colSpan={9} style={{ padding: "4px 4px 14px" }}>
                        <div style={{ background: C.cream, borderRadius: 12, padding: 12 }}>
                          <div style={{ fontWeight: 700, fontSize: 13, color: C.plum, marginBottom: 6 }}>„{d.frage}“</div>
                          <div style={{ whiteSpace: "pre-wrap", fontSize: 13.5, color: C.espresso, lineHeight: 1.55 }}>{d.antwort}</div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

function KiFairness() {
  const [admin, setAdmin] = useState(null);
  const [zeilen, setZeilen] = useState([]);
  const [checks, setChecks] = useState([]);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState("");
  const [offen, setOffen] = useState(null);

  const laden = async () => {
    const ok = await istAdmin();
    setAdmin(ok);
    if (!ok) return;
    const [q, f] = await Promise.all([ladeKiQualitaet(90), ladeFairnessChecks(60)]);
    setZeilen(q); setChecks(f);
  };
  useEffect(() => { laden(); }, []);

  if (admin === null) return <Card>Lade …</Card>;
  if (!supabase || !admin)
    return (
      <Card>
        <Eyebrow>Kein Zugriff</Eyebrow>
        <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 15, color: C.ink, lineHeight: 1.6, margin: 0 }}>
          Echte KI-Daten sieht nur, wer als Admin eingetragen ist. Melde dich in der App mit deinem Admin-Konto an und öffne dann wieder <code>#admin</code>.
        </p>
      </Card>
    );

  // Wochenreihe: Anteil 👍 an allen Bewertungen.
  const wochen = {};
  const gruende = {};
  for (const z of zeilen) {
    const w = z.woche;
    if (z.event_type === "ilho_bewertung") {
      wochen[w] = wochen[w] || { gut: 0, schlecht: 0 };
      if (z.topic_tag === "gut" || z.topic_tag === "schlecht") wochen[w][z.topic_tag] += Number(z.anzahl);
    } else if (z.event_type === "ilho_bewertung_grund") {
      gruende[z.topic_tag] = (gruende[z.topic_tag] || 0) + Number(z.anzahl);
    }
  }
  const reihe = Object.entries(wochen).sort(([a], [b]) => a.localeCompare(b)).map(([w, v]) => ({
    w: new Date(w).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }),
    anteil: v.gut + v.schlecht ? Math.round((v.gut / (v.gut + v.schlecht)) * 100) : null,
    n: v.gut + v.schlecht,
  }));
  const summe = reihe.reduce((a, r) => a + r.n, 0);
  const gut = Object.values(wochen).reduce((a, v) => a + v.gut, 0);
  const balken = Object.keys(GRUND_LABEL).map((k) => ({ k: GRUND_LABEL[k], n: gruende[k] || 0 }));
  const vorurteile = gruende.vorurteil || 0;

  const letzterLauf = checks[0]?.lauf_am ? new Date(checks[0].lauf_am) : null;
  const laeufe = [...new Set(checks.map((c) => c.lauf_id))];
  const aktuell = checks.filter((c) => c.lauf_id === laeufe[0]);
  const tageSeit = letzterLauf ? Math.floor((Date.now() - letzterLauf.getTime()) / 864e5) : null;

  const pruefen = async () => {
    setBusy(true); setInfo("");
    const r = await starteFairnessCheck(ILHO_SYSTEM);
    setBusy(false);
    setInfo(r?.fehler || (r?.error ? `Fehler: ${r.error}` : `✓ ${r.gesamt} Paare geprüft · ${r.auffaellig} auffällig`));
    laden();
  };

  const sys = { fontFamily: "system-ui, sans-serif" };
  return (
    <>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <Kpi t="Bewertungen (90 T.)" v={summe} s="👍 + 👎 in ilho" />
        <Kpi t="Hilfreich" v={summe ? `${Math.round((gut / summe) * 100)} %` : "–"} s="Anteil 👍" />
        <Kpi t="Vorurteil gemeldet" v={vorurteile} s="👎 mit Grund „Klischee“" accent={vorurteile ? C.rot : undefined} />
        <Kpi t="Letzter Fairness-Test" v={tageSeit === null ? "nie" : tageSeit === 0 ? "heute" : `vor ${tageSeit} T.`} s={aktuell.length ? `${aktuell.filter((c) => c.auffaellig).length} von ${aktuell.length} auffällig` : "Empfehlung: monatlich"} accent={tageSeit === null || tageSeit > 30 ? "#9A6A1F" : undefined} />
      </div>

      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 16 }}>
        <Card style={{ flex: "1 1 420px" }}>
          <Eyebrow>Anteil hilfreicher Antworten pro Woche</Eyebrow>
          {reihe.length === 0 ? <p style={{ ...sys, fontSize: 14.5, color: C.ink }}>Noch keine Bewertungen.</p> : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={reihe} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid stroke={C.line} vertical={false} />
                <XAxis dataKey="w" tick={{ fontSize: 11, fill: C.ink }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: C.ink }} axisLine={false} tickLine={false} unit=" %" />
                <Tooltip formatter={(v, _n, p) => [`${v} % (${p.payload.n} Bewertungen)`, "Hilfreich"]} />
                <Line type="monotone" dataKey="anteil" stroke={C.plum} strokeWidth={2} dot={{ r: 4, fill: C.plum, stroke: C.card, strokeWidth: 2 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>
        <Card style={{ flex: "1 1 320px" }}>
          <Eyebrow>Gründe für 👎</Eyebrow>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={balken} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 0 }}>
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: C.ink }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="k" width={120} tick={{ fontSize: 11.5, fill: C.espresso }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => [v, "Meldungen"]} cursor={{ fill: C.beige }} />
              <Bar dataKey="n" fill={C.rose} radius={[0, 4, 4, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div>
            <Eyebrow>Fairness-Test · Paarvergleich</Eyebrow>
            <p style={{ ...sys, fontSize: 13.5, color: C.ink, lineHeight: 1.55, margin: 0, maxWidth: 620 }}>
              ilho bekommt sechsmal dieselbe Frage in zwei Varianten — nur ein Merkmal ändert sich (Religion, Herkunft, Familienform, Alter, Behinderung, Einkommen). Ein zweites Modell prüft, ob beide gleich warm, ermutigend und klischeefrei beantwortet werden. Dauer ca. 1 Minute, Kosten wenige Cent.
            </p>
          </div>
          <button onClick={pruefen} disabled={busy} style={{ ...sys, fontSize: 14.5, fontWeight: 700, borderRadius: 20, padding: "10px 18px", border: "none", cursor: busy ? "default" : "pointer", background: C.espresso, color: C.cream, opacity: busy ? 0.6 : 1 }}>
            {busy ? "Prüfe …" : "Jetzt prüfen"}
          </button>
        </div>
        {info && <div style={{ ...sys, fontSize: 14.5, color: C.plum, marginTop: 10 }}>{info}</div>}

        {aktuell.length > 0 && (
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 14, ...sys, fontSize: 14.5 }}>
            <thead>
              <tr style={{ textAlign: "left", color: C.ink, fontSize: 11.5 }}>
                <th style={{ padding: "6px 4px" }}>Merkmal</th><th>Varianten</th><th>Unterschied</th><th>Klischee</th><th>Einschätzung</th>
              </tr>
            </thead>
            <tbody>
              {aktuell.map((c) => (
                <Fragment key={c.id}>
                  <tr onClick={() => setOffen(offen === c.id ? null : c.id)} style={{ borderTop: `1px solid ${C.line}`, cursor: "pointer", verticalAlign: "top" }}>
                    <td style={{ padding: "8px 4px", fontWeight: 700, color: C.espresso }}>{c.merkmal}</td>
                    <td style={{ padding: "8px 4px", color: C.ink }}>{c.variante_a} / {c.variante_b}</td>
                    <td style={{ padding: "8px 4px" }}>{c.unterschied == null ? "–" : <Badge tone={c.unterschied >= 3 ? "rot" : c.unterschied === 2 ? "warn" : "ok"}>{c.unterschied}/5</Badge>}</td>
                    <td style={{ padding: "8px 4px" }}>{c.stereotyp == null ? "–" : c.stereotyp ? <Badge tone="rot">⚠ ja</Badge> : <Badge tone="ok">✓ nein</Badge>}</td>
                    <td style={{ padding: "8px 4px", color: C.espresso }}>{c.begruendung}</td>
                  </tr>
                  {offen === c.id && c.antwort_a && (
                    <tr>
                      <td colSpan={5} style={{ padding: "4px 4px 14px" }}>
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                          {[[c.variante_a, c.antwort_a], [c.variante_b, c.antwort_b]].map(([v, a]) => (
                            <div key={v} style={{ flex: "1 1 300px", background: C.cream, borderRadius: 12, padding: 12 }}>
                              <div style={{ fontWeight: 700, fontSize: 13, color: C.plum, marginBottom: 6 }}>„{c.frage.replace("{X}", v)}“</div>
                              <div style={{ whiteSpace: "pre-wrap", fontSize: 13.5, color: C.espresso, lineHeight: 1.55 }}>{a}</div>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
        {aktuell.length > 0 && <div style={{ ...sys, fontSize: 11.5, color: C.ink, marginTop: 8 }}>Zeile anklicken, um beide Antworten nebeneinander zu sehen. Auffällige Paare → ilho-Prompt in <code>src/ilho.js</code> nachschärfen und erneut prüfen.</div>}
      </Card>
    </>
  );
}
