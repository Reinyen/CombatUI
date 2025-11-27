// =======================================
// File: src/domain/enemyAI.ts
// =======================================

import type { EnemyUnit, PartyUnit, EnemyIntent, RngState } from "./combatTypes";
import { getAllEnemyActions } from "./actionData";
import { rngChoice } from "./rng";

export interface EnemyAiResult {
  enemyIntents: Record<string, EnemyIntent>;
  rng: RngState;
}

/**
 * Preselect enemy actions and targets at Round Start.
 * - Action choice: uniform among enemy actions.
 * - Target choice (for single-party style actions):
 *   lowest HP% -> higher SPD -> party reading order (index).
 */
export function generateEnemyIntents(
  enemies: EnemyUnit[],
  party: PartyUnit[],
  rng: RngState
): EnemyAiResult {
  const intents: Record<string, EnemyIntent> = {};
  const actions = getAllEnemyActions();

  let rngState = rng;

  // Precompute living party at start-of-round.
  const livingParty = party.filter((u) => u.hp > 0);

  for (const enemy of enemies) {
    if (enemy.hp <= 0) {
      continue;
    }

    const { state: s1, value: action } = rngChoice(rngState, actions);
    rngState = s1;

    let targetUnitId: string | undefined;

    // Our enemy actions are all "party" targeting in data,
    // but rules treat Strike/Bite as single-target.
    const isSingleTargetLike =
      action.id === "enemyStrike" || action.id === "enemyBite";

    if (isSingleTargetLike && livingParty.length > 0) {
      const sortedByPriority = livingParty
        .slice()
        .sort((a, b) => {
          const hpPctA = a.hp / a.maxHp;
          const hpPctB = b.hp / b.maxHp;
          if (hpPctA !== hpPctB) return hpPctA - hpPctB; // lowest first

          if (b.spd !== a.spd) return b.spd - a.spd; // higher SPD first

          return a.index - b.index; // reading order
        });

      targetUnitId = sortedByPriority[0].id;
    }

    intents[enemy.id] = {
      actionId: action.id,
      targetUnitId,
    };
  }

  return {
    enemyIntents: intents,
    rng: rngState,
  };
}

/**
 * Execution-time fallback:
 * If stored target is invalid, retarget to first living party unit by reading order.
 * Returns new target id or undefined if no valid targets remain.
 */
export function pickFallbackPartyTarget(
  party: PartyUnit[]
): string | undefined {
  const living = party
    .filter((u) => u.hp > 0)
    .sort((a, b) => a.index - b.index); // reading order

  return living[0]?.id;
}
