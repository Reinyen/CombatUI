// =======================================
// File: src/design/catalog/statusRegistry.ts
// Status presets: metadata for auras & gameplay deltas
// =======================================

import type { VfxKey } from "../../ui/anim/vfx/keys";
import { VFX_KEYS } from "../../ui/anim/vfx/keys";

export type StatusSide = "buff" | "debuff";

export type StatusKey =
  | "foresightStep"
  | "ironPulse"
  | "defiantStand"
  | "rageForetold"
  | "bolster"
  | "wardingRoar"
  | "curse";

export type StatusPreset = {
  key: StatusKey;
  side: StatusSide;
  durationTurns: number;
  spRegenMod: number;
  auraKey: VfxKey;           // persistent aura identity
  eorPulse?: boolean;        // animate once on End-of-Round tick
  auxKeys?: VfxKey[];        // additional visuals (e.g., wedgeClock, siphon)
};

export const STATUS_REGISTRY: Record<StatusKey, StatusPreset> = {
  foresightStep: {
    key: "foresightStep",
    side: "buff",
    durationTurns: 2,
    spRegenMod: 0,
    auraKey: VFX_KEYS.orbitRunesTeal,
    eorPulse: true,
    auxKeys: [VFX_KEYS.wedgeClock],
  },
  ironPulse: {
    key: "ironPulse",
    side: "buff",
    durationTurns: 2,
    spRegenMod: +1,
    auraKey: VFX_KEYS.steelFiligreeShimmer,
    eorPulse: true,
    auxKeys: [VFX_KEYS.wedgeClock, VFX_KEYS.spSiphonTick],
  },
  defiantStand: {
    key: "defiantStand",
    side: "buff",
    durationTurns: 2,
    spRegenMod: 0,
    auraKey: VFX_KEYS.guardCrestGlow,
    eorPulse: true,
    auxKeys: [VFX_KEYS.braceSway, VFX_KEYS.wedgeClock],
  },
  rageForetold: {
    key: "rageForetold",
    side: "buff",
    durationTurns: 2,
    spRegenMod: +1,
    auraKey: VFX_KEYS.armorAuraSteel,
    eorPulse: true,
    auxKeys: [VFX_KEYS.wedgeClock],
  },
  bolster: {
    key: "bolster",
    side: "buff",
    durationTurns: 2,
    spRegenMod: +1,
    auraKey: VFX_KEYS.armorAuraSteel,
    eorPulse: true,
    auxKeys: [VFX_KEYS.wedgeClock],
  },
  wardingRoar: {
    key: "wardingRoar",
    side: "buff",
    durationTurns: 2,
    spRegenMod: +1,
    auraKey: VFX_KEYS.armorAuraSteel,
    eorPulse: true,
    auxKeys: [VFX_KEYS.wedgeClock],
  },
  curse: {
    key: "curse",
    side: "debuff",
    durationTurns: 2,
    spRegenMod: -1,
    auraKey: VFX_KEYS.miasmaCoil,
    eorPulse: true,
    auxKeys: [VFX_KEYS.regenDownRune, VFX_KEYS.wedgeClock],
  },
} as const;

export const STATUS_KEYS = Object.keys(STATUS_REGISTRY) as StatusKey[];
