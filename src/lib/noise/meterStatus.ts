/**
 * What the Noise Meter's pill may say. It must never promise that animals
 * are arriving while nothing can: Paused, or before Start and after Reset.
 */

export type MeterStatus = "arriving" | "too-loud" | "paused" | "stopped";

export function meterStatus(room: {
  /** The microphone is on. */
  listening: boolean;
  /** The Session has been started and not Reset. */
  running: boolean;
  paused: boolean;
  tooLoud: boolean;
}): MeterStatus {
  if (!room.listening) return "stopped";
  // Not judged while Paused, so what the room was before no longer counts.
  if (room.paused) return "paused";
  // Shown even before Start, so the goal can be tried out.
  if (room.tooLoud) return "too-loud";
  return room.running ? "arriving" : "stopped";
}
