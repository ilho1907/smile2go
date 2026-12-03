// Installieren.jsx — smile2go
// Die App auf Handy, Laptop und Computer legen — und danach die Erinnerungen
// einschalten.
//
// Warum beides in einer Datei: auf dem iPhone gibt es Push erst, wenn die App
// auf dem Home-Bildschirm liegt. Wer nicht installiert, bekommt keine
// Erinnerung. Darum fuehrt die eine Zeile zur anderen.
//
//   Android / Chrome / Edge   Der Browser meldet "beforeinstallprompt". Wir
//                             heben das Ereignis auf und zeigen einen Knopf.
//   iPhone / iPad             Kein Ereignis, kein Knopf moeglich. Hier hilft
//                             nur eine Anleitung: Teilen › Zum Home-Bildschirm.
//   Safari am Mac             Ablage › Zum Dock hinzufuegen.
//   Firefox am Computer       Kann keine Web-Apps installieren — ehrlich sagen.
import { useEffect, useState } from "react";
import { Ikon } from "./Ikon";
import { supabase, pushMoeglich, pushStatus, pushAktivieren, ladeTageserinnerung, speichereTageserinnerung } from "./supabase";

// Das Ereignis kommt oft, bevor irgendeine Komponente gezeichnet ist. Darum
// wird es schon beim Laden der Datei eingefangen und hier aufgehoben.
let angebot = null;
const hoerer = new Set();
const melden = () => hoerer.forEach((f) => f());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    angebot = e;
    melden();
  });
  window.addEventListener("appinstalled", () => {
    angebot = null;
    melden();
  });
}

const laeuftAlsApp = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);

function geraet() {
  if (typeof navigator === "undefined") return "anders";
  const ua = navigator.userAgent || "";
  // iPadOS gibt sich als Mac aus; der Finger verraet es.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) return "ios";
  if (/Firefox\//.test(ua) && !/Android/.test(ua)) return "firefox";
  if (/Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) return "macsafari";
  return "anders";
}

const ANLEITUNG = {
  ios: "Tippe unten auf das Teilen-Symbol (Quadrat mit Pfeil) und wähle „Zum Home-Bildschirm“.",
  macsafari: "Wähle oben in der Menüleiste „Ablage“ und dann „Zum Dock hinzufügen“.",
  firefox: "Firefox kann am Computer keine Apps installieren. Öffne smile2go in Chrome, Edge oder Safari — dort geht es mit einem Klick.",
  anders: "Öffne das Menü deines Browsers (⋮) und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.",
};

export function useInstallation() {
  const [, neu] = useState(0);
  const [installiert, setInstalliert] = useState(laeuftAlsApp);

  useEffect(() => {
    const f = () => { neu((n) => n + 1); setInstalliert(laeuftAlsApp()); };
    hoerer.add(f);
    const mq = window.matchMedia?.("(display-mode: standalone)");
    mq?.addEventListener?.("change", f);
    return () => { hoerer.delete(f); mq?.removeEventListener?.("change", f); };
  }, []);

  const art = geraet();
  const installieren = async () => {
    if (!angebot) return "anleitung";
    const e = angebot;
    angebot = null;
    e.prompt();
    const { outcome } = await e.userChoice.catch(() => ({ outcome: "dismissed" }));
    melden();
    return outcome === "accepted" ? "ok" : "abgelehnt";
  };

  return { installiert, mitKnopf: !!angebot, art, anleitung: ANLEITUNG[art], installieren };
}

// „Später“ gilt zwei Wochen — danach darf die Zeile noch einmal fragen.
const PAUSE_TAGE = 14;
function pausiert(schluessel) {
  try {
    const seit = Number(localStorage.getItem(schluessel) || 0);
    return seit > 0 && Date.now() - seit < PAUSE_TAGE * 864e5;
  } catch { return false; }
}
function pausieren(schluessel) {
  try { localStorage.setItem(schluessel, String(Date.now())); } catch { /* ohne Speicher fragt sie eben wieder */ }
}

/* Push einschalten, ohne bestehende Zeiten zu ueberschreiben: gibt es schon
   eine Einstellung, bleibt sie; sonst gelten die Vorgaben aus dem Profil. */
async function erinnerungenEinschalten() {
  await pushAktivieren();
  if (!supabase) return;
  const vorhanden = await ladeTageserinnerung();
  await speichereTageserinnerung(vorhanden || { aktiv: true, uhrzeit: "19:00", morgenAktiv: true, morgenUhrzeit: "08:00", challengeAktiv: true });
}

/* ── Zeile auf „Heute“ ──
   Zeigt genau eine Sache: erst installieren, danach Erinnerungen. Ist beides
   erledigt oder weggeklickt, verschwindet sie ganz. */
export function InstallZeileHeute({ C }) {
  const { installiert, mitKnopf, art, anleitung, installieren } = useInstallation();
  const [offen, setOffen] = useState(false);
  const [push, setPush] = useState(null);
  const [hinweis, setHinweis] = useState("");
  const [busy, setBusy] = useState(false);
  const [weg, setWeg] = useState(false);

  useEffect(() => { pushStatus().then(setPush).catch(() => setPush("nicht_moeglich")); }, [installiert]);

  // Firefox am Computer kann nicht installieren: dort nicht draengeln, die
  // Erklaerung steht im Profil.
  const zeigtInstall = !installiert && art !== "firefox" && !pausiert("s2g_install_spaeter");
  const zeigtPush = !zeigtInstall && push === "aus" && pushMoeglich() && !pausiert("s2g_push_spaeter");
  if (weg || (!zeigtInstall && !zeigtPush)) return null;

  const schliessen = () => { pausieren(zeigtInstall ? "s2g_install_spaeter" : "s2g_push_spaeter"); setWeg(true); };

  const handeln = async () => {
    setHinweis("");
    if (zeigtInstall) {
      if (!mitKnopf) { setOffen((o) => !o); return; }
      const r = await installieren();
      if (r === "anleitung") setOffen(true);
      return;
    }
    setBusy(true);
    try { await erinnerungenEinschalten(); setPush("aktiv"); }
    catch (e) { setHinweis(e.message || "Das hat nicht geklappt."); }
    setBusy(false);
  };

  const sys = { fontFamily: "system-ui, sans-serif" };
  return (
    <div style={{ margin: "12px 20px 0", padding: "13px 14px", borderRadius: 16, background: C.goldPale, border: `1px solid ${C.line}` }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <span style={{ flex: "0 0 auto", marginTop: 2, color: C.gold, display: "inline-flex" }}>
          <Ikon n={zeigtInstall ? "funke" : "glocke"} size={19} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...sys, fontSize: 16, fontWeight: 600, color: C.espresso, lineHeight: 1.35 }}>
            {zeigtInstall ? "smile2go als App installieren" : "Erinnerungen einschalten"}
          </div>
          <div style={{ ...sys, fontSize: 14.5, color: C.ink, lineHeight: 1.5, marginTop: 3 }}>
            {zeigtInstall
              ? "Ein Tipp vom Startbildschirm — auf Handy, Laptop und Computer."
              : "Morgen-Impuls und eine leise Abend-Erinnerung. Jederzeit abschaltbar."}
          </div>
          {zeigtInstall && offen && (
            <div style={{ ...sys, fontSize: 14.5, color: C.espresso, lineHeight: 1.55, marginTop: 8 }}>{anleitung}</div>
          )}
          {hinweis && <div style={{ ...sys, fontSize: 14.5, color: "#A8552F", lineHeight: 1.5, marginTop: 8 }}>{hinweis}</div>}
          <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            <button onClick={handeln} disabled={busy} style={{ ...sys, fontSize: 14.5, fontWeight: 700, color: C.aufGold, background: C.gold, border: "none", borderRadius: 20, padding: "9px 16px", minHeight: 40, cursor: "pointer", opacity: busy ? 0.6 : 1 }}>
              {zeigtInstall ? (mitKnopf ? "Installieren" : offen ? "Verstanden" : "So geht's") : busy ? "Einen Moment …" : "Einschalten"}
            </button>
            <button onClick={schliessen} style={{ ...sys, fontSize: 14.5, fontWeight: 600, color: C.ink, background: "none", border: "none", padding: "9px 10px", minHeight: 40, cursor: "pointer" }}>
              Später
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Karte im Profil ── bleibt immer sichtbar, auch nach „Später“. */
export function InstallKarte({ C, Card, Eyebrow }) {
  const { installiert, mitKnopf, anleitung, installieren } = useInstallation();
  const [offen, setOffen] = useState(false);
  const sys = { fontFamily: "system-ui, sans-serif" };

  const handeln = async () => {
    if (!mitKnopf) { setOffen(true); return; }
    const r = await installieren();
    if (r === "anleitung") setOffen(true);
  };

  return (
    <>
      <Eyebrow color={C.plum}>App installieren</Eyebrow>
      <Card style={{ marginTop: 8, marginBottom: 16 }}>
        {installiert ? (
          <div style={{ ...sys, fontSize: 15.5, color: C.espresso, lineHeight: 1.55 }}>
            ✓ smile2go ist auf diesem Gerät installiert. Auf einem weiteren Gerät öffnest du smile2go im Browser und installierst es dort genauso.
          </div>
        ) : (
          <>
            <div style={{ ...sys, fontSize: 15.5, color: C.espresso, lineHeight: 1.55 }}>
              Lege smile2go auf deinen Startbildschirm oder ins Dock — auf Handy, Laptop und Computer. Dann öffnet es sich wie eine App, und Erinnerungen kommen zuverlässig an.
            </div>
            {(offen || !mitKnopf) && (
              <div style={{ ...sys, fontSize: 14.5, color: C.ink, lineHeight: 1.55, marginTop: 10 }}>{anleitung}</div>
            )}
            {mitKnopf && (
              <button onClick={handeln} style={{ ...sys, fontSize: 15, fontWeight: 700, color: C.aufGold, background: C.gold, border: "none", borderRadius: 22, padding: "11px 20px", minHeight: 44, cursor: "pointer", marginTop: 12 }}>
                Jetzt installieren
              </button>
            )}
          </>
        )}
      </Card>
    </>
  );
}
