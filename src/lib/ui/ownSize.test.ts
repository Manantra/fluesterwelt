import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { ownSize } from "./ownSize";

/** A window whose observers report only when this test says so. */
function fakeWindow() {
  const watching = new Map<unknown, () => void>();
  class ResizeObserver {
    #report: () => void;
    constructor(report: () => void) {
      this.#report = report;
    }
    observe(element: unknown) {
      watching.set(element, this.#report);
    }
    disconnect() {
      for (const [element, report] of watching)
        if (report === this.#report) watching.delete(element);
    }
  }
  return { ResizeObserver, watching };
}

const original = Object.getOwnPropertyDescriptor(globalThis, "window");
let tab: ReturnType<typeof fakeWindow>;
let floating: ReturnType<typeof fakeWindow>;

beforeEach(() => {
  tab = fakeWindow();
  floating = fakeWindow();
  Object.defineProperty(globalThis, "window", {
    value: tab,
    configurable: true,
    writable: true,
  });
});
afterEach(() => {
  if (original) Object.defineProperty(globalThis, "window", original);
  else Reflect.deleteProperty(globalThis, "window");
});

function watchedNote() {
  const element = {
    clientWidth: 200,
    clientHeight: 100,
    ownerDocument: { defaultView: floating },
  };
  const sizes: number[][] = [];
  const stop = ownSize((...size) => sizes.push(size))(
    element as unknown as HTMLElement,
  );
  return { element, sizes, stop };
}

describe("ownSize", () => {
  it("watches from the window the element is in, not the hidden tab", () => {
    const { element } = watchedNote();
    expect(floating.watching.has(element)).toBe(true);
    expect(tab.watching.size).toBe(0);
  });

  it("reports the size at once, and again when it changes", () => {
    const { element, sizes } = watchedNote();
    expect(sizes).toEqual([[200, 100]]);
    element.clientWidth = 80;
    floating.watching.get(element)?.();
    expect(sizes).toEqual([
      [200, 100],
      [80, 100],
    ]);
  });

  it("stops watching once the element goes", () => {
    const { stop } = watchedNote();
    stop();
    expect(floating.watching.size).toBe(0);
  });
});
