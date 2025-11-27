// =======================================
// File: src/ui/anim/useStatusFx.ts
// React hook: diffs unit buffs/debuffs and drives Status FX Engine
// Robust name→key matching (slug + synonyms)
// =======================================

import { useEffect, useRef } from "react";
import type { CombatState } from "../../domain/combatTypes";
import { STATUS_REGISTRY } from "../../design/catalog/statusRegistry";
import type { StatusKey } from "../../design/catalog/statusRegistry";
import {
  mountStatusAura,
  updateStatusTurns,
  unmountStatusAura,
  unmountAllForUnit,
  pulseEor,
} from "./statusFx";

type StatusSnapshot = Record<string, { key: StatusKey; turns: number }[]>; // unitId -> list

// Slug a string: keep letters only, lowercase
function slug(s: string): string {
  return (s || "").toLowerCase().replace(/[^a-z]+/g, "");
}

// Known slugs → keys
const SLUG_TO_KEY: Record<string, StatusKey> = {
  foresightstep: "foresightStep",
  ironpulse: "ironPulse",
  defiantstand: "defiantStand",
  rageforetold: "rageForetold",
  bolster: "bolster",
  wardingroar: "wardingRoar",
  curse: "curse",
};

// Flexible resolver: tries exact slug, then substring matches
function resolveStatusKey(rawName: string): StatusKey | null {
  const s = slug(rawName);
  if (SLUG_TO_KEY[s]) return SLUG_TO_KEY[s];

  // Substring fallbacks (covers e.g., "Rage Foretold (Party)")
  const order: Array<[RegExp, StatusKey]> = [
    [/foresight/, "foresightStep"],
    [/iron.*pulse/, "ironPulse"],
    [/defiant.*stand/, "defiantStand"],
    [/rage.*foretold/, "rageForetold"],
    [/warding.*roar/, "wardingRoar"],
    [/bolster/, "bolster"],
    [/curse/, "curse"],
  ];
  for (const [re, key] of order) if (re.test(s)) return key;
  return null;
}

export function useStatusFx(combat: CombatState) {
  const prevRef = useRef<StatusSnapshot>({});

  useEffect(() => {
    const snap: StatusSnapshot = {};
    const unitIds = Object.keys(combat.units);

    for (const id of unitIds) {
      const u = combat.units[id];

      // Cleanup if dead
      if (u.hp <= 0) {
        unmountAllForUnit(id);
        continue;
      }

      const list: { key: StatusKey; turns: number }[] = [];
      const src = [...(u.buffs ?? []), ...(u.debuffs ?? [])];

      for (const s of src) {
        const key = resolveStatusKey(String(s.name || ""));
        if (!key) continue;
        if (!STATUS_REGISTRY[key]) continue;
        const turns = Math.max(0, (s as any).turnsRemaining ?? (s as any).turns ?? 0);
        list.push({ key, turns });
      }

      snap[id] = list;
    }

    const prev = prevRef.current;

    // Mount/Update
    for (const id of Object.keys(snap)) {
      const currList = snap[id];
      const prevList = prev[id] ?? [];
      const prevMap = new Map(prevList.map((x) => [x.key, x.turns]));
      const currMap = new Map(currList.map((x) => [x.key, x.turns]));

      for (const { key, turns } of currList) {
        if (!prevMap.has(key)) {
          mountStatusAura(id, key, turns);
        } else {
          const before = prevMap.get(key)!;
          if (before !== turns) {
            updateStatusTurns(id, key, turns);
            if (turns < before) pulseEor(id, key); // EoR tick cue
          }
        }
      }

      // Unmount removed
      for (const { key } of prevList) {
        if (!currMap.has(key)) unmountStatusAura(id, key);
      }
    }

    // Units removed
    for (const id of Object.keys(prev)) {
      if (!snap[id]) unmountAllForUnit(id);
    }

    prevRef.current = snap;
  }, [combat.units]);
}
