// Kostenloses Kennenlernen (20 Min) wird über Calendly gebucht.
// Termine landen im Calendly-Konto von smile2go (Europe/Berlin).
export const KENNENLERN_LINK = "https://calendly.com/ilhamsavran/kostenloses-kennenlernen";

export function kennenlernenOeffnen() {
  window.open(KENNENLERN_LINK, "_blank", "noopener,noreferrer");
}
