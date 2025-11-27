// =======================================
// File: src/ui/components/SpToast.tsx
// End-of-round SP micro-toast
// =======================================

import { useEffect, useRef, useState } from "react";
import type { CombatState, CombatLogEntry } from "../../domain/combatTypes";

export function SpToast({ combat }: { combat: CombatState }) {
  const [visible, setVisible] = useState(false);
  const [text, setText] = useState<string>("");
  const lastSeenId = useRef<string | null>(null);
  const hideTimer = useRef<number | null>(null);

  useEffect(() => {
    const entries = combat.combatLog;
    if (entries.length === 0) return;

    // Find the last spChange entry
    for (let i = entries.length - 1; i >= 0; i--) {
      const e: CombatLogEntry = entries[i];
      if (e.kind === "spChange") {
        if (e.id !== lastSeenId.current) {
          lastSeenId.current = e.id;
          setText(e.text);
          setVisible(true);
          if (hideTimer.current) window.clearTimeout(hideTimer.current);
          hideTimer.current = window.setTimeout(() => setVisible(false), 2200);
        }
        break;
      }
    }

    return () => {
      if (hideTimer.current) {
        window.clearTimeout(hideTimer.current);
        hideTimer.current = null;
      }
    };
  }, [combat.combatLog]);

  return (
    <div className={"sp-toast" + (visible ? " sp-toast--show" : "")} aria-live="polite">
      <span className="sp-toast__gem" aria-hidden="true" />
      <span className="sp-toast__text mono">{text}</span>
    </div>
  );
}
