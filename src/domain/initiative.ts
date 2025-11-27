// =======================================
// File: src/domain/initiative.ts
// =======================================

import type { AnyUnit, RngState, StatusEffect } from "./combatTypes";
import { rngShuffle } from "./rng";

export interface InitiativeResult {
  order: string[]; // unit ids
  rng: RngState;
}

function spdBonusFromBuffs(buffs: StatusEffect[]): number {
  // Prototype: only Foresight Step modifies SPD (+magnitude)
  let bonus = 0;
  for (const s of buffs) {
    if (s.name === "Foresight Step" && typeof s.magnitude === "number") {
      bonus += s.magnitude;
    }
  }
  return bonus;
}

function effectiveSpd(u: AnyUnit): number {
  return u.spd + spdBonusFromBuffs(u.buffs);
}

/**
 * Build initiative order:
 * - alive units only (hp > 0)
 * - sort by effective SPD desc
 * - party before enemy on ties
 * - within same-side effective-SPD tie groups, shuffle by RNG
 */
export function buildInitiativeOrder(
  units: AnyUnit[],
  rng: RngState
): InitiativeResult {
  const living = units.filter((u) => u.hp > 0);

  // Base sort: effSPD desc, then side (party first), then index asc
  const sorted = living.slice().sort((a, b) => {
    const aSpd = effectiveSpd(a);
    const bSpd = effectiveSpd(b);
    if (bSpd !== aSpd) return bSpd - aSpd;

    if (a.side !== b.side) {
      return a.side === "party" ? -1 : 1;
    }

    return a.index - b.index;
  });

  let rngState = rng;
  const finalOrder: AnyUnit[] = [];

  // Identify same-side effective-SPD tie groups scanning left→right; shuffle each group.
  let i = 0;
  while (i < sorted.length) {
    const a0 = sorted[i];
    const eff0 = effectiveSpd(a0);
    const side0 = a0.side;

    const group: AnyUnit[] = [a0];
    let j = i + 1;

    while (
      j < sorted.length &&
      effectiveSpd(sorted[j]) === eff0 &&
      sorted[j].side === side0
    ) {
      group.push(sorted[j]);
      j++;
    }

    if (group.length > 1) {
      const { state, result } = rngShuffle(rngState, group);
      rngState = state;
      finalOrder.push(...result);
    } else {
      finalOrder.push(group[0]);
    }

    i = j;
  }

  return {
    order: finalOrder.map((u) => u.id),
    rng: rngState,
  };
}
