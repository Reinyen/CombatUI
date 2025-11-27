// =======================================
// File: src/domain/resolutionEngine.ts
// =======================================

import type {
  AnyUnit,
  CombatState,
  CombatDebugFlags,
  PartyUnit,
  EnemyUnit,
  ActionDefinition,
  ActionInstance,
  ResolutionEvent,
} from "./combatTypes";
import { INITIAL_ROUND, SP_MAX, SHIELD_CAP, ARMOR_CAP } from "./constants";
import { createInitialUnits } from "./unitData";
import { initRng } from "./rng";
import { buildInitiativeOrder } from "./initiative";
import { buildActionOffering } from "./actionOffering";
import { generateEnemyIntents, pickFallbackPartyTarget } from "./enemyAI";
import {
  makeRoundStartLog,
  makePlanLog,
  makeUnplanLog,
  makeRoundEndLog,
  makeActionHeaderLog,
  makeActionResultLog,
  makeFizzleLog,
  makeDefeatLog,
  makeSpChangeLog,
} from "./logMessages";
import { getActionById } from "./actionData";
import {
  applyDamage,
  applyHealingAndGuard,
  computeSpRegen,
  isUnitDefeated,
} from "./combatMath";
import {
  applyOverTimeTicks,
  tickStatusDurations,
  clearAllStatuses,
  applyStatusToUnitByTemplateId,
} from "./statusEngine";

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function clampSp(value: number): number {
  return clamp(value, 0, SP_MAX);
}

/**
 * Create default debug flags for a new combat.
 */
function createDefaultDebugFlags(
  overriddenSeed: number | null = null
): CombatDebugFlags {
  return {
    showEnemyIntent: false,
    excludeCooldownedFromOffering: false,
    forceFastForward: false,
    forceReduceMotion: false,
    overriddenSeed,
  };
}

/**
 * Create an initial CombatState for a new encounter.
 * Starting SP is set to SP_MAX so the prototype is immediately testable.
 */
export function createInitialCombatState(
  seedOverride: number | null = null
): CombatState {
  const { units, partyUnitIds, enemyUnitIds } = createInitialUnits();

  const debug = createDefaultDebugFlags(seedOverride);

  const state: CombatState = {
    phase: "roundStart",
    roundNumber: INITIAL_ROUND,

    units,
    partyUnitIds,
    enemyUnitIds,

    sharedSp: SP_MAX,

    offeredActionIds: [],
    plannedActions: [],

    initiativeOrder: [],
    currentInitiativeIndex: 0,

    enemyIntents: {},

    combatLog: [],

    rng: null,

    debug,

    pendingScript: [],
    playbackCursor: 0,
    stageBanner: null,
  };

  return state;
}

/**
 * Choose a round seed, honoring debug override if present.
 */
function chooseRoundSeed(state: CombatState, explicitSeed?: number): number {
  if (state.debug.overriddenSeed !== null) return state.debug.overriddenSeed;
  if (typeof explicitSeed === "number") return explicitSeed;
  const now = Date.now() >>> 0; // non-deterministic seed choice; actual draws use PRNG
  return now;
}

function collectAllUnits(state: CombatState): AnyUnit[] {
  const units: AnyUnit[] = [];
  for (const id of state.partyUnitIds) units.push(state.units[id]);
  for (const id of state.enemyUnitIds) units.push(state.units[id]);
  return units;
}

function collectPartyUnits(state: CombatState): PartyUnit[] {
  const out: PartyUnit[] = [];
  for (const id of state.partyUnitIds) {
    const u = state.units[id];
    if (u.side === "party") out.push(u as PartyUnit);
  }
  return out;
}

function collectEnemyUnits(state: CombatState): EnemyUnit[] {
  const out: EnemyUnit[] = [];
  for (const id of state.enemyUnitIds) {
    const u = state.units[id];
    if (u.side === "enemy") out.push(u as EnemyUnit);
  }
  return out;
}

/**
 * Perform Round Start setup.
 */
export function startRound(state: CombatState, explicitSeed?: number): CombatState {
  if (state.phase !== "roundStart") return state;

  const round = state.roundNumber;
  const roundSeed = chooseRoundSeed(state, explicitSeed);

  let rng = initRng(roundSeed);

  // Initiative (uses effective SPD via initiative.ts)
  const initResult = buildInitiativeOrder(collectAllUnits(state), rng);
  rng = initResult.rng;

  // Enemy intents
  const enemyResult = generateEnemyIntents(
    collectEnemyUnits(state),
    collectPartyUnits(state),
    rng
  );
  rng = enemyResult.rng;

  // 4-card offering
  const offeringResult = buildActionOffering({
    rng,
    cooldownRemainingByActionId: {},
    excludeOnCooldown: state.debug.excludeCooldownedFromOffering,
  });
  rng = offeringResult.rng;

  const roundStartEntry = makeRoundStartLog(
    `round-${round}-start`,
    round,
    roundSeed
  );

  return {
    ...state,
    rng,
    initiativeOrder: initResult.order,
    currentInitiativeIndex: 0,
    enemyIntents: enemyResult.enemyIntents,
    offeredActionIds: offeringResult.offeredActionIds,
    plannedActions: [],
    combatLog: [...state.combatLog, roundStartEntry],
    phase: "planning",
    pendingScript: [],
    playbackCursor: 0,
    stageBanner: null,
  };
}

// -----------------------------------------------------------------------------
// Planning API (Plan / Unplan / Clear / Commit-to-script)
// -----------------------------------------------------------------------------

export type PlanErrorReason =
  | "invalidPhase"
  | "actionNotOffered"
  | "actionNotFound"
  | "enemyAction"
  | "insufficientSp"
  | "targetRequired"
  | "invalidTarget";

export interface PlanActionResult {
  state: CombatState;
  success: boolean;
  reason?: PlanErrorReason;
}

export interface UnplanActionResult {
  state: CombatState;
  success: boolean;
}

function requireActionDefinition(actionId: string): ActionDefinition | null {
  const def = getActionById(actionId);
  return def ?? null;
}

export function planAction(
  state: CombatState,
  actionId: string,
  selectedTargetId?: string
): PlanActionResult {
  if (state.phase !== "planning")
    return { state, success: false, reason: "invalidPhase" };
  if (!state.offeredActionIds.includes(actionId))
    return { state, success: false, reason: "actionNotOffered" };

  const def = requireActionDefinition(actionId);
  if (!def) return { state, success: false, reason: "actionNotFound" };
  if (def.ownerId == null) return { state, success: false, reason: "enemyAction" };

  const cost = def.costSP ?? 0;
  if (cost > state.sharedSp)
    return { state, success: false, reason: "insufficientSp" };

  if (def.targetMode === "single-enemy") {
    if (!selectedTargetId)
      return { state, success: false, reason: "targetRequired" };
    const t = state.units[selectedTargetId];
    const valid = !!t && t.side === "enemy" && t.hp > 0;
    if (!valid) return { state, success: false, reason: "invalidTarget" };
  }

  const instance: ActionInstance = {
    actionId: def.id,
    ownerId: def.ownerId,
    selectedIndex: state.plannedActions.length,
    selectedTargetId,
  };

  const newSp = clampSp(state.sharedSp - cost);
  const planLog = makePlanLog(
    `round-${state.roundNumber}-plan-${instance.selectedIndex}-${def.id}`,
    state.roundNumber,
    def.name,
    cost
  );

  return {
    state: {
      ...state,
      sharedSp: newSp,
      plannedActions: [...state.plannedActions, instance],
      combatLog: [...state.combatLog, planLog],
    },
    success: true,
  };
}

export function unplanActionAtIndex(
  state: CombatState,
  index: number
): UnplanActionResult {
  if (state.phase !== "planning") return { state, success: false };
  if (index < 0 || index >= state.plannedActions.length)
    return { state, success: false };

  const inst = state.plannedActions[index];
  const def = requireActionDefinition(inst.actionId);
  const cost = def?.costSP ?? 0;

  const reindexed = state.plannedActions
    .filter((_, i) => i !== index)
    .map((p, i2) => ({ ...p, selectedIndex: i2 }));

  const unplanLog = makeUnplanLog(
    `round-${state.roundNumber}-unplan-${index}-${inst.actionId}`,
    state.roundNumber,
    def?.name ?? inst.actionId,
    cost
  );

  return {
    state: {
      ...state,
      sharedSp: clampSp(state.sharedSp + cost),
      plannedActions: reindexed,
      combatLog: [...state.combatLog, unplanLog],
    },
    success: true,
  };
}

export function clearPlannedActions(state: CombatState): CombatState {
  if (state.phase !== "planning") return state;

  let sp = state.sharedSp;
  for (const inst of state.plannedActions) {
    const def = requireActionDefinition(inst.actionId);
    if (def) sp = clampSp(sp + (def.costSP ?? 0));
  }

  return {
    ...state,
    sharedSp: sp,
    plannedActions: [],
  };
}

export interface CommitPlanScriptResult {
  state: CombatState;
  success: boolean;
  script: ResolutionEvent[];
}

/**
 * Step 9: commit to a transcript (do NOT resolve immediately).
 */
export function commitPlanToScript(state: CombatState): CommitPlanScriptResult {
  if (state.phase !== "planning") return { state, success: false, script: [] };
  if (state.plannedActions.length === 0)
    return { state, success: false, script: [] };

  const { script } = buildResolutionScript(state);

  const next: CombatState = {
    ...state,
    phase: "resolving",
    pendingScript: script,
    playbackCursor: 0,
    stageBanner: null,
  };

  return { state: next, success: true, script };
}

// -----------------------------------------------------------------------------
// Script building (simulate locally, emit events)
// -----------------------------------------------------------------------------

function livingParty(units: Record<string, AnyUnit>, ids: string[]): PartyUnit[] {
  const out: PartyUnit[] = [];
  for (const id of ids) {
    const u = units[id];
    if (u && u.side === "party" && u.hp > 0) out.push(u as PartyUnit);
  }
  return out;
}

function livingEnemies(units: Record<string, AnyUnit>, ids: string[]): EnemyUnit[] {
  const out: EnemyUnit[] = [];
  for (const id of ids) {
    const u = units[id];
    if (u && u.side === "enemy" && u.hp > 0) out.push(u as EnemyUnit);
  }
  return out;
}

function simulateDefeatCleanup(
  st: CombatState,
  units: Record<string, AnyUnit>,
  defeatedId: string
): { st: CombatState; units: Record<string, AnyUnit> } {
  const u = units[defeatedId];
  if (!u) return { st, units };
  const cleared = clearAllStatuses(u);
  units[defeatedId] = cleared;

  // Purge their remaining planned actions for the round
  const remaining = st.plannedActions.filter((a) => a.ownerId !== defeatedId);
  return { st: { ...st, plannedActions: remaining }, units };
}

function applyPartyBuffForScript(
  st: CombatState,
  units: Record<string, AnyUnit>,
  actorId: string,
  def: ActionDefinition,
  targets: string[],
  outEvents: ResolutionEvent[]
): { st: CombatState; units: Record<string, AnyUnit> } {
  let nextUnits = units;

  for (const tid of targets) {
    const before = nextUnits[tid];
    if (!before) continue;

    let templateId: string | null = null;
    let armorGain = 0;
    let shieldGain = 0;
    let hpHeal = 0;

    switch (def.id) {
      case "fs":
        templateId = "foresightStep";
        break;
      case "km2":
        templateId = "ironPulse";
        armorGain = 4;
        break;
      case "g2":
        templateId = "defiantStand";
        armorGain = 8;
        break;
      case "rf":
      case "km3":
      case "g3":
        templateId = def.id === "rf" ? "rageForetold" : def.id === "km3" ? "bolster" : "wardingRoar";
        armorGain = 2;
        break;
    }

    // Instant gains first
    if (hpHeal > 0 || shieldGain > 0 || armorGain > 0) {
      const res = applyHealingAndGuard(before, hpHeal, shieldGain, armorGain);
      nextUnits = { ...nextUnits, [tid]: res.unit };
      outEvents.push({
        kind: "perTarget",
        targetId: tid,
        deltaShield: res.deltaShield,
        deltaArmor: res.deltaArmor,
        deltaHp: res.deltaHp,
      });
    } else {
      // No immediate deltas
      outEvents.push({
        kind: "perTarget",
        targetId: tid,
        deltaShield: 0,
        deltaArmor: 0,
        deltaHp: 0,
      });
    }

    if (templateId) {
      const sid = `${def.id}-${st.roundNumber}-${actorId}-${tid}`;
      const applied = applyStatusToUnitByTemplateId(nextUnits[tid], templateId, sid);
      nextUnits = { ...nextUnits, [tid]: applied.unit };
    }
  }

  return { st, units: nextUnits };
}

function buildResolutionScript(state: CombatState): {
  script: ResolutionEvent[];
} {
  let st = { ...state };
  let units: Record<string, AnyUnit> = { ...state.units };
  const script: ResolutionEvent[] = [];

  // Initiative loop
  for (let i = 0; i < state.initiativeOrder.length; i++) {
    const unitId = state.initiativeOrder[i];
    const actor = units[unitId];
    if (!actor || actor.hp <= 0) continue;

    script.push({ kind: "advanceInitiative", unitId });

    if (actor.side === "party") {
      // All planned actions by this owner, in selection order.
      const actions = st.plannedActions
        .filter((p) => p.ownerId === unitId)
        .sort((a, b) => a.selectedIndex - b.selectedIndex);

      for (const inst of actions) {
        const def = requireActionDefinition(inst.actionId);
        if (!def) continue;

        const lParty = livingParty(units, state.partyUnitIds);
        const lEnemies = livingEnemies(units, state.enemyUnitIds);

        let targetIds: string[] = [];

        switch (def.targetMode) {
          case "single-enemy": {
            let tid = inst.selectedTargetId;
            let t = tid ? units[tid] : undefined;
            const valid = !!t && t.side === "enemy" && t.hp > 0;
            if (!valid) {
              const fb = lEnemies.sort((a, b) => a.index - b.index)[0];
              tid = fb ? fb.id : undefined;
              t = tid ? units[tid] : undefined;
            }
            if (t && t.hp > 0) targetIds = [t.id];
            break;
          }
          case "self":
            if (actor.hp > 0) targetIds = [actor.id];
            break;
          case "party":
            targetIds = lParty.map((u) => u.id);
            break;
          case "all-enemies":
            targetIds = lEnemies.map((u) => u.id);
            break;
        }

        if (targetIds.length === 0) {
          script.push({ kind: "fizzle", actorId: actor.id, actionId: def.id });
          continue;
        }

        script.push({
          kind: "actionHeader",
          actorId: actor.id,
          actionId: def.id,
          targetIds,
        });

        if (def.type === "offense") {
          for (const tid of targetIds) {
            const before = units[tid];
            if (!before) continue;
            const res = applyDamage(before, def.value);
            units = { ...units, [tid]: res.unit };

            script.push({
              kind: "perTarget",
              targetId: tid,
              deltaShield: res.deltaShield,
              deltaArmor: res.deltaArmor,
              deltaHp: res.deltaHp,
            });

            if (!isUnitDefeated(before) && isUnitDefeated(res.unit)) {
              // defeat
              const cleaned = simulateDefeatCleanup(st, units, tid);
              st = cleaned.st;
              units = cleaned.units;
              script.push({ kind: "defeat", unitId: tid });
            }
          }
        } else if (def.type === "buff") {
          const applied = applyPartyBuffForScript(st, units, actor.id, def, targetIds, script);
          st = applied.st;
          units = applied.units;
        } else {
          // For prototype, no other types with instant deltas.
          for (const tid of targetIds) {
            script.push({
              kind: "perTarget",
              targetId: tid,
              deltaShield: 0,
              deltaArmor: 0,
              deltaHp: 0,
            });
          }
        }
      }

      // After this owner's turn, purge their planned actions.
      const remaining = st.plannedActions.filter((a) => a.ownerId !== unitId);
      st = { ...st, plannedActions: remaining };
    } else {
      // Enemy
      const intent = state.enemyIntents[unitId];
      if (!intent) continue;
      const def = requireActionDefinition(intent.actionId);
      if (!def) continue;

      const lParty = livingParty(units, state.partyUnitIds);

      let targetIds: string[] = [];

      if (intent.actionId === "enemyStrike" || intent.actionId === "enemyBite") {
        let tid = intent.targetUnitId;
        let t = tid ? units[tid] : undefined;
        const valid = !!t && t.side === "party" && t.hp > 0;
        if (!valid) {
          const fb = pickFallbackPartyTarget(lParty);
          tid = fb;
          t = tid ? units[tid] : undefined;
        }
        if (t && t.hp > 0) targetIds = [t.id];
      } else if (intent.actionId === "enemyCurse") {
        targetIds = lParty.map((u) => u.id);
      }

      if (targetIds.length === 0) {
        script.push({ kind: "fizzle", actorId: actor.id, actionId: def.id });
        continue;
      }

      script.push({
        kind: "actionHeader",
        actorId: actor.id,
        actionId: def.id,
        targetIds,
      });

      if (def.type === "offense") {
        for (const tid of targetIds) {
          const before = units[tid];
          if (!before) continue;
          const res = applyDamage(before, def.value);
          units = { ...units, [tid]: res.unit };

          script.push({
            kind: "perTarget",
            targetId: tid,
            deltaShield: res.deltaShield,
            deltaArmor: res.deltaArmor,
            deltaHp: res.deltaHp,
          });

          if (!isUnitDefeated(before) && isUnitDefeated(res.unit)) {
            const cleaned = simulateDefeatCleanup(st, units, tid);
            st = cleaned.st;
            units = cleaned.units;
            script.push({ kind: "defeat", unitId: tid });
          }
        }
      } else if (def.type === "debuff") {
        for (const tid of targetIds) {
          const applied = applyStatusToUnitByTemplateId(units[tid], "curse", `curse-${state.roundNumber}-${unitId}-${tid}`);
          units = { ...units, [tid]: applied.unit };
          script.push({
            kind: "perTarget",
            targetId: tid,
            deltaShield: 0,
            deltaArmor: 0,
            deltaHp: 0,
          });
        }
      }
    }
  }

  return { script };
}

// -----------------------------------------------------------------------------
// Event application + end-of-round finalization (used by reducer playback)
// -----------------------------------------------------------------------------

/**
 * Apply one ResolutionEvent to the immutable CombatState.
 * Also appends appropriate log lines and updates stage banner on headers.
 */
export function applyResolutionEvent(
  state: CombatState,
  event: ResolutionEvent
): CombatState {
  const round = state.roundNumber;

  // Mutable copies
  let units = { ...state.units };
  let log = [...state.combatLog];
  let banner = state.stageBanner ?? null;
  let currentIdx = state.currentInitiativeIndex;

  const getName = (id: string) => units[id]?.name ?? "Unknown";

  switch (event.kind) {
    case "advanceInitiative": {
      const idx = state.initiativeOrder.indexOf(event.unitId);
      currentIdx = idx >= 0 ? idx : state.currentInitiativeIndex;
      banner = null;
      break;
    }

    case "actionHeader": {
      const actorName = getName(event.actorId);
      const def = requireActionDefinition(event.actionId);
      const actionName = def?.name ?? event.actionId;
      const targetsText = event.targetIds.map(getName).join(", ");
      banner = `${actorName} — ${actionName} → ${targetsText}`;
      const entry = makeActionHeaderLog(
        `round-${round}-ah-${event.actorId}-${event.actionId}-${state.playbackCursor ?? 0}`,
        round,
        actorName,
        actionName,
        targetsText
      );
      log.push(entry);
      break;
    }

    case "perTarget": {
      const t = units[event.targetId];
      if (t) {
        // Apply deltas directly with caps
        const shieldAfter = clamp(t.shield + event.deltaShield, 0, SHIELD_CAP);
        const armorAfter = clamp(t.armor + event.deltaArmor, 0, ARMOR_CAP);
        const hpAfter = clamp(t.hp + event.deltaHp, 0, t.maxHp);
        const beforeName = t.name;

        units[event.targetId] = {
          ...t,
          shield: shieldAfter,
          armor: armorAfter,
          hp: hpAfter,
        };

        const resLog = makeActionResultLog(
          `round-${round}-pt-${event.targetId}-${state.playbackCursor ?? 0}`,
          round,
          beforeName,
          event.deltaShield,
          event.deltaArmor,
          event.deltaHp
        );
        log.push(resLog);
      }
      break;
    }

    case "fizzle": {
      const actorName = getName(event.actorId);
      const def = requireActionDefinition(event.actionId);
      const actionName = def?.name ?? event.actionId;
      banner = `${actorName} — ${actionName} fizzles (no targets)`;
      const entry = makeFizzleLog(
        `round-${round}-fz-${event.actorId}-${event.actionId}-${state.playbackCursor ?? 0}`,
        round,
        actorName,
        actionName
      );
      log.push(entry);
      break;
    }

    case "defeat": {
      const u = units[event.unitId];
      if (u) {
        // Clear statuses; HP already 0 by deltas
        const cleared = clearAllStatuses(u);
        units[event.unitId] = cleared;

        // Purge their remaining planned actions
        const remaining = state.plannedActions.filter((a) => a.ownerId !== event.unitId);

        const entry = makeDefeatLog(
          `round-${round}-df-${event.unitId}-${state.playbackCursor ?? 0}`,
          round,
          u.name
        );
        log.push(entry);

        return {
          ...state,
          units,
          plannedActions: remaining,
          combatLog: log,
          stageBanner: banner,
        };
      }
      break;
    }
  }

  return {
    ...state,
    units,
    combatLog: log,
    stageBanner: banner,
    currentInitiativeIndex: currentIdx,
  };
}

/**
 * Called once after the entire transcript has been applied.
 * Performs: over-time → SP regen (log) → duration tick → round end → auto start next round.
 */
export function finalizePlaybackAndStartNextRound(state: CombatState): CombatState {
  // 1) Over-time ticks
  const overTime = applyOverTimeTicks(state.units);
  let working: CombatState = {
    ...state,
    units: overTime.units,
  };

  // 2) SP regen based on statuses after ticks
  const party = collectPartyUnits(working);
  const sp = computeSpRegen(party, working.sharedSp);
  const spLog = makeSpChangeLog(
    `round-${working.roundNumber}-sp`,
    working.roundNumber,
    sp.netGain,
    sp.base,
    sp.mods,
    sp.spNext
  );

  // 3) Duration ticks
  const unitsAfterTicks = tickStatusDurations(working.units);

  // 4) Round end log
  const roundEnd = makeRoundEndLog(`round-${working.roundNumber}-end`, working.roundNumber);

  const endOfRound: CombatState = {
    ...working,
    sharedSp: sp.spNext,
    units: unitsAfterTicks,
    combatLog: [...working.combatLog, spLog, roundEnd],
    phase: "roundStart",
    initiativeOrder: [],
    currentInitiativeIndex: 0,
    enemyIntents: {},
    offeredActionIds: [],
    plannedActions: [],
    roundNumber: working.roundNumber + 1,
    pendingScript: [],
    playbackCursor: 0,
    stageBanner: null,
  };

  // Auto-start next round
  return startRound(endOfRound);
}
