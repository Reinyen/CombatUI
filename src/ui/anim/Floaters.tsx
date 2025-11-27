// =======================================
// File: src/ui/anim/Floaters.tsx
// Per-target floaters + bar flash triggers
// =======================================

import { useEffect, useRef, useState } from "react";
import type { CombatState, ResolutionEvent } from "../../domain/combatTypes";

type Tone = "hp" | "shield" | "armor" | "buff" | "debuff";

type Floater = {
  id: string;
  unitId: string;
  x: number; // viewport px
  y: number; // viewport px
  text: string;
  tone: Tone;
};

function getAnchorRect(unitId: string): DOMRect | null {
  const el = document.querySelector<HTMLElement>(`[data-unit-anchor="${unitId}"]`);
  return el ? el.getBoundingClientRect() : null;
}

function addBarFlash(unitId: string, tone: Tone) {
  const root = document.querySelector<HTMLElement>(`[data-unit-anchor="${unitId}"]`);
  if (!root) return;
  const hp = root.querySelector<HTMLElement>(".bar--hp");
  const guard = root.querySelector<HTMLElement>(".bar--guard");
  const cls =
    tone === "hp" ? "bar-flash--hp" :
    tone === "shield" ? "bar-flash--shield" :
    "bar-flash--armor";

  const el = tone === "hp" ? hp : guard;
  if (!el) return;

  el.classList.add(cls);
  window.setTimeout(() => el.classList.remove(cls), 420);
}

function formatDelta(n: number, label?: string) {
  if (n === 0) return null;
  const abs = Math.abs(n);
  if (label) {
    return n > 0 ? `+${abs} ${label}` : `-${abs} ${label}`;
  }
  return n > 0 ? `+${abs}` : `-${abs}`;
}

export function FloatersOverlay({ combat }: { combat: CombatState }) {
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const seenCursor = useRef<number>(combat.playbackCursor ?? 0);

  useEffect(() => {
    const cursor = combat.playbackCursor ?? 0;
    const script = combat.pendingScript ?? [];

    // We react when playbackCursor advances (i.e., after APPLY_EVENT)
    if (cursor <= seenCursor.current) return;
    const ev: ResolutionEvent | undefined = script[cursor - 1];
    seenCursor.current = cursor;
    if (!ev) return;

    if (ev.kind === "perTarget") {
      const rect = getAnchorRect(ev.targetId);
      if (!rect) return;

      const cx = rect.left + rect.width / 2;
      const top = rect.top - 6; // start slightly above card

      const newFloaters: Floater[] = [];
      // Order: HP, Shield, Armor (only non-zero)
      if (ev.deltaHp !== 0) {
        newFloaters.push({
          id: `f-${cursor}-hp-${ev.targetId}`,
          unitId: ev.targetId,
          x: cx,
          y: top,
          text: formatDelta(ev.deltaHp)!, // raw ±N
          tone: "hp",
        });
        addBarFlash(ev.targetId, "hp");
      }
      if (ev.deltaShield !== 0) {
        newFloaters.push({
          id: `f-${cursor}-sh-${ev.targetId}`,
          unitId: ev.targetId,
          x: cx,
          y: top,
          text: formatDelta(ev.deltaShield, "Shield")!,
          tone: "shield",
        });
        addBarFlash(ev.targetId, "shield");
      }
      if (ev.deltaArmor !== 0) {
        newFloaters.push({
          id: `f-${cursor}-ar-${ev.targetId}`,
          unitId: ev.targetId,
          x: cx,
          y: top,
          text: formatDelta(ev.deltaArmor, "Armor")!,
          tone: "armor",
        });
        addBarFlash(ev.targetId, "armor");
      }

      if (newFloaters.length > 0) {
        setFloaters((prev) => [...prev, ...newFloaters]);
        // Auto-remove after animation
        window.setTimeout(() => {
          setFloaters((prev) => prev.filter((f) => !newFloaters.some((nf) => nf.id === f.id)));
        }, 1100);
      }
    }
  }, [combat.playbackCursor, combat.pendingScript]);

  return (
    <div className="floater-layer" aria-hidden="true">
      {floaters.map((f) => (
        <div
          key={f.id}
          className={[
            "floater",
            f.tone === "hp" ? "floater--hp" : "",
            f.tone === "shield" ? "floater--shield" : "",
            f.tone === "armor" ? "floater--armor" : "",
          ].join(" ")}
          style={{ left: `${f.x}px`, top: `${f.y}px` }}
        >
          {f.text}
        </div>
      ))}
    </div>
  );
}
