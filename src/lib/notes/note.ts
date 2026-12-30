/**
 * What a Note is, as plain data. `notes.svelte.ts` remembers them, and
 * `classes/backup.ts` checks the ones that come from a file.
 */

/** The pens on offer. `dark` is each Scene's own ink. */
export const INKS = ["dark", "red", "blue", "green"] as const;
export type Ink = (typeof INKS)[number];

export interface Stroke {
  ink: Ink;
  /** Flat x, y pairs, each a fraction of the Note's width or height. */
  points: number[];
}

export interface Note {
  id: number;
  /** The top-left corner, as fractions of the screen. */
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  /** The ink the text is written in, and the next stroke drawn. */
  ink: Ink;
  strokes: Stroke[];
  /** Whether it was being typed in or drawn on when last chosen. */
  mode: NoteMode;
}

export type NoteBox = Pick<Note, "x" | "y" | "width" | "height">;

/** Whether pressing on a chosen Note types in it or draws on it. */
export type NoteMode = "type" | "draw";

/** Nothing on it for the class to read. */
export function isBlank(note: Pick<Note, "text" | "strokes">): boolean {
  return note.text.trim() === "" && note.strokes.length === 0;
}

export function isNote(value: unknown): value is Note {
  const note = value as Note;
  return (
    typeof note === "object" &&
    note !== null &&
    typeof note.id === "number" &&
    ["x", "y", "width", "height"].every(
      (key) => typeof note[key as keyof NoteBox] === "number",
    ) &&
    typeof note.text === "string" &&
    Array.isArray(note.strokes)
  );
}
