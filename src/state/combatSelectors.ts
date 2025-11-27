// =======================================
// File: src/state/combatSelectors.ts
// =======================================

import type {
  AnyUnit,
  PartyUnit,
  EnemyUnit,
  CombatState,
  ActionDefinition,
  ActionInstance,
  CombatLogEntry,
} from "../domain/combatTypes";
import type { CombatMachineState } from "./combatMachine";
import { getActionById } from "../domain/actionData";

export interface TimelineEntry {
  unitId: string;
  name: string;
  side: "party" | "enemy";
  isDead: boolean;
  isCurrent: boolean;
  spd: number;
  index: number;
}

export interface OfferedActionView {
  id: string;
  definition: ActionDefinition;
  isAffordable: boolean;
  disabledReason?: "insufficientSp";
}

export interface PlannedActionView {
  instance: ActionInstance;
  action: ActionDefinition | null;
  ownerName: string;
  targetName?: string;
}

export function selectCombat(state: CombatMachineState): CombatState {
  return state.combat;
}

export function selectRoundNumber(state: CombatMachineState): number {
  return state.combat.roundNumber;
}

export function selectPhase(state: CombatMachineState): CombatState["phase"] {
  return state.combat.phase;
}

export function selectSharedSp(state: CombatMachineState): number {
  return state.combat.sharedSp;
}

export function selectStageBanner(state: CombatMachineState): string | null {
  return state.combat.stageBanner ?? null;
}

export function selectPartyUnits(state: CombatMachineState): PartyUnit[] {
  const combat = state.combat;
  const list: PartyUnit[] = [];
  for (const id of combat.partyUnitIds) {
    const u = combat.units[id];
    if (u.side === "party") list.push(u as PartyUnit);
  }
  return list;
}

export function selectEnemyUnits(state: CombatMachineState): EnemyUnit[] {
  const combat = state.combat;
  const list: EnemyUnit[] = [];
  for (const id of combat.enemyUnitIds) {
    const u = combat.units[id];
    if (u.side === "enemy") list.push(u as EnemyUnit);
  }
  return list;
}

export function selectTimeline(state: CombatMachineState): TimelineEntry[] {
  const combat = state.combat;
  const entries: TimelineEntry[] = [];
  const currentIndex = combat.currentInitiativeIndex;

  for (let i = 0; i < combat.initiativeOrder.length; i++) {
    const unitId = combat.initiativeOrder[i];
    const unit = combat.units[unitId];

    entries.push({
      unitId,
      name: unit.name,
      side: unit.side,
      isDead: unit.hp <= 0,
      isCurrent: i === currentIndex,
      spd: unit.spd,
      index: unit.index,
    });
  }

  return entries;
}

export function selectOfferedActions(
  state: CombatMachineState
): OfferedActionView[] {
  const combat = state.combat;
  const sp = combat.sharedSp;
  const views: OfferedActionView[] = [];

  for (const id of combat.offeredActionIds) {
    const def = getActionById(id);
    if (!def) continue;

    const cost = def.costSP ?? 0;
    const isAffordable = cost <= sp;

    views.push({
      id,
      definition: def,
      isAffordable,
      disabledReason: !isAffordable ? "insufficientSp" : undefined,
    });
  }

  return views;
}

export function selectPlannedActions(
  state: CombatMachineState
): PlannedActionView[] {
  const combat = state.combat;
  const views: PlannedActionView[] = [];

  for (const instance of combat.plannedActions) {
    const def = getActionById(instance.actionId) ?? null;
    const owner = def && def.ownerId ? combat.units[def.ownerId] : undefined;
    const ownerName = owner ? owner.name : "Unknown";

    let targetName: string | undefined;
    if (instance.selectedTargetId) {
      const target = combat.units[instance.selectedTargetId];
      targetName = target ? target.name : "Unknown";
    }

    views.push({
      instance,
      action: def,
      ownerName,
      targetName,
    });
  }

  return views;
}

export function selectCombatLog(
  state: CombatMachineState
): CombatLogEntry[] {
  return state.combat.combatLog;
}
