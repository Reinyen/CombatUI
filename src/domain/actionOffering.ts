// =======================================
// File: src/domain/actionOffering.ts
// =======================================

import type { ActionDefinition, RngState } from "./combatTypes";
import { getAllPartyActions } from "./actionData";
import { rngShuffle } from "./rng";

export interface ActionOfferingContext {
  rng: RngState;
  /**
   * Map from actionId -> cooldownRemaining (turns).
   * If undefined or <= 0, the action is considered off cooldown.
   */
  cooldownRemainingByActionId?: Record<string, number | undefined>;
  /**
   * Debug toggle:
   * - false: cooldowned actions are eligible and may appear disabled.
   * - true: cooldowned actions are excluded from the offering pool.
   */
  excludeOnCooldown: boolean;
}

export interface ActionOfferingResult {
  offeredActionIds: string[];
  rng: RngState;
}

/**
 * Build the 4-card offering for the round.
 */
export function buildActionOffering(
  ctx: ActionOfferingContext
): ActionOfferingResult {
  const allActions: ActionDefinition[] = getAllPartyActions();
  const cdMap = ctx.cooldownRemainingByActionId ?? {};

  let eligible = allActions;

  if (ctx.excludeOnCooldown) {
    eligible = allActions.filter((a) => {
      const cd = cdMap[a.id] ?? 0;
      return cd <= 0;
    });

    // Safety: if we somehow have < 4 eligible, fall back to full pool.
    if (eligible.length < 4) {
      eligible = allActions;
    }
  }

  if (eligible.length < 4) {
    throw new Error(
      `Action offering: need at least 4 eligible actions, got ${eligible.length}`
    );
  }

  const ids = eligible.map((a) => a.id);
  const { state: rngAfterShuffle, result: shuffledIds } = rngShuffle(
    ctx.rng,
    ids
  );

  const offeredActionIds = shuffledIds.slice(0, 4);

  return {
    offeredActionIds,
    rng: rngAfterShuffle,
  };
}
