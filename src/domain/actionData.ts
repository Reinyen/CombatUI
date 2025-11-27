// =======================================
// File: src/domain/actionData.ts
// =======================================

import type { ActionDefinition } from "./combatTypes";

/**
 * Party actions (12 total).
 * IDs and fields match the GDD.
 */

const PARTY_ACTIONS: ActionDefinition[] = [
  // Lira
  {
    id: "pp",
    name: "Pressure Point",
    ownerId: "lira",
    costSP: 3,
    type: "offense",
    targetMode: "single-enemy",
    value: 12,
    cooldownTurns: 0,
    animKey: "pressurePoint",
    displayValue: "12 dmg",
  },
  {
    id: "fs",
    name: "Foresight Step",
    ownerId: "lira",
    costSP: 3,
    type: "buff",
    targetMode: "self",
    value: 0,
    cooldownTurns: 0,
    animKey: "foresightStep",
    displayValue: "+2 SPD (2t)",
  },
  {
    id: "rf",
    name: "Rage Foretold",
    ownerId: "lira",
    costSP: 8,
    type: "buff",
    targetMode: "party",
    value: 0,
    cooldownTurns: 0,
    animKey: "rageForetold",
    displayValue: "+Armor/+SP Regen (2t)",
  },
  {
    id: "ff",
    name: "Future Flare",
    ownerId: "lira",
    costSP: 3,
    type: "offense",
    targetMode: "single-enemy",
    value: 10,
    cooldownTurns: 0,
    animKey: "futureFlare",
    displayValue: "10 dmg",
  },

  // Kestril
  {
    id: "km1",
    name: "Pierce Mind",
    ownerId: "kes",
    costSP: 3,
    type: "offense",
    targetMode: "single-enemy",
    value: 9,
    cooldownTurns: 0,
    animKey: "pierceMind",
    displayValue: "9 dmg",
  },
  {
    id: "km2",
    name: "Iron Pulse",
    ownerId: "kes",
    costSP: 4,
    type: "buff",
    targetMode: "self",
    value: 0,
    cooldownTurns: 0,
    animKey: "ironPulse",
    displayValue: "+4 Armor, +SP Regen",
  },
  {
    id: "km3",
    name: "Bolster",
    ownerId: "kes",
    costSP: 5,
    type: "buff",
    targetMode: "party",
    value: 0,
    cooldownTurns: 0,
    animKey: "bolster",
    displayValue: "+Armor/+SP Regen (2t)",
  },
  {
    id: "km4",
    name: "Needle Rift",
    ownerId: "kes",
    costSP: 3,
    type: "offense",
    targetMode: "single-enemy",
    value: 10,
    cooldownTurns: 0,
    animKey: "needleRift",
    displayValue: "10 dmg",
  },

  // Grim
  {
    id: "g1",
    name: "Skull Bash",
    ownerId: "grim",
    costSP: 4,
    type: "offense",
    targetMode: "single-enemy",
    value: 14,
    cooldownTurns: 0,
    animKey: "skullBash",
    displayValue: "14 dmg",
  },
  {
    id: "g2",
    name: "Defiant Stand",
    ownerId: "grim",
    costSP: 6,
    type: "buff",
    targetMode: "self",
    value: 0,
    cooldownTurns: 0,
    animKey: "defiantStand",
    displayValue: "+8 Armor (2t)",
  },
  {
    id: "g3",
    name: "Warding Roar",
    ownerId: "grim",
    costSP: 7,
    type: "buff",
    targetMode: "party",
    value: 0,
    cooldownTurns: 0,
    animKey: "wardingRoar",
    displayValue: "+Armor/+SP Regen (2t)",
  },
  {
    id: "g4",
    name: "Bone Crush",
    ownerId: "grim",
    costSP: 5,
    type: "offense",
    targetMode: "single-enemy",
    value: 15,
    cooldownTurns: 0,
    animKey: "boneCrush",
    displayValue: "15 dmg",
  },
];

/**
 * Enemy actions.
 */

const ENEMY_ACTIONS: ActionDefinition[] = [
  {
    id: "enemyStrike",
    name: "Strike",
    ownerId: null,
    costSP: 0,
    type: "offense",
    targetMode: "party", // single-party in rules; AI picks which member
    value: 8,
    cooldownTurns: 0,
    animKey: "enemyStrike",
    displayValue: "8 dmg",
  },
  {
    id: "enemyBite",
    name: "Bite",
    ownerId: null,
    costSP: 0,
    type: "offense",
    targetMode: "party",
    value: 12,
    cooldownTurns: 0,
    animKey: "enemyBite",
    displayValue: "12 dmg",
  },
  {
    id: "enemyCurse",
    name: "Curse",
    ownerId: null,
    costSP: 0,
    type: "debuff",
    targetMode: "party",
    value: 0,
    cooldownTurns: 0,
    animKey: "enemyCurse",
    displayValue: "SP Regen -1 (2t)",
  },
];

const ACTIONS_BY_ID: Record<string, ActionDefinition> = {};

for (const a of [...PARTY_ACTIONS, ...ENEMY_ACTIONS]) {
  ACTIONS_BY_ID[a.id] = a;
}

/**
 * Helpers for looking up actions.
 */

export function getActionById(id: string): ActionDefinition | undefined {
  return ACTIONS_BY_ID[id];
}

export function getAllPartyActions(): ActionDefinition[] {
  return PARTY_ACTIONS.slice();
}

export function getAllEnemyActions(): ActionDefinition[] {
  return ENEMY_ACTIONS.slice();
}

export function getActionsForOwner(ownerId: string): ActionDefinition[] {
  return PARTY_ACTIONS.filter((a) => a.ownerId === ownerId);
}
