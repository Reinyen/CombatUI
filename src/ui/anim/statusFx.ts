// =======================================
// File: src/ui/anim/statusFx.ts
// Imperative Status FX Engine: mount/update/unmount auras per status
// =======================================

import type { StatusKey, StatusPreset } from "../../design/catalog/statusRegistry";
import { STATUS_REGISTRY } from "../../design/catalog/statusRegistry";
import { getSVGAPI } from "./layers/SVGLayer";

type AuraHandle = {
  unitId: string;
  key: StatusKey;
  host: HTMLElement;     // unit aura host
  root: HTMLElement;     // per-status root container
  wedge?: SVGCircleElement;
  totalTurns: number;
  currentTurns: number;
  preset: StatusPreset;
};

const mounted: Map<string, Map<StatusKey, AuraHandle>> = new Map();

function ensureHost(unitId: string): HTMLElement | null {
  const anchor = document.querySelector<HTMLElement>(`[data-unit-anchor="${unitId}"]`);
  if (!anchor) return null;
  if (!anchor.style.position) anchor.style.position = "relative";
  let host = anchor.querySelector<HTMLElement>(".status-aura-host");
  if (!host) {
    host = document.createElement("div");
    host.className = "status-aura-host";
    host.setAttribute("aria-hidden", "true");
    anchor.appendChild(host);
  }
  return host;
}

function makeRoot(preset: StatusPreset): HTMLElement {
  const el = document.createElement("div");
  el.className = `aura aura--${preset.side} aura--${preset.key}`;
  return el;
}

function makeWedge(turnsRemaining: number, total: number): SVGCircleElement {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "aura-wedge");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("aria-hidden", "true");
  const ring = document.createElementNS(svgNS, "circle");
  ring.setAttribute("cx", "50"); ring.setAttribute("cy", "50"); ring.setAttribute("r", "44");
  ring.setAttribute("fill", "none");
  ring.setAttribute("stroke-width", "6");
  svg.appendChild(ring);
  const circle = ring;
  const full = 2 * Math.PI * 44;
  circle.style.strokeDasharray = `${full}`;
  setWedgeFrac(circle, turnsRemaining / Math.max(1, total));
  const holder = document.createElement("div");
  holder.className = "aura-wedge-wrap";
  holder.appendChild(svg);
  (circle as any).__holder = holder;
  return circle;
}

function setWedgeFrac(circle: SVGCircleElement, frac: number) {
  const full = 2 * Math.PI * 44;
  const off = full * (1 - Math.max(0, Math.min(1, frac)));
  circle.style.strokeDashoffset = `${off}`;
}

function attachVisuals(h: AuraHandle) {
  const { root, preset } = h;

  // Base glow layer
  const base = document.createElement("div");
  base.className = "aura-glow";
  root.appendChild(base);

  // Style identities for main aura + aux keys (BUGFIX: apply aux classes too)
  root.classList.add(`aura-style--${preset.auraKey}`);
  if (preset.auxKeys && preset.auxKeys.length) {
    for (const key of preset.auxKeys) {
      root.classList.add(`aura-style--${key}`);
    }
  }

  // Optional wedge ring
  if (preset.auxKeys?.includes("wedgeClock" as any)) {
    const wedge = makeWedge(h.currentTurns, h.totalTurns);
    h.wedge = wedge;
    const holder = (wedge as any).__holder as HTMLElement;
    root.appendChild(holder);
    const stroke = preset.side === "buff" ? "rgba(53,208,198,0.9)" : "rgba(147,92,169,0.9)";
    wedge.setAttribute("stroke", stroke);
  }

  // Mount
  h.host.appendChild(root);
}

function detachVisuals(h: AuraHandle) {
  h.root.remove();
}

export function mountStatusAura(unitId: string, key: StatusKey, turnsRemaining: number) {
  const preset = STATUS_REGISTRY[key];
  const host = ensureHost(unitId);
  if (!host) return;

  const perUnit = mounted.get(unitId) ?? new Map<StatusKey, AuraHandle>();
  if (perUnit.has(key)) return; // already mounted

  const root = makeRoot(preset);
  const handle: AuraHandle = {
    unitId, key, host, root,
    totalTurns: preset.durationTurns,
    currentTurns: turnsRemaining,
    preset,
  };

  attachVisuals(handle);

  perUnit.set(key, handle);
  mounted.set(unitId, perUnit);

  // Subtle spawn pop
  root.animate(
    [{ opacity: 0, transform: "scale(0.98)" }, { opacity: 1, transform: "scale(1)" }],
    { duration: 220, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
  );
}

export function updateStatusTurns(unitId: string, key: StatusKey, turnsRemaining: number) {
  const perUnit = mounted.get(unitId);
  if (!perUnit) return;
  const h = perUnit.get(key);
  if (!h) return;
  h.currentTurns = turnsRemaining;
  if (h.wedge) {
    setWedgeFrac(h.wedge, turnsRemaining / Math.max(1, h.totalTurns));
  }
}

export function pulseEor(unitId: string, key: StatusKey) {
  const perUnit = mounted.get(unitId);
  if (!perUnit) return;
  const h = perUnit.get(key);
  if (!h) return;

  h.root.classList.add("aura--pulse");
  window.setTimeout(() => h.root.classList.remove("aura--pulse"), 360);

  // Optional SP siphon line for +regen presets
  if (h.preset.auxKeys?.includes("spSiphonTick" as any)) {
    const spEl = document.querySelector<HTMLElement>("[data-sp-anchor='true']");
    const unitEl = document.querySelector<HTMLElement>(`[data-unit-anchor="${unitId}"]`);
    const svg = getSVGAPI();
    if (spEl && unitEl && svg) {
      const ur = unitEl.getBoundingClientRect();
      const sr = spEl.getBoundingClientRect();
      const mx = ur.left + ur.width / 2;
      const my = ur.top - 6;
      const tx = sr.left + sr.width / 2;
      const ty = sr.top + sr.height / 2;
      const d = `M ${mx} ${my} C ${mx} ${my - 40}, ${tx} ${ty - 40}, ${tx} ${ty}`;
      svg.drawPath({ d, color: "rgba(53,208,198,0.65)", width: 2, duration: 520, dash: 160 });
    }
  }
}

export function unmountStatusAura(unitId: string, key: StatusKey) {
  const perUnit = mounted.get(unitId);
  if (!perUnit) return;
  const h = perUnit.get(key);
  if (!h) return;
  detachVisuals(h);
  perUnit.delete(key);
  if (perUnit.size === 0) mounted.delete(unitId);
}

export function unmountAllForUnit(unitId: string) {
  const perUnit = mounted.get(unitId);
  if (!perUnit) return;
  perUnit.forEach((h) => detachVisuals(h));
  mounted.delete(unitId);
}
