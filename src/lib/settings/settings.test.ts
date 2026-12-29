import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { TALKING_MAPS_TO } from "$lib/audio/calibration";
import { standIn } from "$lib/testing/browserStandIns";

let settingsModule: typeof import("./settings.svelte");
let takeAway: () => void;

beforeAll(async () => {
  takeAway = standIn();
  settingsModule = await import("./settings.svelte");
});
afterAll(() => takeAway());

describe("the Partner work goal", () => {
  it("leaves room above normal talking in a calibrated room", () => {
    const { goal } = settingsModule.VOLUME_GOAL_PRESETS.partner;
    expect(goal).toBeGreaterThanOrEqual(TALKING_MAPS_TO + 10);
  });
});

describe("restoreSettings", () => {
  it("moves a saved preset to its goal of today", () => {
    const { restoreSettings } = settingsModule;
    const old = { volumeGoalPreset: "partner", volumeGoal: 50 } as const;
    expect(restoreSettings({ ...old }).volumeGoal).toBe(60);
  });

  it("leaves a goal the teacher dragged there alone", () => {
    const { restoreSettings } = settingsModule;
    const own = { volumeGoalPreset: "custom", volumeGoal: 50 } as const;
    expect(restoreSettings({ ...own })).toMatchObject(own);
  });
});
