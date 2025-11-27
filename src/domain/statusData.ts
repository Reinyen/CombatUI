// =======================================
// File: src/domain/statusData.ts
// =======================================

import type { StatusEffect, StatusKind, StatusTickType } from "./combatTypes";

/**
 * Design-time templates for statuses.
 */

export interface StatusTemplate {
  id: string;
  name: string;
  description: string;
  kind: StatusKind;
  duration: number;
  spRegenMod?: number;
  magnitude?: number;
  tickType: StatusTickType;
}

const STATUS_TEMPLATES: Record<string, StatusTemplate> = {
  // Buffs
  foresightStep: {
    id: "foresightStep",
    name: "Foresight Step",
    description: "+2 SPD for 2 rounds.",
    kind: "buff",
    duration: 2,
    spRegenMod: 0,
    magnitude: 2,
    tickType: "none",
  },
  ironPulse: {
    id: "ironPulse",
    name: "Iron Pulse",
    description: "Instant +4 Armor. +1 SP Regen for 2 rounds.",
    kind: "buff",
    duration: 2,
    spRegenMod: 1,
    magnitude: 4,
    tickType: "none",
  },
  defiantStand: {
    id: "defiantStand",
    name: "Defiant Stand",
    description: "Instant +8 Armor for 2 rounds. Taunt (cosmetic).",
    kind: "buff",
    duration: 2,
    spRegenMod: 0,
    magnitude: 8,
    tickType: "none",
  },
  rageForetold: {
    id: "rageForetold",
    name: "Rage Foretold",
    description: "Instant +2 Armor and +1 SP Regen for 2 rounds (party).",
    kind: "buff",
    duration: 2,
    spRegenMod: 1,
    magnitude: 2,
    tickType: "none",
  },
  bolster: {
    id: "bolster",
    name: "Bolster",
    description: "Instant +2 Armor and +1 SP Regen for 2 rounds (party).",
    kind: "buff",
    duration: 2,
    spRegenMod: 1,
    magnitude: 2,
    tickType: "none",
  },
  wardingRoar: {
    id: "wardingRoar",
    name: "Warding Roar",
    description: "Instant +2 Armor and +1 SP Regen for 2 rounds (party).",
    kind: "buff",
    duration: 2,
    spRegenMod: 1,
    magnitude: 2,
    tickType: "none",
  },

  // Debuff
  curse: {
    id: "curse",
    name: "Curse",
    description: "-1 SP Regen for 2 rounds.",
    kind: "debuff",
    duration: 2,
    spRegenMod: -1,
    magnitude: 0,
    tickType: "none",
  },
};

export function getStatusTemplate(id: string): StatusTemplate | undefined {
  return STATUS_TEMPLATES[id];
}

/**
 * Create a concrete StatusEffect instance from a template.
 * instanceId should be unique (we will decide generation strategy later).
 */
export function createStatusInstance(
  templateId: string,
  instanceId: string
): StatusEffect | undefined {
  const tpl = STATUS_TEMPLATES[templateId];
  if (!tpl) {
    return undefined;
  }

  const status: StatusEffect = {
    id: instanceId,
    name: tpl.name,
    description: tpl.description,
    kind: tpl.kind,
    turnsRemaining: tpl.duration,
    spRegenMod: tpl.spRegenMod,
    magnitude: tpl.magnitude,
    tickType: tpl.tickType,
  };

  return status;
}
