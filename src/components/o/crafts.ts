// What I do, one craft per spin of the o. Each is shown by the o doing it, never by a label: a site builds itself, a
// shop takes an order, a mark is drawn, code types, a form fills itself, tools wire up, a lock closes, a ball bounces.
// Every drawing is a function of k (seconds since it landed) on a 720 x 720 square, the counter of the o. After `dur`
// seconds it is at rest and is not drawn again, so the page can sleep.

export type Craft = { id: string; kick: string; line: string; dur: number; draw: (x: CanvasRenderingContext2D, k: number, font: string) => void };

const EM = "#10b981";
const INK = "#eceef2";
const DIM = "rgba(236,238,242,.35)";
const DARK = "#060708";
const ease = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rr = (x: CanvasRenderingContext2D, l: number, t: number, w: number, h: number, r: number) => {
  x.beginPath();
  x.roundRect(l, t, w, h, r);
};
const rise = (x: CanvasRenderingContext2D, k: number, at: number, f: () => void) => {
  const e = ease((k - at) / 0.3);
  if (e <= 0) return;
  x.save();
  x.globalAlpha *= e;
  x.translate(0, (1 - e) * 34);
  f();
  x.restore();
};

export const CRAFTS: Craft[] = [
  {
    id: "websites",
    kick: "Websites",
    line: "Websites that do the work.",
    dur: 1.3,
    draw(x, k) {
      x.strokeStyle = DIM;
      x.lineWidth = 6;
      rr(x, 205, 96, 310, 528, 44);
      x.stroke();
      rise(x, k, 0.1, () => {
        x.fillStyle = INK;
        rr(x, 240, 140, 110, 22, 11);
        x.fill();
        x.fillStyle = DIM;
        rr(x, 430, 140, 50, 22, 11);
        x.fill();
      });
      rise(x, k, 0.35, () => {
        const g = x.createLinearGradient(0, 190, 0, 380);
        g.addColorStop(0, "#14a37a");
        g.addColorStop(1, "#063d2d");
        x.fillStyle = g;
        rr(x, 240, 186, 240, 190, 22);
        x.fill();
      });
      rise(x, k, 0.6, () => {
        x.fillStyle = INK;
        rr(x, 240, 400, 220, 26, 13);
        x.fill();
        x.fillStyle = DIM;
        rr(x, 240, 444, 170, 20, 10);
        x.fill();
      });
      rise(x, k, 0.85, () => {
        x.fillStyle = EM;
        rr(x, 240, 500, 170, 60, 30);
        x.fill();
      });
    },
  },
  {
    id: "stores",
    kick: "Online stores",
    line: "Shops that never close.",
    dur: 1.9,
    draw(x, k, font) {
      // a product, its price, Add; the order flies to the basket and the count ticks up
      rise(x, k, 0.05, () => {
        x.strokeStyle = DIM;
        x.lineWidth = 5;
        rr(x, 190, 170, 300, 410, 34);
        x.stroke();
        const g = x.createLinearGradient(0, 200, 0, 400);
        g.addColorStop(0, "#1e2228");
        g.addColorStop(1, "#121418");
        x.fillStyle = g;
        rr(x, 218, 198, 244, 200, 22);
        x.fill();
        // the product: a cup on a saucer, drawn plainly
        x.fillStyle = INK;
        rr(x, 296, 262, 88, 78, 14);
        x.fill();
        x.strokeStyle = INK;
        x.lineWidth = 10;
        x.beginPath();
        x.arc(392, 300, 20, -Math.PI / 2, Math.PI / 2);
        x.stroke();
        rr(x, 270, 350, 140, 14, 7);
        x.fill();
      });
      rise(x, k, 0.3, () => {
        x.fillStyle = INK;
        rr(x, 220, 420, 96, 30, 15);
        x.fill();
        x.fillStyle = DIM;
        rr(x, 220, 474, 150, 18, 9);
        x.fill();
      });
      const press = ease((k - 0.75) / 0.12) * (1 - ease((k - 0.9) / 0.15));
      rise(x, k, 0.5, () => {
        x.fillStyle = EM;
        x.save();
        x.translate(414, 520);
        x.scale(1 - press * 0.1, 1 - press * 0.1);
        rr(x, -56, -30, 112, 60, 30);
        x.fill();
        x.fillStyle = DARK;
        x.font = `500 30px ${font}`;
        x.textAlign = "center";
        x.fillText("Add", 0, 11);
        x.restore();
      });
      // the basket, top right
      const fly = ease((k - 0.9) / 0.5);
      const got = k > 1.4 ? 1 : 0;
      const pop = got ? 1 + 0.35 * Math.max(0, 1 - (k - 1.4) / 0.25) : 1;
      rise(x, k, 0.2, () => {
        x.save();
        x.translate(500, 150);
        x.strokeStyle = INK;
        x.lineWidth = 7;
        x.beginPath();
        x.moveTo(-34, -18);
        x.lineTo(34, -18);
        x.lineTo(24, 26);
        x.lineTo(-24, 26);
        x.closePath();
        x.stroke();
        x.beginPath();
        x.arc(0, -18, 20, Math.PI, 0);
        x.stroke();
        x.translate(30, -34);
        x.scale(pop, pop);
        x.fillStyle = got ? EM : "#2a2e34";
        x.beginPath();
        x.arc(0, 0, 24, 0, 7);
        x.fill();
        x.fillStyle = got ? DARK : INK;
        x.font = `600 28px ${font}`;
        x.textAlign = "center";
        x.fillText(String(got), 0, 10);
        x.restore();
      });
      if (fly > 0 && fly < 1) {
        x.fillStyle = EM;
        x.beginPath();
        x.arc(lerp(414, 520, fly), lerp(520, 120, fly) - Math.sin(fly * Math.PI) * 120, 16, 0, 7);
        x.fill();
      }
    },
  },
  {
    id: "design",
    kick: "Design",
    line: "Logos with attitude.",
    dur: 1.5,
    draw(x, k) {
      const p = ease(k / 1.0);
      x.lineCap = "round";
      x.strokeStyle = DIM;
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(190, 500);
      x.lineTo(260, 160);
      x.moveTo(540, 240);
      x.lineTo(460, 600);
      x.stroke();
      for (const [a, b] of [[260, 160], [460, 600]]) {
        x.fillStyle = INK;
        x.beginPath();
        x.arc(a, b, 11, 0, 7);
        x.fill();
      }
      x.beginPath();
      x.arc(360, 380, 250, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
      x.lineWidth = 8;
      x.strokeStyle = EM;
      x.stroke();
      x.strokeStyle = INK;
      x.lineWidth = 11;
      x.setLineDash([1100, 1100]);
      x.lineDashOffset = 1100 * (1 - p);
      x.beginPath();
      x.moveTo(190, 500);
      x.bezierCurveTo(260, 160, 460, 600, 540, 240);
      x.stroke();
      x.setLineDash([]);
      for (const [a, b] of [[190, 500], [540, 240]]) {
        x.fillStyle = DARK;
        x.strokeStyle = INK;
        x.lineWidth = 4;
        x.fillRect(a - 14, b - 14, 28, 28);
        x.strokeRect(a - 14, b - 14, 28, 28);
      }
      const f = ease((k - 1.05) / 0.35);
      if (f > 0) {
        x.globalAlpha = f;
        x.fillStyle = EM;
        x.beginPath();
        x.arc(360, 380, 250, 0, 7);
        x.fill();
        x.strokeStyle = DARK;
        x.lineWidth = 46;
        x.beginPath();
        x.moveTo(190, 500);
        x.bezierCurveTo(260, 160, 460, 600, 540, 240);
        x.stroke();
        x.globalAlpha = 1;
      }
    },
  },
  {
    id: "software",
    kick: "Software",
    line: "Written from scratch. Never a template.",
    dur: 2.6,
    draw(x, k) {
      const L: [string, string | null][] = [["build", EM], ["({", DIM], ["\n", null], ["  yours", INK], [":", DIM], ["\n", null], ["    true", EM], ["\n", null], ["})", DIM]];
      let n = Math.floor(k * 16);
      let cx = 170;
      let cy = 250;
      x.font = "600 64px ui-monospace, Menlo, Consolas, monospace";
      for (const [t, c] of L) {
        if (n <= 0) break;
        if (c === null) {
          cx = 170;
          cy += 92;
          n--;
          continue;
        }
        const part = t.slice(0, n);
        n -= t.length;
        x.fillStyle = c;
        x.fillText(part, cx, cy);
        cx += x.measureText(part).width;
      }
      if (k >= 2.6 || Math.floor(k * 2.4) % 2 === 0) {
        x.fillStyle = EM;
        x.fillRect(cx + 4, cy - 54, 7, 66);
      }
    },
  },
  {
    id: "automations",
    kick: "Automations",
    line: "Paperwork that does itself.",
    dur: 2.0,
    draw(x, k) {
      // a form: each field fills itself and gets a tick
      x.strokeStyle = DIM;
      x.lineWidth = 5;
      rr(x, 200, 120, 320, 480, 30);
      x.stroke();
      x.fillStyle = INK;
      rr(x, 232, 156, 130, 20, 10);
      x.fill();
      for (let i = 0; i < 4; i++) {
        const y = 214 + i * 86;
        const p = ease((k - 0.15 - i * 0.32) / 0.3);
        x.fillStyle = "#16191d";
        rr(x, 232, y, 210, 54, 14);
        x.fill();
        x.fillStyle = i % 2 ? DIM : INK;
        if (p > 0) {
          rr(x, 250, y + 19, 150 * p - (i % 2) * 30 * p, 16, 8);
          x.fill();
        }
        if (p >= 1) {
          x.strokeStyle = EM;
          x.lineWidth = 8;
          x.lineCap = "round";
          x.beginPath();
          x.moveTo(460, y + 28);
          x.lineTo(474, y + 42);
          x.lineTo(498, y + 14);
          x.stroke();
        }
      }
      rise(x, k, 1.6, () => {
        x.fillStyle = EM;
        rr(x, 232, 562, 150, 6, 3);
        x.fill();
      });
    },
  },
  {
    id: "integrations",
    kick: "Integrations",
    line: "Your tools, finally talking.",
    dur: 3.4,
    draw(x, k, font) {
      const C = [360, 390];
      const N: [string, number, number][] = [["WhatsApp", 360, 150], ["Orders", 205, 560], ["Email", 515, 560]];
      const pulsing = k > 0.9 && k < 3.2;
      N.forEach(([, a, b], i) => {
        const p = ease((k - i * 0.18) / 0.45);
        x.strokeStyle = DIM;
        x.lineWidth = 7;
        x.beginPath();
        x.moveTo(C[0], C[1]);
        x.lineTo(lerp(C[0], a, p), lerp(C[1], b, p));
        x.stroke();
        if (pulsing)
          for (let j = 0; j < 2; j++) {
            const u = (k * 0.9 + j * 0.5 + i * 0.33) % 1;
            x.fillStyle = EM;
            x.beginPath();
            x.arc(lerp(C[0], a, u), lerp(C[1], b, u), 15, 0, 7);
            x.fill();
          }
      });
      N.forEach(([t, a, b], i) => {
        const e = ease((k - 0.3 - i * 0.18) / 0.3);
        if (e <= 0) return;
        x.globalAlpha = e;
        x.font = `500 44px ${font}`;
        const w = x.measureText(t).width + 50;
        x.fillStyle = "#14161a";
        rr(x, a - w / 2, b - 40, w, 80, 40);
        x.fill();
        x.strokeStyle = INK;
        x.lineWidth = 3;
        x.stroke();
        x.fillStyle = INK;
        x.textAlign = "center";
        x.fillText(t, a, b + 15);
        x.textAlign = "left";
        x.globalAlpha = 1;
      });
      x.fillStyle = EM;
      x.beginPath();
      x.arc(C[0], C[1], 46 + (pulsing ? Math.sin(k * 6) * 4 : 0), 0, 7);
      x.fill();
    },
  },
  {
    id: "security",
    kick: "Security",
    line: "Locked down from day one.",
    dur: 1.9,
    draw(x, k) {
      // a combination dial turns, then the shackle drops shut and the dial goes green
      const turn = ease(k / 1.1);
      const shut = ease((k - 1.15) / 0.3);
      x.save();
      x.translate(360, 410);
      x.strokeStyle = shut > 0.5 ? EM : INK;
      x.lineWidth = 30;
      x.lineCap = "butt";
      x.beginPath();
      const lift = (1 - shut) * 60;
      x.moveTo(-95, -60 - lift);
      x.lineTo(-95, -150 - lift);
      x.arc(0, -150 - lift, 95, Math.PI, 0);
      x.lineTo(95, -60 - lift * 1.6);
      x.stroke();
      x.fillStyle = shut > 0.5 ? EM : "#1a1d22";
      x.beginPath();
      x.arc(0, 40, 170, 0, 7);
      x.fill();
      x.rotate(-turn * Math.PI * 1.6);
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const long = i % 5 === 0;
        x.strokeStyle = shut > 0.5 ? DARK : long ? INK : DIM;
        x.lineWidth = long ? 6 : 3;
        x.beginPath();
        x.moveTo(Math.cos(a) * (long ? 112 : 126) * 1, 40 + Math.sin(a) * (long ? 112 : 126));
        x.lineTo(Math.cos(a) * 146, 40 + Math.sin(a) * 146);
        x.stroke();
      }
      x.restore();
      x.fillStyle = shut > 0.5 ? DARK : EM;
      x.beginPath();
      x.arc(360, 450, 34, 0, 7);
      x.fill();
    },
  },
  {
    id: "animation",
    kick: "Animation",
    line: "Motion that stops the thumb.",
    dur: 3.8,
    draw(x, k) {
      // the bouncing ball every animator starts with: squash, stretch, a trail
      const floor = 590;
      const P = 0.95;
      const t = Math.min(k, 3.8);
      x.strokeStyle = DIM;
      x.lineWidth = 5;
      x.beginPath();
      x.moveTo(150, floor);
      x.lineTo(570, floor);
      x.stroke();
      const ball = (tt: number, a: number) => {
        const fade = Math.max(0, 1 - tt / 3.8);
        const ph = (tt % P) / P;
        const hgt = Math.sin(ph * Math.PI) * fade;
        const y = floor - 74 - hgt * 330;
        const bx = 200 + ((tt * 140) % 320);
        const near = 1 - Math.min(1, hgt * 6);
        const sq = near * 0.34 * fade;
        const st = (1 - near) * Math.abs(Math.cos(ph * Math.PI)) * 0.26;
        x.save();
        x.globalAlpha = a;
        x.translate(bx, y + sq * 60);
        x.scale(1 + sq - st * 0.5, 1 - sq + st);
        x.fillStyle = EM;
        x.beginPath();
        x.arc(0, 0, 74, 0, 7);
        x.fill();
        x.restore();
      };
      if (t < 3.8) for (let i = 5; i >= 1; i--) ball(Math.max(0, t - i * 0.05), (0.12 * (6 - i)) / 5);
      ball(t, 1);
    },
  },
];

/** Paints craft i at time k into a square canvas context of any size; i past the end paints the empty o. */
export function paintCraft(x: CanvasRenderingContext2D, size: number, i: number, k: number, font: string) {
  x.setTransform(size / 720, 0, 0, size / 720, 0, 0);
  const g = x.createRadialGradient(360, 330, 40, 360, 360, 380);
  g.addColorStop(0, i < CRAFTS.length ? "#0d1714" : "#08090a");
  g.addColorStop(1, "#050606");
  x.fillStyle = g;
  x.fillRect(0, 0, 720, 720);
  x.textAlign = "left";
  x.globalAlpha = 1;
  if (i < CRAFTS.length) CRAFTS[i].draw(x, k, font);
}
