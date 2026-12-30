/**
 * The teacher's Classes, remembered on this computer.
 *
 * Each Class keeps its own animals in every Scene, its own Collection, and
 * its own Notes and Timer, so second period never inherits what third period
 * earned or was told, and Reset only empties the Class on screen. Settings —
 * the microphone, calibration, goal and Arrival Rate — belong to the room,
 * not the class, and stay shared.
 *
 * Everything a Class keeps is stored under its own prefix, so deleting it is
 * a matter of removing every key that starts with it.
 */

import { browser } from "$app/environment";
import { SCENE_IDS } from "$lib/scenes/types";
import {
  checkData,
  PARTS,
  planRestore,
  type Backup,
  type ClassBackup,
  type ClassData,
} from "./backup";
import {
  addClass,
  firstClassList,
  mergeSaved,
  parseClassList,
  removeClass,
  renameClass,
  selectClass,
  type ClassList,
} from "./classList";

/** Also watched for, to hear of changes made in another tab. */
export const STORAGE_KEY = "class-noise-level:classes";

function prefix(classId: string) {
  return `class-noise-level:class:${classId}:`;
}

function newId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Before there were Classes, the animals and the Collection were kept under
 * un-prefixed keys, and the Notes and Timer were for a while after. They
 * become the Class on screen's, so nothing is lost.
 */
function adoptUnprefixed(classId: string) {
  for (const part of [...SCENE_IDS, "sightings", "notes", "timer"]) {
    const old = `class-noise-level:${part}`;
    const saved = localStorage.getItem(old);
    if (saved === null) continue;
    localStorage.setItem(prefix(classId) + part, saved);
    localStorage.removeItem(old);
  }
}

function load(): ClassList {
  if (!browser) return firstClassList(newId());
  try {
    const saved = parseClassList(
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"),
    );
    if (saved) {
      adoptUnprefixed(saved.currentId);
      return saved;
    }
    const list = firstClassList(newId());
    adoptUnprefixed(list.currentId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return list;
  } catch {
    // Browsing privately: one Class for this visit, forgotten on refresh.
    return firstClassList(newId());
  }
}

/**
 * What the browser had no room for, by storage key. It is still on screen, so
 * a Backup has to hold it too.
 */
const unsaved: Record<string, string> = {};

/** What a Class has kept so far; a part that cannot be read is left out. */
function keptBy(classId: string): ClassData {
  const kept: Record<string, unknown> = {};
  for (const part of PARTS) {
    try {
      const key = prefix(classId) + part;
      const saved = unsaved[key] ?? localStorage.getItem(key);
      if (saved !== null) kept[part] = JSON.parse(saved);
    } catch {
      // Damaged: the app does not show it either.
    }
  }
  return checkData(kept);
}

class Classes {
  #list = $state<ClassList>(load());

  get all() {
    return this.#list.classes;
  }

  get currentId() {
    return this.#list.currentId;
  }

  get current() {
    return this.all.find((info) => info.id === this.currentId)!;
  }

  /** Where the Class on screen keeps `part` (a Scene's animals, say). */
  storageKey(part: string) {
    return prefix(this.currentId) + part;
  }

  /**
   * Remembers `part` of the Class on screen, or forgets it if null. Where the
   * browser cannot (browsing privately, or out of room), the app carries on
   * and only a refresh loses it.
   */
  keep(part: string, value: unknown) {
    if (!browser) return;
    const key = this.storageKey(part);
    delete unsaved[key];
    const json = JSON.stringify(value);
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, json);
    } catch {
      if (value !== null) unsaved[key] = json;
    }
  }

  select(id: string) {
    this.#set(selectClass(this.#latest(), id));
  }

  add(name: string) {
    this.#set(addClass(this.#latest(), newId(), name));
  }

  rename(id: string, name: string) {
    this.#set(renameClass(this.#latest(), id, name));
  }

  /** Deletes the Class and everything it kept. There is no undo. */
  remove(id: string) {
    this.#set(removeClass(this.#latest(), id, newId()));
    if (!browser) return;
    const doomed = prefix(id);
    for (const key of Object.keys(unsaved)) {
      if (key.startsWith(doomed)) delete unsaved[key];
    }
    try {
      const keys = Array.from({ length: localStorage.length }, (_, index) =>
        localStorage.key(index),
      );
      for (const key of keys) {
        if (key?.startsWith(doomed)) localStorage.removeItem(key);
      }
    } catch {
      // Nothing was saved to remove.
    }
  }

  /** Every Class and what it kept, to be saved as a file. */
  backup(): Backup {
    return { app: "fluesterwelt", version: 1, classes: this.#kept() };
  }

  /**
   * Adds the Classes from a file; what is already here is never changed.
   * Throws, leaving everything as it was, if the browser has no room.
   */
  restore(backup: Backup, copyName: (name: string) => string) {
    const { add, same } = planRestore(this.#kept(), backup, newId, copyName);
    if (add.length === 0) return { added: 0, same };
    const written: string[] = [];
    try {
      for (const { id, data } of add) {
        for (const [part, value] of Object.entries(data)) {
          const key = prefix(id) + part;
          written.push(key);
          localStorage.setItem(key, JSON.stringify(value));
        }
      }
      const list = this.#latest();
      const all = add.map(({ id, name }) => ({ id, name }));
      const next = { ...list, classes: [...list.classes, ...all] };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      this.#list = next;
    } catch (error) {
      for (const key of written) localStorage.removeItem(key);
      throw error;
    }
    return { added: add.length, same };
  }

  #kept(): ClassBackup[] {
    return this.#latest().classes.map(({ id, name }) => ({
      id,
      name,
      data: keptBy(id),
    }));
  }

  /** Another tab deleted the Class on screen in this one. */
  get currentDeletedElsewhere() {
    return this.#latest().currentId !== this.currentId;
  }

  /** Take on what another tab changed, without writing anything back. */
  sync() {
    this.#list = this.#latest();
  }

  /**
   * The list as last saved by any tab. Every change starts from this, or
   * saving it would undo what another tab did in the meantime.
   */
  #latest(): ClassList {
    if (!browser) return this.#list;
    try {
      return mergeSaved(
        this.#list,
        parseClassList(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")),
      );
    } catch {
      return this.#list;
    }
  }

  #set(list: ClassList) {
    this.#list = list;
    if (!browser) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Browsing privately: the Classes still work, just not across a refresh.
    }
  }
}

export const classes = new Classes();
