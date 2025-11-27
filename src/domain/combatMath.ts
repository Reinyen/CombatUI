// =======================================
// File: src/domain/combatMath.ts
// =======================================

import type { AnyUnit, PartyUnit } from "./combatTypes";
import { SP_MAX, SP_REGEN_BASE, SHIELD_CAP, ARMOR_CAP } from "./constants";

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export interface DamageResult {
  unit: AnyUnit;
  deltaShield: number;
  deltaArmor: number;
  deltaHp: number;
}

/**
 * Apply raw damage to a unit in order: Shield -> Armor -> HP.
 * Returns a new unit object and the deltas for logging.
 */
export function applyDamage(unit: AnyUnit, amount: number): DamageResult {
  const damage = amount <= 0 ? 0 : amount;

  if (damage === 0) {
    return {
      unit: { ...unit },
      deltaShield: 0,
      deltaArmor: 0,
      deltaHp: 0,
    };
  }

  let remaining = damage;

  let deltaShield = 0;
  let deltaArmor = 0;
  let deltaHp = 0;

  // Shield
  if (unit.shield > 0 && remaining > 0) {
    const taken = Math.min(unit.shield, remaining);
    deltaShield = -taken;
    remaining -= taken;
  }

  const shieldAfter = clamp(unit.shield + deltaShield, 0, SHIELD_CAP);

  // Armor
  if (unit.armor > 0 && remaining > 0) {
    const taken = Math.min(unit.armor, remaining);
    deltaArmor = -taken;
    remaining -= taken;
  }

  const armorAfter = clamp(unit.armor + deltaArmor, 0, ARMOR_CAP);

  // HP
  if (remaining > 0 && unit.hp > 0) {
    const taken = Math.min(unit.hp, remaining);
    deltaHp = -taken;
  }

  const hpAfter = clamp(unit.hp + deltaHp, 0, unit.maxHp);

  const updated: AnyUnit = {
    ...unit,
    shield: shieldAfter,
    armor: armorAfter,
    hp: hpAfter,
  };

  return {
    unit: updated,
    deltaShield,
    deltaArmor,
    deltaHp,
  };
}

export interface HealGuardResult {
  unit: AnyUnit;
  deltaShield: number;
  deltaArmor: number;
  deltaHp: number;
}

/**
 * Apply healing + guard gains:
 * - HP healed up to maxHp.
 * - Shield/Armor increased up to global caps.
 */
export function applyHealingAndGuard(
  unit: AnyUnit,
  hpHeal: number,
  shieldGain: number,
  armorGain: number
): HealGuardResult {
  const safeHpHeal = hpHeal > 0 ? hpHeal : 0;
  const safeShieldGain = shieldGain > 0 ? shieldGain : 0;
  const safeArmorGain = armorGain > 0 ? armorGain : 0;

  // HP
  const hpRoom = unit.maxHp - unit.hp;
  const appliedHeal = Math.min(hpRoom, safeHpHeal);
  const hpAfter = clamp(unit.hp + appliedHeal, 0, unit.maxHp);
  const deltaHp = hpAfter - unit.hp;

  // Shield
  const shieldAfter = clamp(unit.shield + safeShieldGain, 0, SHIELD_CAP);
  const deltaShield = shieldAfter - unit.shield;

  // Armor
  const armorAfter = clamp(unit.armor + safeArmorGain, 0, ARMOR_CAP);
  const deltaArmor = armorAfter - unit.armor;

  const updated: AnyUnit = {
    ...unit,
    hp: hpAfter,
    shield: shieldAfter,
    armor: armorAfter,
  };

  return {
    unit: updated,
    deltaShield,
    deltaArmor,
    deltaHp,
  };
}

export interface HpChangeResult {
  unit: AnyUnit;
  deltaHp: number;
}

/**
 * Apply a direct HP delta (used for DoT/HoT).
 * Negative = damage to HP only; positive = healing.
 * Always clamps HP between 0 and maxHp.
 */
export function applyHpDelta(
  unit: AnyUnit,
  deltaHp: number
): HpChangeResult {
  if (deltaHp === 0) {
    return { unit: { ...unit }, deltaHp: 0 };
  }

  if (deltaHp > 0) {
    const hpRoom = unit.maxHp - unit.hp;
    const applied = Math.min(hpRoom, deltaHp);
    const hpAfter = clamp(unit.hp + applied, 0, unit.maxHp);

    const updated: AnyUnit = {
      ...unit,
      hp: hpAfter,
    };

    return {
      unit: updated,
      deltaHp: applied,
    };
  }

  // deltaHp < 0
  const damage = -deltaHp;
  const taken = Math.min(unit.hp, damage);
  const hpAfter = clamp(unit.hp - taken, 0, unit.maxHp);
  const actualDelta = -taken; // negative

  const updated: AnyUnit = {
    ...unit,
    hp: hpAfter,
  };

  return {
    unit: updated,
    deltaHp: actualDelta,
  };
}

export interface SpRegenResult {
  base: number;
  mods: number;
  effectiveRegen: number;
  spNext: number;
  netGain: number;
}

/**
 * Compute SP regen for the party based on active statuses.
 * Follows:
 *   SP_regen_effective = max(0, 4 + Σ spRegenMod across party statuses)
 *   SP_next = clamp(SP_end + SP_regen_effective, 0, SP_MAX)
 */
export function computeSpRegen(
  partyUnits: PartyUnit[],
  currentSp: number
): SpRegenResult {
  let mods = 0;

  for (const unit of partyUnits) {
    for (const status of unit.buffs) {
      if (status.spRegenMod) {
        mods += status.spRegenMod;
      }
    }
    for (const status of unit.debuffs) {
      if (status.spRegenMod) {
        mods += status.spRegenMod;
      }
    }
  }

  const base = SP_REGEN_BASE;
  const effective = base + mods;
  const effectiveRegen = effective < 0 ? 0 : effective;

  const unclampedNext = currentSp + effectiveRegen;
  const spNext = clamp(unclampedNext, 0, SP_MAX);
  const netGain = spNext - currentSp;

  return {
    base,
    mods,
    effectiveRegen,
    spNext,
    netGain,
  };
}

/**
 * Convenience helper.
 */
export function isUnitDefeated(unit: AnyUnit): boolean {
  return unit.hp <= 0;
}
