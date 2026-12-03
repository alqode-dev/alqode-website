// The ID card on its strap. A short chain of points (Verlet: each point keeps
// its own momentum), the card hanging off the end as one long stick. The strap
// is elastic: pull it and it gives, with more and more resistance, and let go
// and it snaps back.

type Pt = { x: number; y: number; px: number; py: number; w: number };

const SEG = 9;
const TICK = 1000 / 60; // the physics runs at 60 steps a second on every screen

export class Lanyard {
  private pts: Pt[] = [];
  private top: Pt;
  private bottom: Pt;
  private seg = 10;
  private h = 100;
  private cx = 0;
  private y0 = -40;
  private restY = 0;
  private grab: { f: number; x: number; y: number } | null = null;
  private k = 1; // how far the strap is stretched, 1 = at rest
  private kv = 0;
  private clock = 0;
  asleep = true;

  constructor() {
    this.top = { x: 0, y: 0, px: 0, py: 0, w: 0.5 };
    this.bottom = { ...this.top, w: 0.35 };
  }

  /** cx: strap anchor, restY: where the card's top edge hangs, h: card height */
  layout(cx: number, restY: number, h: number) {
    this.cx = cx;
    this.restY = restY;
    this.h = h;
    this.seg = (restY - this.y0) / SEG;
    this.rest();
  }

  rest() {
    this.pts = [];
    for (let i = 0; i <= SEG; i++) {
      const y = this.y0 + i * this.seg;
      this.pts.push({ x: this.cx, y, px: this.cx, py: y, w: i === 0 ? 0 : 1 });
    }
    this.top = this.pts[SEG];
    this.top.w = 0.5;
    this.bottom = { x: this.cx, y: this.restY + this.h, px: this.cx, py: this.restY + this.h, w: 0.35 };
    this.grab = null;
    this.k = 1;
    this.kv = 0;
    this.asleep = true;
  }

  nudge(vx: number, vy: number) {
    this.bottom.px -= vx;
    this.bottom.py -= vy;
    this.asleep = false;
  }

  hold(x: number, y: number) {
    const f = Math.min(1, Math.max(0, (y - this.top.y) / this.h));
    this.grab = { f, x, y };
    this.asleep = false;
  }
  move(x: number, y: number) {
    if (this.grab) {
      this.grab.x = x;
      this.grab.y = y;
    }
  }
  release() {
    this.grab = null;
  }
  get held() {
    return this.grab !== null;
  }
  get stretch() {
    return this.k;
  }

  step(now: number) {
    if (this.asleep) {
      this.clock = now;
      return;
    }
    if (now - this.clock > 120) this.clock = now - TICK;
    for (let n = 0; n < 6 && now - this.clock >= TICK * 0.75; n++) {
      this.clock += TICK;
      this.tick();
    }
  }

  private tick() {
    const all = [...this.pts, this.bottom];
    for (const p of all) {
      if (p.w === 0) continue;
      // a snap back must not fire the card off the screen
      const cap = this.grab ? 60 : 26;
      const vx = Math.max(-cap, Math.min(cap, (p.x - p.px) * 0.985));
      const vy = Math.max(this.grab ? -cap : -11, Math.min(cap, (p.y - p.py) * 0.985));
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy + 0.62;
    }

    // how far is the strap being asked to stretch, and how far does it agree to
    const long = this.seg * SEG;
    if (this.grab) {
      const ux = (this.bottom.x - this.top.x) / this.h;
      const uy = (this.bottom.y - this.top.y) / this.h;
      const tx = this.grab.x - ux * this.grab.f * this.h;
      const ty = this.grab.y - uy * this.grab.f * this.h;
      const over = Math.max(0, Math.hypot(tx - this.cx, ty - this.y0) - long);
      const room = long * 1.6 + 90;
      const want = 1 + over / (1 + over / room) / long;
      this.kv = (want - this.k) * 0.5;
      this.k += this.kv;
    } else {
      this.kv = (this.kv + (1 - this.k) * 0.2) * 0.8;
      this.k = Math.max(0.94, this.k + this.kv);
      if (Math.abs(this.k - 1) < 0.0005 && Math.abs(this.kv) < 0.0005) this.k = 1;
    }
    const seg = this.seg * this.k;

    const link = (a: Pt, b: Pt, len: number, slack: boolean) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.001;
      if (slack && d < len) return;
      const c = (d - len) / d / (a.w + b.w || 1);
      a.x += dx * c * a.w;
      a.y += dy * c * a.w;
      b.x -= dx * c * b.w;
      b.y -= dy * c * b.w;
    };
    for (let n = 0; n < 14; n++) {
      for (let i = 0; i < SEG; i++) link(this.pts[i], this.pts[i + 1], seg, true);
      link(this.top, this.bottom, this.h, false);
      if (this.grab) {
        const { f, x, y } = this.grab;
        const gx = this.top.x + (this.bottom.x - this.top.x) * f;
        const gy = this.top.y + (this.bottom.y - this.top.y) * f;
        const ex = (x - gx) * 0.28;
        const ey = (y - gy) * 0.28;
        this.top.x += ex;
        this.top.y += ey;
        this.bottom.x += ex;
        this.bottom.y += ey;
      }
    }
    // settle
    if (!this.grab) {
      const e =
        Math.abs(this.bottom.x - this.bottom.px) +
        Math.abs(this.bottom.y - this.bottom.py) +
        Math.abs(this.top.x - this.top.px) +
        Math.abs(this.k - 1) +
        Math.abs(this.bottom.x - this.cx) * 0.02;
      if (e < 0.03) this.asleep = true;
    }
  }

  get pose() {
    const dx = this.bottom.x - this.top.x;
    const dy = this.bottom.y - this.top.y;
    return {
      x: this.top.x - this.cx,
      y: this.top.y - this.restY,
      angle: Math.atan2(-dx, dy),
      spin: Math.max(-1, Math.min(1, (this.bottom.x - this.bottom.px) / 18)),
    };
  }

  /** a smooth SVG path through the strap */
  path(): string {
    const p = this.pts;
    const n = p.length - 1;
    let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`;
    for (let i = 1; i < n; i++) {
      const mx = (p[i].x + p[i + 1].x) / 2;
      const my = (p[i].y + p[i + 1].y) / 2;
      d += ` Q${p[i].x.toFixed(1)} ${p[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    return d + ` L${p[n].x.toFixed(1)} ${p[n].y.toFixed(1)}`;
  }
}
