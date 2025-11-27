// =======================================
// File: src/domain/unitData.ts
// =======================================

import type { AnyUnit, PartyUnit, EnemyUnit } from "./combatTypes";

/**
 * Party units: Lira, Kestril, Grim.
 * Stats and notes taken from the GDD.
 */

const lira: PartyUnit = {
  id: "lira",
  name: "Lira",
  side: "party",
  hp: 85,
  maxHp: 85,
  shield: 10,
  armor: 8,
  spd: 5,
  con: 9,
  buffs: [],
  debuffs: [],
  index: 0,
  actionIds: ["pp", "fs", "rf", "ff"],
};

const kestril: PartyUnit = {
  id: "kes",
  name: "Kestril",
  side: "party",
  hp: 80,
  maxHp: 80,
  shield: 5,
  armor: 6,
  spd: 3,
  con: 10,
  buffs: [],
  debuffs: [],
  index: 1,
  actionIds: ["km1", "km2", "km3", "km4"],
};

const grim: PartyUnit = {
  id: "grim",
  name: "Grim",
  side: "party",
  hp: 110,
  maxHp: 110,
  shield: 8,
  armor: 10,
  spd: 3,
  con: 6,
  buffs: [],
  debuffs: [],
  index: 2,
  actionIds: ["g1", "g2", "g3", "g4"],
};

/**
 * Enemy units: Mireling A/B.
 */

const mirelingA: EnemyUnit = {
  id: "m1",
  name: "Mireling A",
  side: "enemy",
  hp: 40,
  maxHp: 40,
  shield: 0,
  armor: 4,
  spd: 2,
  con: 4,
  buffs: [],
  debuffs: [],
  index: 0,
};

const mirelingB: EnemyUnit = {
  id: "m2",
  name: "Mireling B",
  side: "enemy",
  hp: 40,
  maxHp: 40,
  shield: 0,
  armor: 4,
  spd: 2,
  con: 4,
  buffs: [],
  debuffs: [],
  index: 1,
};

export interface InitialUnits {
  units: Record<string, AnyUnit>;
  partyUnitIds: string[];
  enemyUnitIds: string[];
}

/**
 * Returns the default unit map and id lists for a new combat.
 */
export function createInitialUnits(): InitialUnits {
  const allUnits: AnyUnit[] = [lira, kestril, grim, mirelingA, mirelingB];

  const units: Record<string, AnyUnit> = {};
  const partyUnitIds: string[] = [];
  const enemyUnitIds: string[] = [];

  for (const u of allUnits) {
    units[u.id] = u;
    if (u.side === "party") {
      partyUnitIds.push(u.id);
    } else {
      enemyUnitIds.push(u.id);
    }
  }

  return {
    units,
    partyUnitIds,
    enemyUnitIds,
  };
}
