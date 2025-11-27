// =======================================
// File: src/ui/anim/vfx/constants.ts
// Central tuning knobs for impacts & blood
// =======================================

export const VFX = {
  HIT_SHAKE_AMPLITUDE_PX: { min: 2, max: 4 },   // card shake
  HIT_SHAKE_DURATION_MS: { min: 140, max: 180 },

  BLOOD_DROPLET_CAP: 60,
  BLOOD_BASE_SIZE_PX: 3.2,
  BLOOD_GRAVITY: 0.0012,
  BLOOD_FADE: 0.0012,

  RIBBON_BASE_WIDTH: 5.0,
  RIBBON_WIDTH_SCALE: 0.28,
  RIBBON_BASE_LEN: 42,
  RIBBON_LEN_SCALE: 2.6,
  RIBBON_SWAY_BASE: 18,
  RIBBON_SWAY_SCALE: 1.4,

  HITSTOP_THRESHOLDS: [12, 16, 22],            // ΔHP breakpoints
  HITSTOP_MS: [80, 100, 120],

  RM_ENABLED: () =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true,
} as const;
