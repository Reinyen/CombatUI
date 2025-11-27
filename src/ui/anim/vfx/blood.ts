// =======================================
// File: src/ui/anim/vfx/blood.ts
// HP blood-loss v2 (directional): silky ember ribbons + droplets + splat + recoil flash
// =======================================

import { getSVGAPI } from "../layers/SVGLayer";
import { getCanvasAPI } from "../layers/CanvasParticleLayer";
import { unitPt } from "./baseEffects";
import { VFX } from "./constants";

const RM = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

function rand(min: number, max: number) { return min + Math.random() * (max - min); }

function ensureBloodDefs(svgRoot: SVGSVGElement) {
  const id = "bloodSoftGlow";
  if (svgRoot.querySelector(`#${id}`)) return id;
  const defs = svgRoot.querySelector("defs") ?? (() => {
    const d = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    svgRoot.appendChild(d);
    return d;
  })();
  const filter = document.createElementNS("http://www.w3.org/2000/svg", "filter");
  filter.setAttribute("id", id);
  filter.setAttribute("x", "-20%");
  filter.setAttribute("y", "-20%");
  filter.setAttribute("width", "140%");
  filter.setAttribute("height", "140%");
  const blur = document.createElementNS("http://www.w3.org/2000/svg", "feGaussianBlur");
  blur.setAttribute("stdDeviation", "1.2");
  blur.setAttribute("in", "SourceGraphic");
  filter.appendChild(blur);
  const merge = document.createElementNS("http://www.w3.org/2000/svg", "feMerge");
  merge.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "feMergeNode"));
  merge.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "feMergeNode"));
  filter.appendChild(merge);
  defs.appendChild(filter);
  return id;
}

function ribbonPath(x: number, y: number, angleRad: number, len: number, sway: number) {
  const x1 = x + Math.cos(angleRad) * rand(6, 10);
  const y1 = y + Math.sin(angleRad) * rand(4, 8);
  const cx1 = x1 + Math.cos(angleRad + 0.6) * sway;
  const cy1 = y1 + Math.sin(angleRad + 0.6) * sway;
  const endX = x + Math.cos(angleRad) * len;
  const endY = y + Math.sin(angleRad) * len + rand(10, 16);
  const cx2 = endX + Math.cos(angleRad - 0.5) * sway * 0.7;
  const cy2 = endY + Math.sin(angleRad - 0.5) * sway * 0.7;
  return `M ${x1} ${y1} C ${cx1} ${cy1} ${cx2} ${cy2} ${endX} ${endY}`;
}

function splat(svgRoot: SVGSVGElement, x: number, y: number, magnitude: number) {
  if (RM()) return;
  const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  g.style.filter = "blur(0.6px)";
  svgRoot.appendChild(g);
  const dots = Math.min(10, 4 + Math.floor(magnitude * 0.3));
  for (let i = 0; i < dots; i++) {
    const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    const r = 1.6 + Math.random() * 2.6;
    const ox = rand(-8, 8);
    const oy = rand(-4, 6);
    c.setAttribute("cx", String(x + ox));
    c.setAttribute("cy", String(y + oy));
    c.setAttribute("r", String(r));
    c.setAttribute("fill", "rgba(178, 20, 20, 0.65)");
    g.appendChild(c);
  }
  (g as any).animate(
    [{ opacity: 0, transform: "scale(0.96)" }, { opacity: 1, transform: "scale(1.00)", offset: 0.25 }, { opacity: 0, transform: "scale(1.06)" }],
    { duration: 620, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
  ).addEventListener("finish", () => g.remove());
}

/**
 * dirAngleRad: direction for ribbon flow. If omitted, defaults to downward with slight spread.
 */
export function playHpBloodLoss(targetUnitId: string, magnitude: number, dirAngleRad?: number) {
  const p = unitPt(targetUnitId);
  if (!p) return;

  const svgRoot = document.querySelector<SVGSVGElement>(".vfx-svg-layer") || null;
  const svgApi = getSVGAPI();
  const cvs = getCanvasAPI();
  if (!svgRoot) return;

  // Choose base angle: use provided (actor->target), else downward
  const baseAngle = typeof dirAngleRad === "number"
    ? dirAngleRad
    : -Math.PI / 2 + rand(-0.3, 0.3);

  if (svgApi && !RM()) {
    const filterId = ensureBloodDefs(svgRoot);
    const ribbons = Math.min(3, 2 + Math.floor(magnitude / 10));
    for (let i = 0; i < ribbons; i++) {
      const a = baseAngle + rand(-0.35, 0.35);
      const len = VFX.RIBBON_BASE_LEN + Math.min(60, magnitude * VFX.RIBBON_LEN_SCALE) + rand(-6, 6);
      const sway = VFX.RIBBON_SWAY_BASE + Math.min(34, magnitude * VFX.RIBBON_SWAY_SCALE) + rand(-4, 4);
      const d = ribbonPath(p.x, p.y - 6, a, len, sway);

      const coreW = VFX.RIBBON_BASE_WIDTH + Math.min(6, magnitude * VFX.RIBBON_WIDTH_SCALE) + rand(-0.6, 0.6);
      const core = document.createElementNS("http://www.w3.org/2000/svg", "path");
      core.setAttribute("d", d);
      core.setAttribute("fill", "none");
      core.setAttribute("stroke", "rgba(229, 78, 78, 0.88)");
      core.setAttribute("stroke-width", String(coreW));
      core.setAttribute("stroke-linecap", "round");
      core.setAttribute("stroke-linejoin", "round");
      core.setAttribute("filter", `url(#${filterId})`);

      const edgeW = coreW * 0.55;
      const edge = document.createElementNS("http://www.w3.org/2000/svg", "path");
      edge.setAttribute("d", d);
      edge.setAttribute("fill", "none");
      edge.setAttribute("stroke", "rgba(150, 22, 22, 0.65)");
      edge.setAttribute("stroke-width", String(edgeW));
      edge.setAttribute("stroke-linecap", "round");
      edge.setAttribute("stroke-linejoin", "round");
      edge.setAttribute("filter", `url(#${filterId})`);

      svgRoot.appendChild(core);
      svgRoot.appendChild(edge);

      const duration = 560;
      const kf: Keyframe[] = [
        { strokeDasharray: 600, strokeDashoffset: 600, opacity: 0.0 },
        { strokeDashoffset: 0, opacity: 1.0, offset: 0.35 },
        { opacity: 0.0 },
      ];
      (core as any).animate(kf, { duration, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" })
        .addEventListener("finish", () => core.remove());
      (edge as any).animate(kf, { duration, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" })
        .addEventListener("finish", () => edge.remove());
    }
    splat(svgRoot, p.x, p.y - 8, magnitude);
  }

  if (cvs) {
    const count = Math.min(VFX.BLOOD_DROPLET_CAP, 24 + Math.floor(magnitude * 2.2));
    cvs.spawnBurst({
      x: p.x, y: p.y - 8,
      count,
      life: 820 + Math.min(420, magnitude * 30),
      size: VFX.BLOOD_BASE_SIZE_PX,
      color: "rgba(212, 44, 44, 0.95)",
      gravity: VFX.BLOOD_GRAVITY,
      drag: 0.0011,
      fade: VFX.BLOOD_FADE,
      shape: "disc",
    });
  }
}

/** Optional micro hit-stop (kept from Step 4) */
export function hpHitStop(extraMagnitude: number): number {
  if (RM()) return 0;
  const [t1, t2, t3] = VFX.HITSTOP_THRESHOLDS;
  const [d1, d2, d3] = VFX.HITSTOP_MS;
  if (extraMagnitude >= t3) return d3;
  if (extraMagnitude >= t2) return d2;
  if (extraMagnitude >= t1) return d1;
  return 0;
}
