import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { standIn } from "$lib/testing/browserStandIns";

let isBlank: typeof import("./notes.svelte").isBlank;
let takeAway: () => void;

beforeAll(async () => {
  takeAway = standIn();
  ({ isBlank } = await import("./notes.svelte"));
});
afterAll(() => takeAway());

describe("isBlank", () => {
  it("is a Note with nothing to read, not even spaces", () => {
    expect(isBlank({ text: " \n", strokes: [] })).toBe(true);
  });

  it("is not one with words or a drawing", () => {
    expect(isBlank({ text: "Page 12", strokes: [] })).toBe(false);
    const strokes = [{ ink: "red" as const, points: [0.5, 0.5] }];
    expect(isBlank({ text: "", strokes })).toBe(false);
  });
});
