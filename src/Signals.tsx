import { useEffect, useRef } from 'react';

const tau = Math.PI * 2;
const colors = ['#ff912b', '#c9985e', '#4eff82', '#e6e1d4'];
const fract = (x: number) => x - Math.floor(x);
const rand = (n: number) => fract(Math.sin(n * 79.34 + 8) * 43758.545);
const clamp = (x: number) => Math.max(0, Math.min(1, x));

function stream(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, mx: number, my: number) {
  const cell = w < 650 ? 4 : 5;
  const beat = Math.round((w < 650 ? 98 : 156) / cell);
  const offset = t * beat * 1.55;
  ctx.fillStyle = '#e6e1d430';
  for (let i = 0; i < w / cell + 2; i++) {
    const u = i + offset;
    const x = i * cell - fract(offset) * cell;
    if (Math.floor(u) % beat === 0) ctx.fillRect(x, 0, 1, h);
  }
  for (let lane = 0; lane < 2; lane++) {
    const mid = h * (lane ? 0.759 : 0.241);
    for (let i = 0; i < w / cell + 2; i++) {
      const u = i + offset * (lane ? 0.77 : 1) + lane * 11;
      const x = i * cell - fract(u) * cell;
      const k = Math.floor(u),
        beatPhase = fract(k / beat);
      const spike = Math.exp(-beatPhase * 7);
      const noise = rand(k + lane);
      const lift = mx < 0 ? 0 : Math.exp(-(((x / w - mx) * 10) ** 2)) * (1 - Math.abs(mid / h - my));
      const envelope = lane
        ? 0.19 + 0.19 * Math.sin(0.12 * k) ** 2 + 0.24 * noise + 0.27 * spike
        : 0.27 + 0.64 * spike + 0.09 * noise;
      const amp = ((h * 0.225) / cell) * Math.min(1, envelope + 0.24 * lift);
      for (let j = 0; j <= amp; j++) {
        const a = (j * cell) / (h * 0.225);
        const hue = a < 0.1 + 0.1 * noise ? 0 : a < 0.32 + 0.08 * Math.sin(k * 0.4) ? 1 : lane ? 3 : 2;
        ctx.fillStyle = colors[hue];
        ctx.globalAlpha = 0.68 + 0.28 * rand(k * 45 + j);
        ctx.fillRect(x, mid + j * cell, cell - 1.3, cell - 1.3);
        if (j) ctx.fillRect(x, mid - j * cell, cell - 1.3, cell - 1.3);
      }
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f3f1df';
  ctx.fillRect(w / 2 - 1, 0, 2, h);
}

// The same points travel between four sets of 3D coordinates as the reader scrolls.
function positions(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const a = rand(i + 50),
      b = rand(i + 9000),
      c = rand(i + 51),
      d = rand(i + 72);
    const angle = tau * a,
      r = Math.sqrt(b),
      level = (i % 3) - 1;
    const cylinder = [Math.cos(angle) * r * 0.93, level * 0.54 + 0.34 * (c - 0.5), Math.sin(angle) * r * 0.93];
    const funnel = [Math.cos(angle) * (0.14 + b * 0.87), 0.94 - b * 1.78, Math.sin(angle) * (0.14 + b * 0.87)];
    const knot = [
      Math.cos(angle) * (0.73 + 0.24 * Math.cos(b * tau)),
      Math.sin(angle) * (0.73 + 0.24 * Math.cos(b * tau)),
      0.26 * Math.sin(b * tau) + 0.42 * Math.sin(3 * angle),
    ];
    const cube = [(a - 0.5) * 1.44, (b - 0.5) * 1.44, (c - 0.5) * 1.44];
    cube[i % 3] = d > 0.5 ? 0.72 : -0.72;
    return [cylinder, funnel, knot, cube];
  });
}
export default function Signals({ cloud = false, running = true }: { cloud?: boolean; running?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')!;
    const points = cloud ? positions(innerWidth < 700 ? 1550 : 3100) : [];
    let w = 0,
      h = 0,
      raf = 0,
      visible = false,
      last = 0,
      mx = -1,
      my = 0.5,
      progress = 0;
    const resize = () => {
      const scale = Math.min(2, devicePixelRatio);
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = w * scale;
      el.height = h * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      paint();
    };
    function paint() {
      const t = elapsed.current;
      ctx.clearRect(0, 0, w, h);
      if (!cloud) {
        stream(ctx, w, h, t, mx, my);
        return;
      }
      const k = Math.min(2, Math.floor(progress));
      let f = clamp((progress - k - 0.16) / 0.68);
      f = f * f * (3 - 2 * f);
      const yaw = t * 0.48 + (mx < 0 ? 0 : (mx - 0.5) * 0.6),
        pitch = -0.36 + (my - 0.5) * 0.44;
      const cs = Math.cos(yaw),
        sn = Math.sin(yaw),
        cp = Math.cos(pitch),
        sp = Math.sin(pitch);
      const size = Math.min(w, h) * 0.335;
      for (let i = 0; i < points.length; i++) {
        const p = points[i][k],
          q = points[i][k + 1];
        const spread = f * (1 - f) * 1.7;
        const x = p[0] + (q[0] - p[0]) * f + spread * Math.sin(i * 12 + t);
        const y = p[1] + (q[1] - p[1]) * f + spread * Math.cos(i * 7 + t);
        const z = p[2] + (q[2] - p[2]) * f;
        const depth = z * cs - x * sn;
        const zoom = 4 / (4 - depth * cp - y * sp);
        const dot = zoom * (w < 480 ? 2.1 : 2.9);
        ctx.globalAlpha = clamp(zoom * 1.9 - 1.15);
        ctx.fillStyle = colors[i % 3 === 0 ? 0 : i % 3 === 1 ? 2 : 3];
        ctx.fillRect(w / 2 + size * zoom * (x * cs + z * sn), h / 2 + size * zoom * (y * cp - depth * sp), dot, dot);
      }
      ctx.globalAlpha = 1;
    }
    function tick(now: number) {
      if (!visible) return;
      if (last) elapsed.current += Math.min(48, now - last) / 1000;
      last = now;
      paint();
      raf = requestAnimationFrame(tick);
    }
    function move(e: PointerEvent) {
      const r = el.getBoundingClientRect();
      mx = (e.clientX - r.left) / w;
      my = (e.clientY - r.top) / h;
    }
    function leave() {
      mx = -1;
      my = 0.5;
    }
    function scroll() {
      if (!cloud || !visible) return;
      const parent = el.closest('section')!;
      const rect = parent.getBoundingClientRect();
      progress = clamp(-rect.top / (rect.height - innerHeight)) * 3;
      if (!running) paint();
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      last = 0;
      scroll();
      if (visible && running) raf = requestAnimationFrame(tick);
    });
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    io.observe(el);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    if (cloud) addEventListener('scroll', scroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      removeEventListener('scroll', scroll);
    };
  }, [cloud, running]);
  return <canvas className="signal-canvas" ref={canvas} aria-hidden="true" />;
}
