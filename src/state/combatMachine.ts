// =======================================
// File: src/state/combatMachine.ts
// =======================================

import type { CombatState, CombatDebugFlags, ResolutionEvent } from "../domain/combatTypes";
import {
  createInitialCombatState,
  startRound,
  planAction as domainPlanAction,
  unplanActionAtIndex as domainUnplanActionAtIndex,
  clearPlannedActions as domainClearPlannedActions,
  commitPlanToScript as domainCommitPlanToScript,
  applyResolutionEvent as domainApplyEvent,
  finalizePlaybackAndStartNextRound as domainFinalizePlayback,
} from "../domain/resolutionEngine";

/**
 * Wrapper state for the combat reducer.
 */
export interface CombatMachineState {
  combat: CombatState;
}

/**
 * Events the state machine can handle.
 */
export type CombatEvent =
  | { type: "INIT"; seedOverride?: number | null }
  | { type: "ROUND_START"; seedOverride?: number }
  | { type: "PLAN_ACTION"; actionId: string; targetId?: string }
  | { type: "UNPLAN_ACTION"; index: number }
  | { type: "CLEAR_PLAN" }
  | { type: "COMMIT_PLAN" }
  | { type: "APPLY_EVENT"; event: ResolutionEvent }
  | { type: "END_PLAYBACK" }
  | { type: "SET_DEBUG_FLAGS"; patch: Partial<CombatDebugFlags> };

/**
 * Create the initial machine state.
 */
export function createInitialMachineState(
  seedOverride: number | null = null
): CombatMachineState {
  const combat = createInitialCombatState(seedOverride);
  return { combat };
}

/**
 * Core reducer function for the combat machine.
 */
export function combatReducer(
  state: CombatMachineState,
  event: CombatEvent
): CombatMachineState {
  switch (event.type) {
    case "INIT": {
      const combat = createInitialCombatState(
        event.seedOverride === undefined ? null : event.seedOverride
      );
      return { combat };
    }

    case "ROUND_START": {
      const combat = startRound(state.combat, event.seedOverride);
      return { combat };
    }

    case "PLAN_ACTION": {
      const result = domainPlanAction(
        state.combat,
        event.actionId,
        event.targetId
      );
      return { combat: result.state };
    }

    case "UNPLAN_ACTION": {
      const result = domainUnplanActionAtIndex(state.combat, event.index);
      return { combat: result.state };
    }

    case "CLEAR_PLAN": {
      const combat = domainClearPlannedActions(state.combat);
      return { combat };
    }

    case "COMMIT_PLAN": {
      const result = domainCommitPlanToScript(state.combat);
      return { combat: result.state };
    }

    case "APPLY_EVENT": {
      const next = domainApplyEvent(state.combat, event.event);
      return {
        combat: {
          ...next,
          playbackCursor: (state.combat.playbackCursor ?? 0) + 1,
        },
      };
    }

    case "END_PLAYBACK": {
      const finalized = domainFinalizePlayback(state.combat);
      return { combat: finalized };
    }

    case "SET_DEBUG_FLAGS": {
      const combat: CombatState = {
        ...state.combat,
        debug: {
          ...state.combat.debug,
          ...event.patch,
        },
      };
      return { combat };
    }

    default:
      return state;
  }
}
