import { describe, expect, it } from "bun:test";
import { wrapTo } from "./focusTrap";

describe("wrapTo", () => {
  it("goes round from the last to the first, and back", () => {
    expect(wrapTo(2, 3, false)).toBe(0);
    expect(wrapTo(0, 3, true)).toBe(2);
  });

  it("leaves the browser to move within the panel", () => {
    expect(wrapTo(0, 3, false)).toBeNull();
    expect(wrapTo(2, 3, true)).toBeNull();
  });

  it("brings focus in from outside", () => {
    expect(wrapTo(-1, 3, false)).toBe(0);
    expect(wrapTo(-1, 3, true)).toBe(2);
  });
});
