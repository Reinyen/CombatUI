// =======================================
// File: src/ui/components/SpCluster.tsx
// SP centerpiece: animated gem + readout
// =======================================

type Props = {
  sp: number;
  max: number;
};

export function SpCluster({ sp, max }: Props) {
  return (
    <div className="spc" data-sp-anchor="true" title="Shared Spirit Power">
      <div className="spc__halo" aria-hidden="true" />
      <div className="spc__gem" aria-hidden="true">
        <div className="spc__gem-core" />
        <div className="spc__gem-glint" />
      </div>

      <div className="spc__readout">
        <div className="spc__label">SP</div>
        <div className="spc__value">
          <span className="spc__value-num">{sp}</span>
          <span className="spc__value-sep">/</span>
          <span className="spc__value-max">{max}</span>
        </div>
      </div>

      {/* Decorative aether conduits (idle) */}
      <svg className="spc__veins" viewBox="0 0 120 48" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <linearGradient id="spcVein" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(47,217,199,0.0)" />
            <stop offset="50%" stopColor="rgba(47,217,199,0.45)" />
            <stop offset="100%" stopColor="rgba(47,217,199,0.0)" />
          </linearGradient>
        </defs>
        <path d="M4,10 C24,6 36,14 60,10 C84,6 96,14 116,10" stroke="url(#spcVein)" strokeWidth="1.6" fill="none" />
        <path d="M4,38 C24,34 36,42 60,38 C84,34 96,42 116,38" stroke="url(#spcVein)" strokeWidth="1.2" fill="none" />
      </svg>
    </div>
  );
}
