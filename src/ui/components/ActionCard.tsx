// =======================================
// File: src/ui/components/ActionCard.tsx
// Action card with planned + targeting states
// =======================================

import { useState } from "react";
import type { OfferedActionView } from "../../state/combatSelectors";

type Props = {
  view: OfferedActionView;
  ownerName: string;
  disabled: boolean;
  disabledLabel?: string;
  isPlanned: boolean;
  plannedIndex?: number; // 0-based
  plannedCount?: number;
  isTargeting?: boolean; // NEW: visually mark "pick a target" mode
  onClick: () => void;
};

export function ActionCard({
  view,
  ownerName,
  disabled,
  disabledLabel,
  isPlanned,
  plannedIndex,
  plannedCount = 0,
  isTargeting = false,
  onClick,
}: Props) {
  const { definition: def } = view;
  const [rKey, setRKey] = useState(0);

  const handleClick = () => {
    if (disabled) return;
    setRKey((k) => k + 1);
    onClick();
  };

  const plannedBadge =
    isPlanned && typeof plannedIndex === "number"
      ? `Queued ${plannedIndex + 1}${plannedCount > 1 ? ` ×${plannedCount}` : ""}`
      : null;

  return (
    <button
      className={
        "action-card" +
        (disabled ? " action-card--disabled" : "") +
        (isPlanned ? " action-card--planned" : "") +
        (isTargeting ? " action-card--targeting" : "")
      }
      onClick={handleClick}
      disabled={disabled}
      title={disabled ? disabledLabel ?? "" : ""}
    >
      {plannedBadge && (
        <span className="queued-badge mono" aria-label="Planned badge">
          {plannedBadge}
        </span>
      )}

      <div className="action-card__name">{def.name}</div>

      <div className="action-card__meta">
        <span className="owner-chip">{ownerName}</span>
        <span className="sp-pill" aria-label={`${def.costSP} SP`}>
          <span className="sp-gem" aria-hidden="true" />
          {def.costSP} SP
        </span>
      </div>

      <div className="action-card__info">
        {def.type} • {def.targetMode} • {def.displayValue ?? def.value}
      </div>

      <span className="action-card__ripple" key={rKey} />
    </button>
  );
}
