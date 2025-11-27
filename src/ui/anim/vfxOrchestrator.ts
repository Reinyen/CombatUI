// =======================================
// File: src/ui/anim/vfxOrchestrator.ts
// Step 2: universal HP damage (party+enemy) → shake+flash → directional blood
// =======================================

import type { CombatState, ResolutionEvent } from "../../domain/combatTypes";
import { sigilPulseAt, spotlightAt, stageHaloPop, unitPt, spPt, toneFromDeltas } from "./vfx/baseEffects";
import { playHpBloodLoss } from "./vfx/blood";
import { shakeFlashRed } from "./vfx/impact";
import { impactConstellation } from "./vfx/baseEffects";

const RM = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

export const vfxOrchestrator = {
  play(ev: ResolutionEvent, combat: CombatState) {
    switch (ev.kind) {
      case "actionHeader": {
        const actor = combat.units[ev.actorId];
        const p = unitPt(actor.id);
        if (p) sigilPulseAt(p);
        stageHaloPop(1.0);
        break;
      }

      case "advanceInitiative": {
        const actor = combat.units[ev.unitId];
        const p = unitPt(actor.id);
        if (p) spotlightAt(p);
        break;
      }

      case "perTarget": {
        const targetPt = unitPt(ev.targetId);
        if (!targetPt) break;

        const hp = Math.abs(ev.deltaHp || 0);
        const sh = Math.abs(ev.deltaShield || 0);
        const ar = Math.abs(ev.deltaArmor || 0);

        // Compute direction angle from actor → target if available
        let dirAngle: number | undefined = undefined;
        const actorId = (ev as any).actorId ?? (ev as any).sourceId;
        if (actorId) {
          const actorPt = unitPt(actorId);
          if (actorPt) {
            dirAngle = Math.atan2(targetPt.y - actorPt.y, targetPt.x - actorPt.x);
          }
        }

        if ((ev.deltaHp ?? 0) < 0 && hp > 0) {
          // Universal: both sides get the impact preset + directional blood
          shakeFlashRed(ev.targetId, hp);
          playHpBloodLoss(ev.targetId, hp, dirAngle);
        } else if (sh > 0) {
          // Shield-only impact
          const { tone, mag } = { tone: "shield" as const, mag: sh };
          const scaled = Math.min(6, Math.max(1, mag / 8));
          impactConstellation(targetPt, tone, scaled);
        } else if (ar > 0) {
          // Armor-only impact
          const { tone, mag } = { tone: "armor" as const, mag: ar };
          const scaled = Math.min(6, Math.max(1, mag / 8));
          impactConstellation(targetPt, tone, scaled);
        }
        break;
      }

      case "fizzle": {
        const p = spPt();
        if (p) impactConstellation(p, "neutral", 1.2);
        break;
      }

      case "defeat": {
        // Keep existing dissolve from Step 4 (handled elsewhere)
        break;
      }

      default:
        if (!RM()) stageHaloPop(0.6);
        break;
    }
  },
};
