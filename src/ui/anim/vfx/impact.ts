// =======================================
// File: src/ui/anim/vfx/impact.ts
// Noticeable shake + red flash impact preset (RM-aware)
// =======================================

import { VFX } from "./constants";

const RM = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;

function clamp(n: number, a: number, b: number) { return Math.max(a, Math.min(b, n)); }

export function shakeFlashRed(unitId: string, magnitude: number) {
  const el = document.querySelector<HTMLElement>(`[data-unit-anchor="${unitId}"]`);
  if (!el) return;

  // Flash (always)
  el.classList.add("unit-card--hp-hit");
  window.setTimeout(() => el.classList.remove("unit-card--hp-hit"), 240);

  if (RM()) return; // no motion when RM is on

  // Amplitude scales mildly with damage
  const baseMin = VFX.HIT_SHAKE_AMPLITUDE_PX.min;
  const baseMax = VFX.HIT_SHAKE_AMPLITUDE_PX.max;
  const amp = clamp(baseMin + Math.min(1.5, magnitude / 12), baseMin, baseMax);

  const dur = clamp(
    VFX.HIT_SHAKE_DURATION_MS.min + Math.min(80, magnitude * 4),
    VFX.HIT_SHAKE_DURATION_MS.min,
    VFX.HIT_SHAKE_DURATION_MS.max + 60
  );

  // Random jitter keyframes (X+Y) → returns to origin
  const frames: Keyframe[] = [{ transform: "translate(0,0)" }];
  const steps = 6;
  for (let i = 0; i < steps; i++) {
    const dx = (Math.random() * 2 - 1) * amp;
    const dy = (Math.random() * 2 - 1) * amp;
    frames.push({ transform: `translate(${dx}px, ${dy}px)` });
  }
  frames.push({ transform: "translate(0,0)" });

  (el as any).animate(frames, {
    duration: dur,
    easing: "cubic-bezier(.2,.8,.2,1)",
    fill: "none",
  });
}
