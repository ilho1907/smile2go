// BereichVideo.jsx — smile2go
// Stumme Video-Schleifen für die neuen Bereiche. Die Links stehen in
// media.js › BEREICH_VIDEOS. Ist für einen Namen kein Video eingetragen,
// zeigt die Komponente nichts — der Bereich sieht dann aus wie vorher.
import { BEREICH_VIDEOS } from "./media";

export const hatVideo = (name) => !!BEREICH_VIDEOS[name]?.video;

// Füllt die Fläche ihres Elternelements (das braucht position: relative).
export function Schleife({ name, dunkel = 0, style }) {
  const v = BEREICH_VIDEOS[name];
  if (!v?.video) return null;
  return (
    <>
      <video src={v.video} poster={v.poster || undefined} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", ...style }} />
      {dunkel > 0 && <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: `rgba(20,10,30,${dunkel})` }} />}
    </>
  );
}

// Kopfbild über einer Seite. `rand` gleicht den Innenabstand der Seite aus.
export function Kopf({ name, hoehe = 200, rand = "0 0 20px", radius = 0 }) {
  if (!hatVideo(name)) return null;
  return (
    <div style={{ position: "relative", height: hoehe, margin: rand, borderRadius: radius, overflow: "hidden" }}>
      <Schleife name={name} />
    </div>
  );
}
