// =======================================
// File: src/ui/anim/vfx/keys.ts
// Canonical VFX keys + RM fallbacks
// =======================================

export const VFX_KEYS = {
  // announce / trails / impacts
  runicSigil: "runicSigil",
  chronoStab: "chronoStab",
  tealBoltTrail: "tealBoltTrail",
  psychRiftViolet: "psychRiftViolet",
  threadTear: "threadTear",
  clangRing: "clangRing",
  armorSparks: "armorSparks",
  boneSpecular: "boneSpecular",
  gnashArc: "gnashArc",
  steelSparks: "steelSparks",

  impactEmber: "impactEmber",
  impactSteel: "impactSteel",
  impactTeal: "impactTeal",
  impactNeutral: "impactNeutral",

  // universal per-hit / per-apply
  bloodV2: "bloodV2",
  shakeFlashRed: "shakeFlashRed",

  // status / persistent
  conduitsTealMulti: "conduitsTealMulti",
  armorAuraSteel: "armorAuraSteel",
  orbitRunesTeal: "orbitRunesTeal",
  steelFiligreeShimmer: "steelFiligreeShimmer",
  guardCrestGlow: "guardCrestGlow",
  braceSway: "braceSway",
  miasmaCoil: "miasmaCoil",
  regenDownRune: "regenDownRune",
  wedgeClock: "wedgeClock",
  spSiphonTick: "spSiphonTick",
} as const;

export type VfxKey = typeof VFX_KEYS[keyof typeof VFX_KEYS];

export const RM_FALLBACK: Record<VfxKey, "color" | "ring" | "static" | "none"> = {
  runicSigil: "ring",
  chronoStab: "color",
  tealBoltTrail: "color",
  psychRiftViolet: "color",
  threadTear: "color",
  clangRing: "ring",
  armorSparks: "color",
  boneSpecular: "color",
  gnashArc: "color",
  steelSparks: "color",

  impactEmber: "ring",
  impactSteel: "ring",
  impactTeal: "ring",
  impactNeutral: "ring",

  bloodV2: "color",
  shakeFlashRed: "color",

  conduitsTealMulti: "static",
  armorAuraSteel: "static",
  orbitRunesTeal: "static",
  steelFiligreeShimmer: "static",
  guardCrestGlow: "static",
  braceSway: "static",
  miasmaCoil: "static",
  regenDownRune: "static",
  wedgeClock: "static",
  spSiphonTick: "static",
};
