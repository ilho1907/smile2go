// ToDoKlarheit.jsx — smile2go
//
// 11.12.2026 (Wunsch ilho, PDF „Smile to Go – Klarheit und Disziplin"):
// Der Text gehört in die To-do-Liste. Oben steht der Impuls (aufklappbar,
// ganzer Text), und Aufgaben lassen sich den vier bewussten Bereichen
// zuordnen: Verpflichtungen · Prioritäten · Zukunft · Me-Time.

import { useState } from "react";

const sans = "system-ui, sans-serif";
const serif = "Georgia, serif";

export const TODO_BEREICHE = [
  { k: "pflicht", n: 1, t: "Meine Verpflichtungen", s: "Was muss heute tatsächlich erledigt werden?" },
  { k: "prio", n: 2, t: "Meine Prioritäten", s: "Welche Aufgaben sind heute wirklich wichtig?" },
  { k: "zukunft", n: 3, t: "Meine Zukunft", s: "Welche Handlung bringt mich meinen persönlichen Zielen und meiner Vision näher?" },
  { k: "metime", n: 4, t: "Meine Me-Time", s: "Was tue ich heute bewusst für mich, meine Gesundheit, meine Freude und mein inneres Gleichgewicht?" },
];

const ABSCHNITTE = [
  { p: [
    "Kennst du das Gefühl, den ganzen Tag beschäftigt gewesen zu sein und am Abend trotzdem nicht wirklich zu wissen, was du eigentlich erreicht hast?",
    "Du hast organisiert, funktioniert, reagiert, dich gekümmert und viele kleine Dinge erledigt. Doch das, was dir persönlich wichtig gewesen wäre, ist vielleicht wieder liegen geblieben.",
    "Nicht jede Beschäftigung bringt dich deinen Zielen näher. Nicht jede dringende Aufgabe ist wirklich wichtig. Und nicht alles, was andere Menschen von dir erwarten, muss automatisch zu deiner Priorität werden.",
    "Eine bewusst geführte To-do-Liste ist deshalb viel mehr als eine Sammlung von Aufgaben. Sie ist ein Werkzeug deiner Selbstführung.",
  ] },
  { h: "Warum es so wichtig ist, Aufgaben aufzuschreiben", p: [
    "Wenn du versuchst, sämtliche Verpflichtungen, Ideen und offenen Aufgaben im Kopf zu behalten, beansprucht das einen Teil deiner mentalen Aufmerksamkeit. Du erinnerst dich immer wieder daran, was du noch erledigen musst, und springst gedanklich zwischen verschiedenen Themen hin und her.",
    "Das Aufschreiben kann dich dabei unterstützen, deinen Kopf zu entlasten, Prioritäten zu setzen und deinen nächsten Schritt klarer zu erkennen. Du musst nicht mehr ständig alles im Gedächtnis behalten.",
    "Du kannst deine Aufmerksamkeit gezielter auf die Aufgabe richten, die gerade vor dir liegt.",
  ] },
  { h: "Disziplin ist eine Form der Selbstachtung.", p: [
    "Disziplin bedeutet nicht, von morgens bis abends möglichst viel zu leisten. Es bedeutet, die Entscheidungen, die du bewusst für dich getroffen hast, ernst zu nehmen.",
    "Wenn du dir immer wieder etwas vornimmst, es aber dauerhaft aufschiebst, kann darunter auch dein Vertrauen in deine eigene Verlässlichkeit leiden.",
    "Wenn du hingegen beginnst, dir realistische Aufgaben zu stellen und diese umzusetzen, kannst du die Erfahrung machen:",
  ], zitat: ["Ich kann mich auf mich verlassen.", "Ich kann Entscheidungen treffen und ihnen Taten folgen lassen.", "Ich kann mein Leben aktiv mitgestalten."],
    nach: ["Diese Erfahrung stärkt deine Selbstwirksamkeit."] },
  { h: "Teile deine Aufgaben in vier bewusste Bereiche ein.", bereiche: true, nach: [
    "Gerade der letzte Bereich ist besonders wichtig. Denn wie häufig stehen alle anderen Menschen auf deiner Liste, während du selbst darauf vergessen wirst?",
    "Deine Bedürfnisse verdienen genauso einen festen Platz in deinem Alltag wie deine beruflichen und familiären Verpflichtungen.",
  ] },
  { h: "Weniger, aber bewusster.", p: [
    "Du musst nicht jeden Tag zwanzig Aufgaben erledigen. Manchmal sind drei bewusst ausgewählte und umgesetzte Aufgaben wertvoller als ein ganzer Tag voller ungerichteter Aktivität.",
    "Lerne, Wichtiges von Unwichtigem zu unterscheiden. Lerne, Aufgaben zu delegieren, Nein zu sagen und Entscheidungen zu treffen. Lerne aber auch, dir Pausen zu erlauben und deine eigenen Grenzen zu respektieren.",
    "Eine gute To-do-Liste hilft dir nicht dabei, immer mehr in deinen Tag hineinzupressen. Sie hilft dir dabei, dein Leben mit mehr Klarheit, Bewusstsein und Selbstbestimmung zu gestalten.",
  ], zitat: ["Du bist genauso wichtig wie die Aufgaben, die auf deiner Liste stehen."] },
];

export function BereichsListe({ C }) {
  return TODO_BEREICHE.map((b) => (
    <div key={b.k} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "8px 0" }}>
      <span style={{ width: 30, height: 30, borderRadius: 999, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", background: C.goldPale, color: C.plum, fontFamily: sans, fontWeight: 700, fontSize: 15 }}>{b.n}</span>
      <span>
        <span style={{ display: "block", fontFamily: sans, fontWeight: 700, fontSize: 16, color: C.espresso }}>{b.t}</span>
        <span style={{ display: "block", fontFamily: sans, fontSize: 14.5, color: C.ink, lineHeight: 1.45 }}>{b.s}</span>
      </span>
    </div>
  ));
}

export default function ToDoKlarheit({ C }) {
  const [offen, setOffen] = useState(false);
  const absatz = { fontFamily: sans, fontSize: 16, color: C.ink, lineHeight: 1.6, margin: "0 0 10px" };
  const zitat = (zeilen) => (
    <div style={{ margin: "4px 0 12px", padding: "12px 14px", borderLeft: `3px solid ${C.plum}`, background: C.goldPale, borderRadius: "0 14px 14px 0" }}>
      {zeilen.map((z) => <div key={z} style={{ fontFamily: serif, fontStyle: "italic", fontSize: 17, color: C.espresso, lineHeight: 1.5 }}>{z}</div>)}
    </div>
  );
  return (
    <div style={{ marginBottom: 24, padding: "18px 16px", borderRadius: 22, border: `1px solid ${C.line}`, background: `linear-gradient(135deg, ${C.card}, ${C.roseSoft})` }}>
      <div style={{ fontFamily: sans, fontSize: 12.5, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: C.plum }}>Bewusste Selbstführung</div>
      <h2 style={{ fontFamily: serif, fontWeight: 400, fontSize: 25, color: C.espresso, margin: "6px 0 4px", lineHeight: 1.2 }}>Die Kraft der Klarheit und Disziplin</h2>
      <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: 16.5, color: C.espresso, lineHeight: 1.5, margin: "0 0 10px" }}>
        Deine Zeit ist ein Teil deines Lebens. Entscheide bewusst, wem und was du sie schenkst.
      </p>
      {!offen && <p style={absatz}>Eine bewusst geführte To-do-Liste ist viel mehr als eine Sammlung von Aufgaben. Sie ist ein Werkzeug deiner Selbstführung.</p>}
      {offen && ABSCHNITTE.map((a, i) => (
        <div key={i} style={{ marginTop: i ? 14 : 0 }}>
          {a.h && <div style={{ fontFamily: serif, fontSize: 20, color: C.espresso, margin: "0 0 8px", lineHeight: 1.25 }}>{a.h}</div>}
          {(a.p || []).map((t) => <p key={t} style={absatz}>{t}</p>)}
          {a.bereiche && <div style={{ margin: "0 0 10px" }}><BereichsListe C={C} /></div>}
          {a.zitat && zitat(a.zitat)}
          {(a.nach || []).map((t) => <p key={t} style={absatz}>{t}</p>)}
        </div>
      ))}
      <button type="button" onClick={() => setOffen((o) => !o)} aria-expanded={offen}
        style={{ minHeight: 48, marginTop: 4, padding: "0 18px", borderRadius: 999, border: `1.5px solid ${C.plum}`, background: "transparent", color: C.plum, fontFamily: sans, fontSize: 15.5, fontWeight: 700, cursor: "pointer" }}>
        {offen ? "Weniger anzeigen" : "Ganzen Impuls lesen"}
      </button>
    </div>
  );
}
