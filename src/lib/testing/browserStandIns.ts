/**
 * Just enough browser for tests to import `.svelte.ts` modules that remember
 * things: a plain `$state`, and a localStorage that forgets when told to.
 * Import it for its side effects, then the module under test dynamically.
 */

import { mock } from "bun:test";

const saved = new Map<string, string>();

export const storage = {
  get length() {
    return saved.size;
  },
  key: (index: number) => [...saved.keys()][index] ?? null,
  getItem: (key: string) => saved.get(key) ?? null,
  setItem: (key: string, value: string) => void saved.set(key, value),
  removeItem: (key: string) => void saved.delete(key),
  clear: () => saved.clear(),
};

/** Puts the stand-ins in place; the returned function takes them away. */
export function standIn(): () => void {
  void mock.module("$app/environment", () => ({ browser: true }));
  const names = { $state: <T>(value: T) => value, localStorage: storage };
  const originals = Object.keys(names).map(
    (name) =>
      [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
  );
  for (const [name, value] of Object.entries(names)) {
    Object.defineProperty(globalThis, name, {
      value,
      configurable: true,
      writable: true,
    });
  }
  return () => {
    for (const [name, original] of originals) {
      if (original) Object.defineProperty(globalThis, name, original);
      else Reflect.deleteProperty(globalThis, name);
    }
  };
}
