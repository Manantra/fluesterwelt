import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "bun:test";
import type { Microphone as MicrophoneType } from "./microphone.svelte";

/**
 * The microphone against a stand-in browser: just enough getUserMedia and
 * AudioContext to take it away again.
 */

class FakeTrack extends EventTarget {
  stopped = false;
  stop() {
    this.stopped = true;
  }
  getSettings() {
    return { deviceId: "fake" };
  }
}

let track: FakeTrack;
let getUserMedia: () => Promise<unknown>;
let enumerateDevices: () => Promise<unknown[]>;
let closedContexts = 0;

class FakeAudioContext {
  createAnalyser() {
    return {
      fftSize: 0,
      getByteTimeDomainData: (samples: Uint8Array) => samples.fill(200),
    };
  }
  createMediaStreamSource() {
    return { connect() {} };
  }
  close() {
    closedContexts += 1;
    return Promise.resolve();
  }
}

const STAND_INS: Record<string, unknown> = {
  // Outside the Svelte compiler a rune is just a missing function.
  $state: <T>(value: T) => value,
  window: {
    AudioContext: FakeAudioContext,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
  },
  navigator: {
    mediaDevices: {
      getUserMedia: () => getUserMedia(),
      enumerateDevices: () => enumerateDevices(),
    },
  },
};
const originals = new Map<string, PropertyDescriptor | undefined>();
let Microphone: typeof MicrophoneType;

beforeAll(async () => {
  for (const [name, value] of Object.entries(STAND_INS)) {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, {
      value,
      configurable: true,
      writable: true,
    });
  }
  ({ Microphone } = await import("./microphone.svelte"));
});

afterAll(() => {
  for (const [name, original] of originals) {
    if (original) Object.defineProperty(globalThis, name, original);
    else Reflect.deleteProperty(globalThis, name);
  }
});

beforeEach(() => {
  track = new FakeTrack();
  closedContexts = 0;
  const stream = { getTracks: () => [track], getAudioTracks: () => [track] };
  getUserMedia = () => Promise.resolve(stream);
  enumerateDevices = () => Promise.resolve([]);
});

describe("losing the microphone", () => {
  it("reports it missing when it is unplugged while listening", async () => {
    const microphone = new Microphone();
    expect(await microphone.start("")).toBe(true);
    expect(microphone.rawLevel).toBeGreaterThanOrEqual(0);

    track.dispatchEvent(new Event("ended"));

    expect(microphone.status).toBe("missing");
    expect(microphone.rawLevel).toBe(0);
    expect(closedContexts).toBe(1);
  });

  it("reports it missing when it goes while still starting", async () => {
    enumerateDevices = () => {
      track.dispatchEvent(new Event("ended"));
      return Promise.resolve([]);
    };
    const microphone = new Microphone();
    expect(await microphone.start("")).toBe(false);
    expect(microphone.status).toBe("missing");
  });

  it("ignores a microphone it has already let go of", async () => {
    const microphone = new Microphone();
    await microphone.start("");
    microphone.stop();
    track.dispatchEvent(new Event("ended"));
    expect(microphone.status).toBe("off");
  });
});

describe("starting the microphone", () => {
  it("asks only once when Start is pressed again while connecting", async () => {
    let asked = 0;
    const grant = getUserMedia;
    getUserMedia = () => {
      asked += 1;
      return grant();
    };
    const microphone = new Microphone();
    const results = await Promise.all([
      microphone.start(""),
      microphone.start(""),
    ]);
    expect(results).toEqual([true, false]);
    expect(asked).toBe(1);
    expect(microphone.status).toBe("on");
  });

  it("lets a different device take over while connecting", async () => {
    const microphone = new Microphone();
    const results = await Promise.all([
      microphone.start(""),
      microphone.start("other"),
    ]);
    expect(results).toEqual([false, true]);
  });

  it("stays off when stopped while the devices are being listed", async () => {
    const microphone = new Microphone();
    enumerateDevices = () => {
      microphone.stop();
      return Promise.resolve([]);
    };
    expect(await microphone.start("")).toBe(false);
    expect(microphone.status).toBe("off");
    expect(track.stopped).toBe(true);
    expect(closedContexts).toBe(1);
  });

  const failures = [
    ["NotAllowedError", "denied"],
    ["NotReadableError", "unreadable"],
    ["NotFoundError", "missing"],
    ["OverconstrainedError", "missing"],
  ] as const;
  for (const [name, status] of failures) {
    it(`calls ${name} ${status}`, async () => {
      getUserMedia = () => Promise.reject(new DOMException("", name));
      const microphone = new Microphone();
      expect(await microphone.start("")).toBe(false);
      expect(microphone.status as string).toBe(status);
    });
  }
});
