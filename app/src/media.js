// media.js — smile2go asset manifest
// Alle Dateien liegen lokal in /public/media (im Build unter /media/...).
// NEU (2026-07): Higgsfield 4K-Kinovideos (Kling 3.0, 2160×3840, mit Ton)
// werden vom CDN gestreamt. Für Production: Dateien herunterladen und
// nach /public/media/video/ legen, dann Pfade unten auf /media/video/... ändern.
const HF = "https://d8j0ntlcm91z4.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7";

// Schattenspiegel — Verbrennungs-Ritual: Higgsfield-Video (Seedance 2.0, 4K, 2160×3840, 9:16, mit nativem Ton)
export const FEUER_VIDEO = `${HF}/hf_20260728_162308_09b35acf-3ce7-4e67-a8bb-59f77eefd3c8.mp4`;
// Falls das CDN-Video nicht lädt, springt der Player auf diese lokale Datei.
export const FEUER_VIDEO_ERSATZ = "/media/video/orakel_klein.mp4";

// Dankbarkeit — geführte Dankbarkeitsübung (eigenes Video, 9 Min., 9:16, mit Ton) — Hauptvideo des Bereichs
export const DANKBARKEIT_VIDEO = "/media/video/dankbarkeit.mp4";
export const DANKBARKEIT_POSTER = "/media/video/dankbarkeit_poster.jpg";
// Rituale: gefuehrte Hochformat-Videos (9:16), Schluessel wie in Rituale (App.jsx).
// Kerze: Schritt-Video mit Higgsfield-Bildern (23.11.2026).
// Natur, Mond, Koerper: echte Szenen aus Higgsfield (Kling 3.0) + Text und Musik, liegen auf dem Higgsfield-CDN.
export const RITUAL_VIDEOS = {
  raeu:     { video: "/media/video/kerze_ritual.mp4",   poster: "/media/video/kerze_ritual_poster.jpg" },
  natur:    { video: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/5d043205-852b-449d-80a6-0750ea11ac10.mp4", poster: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/494a6ca0-ae84-4d01-9779-30611144e20d.jpg", grund: "#FBF4EF" },
  mond:     { video: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/5e2a020c-e434-49b1-b9da-4d042e9b80b0.mp4", poster: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/2be64d32-ecb9-4751-86be-937a95ece9e1.jpg", grund: "#FBF4EF" },
  "körper": { video: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/3b95841c-f3b6-4e2c-be4e-e6d93ac1e838.mp4", poster: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/f5099337-a0f8-4096-b976-77fe330135ae.jpg", grund: "#FBF4EF" },
};

// Qigong · Die Acht Brokate: kurze stumme Bewegungs-Loops je Uebung (Higgsfield Bild + Kling 3.0, 24.11.2026).
// Schluessel = Nummer der Uebung in BROKATE (App.jsx). 540x540, ohne Ton, Ende per Ueberblendung an den Anfang gefuegt
// (nahtlose Schleife); Nr. 6 laeuft vor und zurueck (Abrollen und Aufrollen).
export const QIGONG_VIDEOS = {
  1: { video: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/f268390a-d61c-4c31-8b45-655f149e6c2d.mp4", poster: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/5d686207-1188-4264-bc54-644450e10274.jpg" },
  2: { video: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/3a758e28-0a22-4a46-b264-e37481962266.mp4", poster: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/d80be38c-887f-4adc-8327-1a3a9e9cb026.jpg" },
  3: { video: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/4706a7fc-88f0-4a7a-9bb7-de9579077af0.mp4", poster: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/e9883e60-066a-4c27-a435-d57cfcb8f96d.jpg" },
  4: { video: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/57de5e38-4da2-4c4c-9c38-549dc533c41a.mp4", poster: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/5609350e-f454-4dda-a9be-e0897277d363.jpg" },
  5: { video: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/e8a05459-654e-4ed4-8df1-55ba85d1f07d.mp4", poster: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/d371f754-4931-4b68-a202-cf616353110b.jpg" },
  6: { video: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/89a9ea48-2ff5-4763-b1e4-9fc107cc8df5.mp4", poster: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/5cc6b1e4-6183-44d3-8fe2-800b2a1594f8.jpg" },
  7: { video: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/e2de31ef-bf29-4a1a-b3c6-9cbb5c936eb8.mp4", poster: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/75f25a14-0ac3-43b2-88ba-962fd07368f9.jpg" },
  8: { video: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/b9d8541e-dc30-43cb-aae0-cd2892b43b3e.mp4", poster: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/42c8f816-c6f3-4166-a590-59f159b4f6fe.jpg" },
};

// Zukunftsbrief & Fülle: gefuehrte Schritt-Videos mit Kling-Bewegungsclips (Higgsfield, 25.11.2026).
// Die Schritte stehen als Text im Video; Musik ist im Code erzeugt.
const HFC = "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7";
export const BRIEF_VIDEO = { video: `${HFC}/34adafa4-1006-4c86-8afd-7779f415891a.mp4`, poster: `${HFC}/04c6503a-a146-43e7-9010-07a464ca5b9c.jpg` };
// Zukunftsbrief-Umschlag: Foto (= erstes Bild des Clips) + Oeffnen-Clip (Kling, Start- und Endbild, 25.11.2026)
export const BRIEF_UMSCHLAG = { bild: `${HFC}/a94dd43e-d98f-4be1-9f67-2bf2d9014e79.jpg`, video: `${HFC}/c2502355-182f-4e07-b87e-f86ea4b78c56.mp4` };
export const FUELLE_VIDEO = { video: `${HFC}/89740c91-2613-4ff5-b440-1191e52eac28.mp4`, poster: `${HFC}/aea88864-8f64-4079-8e44-86a4eb5f5c74.jpg` };

// Orakel-Kartenbilder (Higgsfield · nano_banana_pro, 4K, 3:4) — 44-Karten-Göttinnen-Deck, einheitlicher 8K-3D-HD-Kartenstil
export const KARTEN = {
  "Die Göttin der lebendigen Schöpfung": "/media/orakel/hf_20260724_170623_1a9c6d58-26e3-4bb7-95a1-ead35c42d451.jpg",
  "Gaia":                                "/media/orakel/hf_20260724_170912_df824120-97d3-4499-9af6-f67fd5b5f0f2.jpg",
  "Isis":                                "/media/orakel/hf_20260724_170915_6dac34ac-a969-45a2-ac3b-fb79b2c403aa.jpg",
  "Freya":                               "/media/orakel/hf_20260724_170917_47ad0fc5-6455-4f7e-bd1b-d78b96703a1d.jpg",
  "Brigid":                              "/media/orakel/hf_20260724_170920_31b3506c-b8b5-4cbd-9445-d42ec0cb7063.jpg",
  "Pachamama":                           "/media/orakel/hf_20260724_170923_59c4e979-b967-49de-aad3-fd6a83ba40d5.jpg",
  "Danu":                                "/media/orakel/hf_20260724_170925_cc78bb6d-5e94-41d6-8a98-61f244b547d5.jpg",
  "Abundantia":                          "/media/orakel/hf_20260724_170928_bb73f83b-a410-466a-a9fc-0851fe711c76.jpg",
  "Fortuna":                             "/media/orakel/hf_20260724_170930_72c617c1-6d5e-4d81-9694-65024a0e3bef.jpg",
  "Lakshmi":                             "/media/orakel/hf_20260724_170945_1af999cb-309c-4242-8632-b35c114449bb.jpg",
  "Demeter":                             "/media/orakel/hf_20260724_170948_4b0ff563-5ece-4063-ada4-8b852119ab74.jpg",
  "Ops":                                 "/media/orakel/hf_20260724_170951_3d005389-67d6-4b54-923f-b958b002b391.jpg",
  "Rosmerta":                            "/media/orakel/hf_20260724_170953_361cf6c2-9a66-40c7-825f-2db3b66b4520.jpg",
  "Juno Moneta":                         "/media/orakel/hf_20260724_170956_916de67f-16d4-4e3c-a16a-e6eaf6f0c756.jpg",
  "Persephone":                          "/media/orakel/hf_20260724_170958_30dc2f6e-763b-454f-8d3b-02812f57c861.jpg",
  "Kali":                                "/media/orakel/hf_20260724_171001_a11163b5-e948-4802-84db-c18fe1e64791.jpg",
  "Hekate":                              "/media/orakel/hf_20260724_171003_a1e541bf-2760-4297-9992-3d148ce17d7d.jpg",
  "Morrigan":                            "/media/orakel/hf_20260724_171018_33985932-7c85-485c-93f1-deabe3422745.jpg",
  "Cerridwen":                           "/media/orakel/hf_20260724_171020_45f3de1c-9f61-4990-bfc9-32c7898c6662.jpg",
  "Nephthys":                            "/media/orakel/hf_20260724_171023_6f4aec37-7d3a-458b-98b4-09b21297ceea.jpg",
  "Ereshkigal":                          "/media/orakel/hf_20260724_171025_c9e6ae9d-52b2-43e0-9fe8-81c5637782fd.jpg",
  "Athene":                              "/media/orakel/hf_20260724_171028_21104173-159f-41f9-ba8c-c6bfebac68a2.jpg",
  "Saraswati":                           "/media/orakel/hf_20260724_171031_01cffcee-ed33-4261-87de-da846f535ade.jpg",
  "Sophia":                              "/media/orakel/hf_20260724_171033_32968c8b-da09-45cd-b4c0-4f79b2425644.jpg",
  "Seshat":                              "/media/orakel/hf_20260724_171036_895f447b-9f58-4642-9e5f-a69bf6d09be0.jpg",
  "Minerva":                             "/media/orakel/hf_20260724_171051_75fae9e7-439a-4616-bb25-d28b62a9a09d.jpg",
  "Metis":                               "/media/orakel/hf_20260724_171054_5eb4f9e5-d52a-49d0-ba41-0d357cd4d373.jpg",
  "Nisaba":                              "/media/orakel/hf_20260724_171057_9f501c8c-8be8-42a6-a953-a35b78e857ac.jpg",
  "Aphrodite":                           "/media/orakel/hf_20260724_171059_f155147a-44c5-4bbf-9b2c-5394648dd506.jpg",
  "Kuan Yin":                            "/media/orakel/hf_20260724_171102_96048791-e640-48b3-a53b-cc191e792821.jpg",
  "Hathor":                              "/media/orakel/hf_20260724_171104_1995d732-94f9-428a-9585-a0a1227220f8.jpg",
  "Tara":                                "/media/orakel/hf_20260724_171107_5128d0b3-4807-491b-9937-6d716486aafa.jpg",
  "Parvati":                             "/media/orakel/hf_20260724_171108_95cf8321-1271-4feb-87d0-15709f69ea54.jpg",
  "Oshun":                               "/media/orakel/hf_20260724_171122_e4216209-a053-4d2a-b0df-f03361038a38.jpg",
  "Venus":                               "/media/orakel/hf_20260724_171125_9698c999-745c-4fa7-9e65-bfce29d18f68.jpg",
  "Radha":                               "/media/orakel/hf_20260724_171127_dc92cd2a-b334-4a26-b1f0-37ef6d7b0ff3.jpg",
  "Artemis":                             "/media/orakel/hf_20260724_171130_97fed200-0770-45b6-9cc0-762dee5e0479.jpg",
  "Hestia":                              "/media/orakel/hf_20260724_171133_79c6abae-44ec-45f0-8772-fad4ef487256.jpg",
  "Diana":                               "/media/orakel/hf_20260724_171135_7274e263-4616-498e-808e-eac4eeeddeac.jpg",
  "Durga":                               "/media/orakel/hf_20260724_171138_4a0e09a3-0249-4ad4-be42-5b9b9514a400.jpg",
  "Nike":                                "/media/orakel/hf_20260724_171140_68a29eb8-0f13-4a29-b5be-02aa134190a0.jpg",
  "Vesta":                               "/media/orakel/hf_20260724_171151_a974b61a-bd60-405d-85bd-5790e14a435a.jpg",
  "Skadi":                               "/media/orakel/hf_20260724_171153_47da5b8d-18c2-4e14-bfe5-0717f2fb7ed2.jpg",
  "Sekhmet":                             "/media/orakel/hf_20260724_171156_429c6cdd-aa16-419e-9735-b5e085e333ff.jpg",
};

export const IMG = {
  orakel:      "/media/img/orakel.jpg",
  lichtpunkte: "/media/img/lichtpunkte.jpg",
  welcome:     "/media/img/welcome.jpg",
  podcast:     "/media/img/podcast.jpg",
  meditation:  "/media/img/meditation.jpg",
  coaching:    "/media/img/welcome.jpg",
  challenge:   "/media/img/lichtpunkte.jpg",
  journal:     "/media/img/welcome.jpg",
  rituale:     "/media/img/lichtpunkte.jpg",
  brief:       "/media/img/welcome.jpg",
  fuelle:      "/media/img/fuelle.jpg",
  mediathek:   "/media/img/podcast.jpg",
  heute:       "/media/img/heute_wunderkerzen.jpg",
  mehr:        "/media/img/lichtpunkte.jpg",
  ziele:       "/media/img/lichtpunkte.jpg",
  aufgaben:    "/media/img/welcome.jpg",
  community:   "/media/img/welcome.jpg",
  fortschritt: "/media/img/welcome.jpg",
  buchen:      "/media/img/welcome.jpg",
  coach:       "/media/img/welcome.jpg",
  pakete:      "/media/img/welcome.jpg",
  fragebogen:  "/media/img/welcome.jpg",
  appguide:    "/media/img/welcome.jpg",
  profil:      "/media/img/welcome.jpg",
  kurse:       "/media/img/podcast.jpg",
};
export const VIDEO = {
  orakel:      "/media/video/orakel_klein.mp4",
  meditation:  "/media/video/meditation_klein.mp4",
  podcast:     "/media/video/podcast_klein.mp4",
  coaching:    "/media/video/welcome_klein.mp4",
  challenge:   "/media/video/lichtpunkte_klein.mp4",
  journal:     "/media/video/welcome_klein.mp4",
  rituale:     "/media/video/lichtpunkte_klein.mp4",
  brief:       "/media/video/welcome_klein.mp4",
  // Fülle-Kopf: Higgsfield (gpt_image_2_6 + Kling 3.0), nahtlose 3,8-s-Schleife, ohne Ton
  fuelle:      "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/032cd247-5366-467e-8ebd-edd49040f9d0.mp4",
  mediathek:   "/media/video/podcast_klein.mp4",
  heute:       "/media/video/heute_wunderkerzen.mp4",
  mehr:        "/media/video/lichtpunkte_klein.mp4",
  ziele:       "/media/video/lichtpunkte_klein.mp4",
  aufgaben:    "/media/video/welcome_klein.mp4",
  community:   "/media/video/welcome_klein.mp4",
  fortschritt: "/media/video/welcome_klein.mp4",
  buchen:      "/media/video/welcome_klein.mp4",
  coach:       "/media/video/welcome_klein.mp4",
  pakete:      "/media/video/welcome_klein.mp4",
  fragebogen:  "/media/video/welcome_klein.mp4",
  appguide:    "/media/video/welcome_klein.mp4",
  profil:      "/media/video/welcome_klein.mp4",
  kurse:       "/media/video/podcast_klein.mp4",
  lichtpunkte: "/media/video/lichtpunkte_klein.mp4",
  welcome:     "/media/video/welcome_klein.mp4",
  ad9x16:      "/media/video/ad_9x16_klein.mp4",
  ad16x9:      "/media/video/ad_16x9_klein.mp4",
};
export const AUDIO = {
  meditation:  "/media/audio/meditation.mp3",
  welcome:     "/media/audio/welcome.mp3",
  lichtpunkte: "/media/audio/lichtpunkte.mp3",
  podcast:     "/media/audio/podcast.mp3",
  dankbarkeit: "/media/audio/dankbarkeit.mp3",
  brief:       "/media/audio/brief.mp3",
  tagebuch:    "/media/audio/tagebuch.mp3",
  koerperreise: "/media/audio/koerperreise.mp3",
};

// Geführte Meditationen (eigene Aufnahmen, lokal in /public/media/audio/)
export const GEFUEHRTE_MEDITATIONEN = [
  { id: "mond", icon: "🌙", t: "Mond-Meditation", s: "Komm im sanften Licht des Mondes ganz bei dir an.", dauer: 29, src: "/media/audio/mond_meditation.mp3" },
  { id: "solarplexus", icon: "☀️", t: "Solarplexus-Chakra", s: "Stärke deine innere Kraft, deinen Mut und dein Vertrauen.", dauer: 22, src: "/media/audio/solarplexus_meditation.mp3" },
];

// Sprach-Prompts (Voiceover-Texte, passend zu den Audios)
export const VOICE = {
  meditation:  "Willkommen. Atme tief ein … und langsam wieder aus.",
  welcome:     "Schön, dass du da bist. Dies ist dein Rückzugsort.",
  lichtpunkte: "Wunderbar. Fünf Lichtpunkte für dich.",
  dankbarkeit: "Wofür bist du heute dankbar?",
  brief:       "Ein Brief an dich selbst — an die Frau in einem Jahr.",
  tagebuch:    "Dies ist dein Raum. Kein richtig, kein falsch.",
  koerperreise: "Kleine Körperreise — wandere langsam durch deinen Körper. Nichts verändern, nur bemerken.",
};

export const PALETTE = {
  bg: "#FBF6FA", card: "#FFFDFE", gold: "#8E4C85",
  rose: "#E8A8D4", sage: "#6FA89C", ink: "#2E2430", mut: "#8E88A0",
};

// Entdecken-Karussell auf Heute (Higgsfield · gpt_image_2_6, 3:4, 17.11.2026) — vom CDN wie die Videos oben.
export const ENTDECKEN_BILDER = {
  meditation:  `${HF}/hf_20261209_033204_7d2f8b22-040a-4108-9c81-5e0aaa27f1e5.png`,
  achtsamkeit: `${HF}/hf_20261209_033204_a34a398b-ca34-48f8-9275-d772c3614106.png`,
  mond:        `${HF}/hf_20261209_033205_0d68d178-c58d-4c6d-bb19-af8b1250d1a5.png`,
  qigong:      `${HF}/hf_20261209_033205_4c34cb5a-9239-48dc-b74c-9e6208335ba7.png`,
  klang:       `${HF}/hf_20261209_033203_e0250ecc-585d-4c4d-8388-43a2fb634d61.png`,
  loslassen:   `${HF}/hf_20261209_033204_b0a3289a-2da1-4986-bea5-024700893163.png`,
  kerze:       `${HF}/hf_20261209_033203_d30780fd-0a9f-47e3-a9cc-f6c90f9f048f.png`,
  natur:       `${HF}/hf_20261209_033205_eb56cf89-b4ea-4122-b875-c89997495ffa.png`,
  wasser:      `${HF}/hf_20261209_033204_c6eb7a14-e01d-44aa-b5d0-3f7b6fd0f1c5.png`,
  tarot:       `${HF}/hf_20261209_033207_5e81a900-be51-45b1-8c8a-e8b605caa8e1.png`,
};

// Kachel-Regale auf Heute (HeuteRegale.jsx): 28 Bilder als ein Sprite, 6 × 5 Felder à 264 × 224
// (20 neu mit gpt_image_2_6 4:3 am 06.12.2026, 8 aus Entdecken/Themen). Reihenfolge der Felder steht in HeuteRegale.jsx.
// 09.12.2026 (Wunsch ilho: „nicht mehr so bunt"): alle 36 Felder neu — ruhige Fotos in Creme, Puder, mattem Gold.
// Das Sprite liegt auf dem Higgsfield-CDN (wie die Themenbilder); v2 bleibt als Datei im Repo.
export const HEUTE_KACHELN = `${HFC}/fd1d25bd-43c1-4886-ba57-2c9d3a57bf36.jpg`;
/* Sprite 6 × 6 Felder à 264 × 224 (seit 07.12.2026 eine sechste Reihe:
   28 Orakel · 29 Me-Time · 30 Wochenbericht · 31 Nachricht ans Team ·
   32 Materialien · 33 Vorlagen · 34 Dokumente · 35 Deine Kurse). */
export const kachelStil = (b) => ({
  backgroundImage: `url(${HEUTE_KACHELN})`,
  backgroundSize: "600% 600%",
  backgroundPosition: `${(b % 6) * 20}% ${Math.floor(b / 6) * 20}%`,
});

// Themen-Karussell unter „Mehr" (Higgsfield · gpt_image_2_6, 3:4, 17.11.2026)
export const THEMEN_BILDER = {
  trauer:     `${HF}/hf_20261209_033200_e82fadf6-ba15-4cd1-969e-d33f40ea7088.png`,
  trennung:   `${HF}/hf_20261209_033201_2712f5bc-368d-482f-ac8c-cb7b9cf0c1c6.png`,
  beziehung:  `${HF}/hf_20261209_033202_7f8280e7-39ee-46c2-bbb9-637b2bb0db05.png`,
  selbstwert: `${HF}/hf_20261209_033201_a237de91-09f0-4211-982b-1cfe8aba2267.png`,
  grenzen:    `${HF}/hf_20261209_033200_b563ce06-50fc-4ef2-a24a-5c68b02453b4.png`,
  neuanfang:  `${HF}/hf_20261209_033159_9110f0c8-09d7-48f9-926e-7ba087a5d316.png`,
  geld:       `${HF}/hf_20261209_033159_23cf89e8-6bae-4a1e-bc0d-42573236e31e.png`,
  loslassen:  `${HF}/hf_20261209_033159_1eb66373-9038-4bcb-8630-8b89265abf56.png`,
  unruhe:     `${HF}/hf_20261209_033201_dfaeec4d-824c-4402-83a0-22b4fa679693.png`,
  betrug:     `${HF}/hf_20261209_033201_9c776f5a-5b3b-45fb-a507-2e96ced2be0e.png`,
};

// FuF · Frauen unterstützen Frauen — Plakate und Logo (lokal, von ilho, 17.11.2026)
const FUF = "/media/img/fuf";
export const FUF_LOGO = `${FUF}/logo-foto.webp`;
export const FUF_LOGO_ZEICHNUNG = `${FUF}/logo-zeichnung.webp`;
export const FUF_PLAKATE = [
  { key: "ideen-zu-gross", titel: "Manche Ideen sind zu groß, um sie allein zu leben." },
  { key: "mehr-zutrauen", titel: "Was wäre, wenn wir uns gegenseitig mehr zutrauen?" },
  { key: "gemeinsam-magisch", titel: "Gemeinsam sind wir magisch" },
  { key: "hier-waechst", titel: "Hier wächst etwas, das mir am Herzen liegt." },
  { key: "miteinander-wachsen", titel: "Miteinander wachsen" },
  { key: "ideen-teilen", titel: "Es beginnt mit Frauen, die ihre Ideen teilen." },
  { key: "ideen-gross-sein", titel: "Deine Ideen dürfen groß sein" },
  { key: "beginnt-fuer-dich", titel: "Vielleicht beginnt hier auch etwas für dich." },
].map((p) => ({ ...p, bild: `${FUF}/${p.key}.webp` }));

// Mantra-Raum (Higgsfield, 17.11.2026): Naturvideo 9:16 (Seedance 2.5, 1080p, stumm) + Mantra-Musik (ElevenLabs Music, 3 Min, instrumental)
export const MANTRA_MEDIEN = {
  video:  `${HF}/hf_20261117_015707_59588383-b914-4b8f-9878-92b5f0183394.mp4`,
  musik:  `${HF}/hf_20261117_015703_202ccf5d-3ddf-4f9e-a2c0-1e94231fea85.mp3`,
  poster: `${HF}/hf_20261117_004715_61e2b7af-9804-45ba-9d73-d1ba7bb242f4.png`,
};
// Auswahl im Mantra-Raum. Erster Eintrag = bisherige Musik.
export const MANTRA_MUSIK = [
  { name: "Stille Weite", src: MANTRA_MEDIEN.musik, vol: 0.7 },
  // ElevenLabs Music v2.5, je 3 Min, instrumental (25.11.2026); vol gleicht die Lautheit an
  { name: "Klangschalen", src: `${HF}/hf_20261125_052751_f383d791-9386-452a-83c2-65486aee17f5.mp3`, vol: 1 },
  { name: "Herzöffnung", src: `${HF}/hf_20261125_052750_28b38bb8-88e5-4bc4-8c26-5d6fc6952dae.mp3`, vol: 0.45 },
  { name: "Mondabend", src: `${HF}/hf_20261125_052750_f9c7f82d-8959-44c8-ab88-d2e1c091d440.mp3`, vol: 0.65 },
];

// Videos der neuen Bereiche (Schlaf, Programme, Advent, Willkommen, Karten, Challenges).
// Hier nur die Links eintragen: video = stumme Schleife (mp4), poster = Standbild (jpg).
// Leer = der Bereich bleibt ohne Video. Prompts: Projekt-Dok „video-prompts-neue-bereiche“.
const leer = () => ({ video: "", poster: "" });
export const BEREICH_VIDEOS = {
  schlaf_kopf: leer(),            // Kopf des Schlaf-Bereichs
  schlaf_see: leer(),             // Geschichte „Das Haus am See“
  schlaf_garten: leer(),          // Geschichte „Der Garten im Mondlicht“
  schlaf_zug: leer(),             // Geschichte „Der Nachtzug“
  programm_stress7: leer(),       // „7 Tage weniger Stress“
  programm_selbstwert21: leer(),  // „21 Tage Selbstwert“
  advent_kopf: leer(),            // Adventskalender
  willkommen_hintergrund: leer(), // Willkommen (erste 60 Sekunden)
  karte_advent: leer(),           // Karten „Challenges & Shop“ auf Heute
  karte_challenge: leer(),
  karte_shop: leer(),
  karte_kurse: leer(),
  challenges_kopf: leer(),        // Challenges-Seite
};

// s2go Radio (Heute, rechts unter dem Titelbild). Hier den YouTube-Link eintragen —
// Video, Live-Stream oder Playlist des Kanals, z. B. "https://www.youtube.com/watch?v=XXXX".
// Leer = es laufen die eigenen Stücke: zuerst `stuecke`, danach MANTRA_MUSIK.
export const S2G_RADIO = {
  youtube: "",
  stuecke: [
    { name: "Powerzoom", src: "/media/radio/powerzoom.mp3", vol: 0.7 }, // von ilho (03.12.2026)
  ],
};

// Tarot-Bereich mit Expertin (17.11.2026). Ivonnes Video, Foto, Text und Link hier eintragen.
export const TAROT_MEDIEN = {
  titelbild: `${HF}/hf_20261117_021713_6c8af5ab-185b-42c5-b580-83ed474ff0c6.png`,
  expertin: {
    name: "Ivonne",
    anzeigename: "Dr. Ivonne",
    kurz: "Tarot · Musik",   // Zeile unter dem Namen neben ihrer Karte (Heute)
    rolle: "Tarot-Expertin",
    tags: ["Tarot", "Intuition", "Energiearbeit", "Musik", "Musiklehrerin"],
    video: "/media/video/ivonne_tarot.mp4",   // Kartenlegen am Tisch (30.11.2026)
    // Alle Videos von Ivonne, erstes = Hauptvideo. Neues Video = neuer Eintrag.
    videos: [
      { titel: "Karte des Tages", src: "/media/video/ivonne_tarot.mp4", poster: "/media/video/ivonne_tarot_poster.jpg", dauer: "0:34" },
      { titel: "Eine Legung mit Ivonne", src: "/media/video/ivonne_legung_klein.mp4", poster: "/media/video/ivonne_legung_poster.jpg", dauer: "10:48" },
    ],
    // Ivonnes Musik zur Karte (aus ihrem Video, 30.11.2026)
    musik: [
      { titel: "Ivonnes Musik", src: "/media/audio/ivonne_musik.mp3", dauer: "0:34" },
    ],
    foto: "/media/img/ivonne_foto.jpg",   // Porträt (06.12.2026)
    logo: "/media/img/ivonne_logo.jpg",   // ihr Zeichen: Mond und Sterne (06.12.2026)
    text: "Ich bin eine Frau, die spät aufgewacht ist. Noch vor fünf Jahren hätte ich gesagt, ich hätte alle Schlüssel im Leben gefunden. Doch das Universum lehrte mich einen anderen Plan. Bequem war es für mich sicher nicht, diesen Weg zu gehen. Seitdem öffne ich mich den Geheimnissen des Universums und habe Wissen und Fähigkeiten gesucht und gefunden, um mit der Energie zu kommunizieren. Das hat etwas Unbeschreibliches in mir geweckt, nicht weil ich chaotisch bin, sondern weil ich seitdem meinen eigenen Weg gehe. Meine Intuition erlaubt mir, zwischen den Zeilen zu lesen, und ich hoffe, auch euch damit eine Hilfe sein zu dürfen.",
    // Ivonnes eigene Links. url leer = „folgt“ (Knopf ist sichtbar, aber noch ohne Ziel).
    links: [
      { art: "instagram", name: "Instagram", url: "" },
      { art: "youtube",   name: "YouTube",   url: "" },
      { art: "spotify",   name: "Spotify",   url: "" },
      { art: "web",       name: "Website",   url: "" },
    ],
    link: "",
    angebot: "", // Ablauf, Dauer, Preis ihrer Legungen
    termin: "",  // Buchungslink
  },
};

// Kartenrücken des Orakels: Pflaume, Lotus und Mondphasen in Gold (Higgsfield, 2× hochskaliert).
// Wird in der Orakel-Bühne (App.jsx) und beim Ziehen (KarteVollbild.jsx) gezeigt.
export const KARTEN_RUECKSEITE = "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/0b690392-c90f-4072-abe4-9710daa7b725.jpg";

// Heute › „Für dich vorbereitet": die zuletzt hinzugekommenen Videos, seitlich zum Wischen.
// `experte: "Name"` zeigt das Video zusätzlich in „Von unseren Expertinnen kürzlich hinzugefügt“.
// NEUES VIDEO = ein Eintrag in dieser Liste, mit `datum` (JJJJ-MM-TT). Mehr nicht:
// Heute sortiert nach Datum, neueste zuerst, und zeigt die ersten NEUE_VIDEOS_ANZAHL.
// Bei gleichem Datum steht der weiter unten eingetragene Eintrag vorn.
// poster = Standbild der Karte · vorschau = kurzes stummes Video, das in der Karte läuft (optional) · ziel: nav = Bildschirm (wie go() in App.jsx),
// sec = Abschnitt im Journal, ritual = Ritual in „Rituale".
export const NEUE_VIDEOS_ANZAHL = 8;
export const NEUE_VIDEOS = [
  { id: "mantra",      datum: "2026-11-17", art: "Mantra",      titel: "Mantra-Raum",        poster: MANTRA_MEDIEN.poster,                 ziel: { nav: "mantra" } },
  { id: "dankbarkeit", datum: "2026-11-20", art: "Dankbarkeit", titel: "Dankbarkeit",        poster: DANKBARKEIT_POSTER,                                   ziel: { nav: "dankbarkeit" } },
  { id: "kerze",       datum: "2026-11-23", art: "Ritual",      titel: "Kerze & Räuchern",   poster: RITUAL_VIDEOS.raeu.poster,            ziel: { nav: "tagebuch", sec: "rituale", ritual: "raeu" } },
  { id: "natur",       datum: "2026-11-24", art: "Ritual",      titel: "Zeit in der Natur",  poster: RITUAL_VIDEOS.natur.poster,           ziel: { nav: "tagebuch", sec: "rituale", ritual: "natur" } },
  { id: "mond",        datum: "2026-11-24", art: "Ritual",      titel: "Mondritual",         poster: RITUAL_VIDEOS.mond.poster,            ziel: { nav: "tagebuch", sec: "rituale", ritual: "mond" } },
  { id: "koerper",     datum: "2026-11-24", art: "Ritual",      titel: "Körper & Wasser",    poster: RITUAL_VIDEOS["körper"].poster,       ziel: { nav: "tagebuch", sec: "rituale", ritual: "körper" } },
  { id: "qigong",      datum: "2026-11-24", art: "Bewegung",    titel: "Qigong am Morgen",   poster: QIGONG_VIDEOS[1].poster,              ziel: { nav: "qigong" } },
  { id: "fuelle",      datum: "2026-11-25", art: "Journal",     titel: "Fülle",              poster: FUELLE_VIDEO.poster,                  ziel: { nav: "tagebuch", sec: "money" } },
  { id: "ivonne",      datum: "2026-11-30", art: "Tarot",       titel: "Tarot mit Ivonne",   experte: "Ivonne", poster: "/media/video/ivonne_legung_poster.jpg", vorschau: "/media/video/ivonne_karte_klein.mp4", ziel: { nav: "tarot" } },
  { id: "brief",       datum: "2026-11-25", art: "Journal",     titel: "Zukunftsbrief",      poster: BRIEF_VIDEO.poster,                   ziel: { nav: "tagebuch", sec: "brief" } },
];

// Videos im Thema Beziehung (Beziehung.jsx). Schlüssel: "haus", "modul-01" …
// "modul-11", "satz", "spiel", "quiz", "karten". Eintrag: { video, poster }.
// Leer = an der Stelle erscheint kein Video. Die Videos kommen vom Video Agent
// (Auftrag „BEZIEHUNG“), mit KI-Videoclips (Higgsfield/Kling) im Hintergrund;
// sie liegen auf dem Higgsfield-CDN wie das Fülle-Video.
const BZ_CDN = "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/";
const bz = (video, poster) => ({ video: BZ_CDN + video + ".mp4", poster: BZ_CDN + poster + ".jpg" });
export const BEZIEHUNG_VIDEOS = {
  "modul-02": bz("096e8627-3708-4959-a148-9b984d14bd44", "8a046a22-c8bb-4196-b259-348de0316460"), // 5:1-Formel
  "modul-03": bz("45268d04-598d-4820-8488-2cb9909d5ba9", "cc8c79a4-b7d9-4397-b34e-8ec0b834514c"), // Bids
  "modul-08": bz("fbac337a-2ca1-4007-8228-d77b84d3b2e1", "e84b1530-b000-496c-a8e8-5a0ffb377d98"), // Die vier Reiter
  "modul-10": bz("f06ca044-5f4b-4758-b5cc-e35a85fd9570", "5e3b1c54-235b-4be5-876f-5dda74d53b1d"), // Puls 100
};

// Hör-Übungen (Wunsch ilho, 07.12.2026): Autogenes Training, Erdung, Body Scan.
// Die MP3s kommen noch. Solange hier null steht, zeigt die App „Demnächst".
// Datei nach /public/media/audio/ legen und den Pfad eintragen, z. B.
// autogen: "/media/audio/autogenes-training.mp3"
export const HOER_UEBUNG_AUDIOS = {
  autogen: null,
  erdung: null,
  bodyscan: null,
};

// Begrüßungs-Intro beim ersten Öffnen (IntroFenster.jsx): Fenster öffnet sich
// zu Sonne und Meer. Higgsfield (gpt_image_2_6 Start-/Endbild → kling3_0, 5 s,
// ohne Ton), 720×1280. Standbilder = erstes/letztes Videobild.
export const INTRO_VIDEO = {
  video: "https://d2ol7oe51mr4n9.cloudfront.net/user_38M7vUEZt4QSLH4tMycofRwoTS7/0868a90c-33c0-4dc5-a2cc-123603600875.mp4",
  zu: "/media/img/intro_zu.jpg",
  offen: "/media/img/intro_offen.jpg",
};

// Impuls-Bilder (ilho, 11.12.2026): Plakate mit eingebautem Text — nie
// zuschneiden, nie Text darüberlegen. Gezeigt im Glasrahmen (GlasBilder.jsx).
const IMPULS = "/media/img/impulse";
const ib = (key, titel, h = 1280) => ({ key, titel, bild: `${IMPULS}/${key}.webp`, verh: 720 / h });
export const IMPULS_BILDER = {
  alleineSchaffen: ib("alleine-schaffen", "Du musst nicht alles alleine schaffen."),
  gesetzAnnahme: ib("gesetz-annahme", "Das Gesetz der Annahme"),
  wasVeraendern: ib("was-veraendern", "Was möchtest du verändern?", 900),
  nichtAllesHeute: ib("nicht-alles-heute", "Du musst nicht alles heute schaffen.", 900),
  zusammenMoeglich: ib("zusammen-moeglich", "Zusammen ist so viel mehr möglich."),
  achtsamkeit: ib("achtsamkeit", "Achtsamkeit"),
  verbindungStark: ib("verbindung-stark", "Verbindung macht dich stark. Und gemeinsam noch stärker."),
  ganzenWeg: ib("ganzen-weg", "Ich muss den ganzen Weg noch nicht sehen.", 900),
  phoenix: ib("phoenix", "Gemeinsam steigen wir auf – wie ein Phönix aus der Asche."),
  verbindungVonFrauen: ib("verbindung-von-frauen", "Hier entsteht eine Verbindung von Frauen, die sich gegenseitig unterstützen."),
  kleineSchritte: ib("kleine-schritte", "Kleine Schritte. Große Veränderung."),
  werdeMitglied: ib("werde-mitglied", "Werde Mitglied bei Frauen unterstützen Frauen – noch im letzten Feinschliff.", 788),
  dankbarkeit: ib("dankbarkeit", "Dankbarkeit"),
  nieAufgegeben: ib("nie-aufgegeben", "Frauen, die gefallen sind. Die geweint haben. Und die niemals aufgegeben haben."),
  wasWuenschstDu: ib("was-wuenschst-du", "Was wünschst du dir wirklich? Dein Journal gibt deinen Gedanken Raum."),
  ersterSchritt: ib("erster-schritt", "Dein erster kleiner Schritt", 900),
  ausEinsam: ib("aus-einsam-gemeinsam", "Frauen unterstützen Frauen. Aus einsam wird gemeinsam."),
  winterAllein: ib("winter-allein", "Eine Frau geht ihren Weg durch den Schnee.", 900),
  winterZwei: ib("winter-zwei", "Zwei Freundinnen im Winterlicht.", 900),
  winterDrei: ib("winter-drei", "Drei Frauen schauen gemeinsam in den Sonnenuntergang.", 900),
};
const IB = IMPULS_BILDER;
export const START_BILDER = [IB.alleineSchaffen, IB.zusammenMoeglich, IB.kleineSchritte, IB.nichtAllesHeute, IB.werdeMitglied];
export const HEUTE_IMPULSE = [IB.wasVeraendern, IB.nichtAllesHeute, IB.ganzenWeg, IB.gesetzAnnahme, IB.kleineSchritte, IB.alleineSchaffen, IB.ersterSchritt];
export const JOURNAL_BILDER = [IB.wasWuenschstDu, IB.ersterSchritt];
export const COMMUNITY_BILDER = [IB.ausEinsam, IB.verbindungStark, IB.verbindungVonFrauen, IB.zusammenMoeglich, IB.phoenix, IB.nieAufgegeben, IB.winterDrei, IB.winterZwei, IB.winterAllein, IB.werdeMitglied];
// Kerze (Video von ilho, 11.12.2026): 20 s Schleife, stumm, 280 KB.
export const KERZE_VIDEO = "/media/video/kerze_atem.mp4";
export const KERZE_POSTER = `${IMPULS}/kerze_poster.webp`;
