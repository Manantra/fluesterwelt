/**
 * Keeping the screen on while the class is working.
 *
 * Nobody touches the computer during a quiet work period, so without this the
 * projector or tablet goes dark just when the animals are coming out. The
 * browser lets go by itself whenever the page is hidden, so it is asked again
 * each time the page comes back.
 *
 * Only ever a nicety: a browser that lacks it or refuses, say on a low
 * battery, just follows its usual power settings.
 *
 * `view` is the window showing the Scene, because only a visible page can keep
 * the screen on, and the tab is hidden while the Scene floats. Returns a
 * teardown that lets the screen sleep again.
 */
export function keepAwake(view: Window): () => void {
  const wakeLock = view.navigator.wakeLock as WakeLock | undefined;
  if (!wakeLock) return () => {};

  let stopped = false;
  let held: WakeLockSentinel | undefined;

  async function hold() {
    if (stopped || view.document.visibilityState !== "visible") return;
    try {
      const lock = await wakeLock!.request("screen");
      // Never two at once, nor one that outlives the teardown.
      void held?.release();
      held = lock;
      if (stopped) void lock.release();
    } catch {
      // Refused: the screen follows the computer's own settings.
    }
  }

  void hold();
  view.document.addEventListener("visibilitychange", hold);
  return () => {
    stopped = true;
    view.document.removeEventListener("visibilitychange", hold);
    void held?.release();
  };
}
