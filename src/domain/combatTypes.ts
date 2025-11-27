// =======================================
// File: src/domain/combatTypes.ts
// Core combat domain types (superset) + ResolutionEvent union (includes `statusApplied`)
// Safe to drop-in: adds types without removing project-specific fields.
// =======================================

/** Board side a unit belongs to. */
export type Side = "party" | "enemy";

/** Status (buff/debuff) attached to a unit. */
export type StatusEffect = {
  name: string;
  turnsRemaining: number;     // ticks at End of Round
  type: "buff" | "debuff";
  description?: string;
  spRegenMod?: number;        // optional economy modifier (used in EoR calc)
};

/** Party or Enemy unit. */
export type Unit = {
  id: string;
  name: string;
  side: Side;
  hp: number;
  maxHp: number;
  shield: number;
  armor: number;
  spd: number;
  con: number;
  buffs: StatusEffect[];
  debuffs: StatusEffect[];
  actions?: string[];         // action ids (party units only), if present
  // Optional caps for prototype; leave undefined if using global caps
  maxShield?: number;
  maxArmor?: number;
};

/** Timeline token state. */
export type TimelineEntry = {
  unitId: string;
  name: string;
  side: Side;
  spd: number;
  isCurrent?: boolean;
  isDead?: boolean;
};

/** High-level combat phases. */
export type Phase = "roundStart" | "planning" | "resolving" | "endRound";

/** Resolution script event stream (animation + state). */
export type ResolutionEvent =
  | {
      kind: "actionHeader";
      actorId: string;
      actionId: string;
      targetIds?: string[];   // optional precomputed targets (esp. buffs/aoe)
    }
  | {
      kind: "advanceInitiative";
      unitId: string;
    }
  | {
      kind: "perTarget";
      targetId: string;
      deltaHp?: number;       // negative = damage, positive = heal
      deltaShield?: number;   // negative = consumed
      deltaArmor?: number;    // negative = consumed
      actorId?: string;       // optional for directional VFX
    }
  | {
      kind: "fizzle";
      actorId: string;
      actionId: string;
    }
  | {
      kind: "defeat";
      unitId: string;
    }
  // ---- Added for persistent auras / status visuals ----
  | {
      kind: "statusApplied";
      unitId: string;
      statusName: string;         // canonical display name, e.g., "Iron Pulse"
      turnsRemaining: number;     // full duration on apply/refresh
      side: "buff" | "debuff";
    };

/** Log entry shown in the combat log. */
export type CombatLogEntry = {
  id: string;
  text: string;
};

/** Root combat state shape (UI-facing). */
export type CombatState = {
  phase: Phase;
  round: number;
  sharedSp: number;
  units: Record<string, Unit>;
  timeline: TimelineEntry[];
  pendingScript?: ResolutionEvent[] | null; // queued events to play
  playbackCursor?: number | null;          // index into script while playing
  combatLog: CombatLogEntry[];
  // Optional debug fields (safe ignore if not used)
  roundSeed?: string | number;
  rngDrawIndex?: number;
};
