// =======================================
// File: src/ui/anim/layers/SVGLayer.tsx
// Fullscreen SVG overlay for rings/paths/glows + spotlight cone
// =======================================

import { useEffect, useRef } from "react";

export type SVGRingOptions = {
  x: number;
  y: number;
  radius: number;
  color: string;
  width?: number;
  duration?: number;
};

export type SVGPathOptions = {
  d: string;
  color: string;
  width?: number;
  duration?: number;
  dash?: number;
};

export type SweepConeOptions = {
  x: number;
  y: number;
  radius: number;
  angle: number;     // degrees total sweep
  color?: string;    // fill color
  duration?: number; // ms
  soften?: number;   // 0..1 extra blur
};

export type SVGAPI = {
  pulseRing(opts: SVGRingOptions): void;
  drawPath(opts: SVGPathOptions): void;
  sweepCone(opts: SweepConeOptions): void;
  clear(): void;
};

let _api: SVGAPI | null = null;
export function getSVGAPI(): SVGAPI | null { return _api; }

function sectorPath(cx: number, cy: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  const s = -a / 2;
  const e = a / 2;
  const x1 = cx + r * Math.cos(s);
  const y1 = cy + r * Math.sin(s);
  const x2 = cx + r * Math.cos(e);
  const y2 = cy + r * Math.sin(e);
  const largeArc = a > Math.PI ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

export function SVGLayer() {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const api: SVGAPI = {
    pulseRing: ({ x, y, radius, color, width = 2, duration = 420 }) => {
      const svg = svgRef.current!;
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.style.transformOrigin = `${x}px ${y}px`;
      svg.appendChild(g);

      const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      ring.setAttribute("cx", String(x));
      ring.setAttribute("cy", String(y));
      ring.setAttribute("r", String(Math.max(1, radius)));
      ring.setAttribute("fill", "none");
      ring.setAttribute("stroke", color);
      ring.setAttribute("stroke-width", String(width));
      ring.style.opacity = "0.95";
      ring.style.filter = "drop-shadow(0 0 14px rgba(0,0,0,0.5))";
      g.appendChild(ring);

      const anim = (g as any).animate(
        [
          { transform: "scale(0.88)", opacity: 0.0 },
          { transform: "scale(1.00)", opacity: 1.0, offset: 0.25 },
          { transform: "scale(1.18)", opacity: 0.0 },
        ],
        { duration, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
      );
      anim.addEventListener("finish", () => g.remove());
    },

    drawPath: ({ d, color, width = 2, duration = 680, dash = 200 }) => {
      const svg = svgRef.current!;
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", color);
      path.setAttribute("stroke-width", String(width));
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      path.setAttribute("stroke-dasharray", String(dash));
      path.setAttribute("stroke-dashoffset", String(dash));
      path.style.filter = "drop-shadow(0 0 10px rgba(0,0,0,0.45))";
      svg.appendChild(path);

      const draw = (path as any).animate(
        [{ strokeDashoffset: dash }, { strokeDashoffset: 0 }],
        { duration, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
      );
      draw.addEventListener("finish", () => {
        (path as any)
          .animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "linear", fill: "forwards" })
          .addEventListener("finish", () => path.remove());
      });
    },

    sweepCone: ({ x, y, radius, angle, color = "rgba(51,224,207,0.18)", duration = 480, soften = 0.3 }) => {
      const svg = svgRef.current!;
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.style.transformOrigin = `${x}px ${y}px`;
      svg.appendChild(g);

      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", sectorPath(x, y, radius, Math.max(20, Math.min(140, angle))));
      path.setAttribute("fill", color);
      path.style.filter = `blur(${soften * 6}px)`;
      path.style.opacity = "0";
      g.appendChild(path);

      (g as any).animate(
        [
          { transform: "rotate(-10deg) scale(0.96)", opacity: 0.0 },
          { transform: "rotate(0deg) scale(1.00)", opacity: 1.0, offset: 0.35 },
          { transform: "rotate(10deg) scale(1.02)", opacity: 0.0 },
        ],
        { duration, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
      ).addEventListener("finish", () => g.remove());
    },

    clear: () => {
      const svg = svgRef.current!;
      while (svg.firstChild) svg.removeChild(svg.firstChild);
    },
  };

  useEffect(() => {
    _api = api;
    return () => { _api = null; };
  }, []);

  return (
    <svg
      ref={svgRef}
      className="vfx-svg-layer"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
    />
  );
}
