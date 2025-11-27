// =======================================
// File: src/ui/anim/vfx/baseEffects.ts
// Premium Step-3 effects: sigil pulse, spotlight sweep, impact constellation
// =======================================

import type { CombatState, ResolutionEvent } from "../../../domain/combatTypes";
import { getSVGAPI } from "../layers/SVGLayer";
import { getCanvasAPI } from "../layers/CanvasParticleLayer";

const RM = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

type Pt = { x: number; y: number };

function anchor(selector: string): Pt | null {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function unitPt(id: string): Pt | null {
  return anchor(`[data-unit-anchor="${id}"]`);
}
export function spPt(): Pt | null {
  return anchor(`[data-sp-anchor="true"]`);
}

/** Stage halo pop without layout classes (WAAPI on halo element) */
export function stageHaloPop(intensity = 1.0) {
  const halo = document.querySelector<HTMLElement>(".combat-stage__halo");
  if (!halo) return;
  const dur = RM() ? 160 : 360;
  (halo as any).animate(
    [
      { opacity: 0.3, filter: "blur(8px) saturate(1.0)" },
      { opacity: 0.85 * intensity, filter: "blur(6px) saturate(1.2)", offset: 0.35 },
      { opacity: 0.5, filter: "blur(8px) saturate(1.0)" },
    ],
    { duration: dur, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
  );
}

/** Sigil pulse at actor: dual rings + short runic strokes */
export function sigilPulseAt(pt: Pt) {
  const svg = getSVGAPI();
  if (!svg) return;
  const d1 = 40;
  const d2 = 64;
  svg.pulseRing({ x: pt.x, y: pt.y, radius: d1, color: "rgba(51,224,207,0.85)", width: 2.2, duration: RM() ? 200 : 360 });
  svg.pulseRing({ x: pt.x, y: pt.y, radius: d2, color: "rgba(166,255,245,0.35)", width: 1.6, duration: RM() ? 220 : 420 });

  if (RM()) return;

  const runes = 6;
  const r = 52;
  for (let i = 0; i < runes; i++) {
    const a = (i / runes) * Math.PI * 2;
    const x1 = pt.x + Math.cos(a) * (r - 6);
    const y1 = pt.y + Math.sin(a) * (r - 6);
    const x2 = pt.x + Math.cos(a) * (r + 10);
    const y2 = pt.y + Math.sin(a) * (r + 10);
    const d = `M ${x1} ${y1} L ${x2} ${y2}`;
    svg.drawPath({ d, color: "rgba(51,224,207,0.55)", width: 1.6, duration: 420, dash: 30 });
  }
}

/** Spotlight sweep centered at unit */
export function spotlightAt(pt: Pt) {
  const svg = getSVGAPI();
  if (!svg) return;
  svg.sweepCone({
    x: pt.x, y: pt.y,
    radius: 120,
    angle: 60,
    color: "rgba(51,224,207,0.20)",
    duration: RM() ? 220 : 520,
    soften: 0.35,
  });
}

/** Impact constellation: color-coded streak burst + shock ring */
export function impactConstellation(pt: Pt, tone: "hp" | "shield" | "armor" | "neutral", magnitude = 1) {
  const svg = getSVGAPI();
  const cvs = getCanvasAPI();
  const base = RM() ? 0 : 1;

  const color =
    tone === "hp" ? "rgba(228,83,83,0.90)" :
    tone === "shield" ? "rgba(49,200,220,0.95)" :
    tone === "armor" ? "rgba(178,187,198,0.95)" :
    "rgba(233,237,242,0.90)";

  // Shock ring
  svg?.pulseRing({
    x: pt.x, y: pt.y,
    radius: 42 + Math.min(24, magnitude * 6),
    color,
    width: 2.2,
    duration: RM() ? 180 : 340,
  });

  if (base && cvs) {
    cvs.spawnBurst({
      x: pt.x, y: pt.y - 6,
      count: Math.min(26, 14 + Math.floor(magnitude * 6)),
      life: 560 + Math.min(300, magnitude * 40),
      size: 10 + magnitude * 4, // streak length
      color,
      gravity: 0.0005,
      drag: 0.0011,
      fade: 0.0015,
      shape: "streak",
      stroke: 1.6,
    });
    // a few glints (discs)
    cvs.spawnBurst({
      x: pt.x, y: pt.y - 6,
      count: 6 + Math.floor(magnitude * 2),
      life: 520,
      size: 2.6,
      color,
      gravity: 0.0006,
      drag: 0.0012,
      fade: 0.0018,
      shape: "disc",
    });
  }
}

/** Utility: infer tone + magnitude from perTarget deltas */
export function toneFromDeltas(ev: Extract<ResolutionEvent, { kind: "perTarget" }>): { tone: "hp"|"shield"|"armor"|"neutral"; mag: number } {
  const hp = Math.abs(ev.deltaHp || 0);
  const sh = Math.abs(ev.deltaShield || 0);
  const ar = Math.abs(ev.deltaArmor || 0);
  if (hp > sh && hp > ar && hp > 0) return { tone: "hp", mag: hp };
  if (sh > hp && sh > ar && sh > 0) return { tone: "shield", mag: sh };
  if (ar > hp && ar > sh && ar > 0) return { tone: "armor", mag: ar };
  const max = Math.max(hp, sh, ar);
  return { tone: "neutral", mag: max };
}
