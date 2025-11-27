// =======================================
// File: src/design/catalog/index.ts
// Barrel exports for catalog modules
// =======================================

export { ACTION_CATALOG, ACTION_IDS, getActionSpec } from "./actionCatalog";
export type {
  ActionId, ActionSpec, ActionType, ActionSide, TargetMode, ActionVfxRecipe,
} from "./actionCatalog";

export { STATUS_REGISTRY, STATUS_KEYS } from "./statusRegistry";
export type { StatusKey, StatusPreset, StatusSide } from "./statusRegistry";
