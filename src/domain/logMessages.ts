// =======================================
// File: src/domain/logMessages.ts
// =======================================

import type { CombatLogEntry, LogEntryKind } from "./combatTypes";
import { SP_MAX } from "./constants";

function makeEntry(
  id: string,
  kind: LogEntryKind,
  round: number,
  text: string
): CombatLogEntry {
  return { id, kind, round, text };
}

function formatSigned(value: number): string {
  if (value > 0) return `+${value}`;
  if (value < 0) return `${value}`;
  return "0";
}

function formatMods(mods: number): string {
  if (mods > 0) return `+${mods}`;
  if (mods < 0) return `-${Math.abs(mods)}`;
  return "±0";
}

// --- Round markers ---

export function makeRoundStartLog(
  id: string,
  round: number,
  roundSeed: number
): CombatLogEntry {
  const text = `--- Round ${round} Start (seed ${roundSeed}) ---`;
  return makeEntry(id, "roundStart", round, text);
}

export function makeRoundEndLog(
  id: string,
  round: number
): CombatLogEntry {
  const text = `--- Round ${round} End ---`;
  return makeEntry(id, "roundEnd", round, text);
}

// --- Planning logs ---

export function makePlanLog(
  id: string,
  round: number,
  actionName: string,
  costSp: number
): CombatLogEntry {
  const text = `Plan: +${actionName} (SP -${costSp})`;
  return makeEntry(id, "plan", round, text);
}

export function makeUnplanLog(
  id: string,
  round: number,
  actionName: string,
  costSp: number
): CombatLogEntry {
  const text = `Unplan: ${actionName} (SP +${costSp})`;
  return makeEntry(id, "unplan", round, text);
}

// --- Action execution logs ---

export function makeActionHeaderLog(
  id: string,
  round: number,
  actorName: string,
  actionName: string,
  targetList: string
): CombatLogEntry {
  const text = `${actorName} — ${actionName} → ${targetList}`;
  return makeEntry(id, "actionHeader", round, text);
}

export function makeActionResultLog(
  id: string,
  round: number,
  targetName: string,
  deltaShield: number,
  deltaArmor: number,
  deltaHp: number
): CombatLogEntry {
  const shieldText = formatSigned(deltaShield);
  const armorText = formatSigned(deltaArmor);
  const hpText = formatSigned(deltaHp);

  const text = `${targetName}: ${shieldText} Shield, ${armorText} Armor, ${hpText} HP`;
  return makeEntry(id, "actionResult", round, text);
}

export function makeFizzleLog(
  id: string,
  round: number,
  actorName: string,
  actionName: string
): CombatLogEntry {
  const text = `${actorName} — ${actionName} fizzles (no targets)`;
  return makeEntry(id, "fizzle", round, text);
}

export function makeDefeatLog(
  id: string,
  round: number,
  unitName: string
): CombatLogEntry {
  const text = `${unitName} defeated`;
  return makeEntry(id, "defeat", round, text);
}

// --- SP economy logs ---

export function makeSpChangeLog(
  id: string,
  round: number,
  net: number,
  base: number,
  mods: number,
  newSp: number
): CombatLogEntry {
  const netText = net >= 0 ? `+${net}` : `${net}`;
  const modsText = formatMods(mods);
  const text = `SP: ${netText} [base ${base}, mods ${modsText}] → ${newSp}/${SP_MAX}`;
  return makeEntry(id, "spChange", round, text);
}

/**
 * Header micro-toast text:
 *   SP +{net} (4 {mods})
 * where {mods} is +y, -y, or ±0
 */
export function formatSpHeaderToast(net: number, mods: number): string {
  const netText = net >= 0 ? `+${net}` : `${net}`;
  const modsText = formatMods(mods);
  return `SP ${netText} (4 ${modsText})`;
}
