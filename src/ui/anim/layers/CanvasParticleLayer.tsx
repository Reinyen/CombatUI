// =======================================
// File: src/ui/anim/layers/CanvasParticleLayer.tsx
// Fullscreen canvas + pooled particles (discs + streaks)
// =======================================

import { useEffect, useRef } from "react";

type Shape = "disc" | "streak";

export type ParticleOptions = {
  x: number;
  y: number;
  vx: number;     // px/ms
  vy: number;     // px/ms
  life: number;   // ms
  size: number;   // for disc: radius px; for streak: length px
  color: string;  // rgba(...)
  gravity: number;
  drag: number;   // 0..1 per ms
  fade: number;   // alpha decay factor
  shape?: Shape;
  stroke?: number; // streak lineWidth
};

type Particle = Required<ParticleOptions> & { t: number; alive: boolean; };

export type CanvasAPI = {
  spawnBurst(opts: Partial<ParticleOptions> & { x: number; y: number; count?: number }): void;
  clear(): void;
};

let _api: CanvasAPI | null = null;
export function getCanvasAPI(): CanvasAPI | null { return _api; }

export function CanvasParticleLayer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runningRef = useRef(false);
  const particlesRef = useRef<Particle[]>([]);
  const poolRef = useRef<Particle[]>([]);
  const rafIdRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  const fit = () => {
    const canvas = canvasRef.current!;
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const ensureLoop = () => {
    if (runningRef.current) return;
    runningRef.current = true;
    lastTsRef.current = null;
    rafIdRef.current = requestAnimationFrame(loop);
  };

  const stopLoop = () => {
    runningRef.current = false;
    if (rafIdRef.current != null) cancelAnimationFrame(rafIdRef.current);
    rafIdRef.current = null;
    lastTsRef.current = null;
  };

  const loop = (ts: number) => {
    if (!runningRef.current) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const last = lastTsRef.current ?? ts;
    const dt = Math.min(32, ts - last);
    lastTsRef.current = ts;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const arr = particlesRef.current;
    let aliveCount = 0;

    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      if (!p.alive) continue;

      p.t += dt;
      if (p.t >= p.life) { p.alive = false; poolRef.current.push(p); continue; }

      p.vx *= Math.max(0, 1 - p.drag * dt);
      p.vy = p.vy + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const alpha = Math.max(0, 1 - (p.t / p.life)) * Math.max(0, 1 - p.fade * p.t);
      if (alpha <= 0) { p.alive = false; poolRef.current.push(p); continue; }

      ctx.globalAlpha = alpha;

      if (p.shape === "streak") {
        // draw short line opposite velocity (gives motion direction)
        const len = p.size;
        const mag = Math.hypot(p.vx, p.vy) || 0.001;
        const nx = (p.vx / mag) * len;
        const ny = (p.vy / mag) * len;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.stroke;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - nx, p.y - ny);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      aliveCount++;
    }

    if (aliveCount !== arr.length) {
      particlesRef.current = arr.filter(p => p.alive);
    }

    if (aliveCount > 0) {
      rafIdRef.current = requestAnimationFrame(loop);
    } else {
      stopLoop();
    }
  };

  const api: CanvasAPI = {
    spawnBurst: (opts) => {
      const {
        x, y,
        count = 16,
        vx = 0, vy = 0,
        life = 720,
        size = 10,         // default for streak (length); for disc we override
        color = "rgba(233,237,242,0.9)",
        gravity = 0.0006,
        drag = 0.001,
        fade = 0.0015,
        shape = "streak",
        stroke = 1.6,
      } = opts;

      for (let i = 0; i < count; i++) {
        const p = (poolRef.current.pop() ?? defaultParticle()) as Particle;
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.06 + Math.random() * 0.22;

        p.x = x; p.y = y;
        p.vx = vx + Math.cos(angle) * speed;
        p.vy = vy + Math.sin(angle) * speed;
        p.life = life * (0.85 + Math.random() * 0.3);
        p.size = shape === "disc"
          ? (2.0 + Math.random() * 2.0)         // disc radius
          : (size * (0.7 + Math.random() * 0.6)); // streak length
        p.color = color;
        p.gravity = gravity; p.drag = drag; p.fade = fade;
        p.shape = shape;
        p.stroke = stroke;
        p.t = 0; p.alive = true;

        particlesRef.current.push(p);
      }
      ensureLoop();
    },
    clear: () => {
      particlesRef.current.length = 0;
      poolRef.current.length = 0;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d")!;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      stopLoop();
    },
  };

  useEffect(() => {
    _api = api;
    const r1 = requestAnimationFrame(fit);
    const onResize = () => fit();
    const onVis = () => { if (!document.hidden && particlesRef.current.length > 0) ensureLoop(); };
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      _api = null;
      cancelAnimationFrame(r1);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
      stopLoop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas className="vfx-canvas-layer" ref={canvasRef} />;
}

function defaultParticle(): Particle {
  return {
    x: 0, y: 0, vx: 0, vy: 0,
    life: 700, size: 10,
    color: "rgba(233,237,242,0.9)",
    gravity: 0.0006, drag: 0.001, fade: 0.0015,
    shape: "streak", stroke: 1.6,
    t: 0, alive: false,
  };
}
