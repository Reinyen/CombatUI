// =======================================
// File: src/state/combatActions.ts
// Event application helpers used by UI animation layer
// - CombatDispatch
// - applyEvent(): mutates state for ResolutionEvents (incl. statusApplied)
// - endPlayback(): finalize playback
// =======================================

import type { CombatState, ResolutionEvent, Unit } from "../domain/combatTypes";

/** setState(updater) signature used throughout UI layer. */
export type CombatDispatch = (updater: (prev: CombatState) => CombatState) => void;

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function applyDeltasToUnit(u: Unit, deltaHp = 0, deltaShield = 0, deltaArmor = 0): Unit {
  const next: Unit = { ...u };
  if (deltaShield) next.shield = clamp(next.shield + deltaShield, 0, Number.MAX_SAFE_INTEGER);
  if (deltaArmor) next.armor = clamp(next.armor + deltaArmor, 0, Number.MAX_SAFE_INTEGER);
  if (deltaHp) next.hp = clamp(next.hp + deltaHp, 0, next.maxHp);
  return next;
}

function refreshOrPushStatus(list: any[], name: string, turns: number, side: "buff" | "debuff") {
  const idx = list.findIndex((s: any) => String(s.name).toLowerCase() === name.toLowerCase());
  if (idx >= 0) {
    const copy = { ...list[idx] };
    copy.turnsRemaining = turns; // refresh duration per lock
    list[idx] = copy;
  } else {
    list.push({ name, turnsRemaining: turns, type: side, description: "" });
  }
}

export function applyEvent(dispatch: CombatDispatch, ev: ResolutionEvent) {
  switch (ev.kind) {
    case "advanceInitiative": {
      dispatch((prev) => {
        const state: CombatState = { ...prev };
        state.timeline = prev.timeline.map((t) => ({ ...t, isCurrent: t.unitId === ev.unitId }));
        return state;
      });
      break;
    }

    case "actionHeader": {
      dispatch((prev) => {
        const state: CombatState = { ...prev };
        state.timeline = prev.timeline.map((t) => ({ ...t, isCurrent: t.unitId === ev.actorId }));
        return state;
      });
      break;
    }

    case "perTarget": {
      dispatch((prev) => {
        const state: CombatState = { ...prev };
        const target = state.units[ev.targetId];
        if (!target) return state;

        const nextU = applyDeltasToUnit(target, ev.deltaHp ?? 0, ev.deltaShield ?? 0, ev.deltaArmor ?? 0);
        const defeatedNow = nextU.hp <= 0 && target.hp > 0;

        state.units = { ...state.units, [nextU.id]: nextU };

        if (defeatedNow) {
          state.timeline = state.timeline.map((t) =>
            t.unitId === nextU.id ? { ...t, isDead: true } : t
          );
        }
        return state;
      });
      break;
    }

    case "statusApplied": {
      dispatch((prev) => {
        const state: CombatState = { ...prev };
        const u = state.units[ev.unitId];
        if (!u) return state;
        const listKey = ev.side === "buff" ? "buffs" : "debuffs";
        const list = Array.isArray(u[listKey]) ? [...u[listKey]] : [];
        refreshOrPushStatus(list, ev.statusName, ev.turnsRemaining, ev.side);
        const nu: Unit = { ...u, [listKey]: list } as Unit;
        state.units = { ...state.units, [nu.id]: nu };
        return state;
      });
      break;
    }

    case "defeat": {
      dispatch((prev) => {
        const state: CombatState = { ...prev };
        const u = state.units[ev.unitId];
        if (!u) return state;
        const nu: Unit = { ...u, hp: 0, buffs: [], debuffs: [] };
        state.units = { ...state.units, [nu.id]: nu };
        state.timeline = state.timeline.map((t) =>
          t.unitId === nu.id ? { ...t, isDead: true } : t
        );
        return state;
      });
      break;
    }

    case "fizzle": {
      // no state mutation; log handled elsewhere if needed
      break;
    }
  }
}

export function endPlayback(dispatch: CombatDispatch) {
  dispatch((prev) => ({ ...prev, pendingScript: null, playbackCursor: null }));
}
