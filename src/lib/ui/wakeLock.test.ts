import { beforeEach, describe, expect, it } from "bun:test";
import { keepAwake } from "./wakeLock";

/** A window whose screen can be kept on, and which can be hidden. */
class FakeWindow {
  held = 0;
  requests = 0;
  refuse = false;
  document = Object.assign(new EventTarget(), { visibilityState: "visible" });
  #locks: { release: () => Promise<void> }[] = [];
  navigator = {
    wakeLock: {
      request: async () => {
        this.requests += 1;
        if (this.refuse) throw new DOMException("", "NotAllowedError");
        this.held += 1;
        let released = false;
        const lock = {
          release: async () => {
            if (!released) this.held -= 1;
            released = true;
          },
        };
        this.#locks.push(lock);
        return lock;
      },
    },
  };

  /** A browser lets go of the screen by itself when the page is hidden. */
  show(visible: boolean) {
    this.document.visibilityState = visible ? "visible" : "hidden";
    if (!visible) for (const lock of this.#locks) void lock.release();
    this.document.dispatchEvent(new Event("visibilitychange"));
  }
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));
let view: FakeWindow;
const start = () => keepAwake(view as unknown as Window);

beforeEach(() => {
  view = new FakeWindow();
});

describe("keepAwake", () => {
  it("keeps the screen on until told to stop", async () => {
    const stop = start();
    await settled();
    expect(view.held).toBe(1);
    stop();
    await settled();
    expect(view.held).toBe(0);
  });

  it("takes hold again when the teacher comes back to the tab", async () => {
    start();
    await settled();
    view.show(false);
    await settled();
    expect(view.held).toBe(0);
    view.show(true);
    await settled();
    expect(view.held).toBe(1);
  });

  it("waits while the tab is hidden", async () => {
    view.show(false);
    start();
    await settled();
    expect(view.requests).toBe(0);
  });

  it("lets go if stopped before the browser has answered", async () => {
    start()();
    await settled();
    expect(view.held).toBe(0);
  });

  it("does not take hold again once stopped", async () => {
    start()();
    await settled();
    view.show(true);
    await settled();
    expect(view.held).toBe(0);
  });

  it("carries on where the browser refuses", async () => {
    view.refuse = true;
    const stop = start();
    await settled();
    expect(view.requests).toBe(1);
    expect(stop).not.toThrow();
  });

  it("does nothing in a browser without it", () => {
    Reflect.deleteProperty(view.navigator, "wakeLock");
    expect(() => start()()).not.toThrow();
  });
});
