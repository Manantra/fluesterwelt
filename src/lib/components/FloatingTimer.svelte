<script lang="ts">
  /**
   * The Timer as the class sees it while the Scene floats: just the time, in
   * the place and style the teacher gave it, never so large that it hides the
   * Scene. Setting, dragging and resizing it wait in the tab, where there is
   * room for them. Only clearing it away once the time is up is done here.
   */

  import { t } from "$lib/i18n/index.svelte";
  import type { ClassTimer } from "$lib/timer/timer.svelte";
  import TimerCircle from "./TimerCircle.svelte";
  import TimerHourglass from "./TimerHourglass.svelte";

  let {
    timer,
    controlsVisible,
  }: { timer: ClassTimer; controlsVisible: boolean } = $props();
</script>

<!-- Placed by percentages alone, so it keeps its place at any window size. -->
<section
  class="floating-timer absolute rounded-xl bg-white/95 px-3 py-2 text-center text-slate-900 shadow-lg"
  class:floating-timer-done={timer.status === "done"}
  style:left="{timer.position.x * 100}%"
  style:top="{timer.position.y * 100}%"
  style:transform="translate({timer.position.x * -100}%, {timer.position.y *
    -100}%)"
  style:--timer-scale={timer.scale}
  aria-label={t("timer.label")}
>
  {#if timer.status === "done"}
    <p class="text-sm font-semibold whitespace-nowrap text-amber-700">
      {t("timer.done")}
    </p>
  {/if}
  {#if timer.style !== "digits"}
    <div class="picture" class:opacity-50={timer.status === "paused"}>
      {#if timer.style === "circle"}
        <TimerCircle elapsed={timer.elapsed} />
      {:else}
        <TimerHourglass {timer} />
      {/if}
    </div>
  {/if}
  <div
    class={timer.style === "digits" ? "digits" : "sr-only"}
    class:text-slate-400={timer.status === "paused"}
    role="timer"
  >
    {timer.display}
  </div>
  {#if timer.status === "done"}
    <button
      class="pointer-events-auto mt-1 rounded-full bg-slate-900 px-4 py-1.5 text-sm font-medium text-white transition-opacity duration-300"
      class:opacity-0={!controlsVisible}
      inert={!controlsVisible}
      onclick={() => timer.reset()}
    >
      {t("common.done")}
    </button>
  {/if}
</section>

<style>
  /* As in the tab, but capped: the teacher's size was chosen for a full
     screen, and here it would cover the Scene. */
  .digits {
    font-size: min(
      calc(clamp(2rem, 11vmin, 7.5rem) * var(--timer-scale, 1)),
      17vmin
    );
    font-weight: 700;
    line-height: 1.05;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
  }

  .picture {
    height: min(
      calc(clamp(5rem, 30vmin, 18rem) * var(--timer-scale, 1)),
      36vmin
    );
  }

  .picture :global(.timer-picture) {
    display: block;
    height: 100%;
    width: auto;
    margin-inline: auto;
  }

  .floating-timer-done {
    background: rgb(255 251 235 / 0.97);
    box-shadow: 0 0 0 0.3rem rgb(255 209 102 / 0.9);
  }
</style>
