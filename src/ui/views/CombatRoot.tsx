// =======================================
// File: src/ui/views/CombatRoot.tsx
// Mount VFX layers + Status FX hook + UI
// =======================================

import { useEffect, useMemo, useState } from "react";
import { useCombatController } from "../hooks/useCombatController";
import type { OfferedActionView } from "../../state/combatSelectors";
import { useAnimationSequencer } from "../anim/useAnimationSequencer";
import { useStatusFx } from "../anim/useStatusFx";
import { Stage } from "./Stage";
import { ActionCard } from "../components/ActionCard";
import { FloatersOverlay } from "../anim/Floaters";
import { SpToast } from "../components/SpToast";
import { TitleWordmark } from "../components/TitleWordmark";
import { SpCluster } from "../components/SpCluster";
import { CanvasParticleLayer } from "../anim/layers/CanvasParticleLayer";
import { SVGLayer } from "../anim/layers/SVGLayer";

type TargetMode = "single-enemy" | "self" | "party" | "all-enemies";
type TargetingState =
  | { activeActionId: string; mode: TargetMode; side: "enemy" | "party" }
  | { activeActionId: null; mode: null; side: null };
const idleTargeting: TargetingState = { activeActionId: null, mode: null, side: null };

export function CombatRoot() {
  const [selectedEnemyId, setSelectedEnemyId] = useState<string | null>(null);
  const [targeting, setTargeting] = useState<TargetingState>(idleTargeting);
  const [flashSide, setFlashSide] = useState<"enemy" | "party" | null>(null);

  const {
    combat,
    roundNumber,
    phase,
    sharedSp,
    timeline,
    partyUnits,
    enemyUnits,
    offeredActions,
    plannedActions,
    combatLog,
    stageBanner,
    canCommit,
    actions,
  } = useCombatController();

  useAnimationSequencer(combat, actions.dispatch);
  useStatusFx(combat);

  const plannedMap = useMemo(() => {
    const map = new Map<string, number[]>();
    plannedActions.forEach((p, idx) => {
      const list = map.get(p.instance.actionId) ?? [];
      list.push(idx);
      map.set(p.instance.actionId, list);
    });
    return map;
  }, [plannedActions]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && targeting.activeActionId) setTargeting(idleTargeting);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [targeting.activeActionId]);

  useEffect(() => {
    if (!flashSide) return;
    const t = window.setTimeout(() => setFlashSide(null), 420);
    return () => window.clearTimeout(t);
  }, [flashSide]);

  const beginTargeting = (actionId: string, mode: TargetMode) => {
    if (mode === "single-enemy") {
      setTargeting({ activeActionId: actionId, mode, side: "enemy" });
    } else if (mode === "party" || mode === "self") {
      setFlashSide("party");
      actions.planAction(actionId);
    } else if (mode === "all-enemies") {
      setFlashSide("enemy");
      actions.planAction(actionId);
    } else {
      actions.planAction(actionId);
    }
  };

  const handleEnemyClick = (id: string) => {
    if (phase === "planning" && targeting.activeActionId && targeting.mode === "single-enemy") {
      actions.planAction(targeting.activeActionId, id);
      setTargeting(idleTargeting);
      setSelectedEnemyId(id);
      return;
    }
    setSelectedEnemyId((prev) => (prev === id ? null : id));
  };

  const handleActionClick = (view: OfferedActionView) => {
    if (phase !== "planning") return;
    if (!view.isAffordable) return;
    const def = view.definition as { id: string; targetMode: TargetMode };
    beginTargeting(def.id, def.targetMode);
  };

  const handleUnplanClick = (index: number) => actions.unplanAction(index);
  const handleClearClick = () => actions.clearPlan();
  const handleAttackClick = () => { if (canCommit) actions.commitPlan(); };

  const stageHint =
    targeting.activeActionId && targeting.mode === "single-enemy"
      ? "Select a target… (Esc to cancel)"
      : flashSide === "enemy"
      ? "All enemies targeted"
      : flashSide === "party"
      ? "All allies targeted"
      : null;

  return (
    <div className="combat-root">
      {/* Global VFX layers */}
      <SVGLayer />
      <CanvasParticleLayer />

      {/* Overlays */}
      <FloatersOverlay combat={combat} />
      <SpToast combat={combat} />

      {/* Header */}
      <header className="tfd-header">
        <div className="tfd-header__left"><TitleWordmark /></div>
        <div className="tfd-header__center"><SpCluster sp={sharedSp} max={12} /></div>
        <div className="tfd-header__right">
          <div className="tfd-meta">
            <span className="tfd-meta__item">
              <span className="tfd-meta__label">ROUND</span>
              <span className="tfd-meta__value">{roundNumber}</span>
            </span>
            <span className="tfd-meta__sep" />
            <span className="tfd-meta__item">
              <span className="tfd-meta__label">PHASE</span>
              <span className="tfd-meta__value">{phase === "planning" ? "PLANNING" : phase.toUpperCase()}</span>
            </span>
          </div>
        </div>
      </header>

      {/* Stage */}
      <Stage banner={stageBanner ?? null} hint={stageHint} />

      {/* Timeline */}
      <section className="combat-timeline">
        <div className="combat-timeline__label">Timeline</div>
        <div className="combat-timeline__strip">
          {timeline.map((entry) => (
            <span
              key={entry.unitId}
              className={[
                "timeline-token",
                entry.side === "party" ? "timeline-token--party" : "timeline-token--enemy",
                entry.isCurrent ? "timeline-token--current" : "",
                entry.isDead ? "timeline-token--dead" : "",
              ].filter(Boolean).join(" ")}
            >
              {entry.name}
            </span>
          ))}
        </div>
      </section>

      {/* Main three-column layout */}
      <main className="combat-main">
        {/* Party Panel */}
        <section className={"combat-panel combat-panel--party" + (flashSide === "party" ? " side-flash--ally" : "")}>
          <h2 className="combat-panel__title">Party</h2>
          <div className="combat-panel__body">
            {partyUnits.map((unit) => (
              <div
                key={unit.id}
                className={[
                  "unit-card",
                  targeting.activeActionId && targeting.side === "party" ? "target-pulse target-pulse--ally" : "",
                  unit.hp <= 0 ? "unit-card--dead" : "",
                ].filter(Boolean).join(" ")}
                data-unit-anchor={unit.id}
              >
                <div className="unit-card__name">{unit.name}</div>
                <div className="unit-card__bars">
                  <div className="bar bar--hp">HP {unit.hp} / {unit.maxHp}</div>
                  <div className="bar bar--guard">Shield {unit.shield} • Armor {unit.armor}</div>
                </div>
                <div className="unit-card__stats">SPD {unit.spd} • CON {unit.con}</div>
                {/* Status auras mount inside this card via .status-aura-host */}
              </div>
            ))}
          </div>
        </section>

        {/* Actions Panel */}
        <section className="combat-panel combat-panel--actions">
          <h2 className="combat-panel__title">Actions</h2>
          <div className="combat-panel__body">
            <div className="actions-grid">
              {offeredActions.map((view) => {
                const def = view.definition as { id: string; ownerId?: string; costSP: number; targetMode: TargetMode };
                const ownerName = def.ownerId && combat.units[def.ownerId]
                  ? combat.units[def.ownerId].name
                  : "Unknown";

                const disabled = !view.isAffordable || phase !== "planning";
                const disabledLabel = !view.isAffordable
                  ? `Insufficient SP: Need ${def.costSP}`
                  : phase !== "planning"
                  ? "Not in Planning phase"
                  : "";

                const plannedMapLocal = plannedMap.get(def.id) ?? [];
                const isPlanned = plannedMapLocal.length > 0;
                const isTargeting = targeting.activeActionId === def.id;

                return (
                  <ActionCard
                    key={def.id}
                    view={view}
                    ownerName={ownerName}
                    disabled={disabled}
                    disabledLabel={disabledLabel}
                    isPlanned={isPlanned}
                    plannedIndex={isPlanned ? plannedMapLocal[0] : undefined}
                    plannedCount={plannedMapLocal.length || 0}
                    isTargeting={isTargeting}
                    onClick={() => handleActionClick(view)}
                  />
                );
              })}
            </div>

            <div className="actions-queue">
              <div className="actions-queue__title">Planned Queue</div>
              <div className="actions-queue__list">
                {plannedActions.length === 0 && (
                  <div className="actions-queue__item actions-queue__item--empty">
                    No actions planned.
                  </div>
                )}
                {plannedActions.map((view, index) => {
                  const actionName = view.action?.name ?? view.instance.actionId;
                  const targetText = view.targetName ? ` → ${view.targetName}` : "";
                  return (
                    <div
                      key={view.instance.selectedIndex}
                      className="actions-queue__item"
                      onClick={() => handleUnplanClick(index)}
                      title="Click to unplan"
                    >
                      {index + 1}. {view.ownerName} — {actionName}{targetText}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="actions-controls">
              <button className="btn btn--primary" onClick={handleAttackClick} disabled={!canCommit}>
                Attack
              </button>
              <button className="btn btn--secondary" onClick={handleClearClick}>
                Clear
              </button>
            </div>
          </div>
        </section>

        {/* Enemies Panel */}
        <section className={"combat-panel combat-panel--enemies" + (flashSide === "enemy" ? " side-flash--enemy" : "")}>
          <h2 className="combat-panel__title">Enemies</h2>
          <div className="combat-panel__body">
            {enemyUnits.map((unit) => {
              const isDead = unit.hp <= 0;
              const pulseEligible = targeting.activeActionId && targeting.side === "enemy" && !isDead;

              return (
                <div
                  key={unit.id}
                  className={[
                    "unit-card",
                    "unit-card--enemy",
                    pulseEligible ? "target-pulse target-pulse--enemy" : "",
                    isDead ? "unit-card--dead" : "",
                  ].filter(Boolean).join(" ")}
                  data-unit-anchor={unit.id}
                  onClick={() => phase === "planning" && handleEnemyClick(unit.id)}
                  role={pulseEligible ? "button" : undefined}
                  tabIndex={pulseEligible ? 0 : -1}
                  aria-disabled={isDead ? "true" : "false"}
                  aria-label={pulseEligible ? `Select target ${unit.name}` : unit.name}
                >
                  <div className="unit-card__name">{unit.name}</div>
                  <div className="unit-card__bars">
                    <div className="bar bar--hp">HP {unit.hp} / {unit.maxHp}</div>
                    <div className="bar bar--guard">Shield {unit.shield} • Armor {unit.armor}</div>
                  </div>
                  {/* Status auras mount via .status-aura-host */}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Combat Log */}
      <section className="combat-log">
        <h2 className="combat-log__title">Combat Log</h2>
        <div className="combat-log__body">
          {combatLog.map((entry) => (
            <div key={entry.id} className="combat-log__entry">
              {entry.text}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
