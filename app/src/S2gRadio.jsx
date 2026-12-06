// S2gRadio.jsx — smile2go
// „s2go Radio“ rechts unter dem Titelbild auf Heute: Antippen spielt
// instrumentale Meditationsmusik, nochmal Antippen hält an.
//
// Quelle in media.js › S2G_RADIO:
//   youtube  YouTube-Link (Video, Live-Stream oder Playlist). Ist er gesetzt,
//            spielt das Radio ihn in einem kleinen Player unter der Leiste.
//   leer     dann laufen die eigenen Stücke nacheinander. Die Liste pflegt ilho im
//            Admin-Dashboard (Tab „Radio“, Tabelle radio_stuecke). Ohne Cloud oder
//            bei leerer Liste: S2G_RADIO.stuecke, danach MANTRA_MUSIK.
import { useEffect, useRef, useState } from "react";
import { S2G_RADIO, MANTRA_MUSIK } from "./media";
import { ladeRadioStuecke } from "./supabase";
import { Ikon } from "./Ikon";

// Aus einem YouTube-Link die Einbettungs-Adresse machen.
export function youtubeEmbed(link) {
  if (!link) return "";
  try {
    const u = new URL(link.trim());
    const liste = u.searchParams.get("list");
    let id = u.searchParams.get("v") || "";
    if (u.hostname.includes("youtu.be")) id = u.pathname.slice(1);
    const m = u.pathname.match(/\/(embed|live|shorts)\/([\w-]+)/);
    if (m) id = m[2];
    const p = "autoplay=1&playsinline=1&rel=0";
    if (id) return `https://www.youtube-nocookie.com/embed/${id}?${p}${liste ? `&list=${liste}` : `&loop=1&playlist=${id}`}`;
    if (liste) return `https://www.youtube-nocookie.com/embed/videoseries?list=${liste}&${p}`;
  } catch { /* kein gültiger Link */ }
  return "";
}

export const RADIO_STANDARD = [...(S2G_RADIO.stuecke || []), ...MANTRA_MUSIK];

export default function S2gRadio({ stil, panelStil }) {
  const [an, setAn] = useState(false);
  const audio = useRef(null);
  const stueck = useRef(0);
  const liste = useRef(RADIO_STANDARD);
  const yt = youtubeEmbed(S2G_RADIO.youtube);

  // Liste aus dem Admin-Dashboard, sobald geladen
  useEffect(() => { ladeRadioStuecke().then((l) => { if (l?.length) liste.current = l; }).catch(() => {}); }, []);

  // Eigene Stücke: nacheinander, am Ende wieder von vorn.
  const spiele = (i) => {
    const l = liste.current;
    const s = l[i % l.length];
    if (!audio.current) {
      audio.current = new Audio();
      audio.current.addEventListener("ended", () => { stueck.current += 1; spiele(stueck.current); });
    }
    audio.current.src = s.src;
    audio.current.volume = s.vol ?? 1;
    audio.current.play().catch(() => setAn(false));
  };

  const umschalten = () => {
    if (an) {
      audio.current?.pause();
      setAn(false);
      return;
    }
    setAn(true);
    if (!yt) spiele(stueck.current);
  };

  useEffect(() => () => { audio.current?.pause(); audio.current = null; }, []);

  return (
    <>
      <button onClick={umschalten} aria-pressed={an} aria-label={an ? "s2go Radio anhalten" : "s2go Radio abspielen"} style={{ ...stil, cursor: "pointer" }}>
        <Ikon n="kopfhoerer" size={14} />
        s2go Radio
        <span aria-hidden="true" style={{ display: "inline-flex", width: 12, justifyContent: "center" }}>
          {an
            ? <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1.5" /><rect x="14" y="4" width="5" height="16" rx="1.5" /></svg>
            : <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12.5-7.5z" /></svg>}
        </span>
      </button>
      {an && yt && (
        <div style={panelStil}>
          <iframe
            src={yt}
            title="s2go Radio"
            allow="autoplay; encrypted-media"
            style={{ width: "100%", aspectRatio: "16 / 9", border: 0, borderRadius: 16, display: "block" }}
          />
        </div>
      )}
    </>
  );
}
