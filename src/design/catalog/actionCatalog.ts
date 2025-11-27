// =======================================
// File: src/design/catalog/actionCatalog.ts
// Action Catalog: gameplay + visual recipe keys
// =======================================

import type { VfxKey } from "../../ui/anim/vfx/keys";
import { VFX_KEYS } from "../../ui/anim/vfx/keys";
import type { StatusKey } from "./statusRegistry";

export type ActionSide = "party" | "enemy";
export type ActionType = "offense" | "buff" | "debuff";
export type TargetMode = "single-enemy" | "self" | "party" | "all-enemies";

export type ActionId =
  | "pp" | "fs" | "rf" | "ff"
  | "km1" | "km2" | "km3" | "km4"
  | "g1" | "g2" | "g3" | "g4"
  | "enemyStrike" | "enemyBite" | "enemyCurse";

export type ActionVfxRecipe = {
  announce?: VfxKey;          // before effects
  hitTrail?: VfxKey;          // projectile/trail for offense
  onHpDamage?: VfxKey[];      // sequence when HP takes damage
  onShieldDamage?: VfxKey[];  // when Shield absorbs damage
  onArmorDamage?: VfxKey[];   // when Armor absorbs damage
  onApplyStatus?: VfxKey[];   // visuals on status application
};

export type ActionSpec = {
  id: ActionId;
  side: ActionSide;
  owner?: "lira" | "kes" | "grim";  // for party actions
  name: string;
  costSP?: number;                  // party only
  type: ActionType;
  targetMode: TargetMode;
  baseValue?: number;               // offense damage base
  appliesStatuses?: StatusKey[];    // for buff/debuff actions
  vfx: ActionVfxRecipe;
};

export const ACTION_CATALOG: Record<ActionId, ActionSpec> = {
  // ===== Lira =====
  pp: {
    id: "pp",
    side: "party",
    owner: "lira",
    name: "Pressure Point",
    costSP: 3,
    type: "offense",
    targetMode: "single-enemy",
    baseValue: 12,
    vfx: {
      announce: VFX_KEYS.runicSigil,
      hitTrail: VFX_KEYS.chronoStab,
      onHpDamage: [VFX_KEYS.shakeFlashRed, VFX_KEYS.impactEmber, VFX_KEYS.bloodV2],
      onShieldDamage: [VFX_KEYS.clangRing, VFX_KEYS.impactTeal],
      onArmorDamage: [VFX_KEYS.armorSparks, VFX_KEYS.impactSteel],
    },
  },
  fs: {
    id: "fs",
    side: "party",
    owner: "lira",
    name: "Foresight Step",
    costSP: 3,
    type: "buff",
    targetMode: "self",
    appliesStatuses: ["foresightStep"],
    vfx: {
      announce: VFX_KEYS.runicSigil,
      onApplyStatus: [VFX_KEYS.orbitRunesTeal, VFX_KEYS.wedgeClock],
    },
  },
  rf: {
    id: "rf",
    side: "party",
    owner: "lira",
    name: "Rage Foretold",
    costSP: 8,
    type: "buff",
    targetMode: "party",
    appliesStatuses: ["rageForetold"],
    vfx: {
      announce: VFX_KEYS.runicSigil,
      onApplyStatus: [VFX_KEYS.conduitsTealMulti, VFX_KEYS.armorAuraSteel, VFX_KEYS.wedgeClock],
    },
  },
  ff: {
    id: "ff",
    side: "party",
    owner: "lira",
    name: "Future Flare",
    costSP: 3,
    type: "offense",
    targetMode: "single-enemy",
    baseValue: 10,
    vfx: {
      announce: VFX_KEYS.runicSigil,
      hitTrail: VFX_KEYS.tealBoltTrail,
      onHpDamage: [VFX_KEYS.shakeFlashRed, VFX_KEYS.impactEmber, VFX_KEYS.bloodV2],
      onShieldDamage: [VFX_KEYS.clangRing, VFX_KEYS.impactTeal],
      onArmorDamage: [VFX_KEYS.armorSparks, VFX_KEYS.impactSteel],
    },
  },

  // ===== Kestril =====
  km1: {
    id: "km1",
    side: "party",
    owner: "kes",
    name: "Pierce Mind",
    costSP: 3,
    type: "offense",
    targetMode: "single-enemy",
    baseValue: 9,
    vfx: {
      announce: VFX_KEYS.runicSigil,
      hitTrail: VFX_KEYS.psychRiftViolet,
      onHpDamage: [VFX_KEYS.shakeFlashRed, VFX_KEYS.impactEmber, VFX_KEYS.bloodV2],
      onShieldDamage: [VFX_KEYS.clangRing, VFX_KEYS.impactTeal],
      onArmorDamage: [VFX_KEYS.armorSparks, VFX_KEYS.impactSteel],
    },
  },
  km2: {
    id: "km2",
    side: "party",
    owner: "kes",
    name: "Iron Pulse",
    costSP: 4,
    type: "buff",
    targetMode: "self",
    appliesStatuses: ["ironPulse"],
    vfx: {
      announce: VFX_KEYS.runicSigil,
      onApplyStatus: [VFX_KEYS.steelFiligreeShimmer, VFX_KEYS.wedgeClock],
    },
  },
  km3: {
    id: "km3",
    side: "party",
    owner: "kes",
    name: "Bolster",
    costSP: 5,
    type: "buff",
    targetMode: "party",
    appliesStatuses: ["bolster"],
    vfx: {
      announce: VFX_KEYS.runicSigil,
      onApplyStatus: [VFX_KEYS.conduitsTealMulti, VFX_KEYS.armorAuraSteel, VFX_KEYS.wedgeClock],
    },
  },
  km4: {
    id: "km4",
    side: "party",
    owner: "kes",
    name: "Needle Rift",
    costSP: 3,
    type: "offense",
    targetMode: "single-enemy",
    baseValue: 10,
    vfx: {
      announce: VFX_KEYS.runicSigil,
      hitTrail: VFX_KEYS.threadTear,
      onHpDamage: [VFX_KEYS.shakeFlashRed, VFX_KEYS.impactEmber, VFX_KEYS.bloodV2],
      onShieldDamage: [VFX_KEYS.clangRing, VFX_KEYS.impactTeal],
      onArmorDamage: [VFX_KEYS.armorSparks, VFX_KEYS.impactSteel],
    },
  },

  // ===== Grim =====
  g1: {
    id: "g1",
    side: "party",
    owner: "grim",
    name: "Skull Bash",
    costSP: 4,
    type: "offense",
    targetMode: "single-enemy",
    baseValue: 14,
    vfx: {
      announce: VFX_KEYS.runicSigil,
      hitTrail: VFX_KEYS.clangRing,
      onHpDamage: [VFX_KEYS.shakeFlashRed, VFX_KEYS.impactEmber, VFX_KEYS.bloodV2],
      onShieldDamage: [VFX_KEYS.clangRing, VFX_KEYS.impactTeal],
      onArmorDamage: [VFX_KEYS.armorSparks, VFX_KEYS.impactSteel],
    },
  },
  g2: {
    id: "g2",
    side: "party",
    owner: "grim",
    name: "Defiant Stand",
    costSP: 6,
    type: "buff",
    targetMode: "self",
    appliesStatuses: ["defiantStand"],
    vfx: {
      announce: VFX_KEYS.runicSigil,
      onApplyStatus: [VFX_KEYS.guardCrestGlow, VFX_KEYS.braceSway, VFX_KEYS.wedgeClock],
    },
  },
  g3: {
    id: "g3",
    side: "party",
    owner: "grim",
    name: "Warding Roar",
    costSP: 7,
    type: "buff",
    targetMode: "party",
    appliesStatuses: ["wardingRoar"],
    vfx: {
      announce: VFX_KEYS.runicSigil,
      onApplyStatus: [VFX_KEYS.conduitsTealMulti, VFX_KEYS.armorAuraSteel, VFX_KEYS.wedgeClock],
    },
  },
  g4: {
    id: "g4",
    side: "party",
    owner: "grim",
    name: "Bone Crush",
    costSP: 5,
    type: "offense",
    targetMode: "single-enemy",
    baseValue: 15,
    vfx: {
      announce: VFX_KEYS.runicSigil,
      hitTrail: VFX_KEYS.boneSpecular,
      onHpDamage: [VFX_KEYS.shakeFlashRed, VFX_KEYS.impactEmber, VFX_KEYS.bloodV2],
      onShieldDamage: [VFX_KEYS.clangRing, VFX_KEYS.impactTeal],
      onArmorDamage: [VFX_KEYS.armorSparks, VFX_KEYS.impactSteel],
    },
  },

  // ===== Enemies =====
  enemyStrike: {
    id: "enemyStrike",
    side: "enemy",
    name: "Strike",
    type: "offense",
    targetMode: "single-enemy", // single-party in game terms
    vfx: {
      announce: VFX_KEYS.runicSigil,
      hitTrail: VFX_KEYS.steelSparks,
      onHpDamage: [VFX_KEYS.shakeFlashRed, VFX_KEYS.impactEmber, VFX_KEYS.bloodV2],
      onShieldDamage: [VFX_KEYS.clangRing, VFX_KEYS.impactTeal],
      onArmorDamage: [VFX_KEYS.armorSparks, VFX_KEYS.impactSteel],
    },
  },
  enemyBite: {
    id: "enemyBite",
    side: "enemy",
    name: "Bite",
    type: "offense",
    targetMode: "single-enemy",
    vfx: {
      announce: VFX_KEYS.runicSigil,
      hitTrail: VFX_KEYS.gnashArc,
      onHpDamage: [VFX_KEYS.shakeFlashRed, VFX_KEYS.impactEmber, VFX_KEYS.bloodV2],
      onShieldDamage: [VFX_KEYS.clangRing, VFX_KEYS.impactTeal],
      onArmorDamage: [VFX_KEYS.armorSparks, VFX_KEYS.impactSteel],
    },
  },
  enemyCurse: {
    id: "enemyCurse",
    side: "enemy",
    name: "Curse",
    type: "debuff",
    targetMode: "party",
    appliesStatuses: ["curse"],
    vfx: {
      announce: VFX_KEYS.runicSigil,
      onApplyStatus: [VFX_KEYS.miasmaCoil, VFX_KEYS.regenDownRune, VFX_KEYS.wedgeClock],
    },
  },
} as const;

export const ACTION_IDS = Object.keys(ACTION_CATALOG) as Array<ActionId>;

/** Lookup helper */
export function getActionSpec(id: ActionId): ActionSpec {
  return ACTION_CATALOG[id];
}
