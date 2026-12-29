import { describe, expect, it } from "bun:test";
import { meterStatus } from "./meterStatus";

const live = { listening: true, running: true, paused: false, tooLoud: false };

describe("meterStatus", () => {
  it("says animals are arriving only when they can", () => {
    expect(meterStatus(live)).toBe("arriving");
  });

  it("says stopped after Reset", () => {
    expect(meterStatus({ ...live, running: false })).toBe("stopped");
  });

  it("says stopped without a microphone", () => {
    expect(meterStatus({ ...live, listening: false, tooLoud: true })).toBe(
      "stopped",
    );
  });

  it("says paused whatever the room was like before", () => {
    expect(meterStatus({ ...live, paused: true, tooLoud: true })).toBe(
      "paused",
    );
  });

  it("says too loud, even before Start", () => {
    expect(meterStatus({ ...live, tooLoud: true })).toBe("too-loud");
    expect(meterStatus({ ...live, tooLoud: true, running: false })).toBe(
      "too-loud",
    );
  });
});
