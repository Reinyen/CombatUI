// =======================================
// File: src/ui/anim/vfx/death.ts
// Defeat dissolve: desaturate + upward fade + ember specks
// =======================================

import { getCanvasAPI } from "../layers/CanvasParticleLayer";
import { unitPt } from "./baseEffects";

const RM = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

export function playDeathDissolve(unitId: string) {
  const anchor = document.querySelector<HTMLElement>(`[data-unit-anchor="${unitId}"]`);
  const p = unitPt(unitId);
  const cvs = getCanvasAPI();

  if (anchor && !RM()) {
    anchor.classList.add("unit-card--dying");
    // Remove the temporary dying class after the animation window; "dead" state stays from store
    window.setTimeout(() => anchor.classList.remove("unit-card--dying"), 820);
  }

  if (p && cvs && !RM()) {
    // Ember specks drifting upward
    cvs.spawnBurst({
      x: p.x, y: p.y - 8,
      count: 24,
      life: 820,
      size: 2.2,
      color: "rgba(228,83,83,0.9)",
      gravity: -0.00015,   // slight upward
      drag: 0.001,
      fade: 0.0016,
      shape: "disc",
    });
  }
}
