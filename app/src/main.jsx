import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource-variable/fraunces/opsz.css";
import "@fontsource-variable/fraunces/opsz-italic.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "./premium.css";
import "./liquid-glass.css";
import "./design-standard.css";
import "./ritual-glas.css";
import { starteDunkelNetz } from "./dunkelNetz";
import { starteFarbNetz } from "./farbNetz";
import { starteStandardNetz } from "./standardNetz";
import App from "./App.jsx";
import Admin from "./Admin.jsx";
import Coach from "./Coach.jsx";

// Mitglieder-App standardmäßig
//   #coach → Coach-Panel (echte Daten: Klientinnen, Nachrichten, Termine, Material)
//   #admin → Plattform-Dashboard (Prototyp mit Demo-Zahlen)
const Root = () => {
  const h = window.location.hash;
  // /admin = eigene Dock-App „s2g.admin“ (eigenes Manifest, siehe index.html)
  if (window.location.pathname.replace(/\/+$/, "") === "/admin") return <Admin />;
  if (h === "#coach") return <Coach />;
  if (h === "#admin") return <Admin />;
  return <App />;
};
window.addEventListener("hashchange", () => window.location.reload());

// Weiterempfehlen: Code aus ?von= merken, damit die Empfehlung später
// zugeordnet werden kann. Gezählt wird noch nichts.
try {
  const von = new URLSearchParams(window.location.search).get("von");
  if (von && /^[A-Z0-9]{3,12}$/.test(von) && !localStorage.getItem("s2g_empfohlen_von")) localStorage.setItem("s2g_empfohlen_von", von);
} catch { /* ohne Speicher kein Merken */ }

const wurzel = document.getElementById("root");
// Das Startbild steht im index.html, damit sofort etwas da ist. React raeumt
// den Container beim ersten Render selbst auf; dies hier ist der Gurt dazu.
document.getElementById("s2g-start")?.remove();
ReactDOM.createRoot(wurzel).render(<Root />);
starteDunkelNetz();
starteFarbNetz();
starteStandardNetz();

// Service Worker: Offline-Hülle + Push. Nur im Produktions-Build registrieren,
// damit der Vite-Dev-Server nicht gegen einen gecachten Stand arbeitet.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  // Hatte die Seite beim Laden schon einen Service Worker? Dann ist ein
  // spaeterer Wechsel eine neue Fassung — und nur dann wird neu geladen.
  // Beim allerersten Besuch uebernimmt der Worker sofort; ein Reload waere
  // dort eine Schleife.
  const schonBetreut = !!navigator.serviceWorker.controller;
  let neuGeladen = false;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!schonBetreut || neuGeladen) return;
    neuGeladen = true;
    window.location.reload();
  });

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").then((reg) => {
      // Eine App, die auf dem Home-Bildschirm liegt, wird tagelang nicht neu
      // geladen. Darum hier selbst nachfragen: beim Zurueckkehren und
      // stuendlich. Ohne das sieht eine Nutzerin Wochen alte Staende.
      const nachsehen = () => reg.update().catch(() => {});
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") nachsehen();
      });
      setInterval(nachsehen, 60 * 60 * 1000);
    }).catch((e) => console.warn("SW:", e.message));
  });
}
