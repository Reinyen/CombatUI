// =======================================
// File: src/domain/rng.ts
// =======================================

import type { RngState } from "./combatTypes";

/**
 * Create a deterministic RNG state from a given seed.
 * We normalize the seed into a 32-bit unsigned int.
 */
export function initRng(seed: number): RngState {
  const normalizedSeed = (seed | 0) >>> 0;
  return {
    seed: normalizedSeed,
    drawIndex: 0,
    internalState: normalizedSeed || 1, // avoid 0 internal state
  };
}

/**
 * Simple 32-bit LCG PRNG step.
 * Returns new state + float in [0, 1).
 */
export function rngNext(state: RngState): { state: RngState; value: number } {
  const nextInternal = (state.internalState * 1664525 + 1013904223) >>> 0;
  const nextDrawIndex = state.drawIndex + 1;

  const nextState: RngState = {
    seed: state.seed,
    drawIndex: nextDrawIndex,
    internalState: nextInternal,
  };

  const value = nextInternal / 0xffffffff;

  return { state: nextState, value };
}

/**
 * Random integer in [minInclusive, maxExclusive).
 */
export function rngInt(
  state: RngState,
  minInclusive: number,
  maxExclusive: number
): { state: RngState; value: number } {
  if (maxExclusive <= minInclusive) {
    throw new Error("rngInt: maxExclusive must be > minInclusive");
  }

  const { state: nextState, value } = rngNext(state);
  const span = maxExclusive - minInclusive;
  const intValue = minInclusive + Math.floor(value * span);

  return { state: nextState, value: intValue };
}

/**
 * Fisher–Yates shuffle using our RNG, returns a new array.
 */
export function rngShuffle<T>(
  state: RngState,
  items: T[]
): { state: RngState; result: T[] } {
  const arr = items.slice();
  let rngState = state;

  for (let i = arr.length - 1; i > 0; i--) {
    const { state: s, value: j } = rngInt(rngState, 0, i + 1);
    rngState = s;
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }

  return { state: rngState, result: arr };
}

/**
 * Random choice from a non-empty array.
 */
export function rngChoice<T>(
  state: RngState,
  items: T[]
): { state: RngState; value: T } {
  if (items.length === 0) {
    throw new Error("rngChoice: cannot choose from empty array");
  }
  const { state: nextState, value: index } = rngInt(state, 0, items.length);
  return { state: nextState, value: items[index] };
}
