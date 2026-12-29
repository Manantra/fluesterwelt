import type { UiKey } from "$lib/i18n/index.svelte";
import type { MeterStatus } from "$lib/noise/meterStatus";

/** How each state of the Noise Meter is put into words. */
export const METER_WORDS = {
  arriving: "meter.arriving",
  "too-loud": "meter.paused",
  paused: "paused.status",
  stopped: "meter.stopped",
} as const satisfies Record<MeterStatus, UiKey>;
