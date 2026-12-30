import { describe, expect, it } from "bun:test";
import { FOREST_ROSTER } from "$lib/scenes/forest/roster";
import { JUNGLE_ROSTER } from "$lib/scenes/jungle/roster";
import { REEF_ROSTER } from "$lib/scenes/reef/roster";
import { SAVANNA_ROSTER } from "$lib/scenes/savanna/roster";
import { SPACE_ROSTER } from "$lib/scenes/space/roster";
import { worldFactsDe } from "./de";
import { worldFactsEn } from "./en";
import { worldFactsEs } from "./es";
import { worldFactsFr } from "./fr";

const slugs = [
  SAVANNA_ROSTER,
  REEF_ROSTER,
  SPACE_ROSTER,
  FOREST_ROSTER,
  JUNGLE_ROSTER,
]
  .flat()
  .map((def) => def.slug)
  .sort();

describe("world facts", () => {
  for (const [language, facts] of Object.entries({
    de: worldFactsDe,
    en: worldFactsEn,
    es: worldFactsEs,
    fr: worldFactsFr,
  })) {
    it(`tell one short thing about everyone, in ${language}`, () => {
      expect(Object.keys(facts).sort()).toEqual(slugs);
      for (const fact of Object.values(facts)) {
        expect(fact).toMatch(/[.!]$/);
        expect(fact.length).toBeLessThanOrEqual(170);
      }
    });
  }
});

describe("every world", () => {
  // The collection offers each card's fact, so a card without one is a dead end.
  it("has a fact for everyone in it", async () => {
    const { SCENE_IDS } = await import("$lib/scenes/types");
    const { deFacts } = await import("../de-content");
    const known: Record<string, string> = { ...worldFactsDe, ...deFacts };
    for (const id of SCENE_IDS) {
      const module = await import(`../../scenes/${id}/roster.ts`);
      const rosters = Object.values(module).filter(Array.isArray).flat();
      const all = rosters.filter((def) => typeof def?.slug === "string");
      expect(all.length).toBeGreaterThan(0);
      expect(all.filter((def) => !known[def.slug])).toEqual([]);
    }
  });
});
