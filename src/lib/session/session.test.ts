import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "bun:test";
import type { CreatureDef } from "$lib/scenes/types";
import { standIn, storage } from "$lib/testing/browserStandIns";

const roster = ["zebra", "lion"].map((slug) => ({
  slug,
  tier: "common",
  motion: "cruise",
})) as CreatureDef[];
const MINUTE = 60_000;

let Session: typeof import("./session.svelte").Session;
let takeAway: () => void;

beforeAll(async () => {
  takeAway = standIn();
  ({ Session } = await import("./session.svelte"));
});
afterAll(() => takeAway());
beforeEach(() => storage.clear());

function reloaded() {
  const session = new Session("savanna", roster, MINUTE);
  session.restore();
  return session;
}

describe("bringing out every animal to try the app", () => {
  it("does not outlast a reload", () => {
    const session = new Session("savanna", roster, MINUTE);
    session.summonAll();
    expect(session.creatures).toHaveLength(2);
    expect(reloaded().creatures).toHaveLength(0);
  });

  it("keeps the animals the class earned, before and after it", () => {
    const session = new Session("savanna", roster, MINUTE);
    session.start(MINUTE);
    session.tick(10 * MINUTE, true, MINUTE);
    session.summonAll();
    session.tick(10 * MINUTE, true, MINUTE);
    const earned = session.arrived;
    expect(earned).toBeGreaterThanOrEqual(2);
    expect(session.creatures).toHaveLength(earned + 2);
    expect(reloaded().creatures).toHaveLength(earned);
  });
});
