// =======================================
// File: src/ui/hooks/useCombatController.ts
// =======================================

import { useReducer, useEffect } from "react";
import {
  combatReducer,
  createInitialMachineState,
} from "../../state/combatMachine";
import {
  startRoundEvent,
  planActionEvent,
  unplanActionEvent,
  clearPlanEvent,
  commitPlanEvent,
} from "../../state/combatActions";
import {
  selectCombat,
  selectRoundNumber,
  selectPhase,
  selectSharedSp,
  selectTimeline,
  selectPartyUnits,
  selectEnemyUnits,
  selectOfferedActions,
  selectPlannedActions,
  selectCombatLog,
  selectStageBanner,
} from "../../state/combatSelectors";

export function useCombatController() {
  const [machineState, dispatch] = useReducer(
    combatReducer,
    undefined,
    () => createInitialMachineState(null)
  );

  // Start the first round on mount
  useEffect(() => {
    startRoundEvent(dispatch);
  }, []);

  const combat = selectCombat(machineState);
  const roundNumber = selectRoundNumber(machineState);
  const phase = selectPhase(machineState);
  const sharedSp = selectSharedSp(machineState);
  const timeline = selectTimeline(machineState);
  const partyUnits = selectPartyUnits(machineState);
  const enemyUnits = selectEnemyUnits(machineState);
  const offeredActions = selectOfferedActions(machineState);
  const plannedActions = selectPlannedActions(machineState);
  const combatLog = selectCombatLog(machineState);
  const stageBanner = selectStageBanner(machineState);

  const canCommit = phase === "planning" && plannedActions.length > 0;

  const actions = {
    startRound: (seedOverride?: number) => startRoundEvent(dispatch, seedOverride),
    planAction: (actionId: string, targetId?: string) => planActionEvent(dispatch, actionId, targetId),
    unplanAction: (index: number) => unplanActionEvent(dispatch, index),
    clearPlan: () => clearPlanEvent(dispatch),
    commitPlan: () => commitPlanEvent(dispatch),
    // Expose dispatch so the sequencer can send APPLY_EVENT / END_PLAYBACK
    dispatch,
  } as const;

  return {
    combat,
    roundNumber,
    phase,
    sharedSp,
    timeline,
    partyUnits,
    enemyUnits,
    offeredActions,
    plannedActions,
    combatLog,
    stageBanner,
    canCommit,
    actions,
  };
}
