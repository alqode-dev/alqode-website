// The ID card on its strap. A short chain of points (Verlet: each point keeps
// its own momentum), the card hanging off the end as one long stick.

type Pt = { x: number; y: number; px: number; py: number; w: number };

const SEG = 9;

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

  step() {
    if (this.asleep) return;
    const all = [...this.pts, this.bottom];
    for (const p of all) {
      if (p.w === 0) continue;
      const vx = (p.x - p.px) * 0.985;
      const vy = (p.y - p.py) * 0.985;
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy + 0.62;
    }
    const link = (a: Pt, b: Pt, len: number, slack: boolean) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.001;
      if (slack && d < len) return;
      const k = (d - len) / d / (a.w + b.w || 1);
      a.x += dx * k * a.w;
      a.y += dy * k * a.w;
      b.x -= dx * k * b.w;
      b.y -= dy * k * b.w;
    };
    for (let n = 0; n < 14; n++) {
      for (let i = 0; i < SEG; i++) link(this.pts[i], this.pts[i + 1], this.seg, true);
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
  path(upTo = 1): string {
    const p = this.pts;
    const n = Math.max(1, Math.round((p.length - 1) * upTo));
    let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`;
    for (let i = 1; i < n; i++) {
      const mx = (p[i].x + p[i + 1].x) / 2;
      const my = (p[i].y + p[i + 1].y) / 2;
      d += ` Q${p[i].x.toFixed(1)} ${p[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    return d + ` L${p[n].x.toFixed(1)} ${p[n].y.toFixed(1)}`;
  }
}
