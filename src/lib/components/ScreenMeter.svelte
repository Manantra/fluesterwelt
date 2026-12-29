<script lang="ts">
  /**
   * The Noise Meter kept up over the Scene, for a teacher who wants to see
   * the room's level live without opening Settings. Off unless the teacher
   * turns it on there; see docs/adr/0006-noise-meter-on-screen.md.
   *
   * It stays up when the controls fade, since watching it is the point, and
   * it only shows: the goal is still set in Settings.
   */

  import { t, tIn } from "$lib/i18n/index.svelte";
  import type { SceneId } from "$lib/scenes/types";
  import type { MeterStatus } from "$lib/noise/meterStatus";
  import { METER_WORDS } from "./meterWords";
  import MeterBar from "./MeterBar.svelte";

  let {
    sceneId,
    level,
    goal,
    status,
  }: {
    sceneId: SceneId;
    level: number;
    goal: number;
    status: MeterStatus;
  } = $props();

  const tooLoud = $derived(status === "too-loud");
  /** Paused is not among them: a reminder takes the meter's place then. */
  const shown = ["arriving", "too-loud", "stopped"] as const;
</script>

<div
  class="w-max max-w-full min-w-64 space-y-1.5 rounded-2xl bg-white/95 px-3 py-2 shadow-lg"
  role="group"
  aria-label={t("settings.meter")}
>
  <div class="flex items-center justify-between gap-2 text-xs">
    <span class="font-semibold tracking-wide text-slate-500 uppercase">
      {t("settings.meter")}
    </span>
    <span
      class="flex items-center gap-1.5 truncate font-medium {tooLoud
        ? 'text-rose-800'
        : status === 'arriving'
          ? 'text-emerald-800'
          : 'text-slate-600'}"
    >
      <span
        class="size-2 shrink-0 rounded-full {tooLoud
          ? 'bg-rose-500'
          : status === 'arriving'
            ? 'bg-emerald-500'
            : 'bg-slate-400'}"
        aria-hidden="true"
      ></span>
      <!-- The wordings share one spot, so the meter is always as wide as the
           longest one and never changes size when the room gets loud. -->
      <span class="grid min-w-0">
        {#each shown as option (option)}
          <span
            class="col-start-1 row-start-1 truncate"
            class:invisible={status !== option}
            >{tIn(sceneId, METER_WORDS[option])}</span
          >
        {/each}
      </span>
    </span>
  </div>
  <MeterBar {level} {goal} {tooLoud} class="h-4 rounded-md" />
</div>
