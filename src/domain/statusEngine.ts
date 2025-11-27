// =======================================
// File: src/domain/statusEngine.ts
// =======================================

import type { AnyUnit, StatusEffect } from "./combatTypes";
import { applyHpDelta } from "./combatMath";
import { createStatusInstance, getStatusTemplate } from "./statusData";

/**
 * Apply a status from a template to a unit.
 * Same-name status: refresh duration only.
 * Different names: stack as separate entries.
 */
export interface ApplyStatusResult {
  unit: AnyUnit;
  applied: boolean;
  refreshed: boolean;
  status?: StatusEffect;
}

export function applyStatusToUnitByTemplateId(
  unit: AnyUnit,
  templateId: string,
  instanceId: string
): ApplyStatusResult {
  const template = getStatusTemplate(templateId);
  if (!template) {
    return { unit: { ...unit }, applied: false, refreshed: false };
  }

  const instance = createStatusInstance(templateId, instanceId);
  if (!instance) {
    return { unit: { ...unit }, applied: false, refreshed: false };
  }

  const isBuff = template.kind === "buff";
  const existingList: StatusEffect[] = isBuff ? unit.buffs : unit.debuffs;

  const existingIndex = existingList.findIndex(
    (s) => s.name === template.name
  );

  if (existingIndex >= 0) {
    const existing = existingList[existingIndex];

    const refreshed: StatusEffect = {
      ...existing,
      turnsRemaining: template.duration,
      spRegenMod: template.spRegenMod,
      magnitude: template.magnitude,
    };

    const updatedList = existingList.slice();
    updatedList[existingIndex] = refreshed;

    const updatedUnit: AnyUnit = {
      ...unit,
      buffs: isBuff ? updatedList : unit.buffs,
      debuffs: isBuff ? unit.debuffs : updatedList,
    };

    return {
      unit: updatedUnit,
      applied: true,
      refreshed: true,
      status: refreshed,
    };
  }

  const newList = existingList.concat(instance);

  const updatedUnit: AnyUnit = {
    ...unit,
    buffs: isBuff ? newList : unit.buffs,
    debuffs: isBuff ? unit.debuffs : newList,
  };

  return {
    unit: updatedUnit,
    applied: true,
    refreshed: false,
    status: instance,
  };
}

/**
 * Clear all buffs/debuffs from a unit (used on defeat cleanup).
 */
export function clearAllStatuses(unit: AnyUnit): AnyUnit {
  return {
    ...unit,
    buffs: [],
    debuffs: [],
  };
}

export interface OverTimeTickResult {
  units: Record<string, AnyUnit>;
  hpDeltas: Record<string, number>;
}

/**
 * Apply over-time ticks (DoT/HoT) to all units.
 * Returns updated unit map and per-unit HP deltas.
 * Defeat checks are handled elsewhere.
 */
export function applyOverTimeTicks(
  units: Record<string, AnyUnit>
): OverTimeTickResult {
  const updatedUnits: Record<string, AnyUnit> = {};
  const hpDeltas: Record<string, number> = {};

  for (const [id, unit] of Object.entries(units)) {
    let netDeltaHp = 0;

    for (const status of unit.buffs) {
      if (status.tickType === "hot" && status.magnitude) {
        netDeltaHp += status.magnitude;
      }
      if (status.tickType === "dot" && status.magnitude) {
        netDeltaHp -= status.magnitude;
      }
    }

    for (const status of unit.debuffs) {
      if (status.tickType === "hot" && status.magnitude) {
        netDeltaHp += status.magnitude;
      }
      if (status.tickType === "dot" && status.magnitude) {
        netDeltaHp -= status.magnitude;
      }
    }

    if (netDeltaHp !== 0) {
      const { unit: afterHp, deltaHp } = applyHpDelta(unit, netDeltaHp);
      updatedUnits[id] = afterHp;
      hpDeltas[id] = deltaHp;
    } else {
      updatedUnits[id] = { ...unit };
    }
  }

  return {
    units: updatedUnits,
    hpDeltas,
  };
}

/**
 * Tick down status durations by 1 round and remove expired statuses.
 */
export function tickStatusDurations(
  units: Record<string, AnyUnit>
): Record<string, AnyUnit> {
  const updatedUnits: Record<string, AnyUnit> = {};

  for (const [id, unit] of Object.entries(units)) {
    const nextBuffs: StatusEffect[] = [];
    const nextDebuffs: StatusEffect[] = [];

    for (const status of unit.buffs) {
      const remaining = status.turnsRemaining - 1;
      if (remaining > 0) {
        nextBuffs.push({ ...status, turnsRemaining: remaining });
      }
    }

    for (const status of unit.debuffs) {
      const remaining = status.turnsRemaining - 1;
      if (remaining > 0) {
        nextDebuffs.push({ ...status, turnsRemaining: remaining });
      }
    }

    updatedUnits[id] = {
      ...unit,
      buffs: nextBuffs,
      debuffs: nextDebuffs,
    };
  }

  return updatedUnits;
}
