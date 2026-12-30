/**
 * Classes as a file, to keep safe or take to another computer.
 *
 * Holds what a Class has earned and been told: its Creatures, Collection,
 * count and Notes. Settings stay behind, because the microphone and its
 * calibration belong to the room, and so does the Timer, which is about one
 * moment of one lesson.
 *
 * Restoring only ever adds. A file can be old, and nothing a class has earned
 * since may be lost to it. Files come from outside the app, so everything in
 * one is checked here before it is stored.
 */

import {
  INKS,
  isNote,
  type Ink,
  type Note,
  type Stroke,
} from "$lib/notes/note";
import { SCENE_IDS, type SceneId } from "$lib/scenes/types";
import { cleanName, type ClassInfo } from "./classList";

interface SavedCreature {
  id: number;
  slug: string;
  depth: number;
  spawnX: number;
  spawnY: number;
}

/** What one Class kept, by the part of its storage key. */
export type ClassData = Partial<Record<SceneId, SavedCreature[]>> & {
  sightings?: Record<string, number>;
  arrived?: number;
  notes?: Note[];
};

export interface ClassBackup extends ClassInfo {
  data: ClassData;
}

export interface Backup {
  app: "fluesterwelt";
  version: 1;
  classes: ClassBackup[];
}

/** Every part of a Class that goes into its backup. */
export const PARTS = [...SCENE_IDS, "sightings", "arrived", "notes"] as const;

/**
 * Above anything the app can save, so every Backup it makes can be loaded:
 * browsers keep about 5 million characters, each at most 3 bytes in a file.
 */
export const MAX_BACKUP_BYTES = 20_000_000;

type Fields = Record<string, unknown>;

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const isCount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) > 0;

/** Ids are what the page tells things apart by, so never two the same. */
function numbered<T extends { id: number }>(items: T[]): T[] {
  return items.map((item, index) => ({ ...item, id: index + 1 }));
}

function creatures(value: unknown): SavedCreature[] {
  if (!Array.isArray(value)) return [];
  return numbered(
    value.flatMap((saved) => {
      if (!isFields(saved) || typeof saved.slug !== "string") return [];
      const { id, slug, depth, spawnX, spawnY } =
        saved as unknown as SavedCreature;
      return [depth, spawnX, spawnY].every(Number.isFinite)
        ? [{ id, slug, depth, spawnX, spawnY }]
        : [];
    }),
  );
}

function isStroke(value: unknown): value is Stroke {
  return (
    isFields(value) &&
    INKS.includes(value.ink as Ink) &&
    Array.isArray(value.points) &&
    value.points.length >= 2 &&
    value.points.length % 2 === 0 &&
    value.points.every(Number.isFinite)
  );
}

function teacherNotes(value: unknown): Note[] {
  if (!Array.isArray(value)) return [];
  return numbered(
    value.filter(isNote).map((note) => ({
      ...note,
      strokes: note.strokes.filter(isStroke),
    })),
  );
}

/** Only what the app can safely use of one Class's data. */
export function checkData(saved: unknown): ClassData {
  if (!isFields(saved)) return {};
  const data: ClassData = {};
  for (const id of SCENE_IDS) {
    const reef = creatures(saved[id]);
    if (reef.length > 0) data[id] = reef;
  }
  if (isFields(saved.sightings)) {
    const counts = Object.entries(saved.sightings).filter(
      (entry): entry is [string, number] => isCount(entry[1]),
    );
    if (counts.length > 0) data.sightings = Object.fromEntries(counts);
  }
  if (isCount(saved.arrived)) data.arrived = saved.arrived;
  const written = teacherNotes(saved.notes);
  if (written.length > 0) data.notes = written;
  return data;
}

/** What a file holds, or null if it is not a backup this version can read. */
export function parseBackup(text: string): Backup | null {
  let saved: unknown;
  try {
    saved = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isFields(saved) || saved.app !== "fluesterwelt" || saved.version !== 1)
    return null;
  if (!Array.isArray(saved.classes)) return null;
  const classes = new Map<string, ClassBackup>();
  for (const info of saved.classes as unknown[]) {
    if (!isFields(info) || typeof info.name !== "string") continue;
    // The id becomes part of a storage key, so nothing but plain characters.
    if (typeof info.id !== "string" || !/^[a-z0-9]{1,40}$/i.test(info.id))
      continue;
    if (classes.has(info.id)) continue;
    classes.set(info.id, {
      id: info.id,
      name: cleanName(info.name),
      data: checkData(info.data),
    });
  }
  if (classes.size === 0) return null;
  return { app: "fluesterwelt", version: 1, classes: [...classes.values()] };
}

/** The same whichever order the parts were put in. */
function fingerprint(data: ClassData): string {
  return JSON.stringify(
    PARTS.map((part) => {
      const value = data[part];
      return isFields(value) ? Object.entries(value).sort() : (value ?? null);
    }),
  );
}

/** A Class that has kept nothing yet, so a copy of it would be pointless. */
const NOTHING_KEPT = fingerprint({});

/**
 * Which Classes to add. One already here just as it was saved is skipped,
 * whatever it is called now; one that has changed since is added beside it as
 * a copy, never over it, and only once however often the file is loaded.
 */
export function planRestore(
  here: ClassBackup[],
  backup: Backup,
  freshId: () => string,
  copyName: (name: string) => string,
): { add: ClassBackup[]; same: number } {
  const add: ClassBackup[] = [];
  let same = 0;
  for (const saved of backup.classes) {
    const own = here.find(({ id }) => id === saved.id);
    if (!own) {
      add.push(saved);
      continue;
    }
    // Told by what it holds, since the teacher can rename a copy.
    const print = fingerprint(saved.data);
    const already =
      print === NOTHING_KEPT ||
      here.some((info) => fingerprint(info.data) === print);
    if (already) same += 1;
    else add.push({ ...saved, id: freshId(), name: copyName(saved.name) });
  }
  return { add, same };
}
