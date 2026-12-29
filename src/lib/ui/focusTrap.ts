/**
 * Keeps the keyboard inside a panel that covers the Scene, for as long as it
 * is open: focus moves into it, Tab goes round within it, and closing hands
 * focus back to whatever opened it.
 */

const TABBABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])';

/**
 * Which of `count` stops Tab must be sent to, or null where the browser gets
 * it right by itself. `at` is -1 when focus is not on any of them.
 */
export function wrapTo(
  at: number,
  count: number,
  backwards: boolean,
): number | null {
  if (backwards) return at <= 0 ? count - 1 : null;
  return at === -1 || at === count - 1 ? 0 : null;
}

/** Open panels, the topmost last: only that one holds the keyboard. */
const open: HTMLElement[] = [];

/** For `{@attach focusTrap}`, on an element with `tabindex="-1"`. */
export function focusTrap(panel: HTMLElement): () => void {
  const page = panel.ownerDocument;
  const opener = page.activeElement as HTMLElement | null;
  open.push(panel);
  // A field inside may have asked for focus already. Without preventScroll
  // the browser scrolls the Scene to reveal a panel still sliding in.
  if (!panel.contains(opener)) panel.focus({ preventScroll: true });

  function onkeydown(event: KeyboardEvent) {
    if (event.key !== "Tab" || open.at(-1) !== panel) return;
    // A native modal keeps the keyboard to itself.
    if (panel.querySelector("dialog[open]")) return;
    const stops = [...panel.querySelectorAll<HTMLElement>(TABBABLE)].filter(
      (stop) => stop.checkVisibility() && !stop.closest("[inert]"),
    );
    const to = wrapTo(
      stops.indexOf(page.activeElement as HTMLElement),
      stops.length,
      event.shiftKey,
    );
    if (to === null) return;
    event.preventDefault();
    (stops[to] ?? panel).focus();
  }
  page.addEventListener("keydown", onkeydown);

  return () => {
    page.removeEventListener("keydown", onkeydown);
    open.splice(open.indexOf(panel), 1);
    opener?.focus({ preventScroll: true });
  };
}
