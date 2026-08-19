export type Technique = "hammer" | "pull" | "slide-up" | "slide-down" | "bend" | "release" | "vibrato" | "palm-mute" | "dead" | "let-ring";
export type PracticeState = "pending" | "practicing" | "mastered";

export interface TabNote {
  id: string;
  stringId: number;
  fret: number;
  position: number;
  technique?: Technique;
  techniqueTarget?: number;
  bendAmount?: "quarter" | "half" | "full" | "one-half";
}

export interface ChordMarker { id: string; symbol: string; position: number }
export interface TabDocument {
  strings: { id: number; label: string; midi: number }[];
  notes: TabNote[];
  chords: ChordMarker[];
}

export interface Annotation {
  id: string;
  lessonId?: string;
  title: string;
  tab: TabDocument;
  tempo?: number;
  feel?: string;
  notes: string;
  tags: string[];
  practiceState: PracticeState;
  repetitions: number;
  targetRepetitions: number;
  createdAt: string;
}

export interface Lesson {
  id: string;
  date: string;
  title: string;
  teacher?: string;
  notes: string;
}

export const STANDARD_TUNING = [
  { id: 0, label: "e", midi: 64 }, { id: 1, label: "B", midi: 59 },
  { id: 2, label: "G", midi: 55 }, { id: 3, label: "D", midi: 50 },
  { id: 4, label: "A", midi: 45 }, { id: 5, label: "E", midi: 40 },
];

export const emptyTab = (): TabDocument => ({ strings: STANDARD_TUNING, notes: [], chords: [] });

const techniqueSuffix = (note: TabNote) => {
  const target = note.techniqueTarget ?? "";
  const map: Partial<Record<Technique, string>> = {
    hammer: `h${target}`, pull: `p${target}`, "slide-up": `/${target}`,
    "slide-down": `\\${target}`, bend: `b${target}`, release: `r${target}`,
    vibrato: "~", "palm-mute": " PM", dead: "x", "let-ring": "—",
  };
  return note.technique ? map[note.technique] ?? "" : "";
};

export function noteLabel(note: TabNote) {
  return note.technique === "dead" ? "x" : `${note.fret}${techniqueSuffix(note)}`;
}

export function tabToAscii(tab: TabDocument, width = 24) {
  return tab.strings.map(string => {
    const cells = Array.from({ length: Math.max(width, ...tab.notes.map(n => n.position + 5)) }, () => "-");
    tab.notes.filter(n => n.stringId === string.id).forEach(note => {
      const label = noteLabel(note);
      label.split("").forEach((char, index) => { cells[note.position + index] = char; });
    });
    return `${string.label}|${cells.join("")}|`;
  }).join("\n");
}

export const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
