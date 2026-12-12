/**
 * Prompt-Generator für das Lernstudio (Modus A): Erwachsene beschreiben ein Thema, die App erzeugt
 * einen vollständigen Arbeitsauftrag für eine externe KI. Das Ergebnis wird danach importiert und streng geprüft.
 */
import { ILLUSTRATION_IDS } from "../../assets/illustrations/ids";
import { GAME_TYPES } from "../../games/definitions";
import { MODULE_SCHEMA_VERSION } from "../../schemas/module";

export interface TopicRequest {
  topic: string;
  subject: string;
  ageMin: number;
  ageMax: number;
  grades: number[];
  goals: string;
  scope: "klein" | "mittel" | "gross";
  gameTypes: string[];
  notes: string;
}

export const SCOPE_LABEL: Record<TopicRequest["scope"], string> = {
  klein: "klein (6–10 Objekte, 2 Kapitel, ca. 20 Minuten)",
  mittel: "mittel (10–20 Objekte, 3–4 Kapitel, ca. 45 Minuten)",
  gross: "groß (20–40 Objekte, 5–6 Kapitel, ca. 90 Minuten)",
};

/** Kleines, gültiges Beispielmodul – wird im Prompt gezeigt und in den Tests validiert. */
export const EXAMPLE_MODULE = {
  format: "lerniversum-module",
  schemaVersion: MODULE_SCHEMA_VERSION,
  id: "tierkinder",
  version: "1.0.0",
  title: "Tierkinder auf dem Bauernhof",
  subtitle: "Wie heißen die Jungtiere?",
  description: "Kinder lernen die Namen der Jungtiere von Bauernhoftieren.",
  subject: "Sachunterricht",
  language: "de",
  audience: { ageMin: 6, ageMax: 8, grades: [1, 2] },
  estimatedMinutes: 15,
  theme: { color: "#6aa84f", illustration: "horse" },
  companionIntro: "Auf dem Bauernhof gibt es viele Tierkinder. Weißt du, wie sie heißen?",
  entities: [
    { id: "kuh", kind: "tier", name: "Kuh", attributes: { baby: "Kalb" }, facts: [{ text: "Ein Kalb kann schon kurz nach der Geburt stehen." }] },
    { id: "pferd", kind: "tier", name: "Pferd", attributes: { baby: "Fohlen" }, illustration: "horse", facts: [{ text: "Ein junges Pferd heißt Fohlen." }] },
    { id: "schaf", kind: "tier", name: "Schaf", attributes: { baby: "Lamm" }, facts: [{ text: "Lämmer werden meist im Frühling geboren." }] },
    { id: "huhn", kind: "tier", name: "Huhn", attributes: { baby: "Küken" }, facts: [{ text: "Küken schlüpfen aus Eiern." }] },
    { id: "schwein", kind: "tier", name: "Schwein", attributes: { baby: "Ferkel" }, facts: [{ text: "Ferkel trinken Milch bei ihrer Mutter." }] },
  ],
  objectiveGroups: [{ id: "tierkinder", label: "Tierkinder", masteryVerb: "sicher benannt" }],
  objectiveTemplates: [{ id: "baby", group: "tierkinder", label: "Jungtier: {name}", appliesTo: { kinds: ["tier"] } }],
  taskTemplates: [
    {
      id: "baby-auswahl",
      objective: "baby",
      kind: "choice",
      prompt: "Wie heißt das Jungtier? Tier: {name}",
      answer: { type: "field", field: "baby" },
      pool: { kinds: ["tier"] },
      explanation: "Das Jungtier heißt {attr.baby}.",
      hints: ["Denk an Bilderbücher vom Bauernhof."],
    },
    {
      id: "baby-tippen",
      objective: "baby",
      kind: "text",
      prompt: "Schreibe den Namen des Jungtiers. Tier: {name}",
      answer: { type: "field", field: "baby" },
      pool: { kinds: ["tier"] },
      explanation: "Das Jungtier heißt {attr.baby}.",
      hints: ["Das Wort beginnt mit einem großen Buchstaben."],
    },
  ],
  chapters: [
    {
      id: "k1",
      title: "Auf dem Hof",
      description: "Lerne die Tierkinder kennen.",
      illustration: "horse",
      activities: [
        { id: "karten", title: "Wissenskarten", gameType: "knowledge-cards", config: { pool: { kinds: ["tier"] }, fields: [{ field: "baby", label: "Jungtier" }] }, rewards: { items: ["stern"] } },
        { id: "quiz", title: "Tierkinder-Quiz", gameType: "multiple-choice", config: { templates: ["baby-auswahl"], rounds: 5 } },
      ],
    },
    {
      id: "k2",
      title: "Profi auf dem Hof",
      description: "Verbinde und schreibe.",
      unlockAfter: ["k1"],
      activities: [
        { id: "verbinden", title: "Verbinden", gameType: "matching", config: { pool: { kinds: ["tier"] }, rightField: "baby", objective: "baby", count: 5, prompt: "Verbinde jedes Tier mit seinem Jungtier." } },
        { id: "schreiben", title: "Schreiben", gameType: "text-input", config: { templates: ["baby-tippen"], rounds: 5 }, rewards: { items: ["krone"], badges: ["hofprofi"] } },
      ],
    },
  ],
  rewards: {
    items: [
      { id: "stern", name: "Hofstern", illustration: "star", description: "Für deine ersten Tierkinder." },
      { id: "krone", name: "Bauernhof-Krone", illustration: "crown", description: "Für alle Tierkinder." },
    ],
    badges: [{ id: "hofprofi", name: "Hofprofi", illustration: "star", description: "Kennt alle Tierkinder." }],
  },
  sources: [{ id: "eigen", title: "Allgemeinwissen, von einer erwachsenen Person geprüft", publisher: "Modulautor" }],
  license: { content: "CC BY 4.0", author: "Beispiel" },
} as const;

const SCHEMA_TEXT = `
AUFBAU (alle Felder in genau dieser Schreibweise):
{
  "format": "lerniversum-module",            // fest
  "schemaVersion": ${MODULE_SCHEMA_VERSION},                       // fest
  "id": "kurze-id",                           // nur a–z, A–Z, 0–9, Punkt, Unterstrich, Bindestrich
  "version": "1.0.0",
  "title", "subtitle"?, "description", "subject",
  "language": "de",
  "audience": { "ageMin", "ageMax", "grades": [Klassenstufen] },
  "estimatedMinutes": Zahl,
  "theme": { "color": "#RRGGBB", "illustration": ILLUSTRATIONS-ID },
  "companionIntro"?: "Begrüßungssatz des Begleiters",
  "entities": [ OBJEKT ],                     // die Lerninhalte (Tiere, Länder, Aufgaben …)
  "objectiveGroups": [ { "id", "label", "masteryVerb"?, "core"?: true } ],
  "objectiveTemplates": [ { "id", "group", "label" (mit {name}), "appliesTo": { "kinds": [...], "ids"?: [...] }, "core"?: true } ],
  "objectives"?: [ { "id", "group", "label", "core"? } ],       // feste Lernziele ohne Objektbezug
  "taskTemplates": [ AUFGABENVORLAGE ],
  "tasks"?: [ FESTE_AUFGABE ],
  "riddles"?: [ RAETSEL ],
  "chapters": [ { "id", "title", "description", "illustration"?, "required"?: true, "unlockAfter"?: [frühere Kapitel-IDs], "activities": [ AKTIVITAET ] } ],
  "rewards": { "items": [ { "id", "name", "illustration", "description" } ], "badges": [ gleiche Felder ], "stampKinds"?: [kinds], "certificate"?: { "title", "text" } },
  "passport"?: { "sections": [ { "title", "kinds": [...] } ] },
  "sources": [ { "id", "title", "publisher", "url"?, "license"?, "accessed"?: "JJJJ-MM-TT" } ],
  "license": { "content": "z. B. CC BY 4.0", "author" }
}
OBJEKT: { "id", "kind", "name", "nameWithArticle"?, "attributes": { feld: Text | Zahl | true/false | [Texte] }, "tags"?: [...],
          "confusions"?: { feld: [häufige falsche Antworten] }, "illustration"?, "locationHint"?, "facts"?: [ { "text", "optional"?: false, "source"?: QUELLEN-ID } ] }
AUFGABENVORLAGE (wird für jedes passende Objekt zur Aufgabe):
  { "id", "objective": OBJECTIVETEMPLATE-ID, "kind": "choice" | "text", "prompt" (Platzhalter {name}, {nameWithArticle}, {attr.feld}),
    "answer": { "type": "field", "field" } | { "type": "entity" } | { "type": "boolean", "field" } | { "type": "fixed-options", "field", "options": [2–6] },
    "pool": { "kinds": [...], "ids"?: [...] }, "explanation", "hints": [1–4 Tipps], "media"?: "none" | "illustration", "story"? }
FESTE_AUFGABE: { "id", "kind": "choice", "objective": LERNZIEL-ID, "prompt", "options": [2–6], "correct": [Teil der options], "explanation", "hints": [...] }
            oder { "id", "kind": "text", "objective", "prompt", "accepted": [richtige Schreibweisen], "explanation", "hints": [...] }
            LERNZIEL-ID ist eine ID aus "objectives" oder "vorlage:objekt", z. B. "baby:kuh".
RAETSEL: { "id", "objective", "answer": OBJEKT-ID, "pool", "mode": "choice", "explanation",
           "clues": [ { "text", "check": { "op": "eq", "field", "value" } | { "op": "includes", "field", "value" } | { "op": "tag", "value" } | { "op": "kind", "value" } } ] }
           Alle Hinweise zusammen müssen GENAU EIN Objekt im pool beschreiben (wird automatisch geprüft).
AKTIVITAET: { "id", "title", "subtitle"?, "gameType", "illustration"?, "estimatedMinutes"?, "config": {…passend zur Spielart…}, "rewards"?: { "items": [...], "badges": [...], "certificate"?: false } }`;

const RULES = `REGELN:
1. Antworte NUR mit dem JSON-Objekt – ohne Erklärtext, ohne Markdown-Codeblock.
2. Sprache Deutsch, kindgerecht, kurze Sätze, freundlich. Keine Angst machenden, gewalttätigen oder werblichen Inhalte.
3. Fachlich korrekt. Erfinde keine Fakten und keine Quellen. Gib in "sources" echte, überprüfbare Quellen an; wenn du dir bei einer Adresse nicht sicher bist, lass "url" weg.
4. Kein HTML, kein JavaScript, keine Links in Texten. Adressen nur in sources[].url.
5. Bilder nur über die erlaubten Illustrations-IDs. Keine externen Bilder, Videos oder Dateien.
6. Jede Frage hat genau eine richtige Antwort. Bei "choice"-Vorlagen braucht der pool mindestens 3 Objekte mit unterschiedlichen Werten im gefragten Feld.
7. Alle IDs sind eindeutig. Jede Referenz (Vorlagen, Objekte, Kapitel, Belohnungen) muss existieren.
8. Jedes Lernziel (aus objectiveTemplates und objectives) muss in mindestens einer Aktivität geübt werden.
9. Pro Kapitel 2–4 Aktivitäten mit unterschiedlichen Spielarten. Das erste Kapitel beginnt mit Kennenlernen (knowledge-cards oder explore).
10. Tipps verraten die Antwort nicht direkt, sondern helfen beim Nachdenken.
11. Häufige Verwechslungen gehören in "confusions" – daraus entstehen gute Ablenker.`;

export function buildPrompt(req: TopicRequest): string {
  const types = GAME_TYPES.filter((g) => !req.gameTypes.length || req.gameTypes.includes(g.type) || ["knowledge-cards", "multiple-choice"].includes(g.type)).filter(
    (g) => !["map-puzzle", "map-find", "journey", "explore", "flag-builder"].includes(g.type) || req.gameTypes.includes(g.type),
  );
  const gameText = types.map((g) => `- "${g.type}" (${g.name}): ${g.description}\n  Beispiel-config: ${JSON.stringify(g.example)}`).join("\n");
  return `Du bist eine erfahrene Grundschul-Lehrkraft und Spieleautorin. Erstelle ein Lernmodul für die Lernplattform LERNIVERSUM.

THEMA: ${req.topic.trim()}
FACH: ${req.subject.trim() || "Sachunterricht"}
ALTER: ${req.ageMin}–${req.ageMax} Jahre, Klassenstufe ${req.grades.join(", ")}
LERNZIELE: ${req.goals.trim() || "(bitte sinnvoll aus dem Thema ableiten)"}
UMFANG: ${SCOPE_LABEL[req.scope]}
${req.notes.trim() ? `BESONDERHEITEN: ${req.notes.trim()}\n` : ""}
Das Modul ist eine reine JSON-Datei im Format "lerniversum-module", Version ${MODULE_SCHEMA_VERSION}. Es enthält nur Daten, keinen Programmcode.
${SCHEMA_TEXT}

SPIELARTEN (gameType und config):
${gameText}

ERLAUBTE ILLUSTRATIONS-IDS:
${ILLUSTRATION_IDS.join(", ")}

${RULES}

KLEINES BEISPIEL (gültig, aber zu einem anderen Thema):
${JSON.stringify(EXAMPLE_MODULE)}
`;
}
