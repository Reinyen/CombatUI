// =======================================
// File: src/ui/views/Stage.tsx
// Banner + optional UI hint (targeting)
// =======================================

type Props = {
  banner: string | null;
  hint?: string | null;
};

export function Stage({ banner, hint }: Props) {
  return (
    <section className="combat-stage">
      <div className="combat-stage__halo" aria-hidden="true" />
      <div className="combat-stage__text mono">
        {banner ?? "—"}
      </div>

      {hint && (
        <div className="combat-stage__hint" role="status" aria-live="polite">
          {hint}
        </div>
      )}

      {/* Reserved VFX overlay mount (future steps) */}
      <div className="combat-stage__vfx-layer" aria-hidden="true" />
    </section>
  );
}
