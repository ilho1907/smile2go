/* Zustände nach Design-Standard (08.12.2026)
   Jede Ansicht, die Daten lädt, kennt vier Fälle — nicht nur den schönen:
     Laden   Skelett (Platzhalter in der Form des Inhalts) oder Kreisel
     Leer    sagt, warum nichts da ist, und was man jetzt tun kann
     Fehler  sagt, was schiefging, mit „Erneut versuchen"
     Inhalt  der glückliche Fall
   Gestaltung in design-standard.css (.s2g-zustand, .s2g-skelett, .s2g-kreisel). */

const Zeichen = ({ art }) => (
  <div className="s2g-zustand-zeichen" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {art === "fehler" ? (
        <><path d="M4 16.5a4.5 4.5 0 0 1 2.2-8.4 6 6 0 0 1 11.3 1.4A3.8 3.8 0 0 1 18 17H6" /><path d="m3 3 18 18" /></>
      ) : art === "nachricht" ? (
        <path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4A8 8 0 1 1 20 12Z" />
      ) : art === "dokument" ? (
        <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>
      ) : (
        <><circle cx="12" cy="12" r="8.5" /><path d="M8.5 13.5c.9 1.2 2.1 1.8 3.5 1.8s2.6-.6 3.5-1.8M9 9.5h.01M15 9.5h.01" /></>
      )}
    </svg>
  </div>
);

/* Platzhalter in der Form einer Liste: zeilen × (Bild + zwei Textzeilen). */
export function Laden({ zeilen = 3, art = "liste", text = "Wird geladen" }) {
  if (art === "kreisel") {
    return (
      <div className="s2g-zustand" role="status" aria-live="polite">
        <div className="s2g-kreisel" />
        <span>{text} …</span>
      </div>
    );
  }
  return (
    <div role="status" aria-live="polite" aria-label={text} style={{ display: "grid", gap: 12 }}>
      {Array.from({ length: zeilen }, (_, i) => (
        <div key={i} style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div className="s2g-skelett s2g-skelett-block" style={{ width: 44, height: 44, flex: "none", borderRadius: 12 }} />
          <div style={{ flex: 1, display: "grid", gap: 8 }}>
            <div className="s2g-skelett s2g-skelett-zeile" style={{ width: `${70 - i * 12}%` }} />
            <div className="s2g-skelett s2g-skelett-zeile" style={{ width: "45%", height: 11 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* Leere Liste: Titel, ein Satz Orientierung, optional die nächste Handlung. */
export function Leer({ titel, children, zeichen = "leer", aktion, onAktion }) {
  return (
    <div className="s2g-zustand">
      <Zeichen art={zeichen} />
      {titel && <div className="s2g-zustand-titel">{titel}</div>}
      {children && <p>{children}</p>}
      {aktion && onAktion && <button type="button" className="s2g-knopf sekundaer klein" onClick={onAktion}>{aktion}</button>}
    </div>
  );
}

/* Fehler (z. B. keine Verbindung) mit „Erneut versuchen". */
export function Fehler({ titel = "Keine Verbindung", children = "Bitte prüfe dein Internet und versuche es noch einmal.", onNochmal, busy }) {
  return (
    <div className="s2g-zustand fehler" role="alert">
      <Zeichen art="fehler" />
      <div className="s2g-zustand-titel">{titel}</div>
      {children && <p>{children}</p>}
      {onNochmal && (
        <button type="button" className="s2g-knopf primaer klein" onClick={onNochmal} disabled={busy} aria-busy={busy ? "true" : undefined}>
          Erneut versuchen
        </button>
      )}
    </div>
  );
}
