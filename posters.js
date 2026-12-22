/* Five printed posters and how each one moves.
   Each poster gives: a wipe shape, a ground, things under the letters, nine letter boxes and their colours. */
// apricot, rose, petal, wine, mulberry, night
const C = { M: '#F2CDAE', V: '#DF9C93', P: '#F9E4DD', C: '#5E1530', G: '#8C3349', K: '#2B0D1A' };
const NAME = 'IZZATINKS';
const BEAT = 1.1;

// Value that jumps a whole step on each beat, with a little overshoot, then holds still
const tick = u => { const b = Math.floor(u / BEAT); return b - 1 + back((u - b * BEAT) / 0.75); };
const swing = (u, i = 0) => { const b = Math.floor(u / BEAT), k = back((u - b * BEAT) / 0.75), s = (b + i) % 2 ? 1 : -1; return -s + 2 * s * k; };

// Lay letters from `from` in a row using weights
function row(weights, x, y, w, h, gap) {
  const sum = weights.reduce((a, b) => a + b, 0), free = w - gap * (weights.length - 1);
  let cx = x;
  return weights.map(k => { const b = [cx, y, free * k / sum, h]; cx += b[2] + gap; return b; });
}

// Image pixel -> stage position for a placed hand
function onHand(hd, mx, my) {
  const x = (mx - hd.ax) * hd.s * (hd.flip ? -1 : 1), y = (my - hd.ay) * hd.s, co = Math.cos(hd.r), si = Math.sin(hd.r);
  return [hd.x + x * co - y * si, hd.y + x * si + y * co];
}
// Slide a hand back along its own forearm
function pull(hd, d) { hd.x += Math.sin(hd.r) * d; hd.y -= Math.cos(hd.r) * d; return hd; }

const BLOOM = {
  pink: { n: 6, petal: C.P, vein: C.V, core: C.M, seed: C.K },
  red: { n: 6, petal: C.V, vein: C.M, core: C.C, seed: C.P },
  gold: { n: 6, kind: 'lily', petal: C.M, vein: C.V, core: C.K, seed: C.P },
  blue: { n: 7, petal: C.C, vein: C.P, core: C.M, seed: C.V },
  daisy: { n: 11, kind: 'round', petal: C.P, core: C.V, seed: C.M, fat: 1.15 },
  sun: { n: 6, kind: 'lily', petal: C.M, vein: C.V, core: C.P, fat: 1.05 },
  candy: { n: 6, petal: C.P, vein: C.V, core: C.M, seed: C.K, fat: 0.92 },
  dark: { n: 6, petal: C.K, vein: C.P, core: C.M, seed: C.K }
};

// Measured from the alpha of flower-arm.webp
const LEFT = [154, 154, 156, 158, 162, 165, 166, 164, 162, 159, 156, 145, 129, 98, 69, 48, 33, 21, 14, 14, 22, 25, 27, 111, 116, 120, 124, 132, 154, 262];
const RIGHT = [431, 427, 422, 417, 412, 404, 399, 394, 391, 387, 387, 391, 396, 416, 430, 441, 453, 464, 475, 485, 494, 502, 509, 516, 516, 511, 444, 447, 443, 343];

const POSTERS = [
  /* 0. The hand is the space between the two words. It punches in and the letters make room. */
  {
    dur: 8.6,
    wipe(c, p, e) { // opens from the slot outwards
      const r = easeOut(p);
      if (e.tall) c.rect(0, e.H / 2 - e.H * 0.52 * r, e.W, e.H * 1.04 * r);
      else c.rect(e.W * 0.56 - e.W * 0.58 * r, 0, e.W * 1.16 * r, e.H);
    },
    letters(e) {
      const open = e.u > 0.32, g = e.gap, w = [0.62, 1, 1, 1, 1, 0.62, 1, 1, 1];
      if (open) w[[3, 7, 1, 8, 2, 6, 4][e.b % 7]] = 1.9;
      if (e.ptr.on) for (let i = 0; i < 9; i++) {
        const b = e.boxes[i], d = Math.hypot((b[0] + b[2] / 2 - e.ptr.x) / e.W, e.tall ? (b[1] + b[3] / 2 - e.ptr.y) / e.H : 0);
        w[i] += Math.max(0, 1 - d * 6) * 1.2;
      }
      if (e.tall) {
        const slot = e.u > 5.5 ? e.H * (e.W / e.H > 0.85 ? 0.62 : 0.44) : open ? Math.min(e.W * 0.4, e.H * 0.31) : g, t = [0, .05, -.04, .03][e.b % 4] * (open ? 1 : 0);
        const h1 = (e.H - slot - 2 * g) * (0.5 + t), h2 = e.H - slot - 2 * g - h1;
        return row(w.slice(0, 5), g, g, e.W - 2 * g, h1, g).concat(row(w.slice(5), g, g + h1 + slot, e.W - 2 * g, h2, g));
      }
      const slot = e.H * (e.u > 5.5 ? 0.92 : open ? 0.37 : 0.07), all = row(w, g, g, e.W - 2 * g - slot + g, e.H - 2 * g, g);
      for (let i = 5; i < 9; i++) all[i][0] += slot - g;
      return all;
    },
    color: () => C.C,
    ground(c, e) {
      c.fillStyle = C.M; c.fillRect(0, 0, e.W, e.H);
      const a = e.boxes[4], b = e.boxes[5], g = e.gap / 2;
      if (e.tall) {
        const y = a[1] + a[3] + g, h = Math.max(0, b[1] - g - y);
        if (h > 8) { c.fillStyle = C.V; c.fillRect(0, y, e.W, h); }
      } else {
        const x = a[0] + a[2] + g, w = Math.max(0, b[0] - g - x);
        if (w > 8) { c.fillStyle = C.V; c.fillRect(x, 0, w, e.H); }
      }
    },
    over(c, e) {
      const a = e.boxes[4], b = e.boxes[5];
      const cx = e.tall ? e.W / 2 : (a[0] + a[2] + b[0]) / 2, cy = e.tall ? (a[1] + a[3] + b[1]) / 2 : e.H / 2;
      const L = e.tall ? Math.max(e.W, e.H * 0.8) : e.H, s = e.tall ? Math.min(e.W * 0.4, e.H * 0.31) / 510 : e.H * 1.035 / 1500;
      const turn = 2.7, set = [
        { img: 'flower', ax: 275, line: C.P, up: true, at: [[248, 307], [362, 610], [183, 770]], in: [BLOOM.pink, BLOOM.gold, BLOOM.pink] },
        { img: 'moon', ax: 315, line: C.M, up: false, at: [[277, 365], [393, 555]], in: [BLOOM.gold, BLOOM.pink] }
      ];
      // third: the gap opens wide and the shoulder photo rises into it
      const u3 = e.u - 5.7, g2 = e.gap / 2;
      if (u3 > 0) {
        const x = e.tall ? 0 : a[0] + a[2] + g2, y = e.tall ? a[1] + a[3] + g2 : 0, w = e.tall ? e.W : b[0] - g2 - x, h = e.tall ? b[1] - g2 - y : e.H, gone = easeIn(e.out * 1.6);
        c.save(); c.beginPath(); c.rect(x, y, Math.max(0, w), Math.max(0, h)); c.clip();
        flower(c, x + w * 0.5, y + h * 0.26, Math.min(w, h) * 0.62, tick(e.u) * 0.2, clamp01((u3 - 0.1) / 0.9) * (1 - gone), BLOOM.pink);
        e.portrait(c, x, y, w, h, 620, e.tall && e.W / e.H > 0.85 ? 570 : 740, 1, (1 - easeOut(u3 / 1.1) + gone) * h * 1.05); c.restore();
      }
      set.forEach((k, n) => {
        const first = k.up, from = 0.3 + n * turn, to = from + turn - 0.2;
        const inn = easeOut((e.u - from) / 0.8), out = Math.max(easeIn((e.u - to) / 0.35), easeIn(e.out * 1.6));
        if (e.u < from || out >= 1) return;
        const r = e.tall ? (first ? Math.PI / 2 : -Math.PI / 2) : (first ? 0 : Math.PI);
        const len = 1500 * s;
        const hd = { img: k.img, ax: k.ax, ay: 0, s, r, x: cx, y: cy, line: k.line };
        // forearm edge sits just off the poster
        if (e.tall) { hd.x = first ? e.W + len * 0.015 : -len * 0.015; if (len > e.W * 1.04) hd.x += (first ? 1 : -1) * (len - e.W * 1.02); }
        else hd.y = first ? -len * 0.03 : e.H + len * 0.03;
        pull(hd, (1 - inn + out) * len * 1.05);
        const t = e.u - from - 0.3;
        k.at.forEach((q, i) => {
          const [x, y] = onHand(hd, q[0], q[1]);
          flower(c, x, y, 265 * s, tick(e.u) * 0.26 * (i % 2 ? -1 : 1), clamp01((t - i * 0.12) / 0.7) * (1 - out), k.in[i]);
        });
        e.hand(c, hd);
      });
    }
  },

  /* 1. Hands as the petals of one enormous flower, turning a notch on each beat. */
  {
    dur: 6.4,
    wipe(c, p, e) { // a scalloped flower grows from the middle
      const R = Math.hypot(e.W, e.H) * 0.62 * easeOut(p) + 1, n = 10;
      for (let i = 0; i <= n * 8; i++) {
        const a = i / (n * 8) * TAU, r = R * (0.88 + 0.16 * Math.abs(Math.sin(a * n / 2)));
        c[i ? 'lineTo' : 'moveTo'](e.W / 2 + Math.cos(a) * r, e.H / 2 + Math.sin(a) * r);
      }
    },
    hub: e => e.tall ? Math.min(e.W * 0.33, e.H * 0.24) : e.H * 0.33,
    letters(e) {
      const R = this.hub(e) * 0.9, g = e.gap * 0.7, b = e.b % 4, out = [];
      const put = (ws, top) => {
        const half = R * 0.9;
        row(ws, -half, 0, half * 2, 1, g).forEach(q => {
          const far = Math.max(Math.abs(q[0]), Math.abs(q[0] + q[2])), near = Math.min(Math.abs(q[0]), Math.abs(q[0] + q[2]));
          const h = Math.sqrt(Math.max(0, R * R - Math.pow(far * 0.62 + near * 0.38, 2)));
          out.push([e.W / 2 + q[0], e.H / 2 + (top ? -h : g / 2), q[2], h - g / 2]);
        });
      };
      put([[.75, 1, 1, 1, 1], [.75, 1.5, 1, 1, .9], [.75, 1, 1.5, 1, 1], [.75, .9, 1, 1.6, 1]][b], true);
      put([[.75, 1, 1, 1], [.75, 1, 1.5, 1], [.8, 1.5, 1, 1], [.75, 1, 1, 1.4]][b], false);
      return out;
    },
    color: () => C.C,
    ground(c, e) {
      c.fillStyle = C.V; c.fillRect(0, 0, e.W, e.H);
      rays(c, e.W / 2, e.H / 2, Math.hypot(e.W, e.H), 12, -tick(e.u) * TAU / 48 + TAU / 24, C.M);
    },
    over(c, e) {
      const Rh = this.hub(e), n = 12, s = Rh * (e.tall ? 0.00128 : 0.00178), turn = tick(e.u) * TAU / 48 + e.ptr.dx * 0.12;
      const gone = easeIn(e.out * 1.3);
      if (gone >= 1) return;
      for (let i = 0; i < n; i++) {
        const k = back((e.u - 0.12 - i * 0.028) / 0.5) * (1 - gone);
        if (k <= 0.02) continue;
        const r = i / n * TAU + turn, k3 = [['flower', 290, C.C], ['moon', 315, C.P]][i % 2];
        const hd = { img: k3[0], ax: k3[1], ay: 175, s: s, r, x: e.W / 2, y: e.H / 2, line: k3[2] };
        pull(hd, -(Rh * 0.93 - (1 - k) * 1330 * s));
        e.hand(c, hd);
      }
      const p = clamp01((e.u - 0.02) / 0.5) * (1 - gone), t = -turn * 1;
      // hub: scallops, then a plain disc for the name
      c.save(); c.translate(e.W / 2, e.H / 2); c.scale(back(p), back(p)); c.rotate(t);
      c.fillStyle = C.K; c.beginPath();
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.moveTo(0, 0); c.arc(Math.cos(a) * Rh * 1.06, Math.sin(a) * Rh * 1.06, Rh * 0.145, 0, TAU); }
      c.fill();
      c.fillStyle = C.V; c.beginPath();
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, x = Math.cos(a) * Rh * 1.1, y = Math.sin(a) * Rh * 1.1; c.moveTo(x, y); c.arc(x, y, Rh * 0.045, 0, TAU); }
      c.fill();
      c.fillStyle = C.P; c.beginPath(); c.arc(0, 0, Rh, 0, TAU); c.fill();
      c.restore();
    }
  },

  /* 2. A zip of hands: top row and bottom row mesh their fingers on the beat. */
  {
    dur: 6.4,
    wipe(c, p, e) {
      const h = e.H / 2 * easeOut(p);
      c.rect(0, 0, e.W, h + 1); c.rect(0, e.H - h - 1, e.W, h + 1);
    },
    bands(e) {
      const a = [0.21, 0.27, 0.19, 0.24][e.b % 4], z = [0.24, 0.19, 0.27, 0.21][e.b % 4];
      const k = e.tall ? 0.92 : 1; return [e.H * a * k, e.H * z * k];
    },
    letters(e) {
      const g = e.gap, [a, z] = this.bands(e), v = e.b % 5;
      const w1 = [.6, 1, 1, 1, 1], w2 = [.6, 1, 1, 1]; w1[v] *= 1.7; w2[(v + 2) % 4] *= 1.6;
      return row(w1, g, g, e.W - 2 * g, a - 2 * g, g).concat(row(w2, g, e.H - z + g, e.W - 2 * g, z - 2 * g, g));
    },
    color: () => C.C,
    ground(c, e) {
      c.fillStyle = C.G; c.fillRect(0, 0, e.W, e.H);
    },
    over(c, e) {
      const g = e.gap, top = e.boxes[1][1] + e.boxes[1][3] + g, bot = e.boxes[6][1] - g;
      const gone = easeIn(e.out * 1.4), inn = clamp01(e.u / 0.4);
      if (gone >= 1) return;
      const n = e.tall ? (e.W > 600 ? 4 : 3) : Math.max(4, Math.round(e.W / e.H * 2.55)), pitch = e.W / n, s = pitch / 800;
      const mid = e.H / 2;
      const drop = 1 - easeOut(inn) + gone, sz = pitch / 5, lift = drop * e.H * 0.4;
      teeth(c, 0, top - 1 - lift, e.W, sz * 0.75, sz, C.P); teeth(c, 0, bot + 1 + lift, e.W, -sz * 0.75, sz, C.P);
      // flowers stand behind the hands and turn a step at a time
      for (let i = 0; i <= n * 2; i++) {
        const up = i % 2, p = clamp01((e.u - 0.35 - i * 0.035) / 0.6) * (1 - gone);
        flower(c, i * pitch / 2, up ? mid + pitch * 0.5 : mid - pitch * 0.5, pitch * 0.3, tick(e.u) * 0.26 * (up ? 1 : -1), p, up ? BLOOM.red : BLOOM.gold);
      }
      for (let i = 0; i <= n; i++) {
        for (const up of [0, 1]) {
          if (!up && i === n) continue;
          const reach = swing(e.u, up) * pitch * 0.11, k = back((e.u - 0.15 - i * 0.04 - up * 0.08) / 0.5) - gone;
          const hd = {
            img: up ? 'moon' : 'flower', ax: up ? 330 : 270, ay: 1490, s, r: up ? Math.PI : 0,
            x: up ? i * pitch : (i + 0.5) * pitch, y: mid + (up ? -1 : 1) * (pitch * 0.27 + reach), line: up ? C.P : C.M
          };
          pull(hd, (1 - k) * e.H * 0.7);
          e.hand(c, hd);
        }
      }
      // letter bands hide the forearms
      c.fillStyle = C.P;
      c.fillRect(0, -drop * e.H * 0.4, e.W, top); c.fillRect(0, bot + drop * e.H * 0.4, e.W, e.H - bot + 2);
    }
  },

  /* 3. One gigantic arm on the diagonal, its own flowers as the centres of flowers bigger than the letters. */
  {
    dur: 6.8,
    wipe(c, p, e) {
      const d = (e.W + e.H) * 1.05 * easeOut(p); // sweeps in from the arm's corner
      c.moveTo(e.W + 2, -2); c.lineTo(e.W - d, -2); c.lineTo(e.W + 2, d);
    },
    // outline of the arm photo, one point per 50px of its length
    left: LEFT, right: RIGHT,
    arm(e) {
      const { W, H } = e, y1 = H * (e.tall ? 0.31 : 0.26), y0 = H * (e.tall ? 0.70 : 0.84), a = Math.atan2(y0 - y1, W);
      const s = e.tall ? Math.min(W / 1010, H / 1500) * 1.02 : Math.min(H / 1000, W / 1750);
      const k = Math.sin(a) * 160 * s + 20 * s; // just far enough to lose the cut end off the edge
      return { img: 'flower', ax: 285, ay: 0, s, r: Math.PI / 2 - a, x: W + k, y: y1 - k * Math.tan(a), line: C.C };
    },
    letters(e) {
      const { W, H, gap: g } = e, m = this.arm(e), b = e.b % 4, pad = 17 * m.s + g;
      const edge = side => this[side].map((x, i) => onHand(m, x, i * 50 + 25));
      const roof = edge('left'), floor = edge('right');
      const w1 = [[.7, 1, 1, 1, 1], [.7, 1.4, 1, 1, .9], [.7, 1, 1.4, 1, 1], [.7, 1, 1, 1.3, 1]][b], w2 = [[.7, 1, 1, 1], [.7, 1, 1.4, 1], [.7, 1, 1, 1.45], [.7, 1.4, 1, 1]][b];
      const x2 = W * (e.tall ? 0.06 : 0.34);
      const top = row(w1, g, g, W * (e.tall ? 0.95 : 0.72) - g, 1, g), bot = row(w2, x2, 0, W - x2 - g, 1, g);
      // every letter grows until it meets the skin of the arm
      const near = (pts, q) => pts.filter(p => p[0] > q[0] - 24 * m.s && p[0] < q[0] + q[2] + 24 * m.s).map(p => p[1]);
      top.forEach(q => { q[3] = Math.min(H * 0.7, ...near(roof, q)) - pad - g; });
      bot.forEach(q => { q[1] = Math.max(H * 0.4, ...near(floor, q)) + pad; q[3] = H - g - q[1]; });
      return top.concat(bot);
    },
    color: () => C.K,
    ground(c, e) { c.fillStyle = C.V; c.fillRect(0, 0, e.W, e.H); },
    over(c, e) {
      const m = this.arm(e), gone = easeIn(e.out * 1.3);
      if (gone >= 1) return;
      pull(m, (1 - easeOut((e.u - 0.1) / 0.7) + gone) * 1600 * m.s);
      m.r += e.ptr.dx * 0.012;
      const tk = tick(e.u) * 0.13;
      [[362, 610, 370, BLOOM.sun], [248, 307, 330, BLOOM.candy], [183, 770, 350, BLOOM.candy]].forEach((q, i) => {
        const [x, y] = onHand(m, q[0], q[1]);
        flower(c, x, y, q[2] * m.s, tk * (i % 2 ? -1 : 1) + i, clamp01((e.u - 0.5 - i * 0.16) / 0.8) * (1 - gone), q[3]);
      });
    },
    front(c, e) {
      // one whole flower stands in the corner the hand is reaching for
      const f = e.tall ? [0.84, 0.13, 0.12] : [0.165, 0.835, 0.125], fp = clamp01((e.u - 0.75) / 0.8) * (1 - easeIn(e.out * 1.3));
      if (!e.tall) flower(c, e.W * f[0], e.H * f[1], e.H * f[2], tick(e.u) * 0.26, fp, BLOOM.candy);
      const m = this.arm(e), gone = easeIn(e.out * 1.3);
      if (gone >= 1) return;
      pull(m, (1 - easeOut((e.u - 0.1) / 0.7) + gone) * 1600 * m.s);
      m.r += e.ptr.dx * 0.012;
      e.hand(c, m);
    }
  },

  /* 4. A sheet of matchbox labels: letters, flowers and cropped hands trade colours and sizes. */
  {
    dur: 6.4,
    pairs: [[C.M, C.C], [C.K, C.P], [C.V, C.K], [C.P, C.C], [C.C, C.M]],
    grid(e) {
      const { W, H } = e, y1 = H * (e.tall ? 0.22 : 0.31), y2 = H * (e.tall ? 0.78 : 0.69), t = [];
      const line = (n, y, h) => { for (let i = 0; i < n; i++) t.push([W * i / n, y, W / n, h]); };
      if (e.tall) { line(5, 0, y1); line(5, y2, H - y2); } else { line(6, 0, y1); line(6, y2, H - y2); }
      return { cells: t, y1, y2, n: e.tall ? 5 : 6 };
    },
    slots(e) { // which cell each letter uses
      return e.tall ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [0, 1, 2, 3, 4, 7, 8, 9, 10];
    },
    pair(i, e) { return this.pairs[(i * 2 + (i > 5 ? 1 : 0) + Math.floor(e.b / 2)) % 5]; },
    wipe(c, p, e) { // labels are slapped down one after another
      const g = this.grid(e), n = g.n;
      for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) {
        const k = easeOut(clamp01(p * 2.2 - ((i + r * 2) % 5) * 0.28)); if (k <= 0) continue;
        const h = e.H / 4, w = e.W / n; c.rect(w * i, h * r + h * (1 - k) / 2, w + 0.6, h * k + 0.6);
      }
    },
    letters(e) {
      const g = this.grid(e).cells, pad = e.gap * 1.6;
      return this.slots(e).map((k, i) => {
        const q = g[k], hop = (i + e.b) % 3 === 0 ? 0 : 0.09;
        return [q[0] + pad + q[2] * hop, q[1] + pad, q[2] * (1 - 2 * hop) - 2 * pad, q[3] - 2 * pad];
      });
    },
    color(i, e) { return this.pair(this.slots(e)[i], e)[1]; },
    ground(c, e) {
      this.grid(e).cells.forEach((q, i) => { c.fillStyle = this.pair(i, e)[0]; c.fillRect(q[0], q[1], q[2] + 0.6, q[3] + 0.6); });
    },
    over(c, e) {
      const { W, H } = e, g = this.grid(e), gone = easeIn(e.out * 1.4);
      if (gone >= 1) return;
      const spare = e.tall ? [9] : [5, 6, 11], sty = [BLOOM.pink, BLOOM.gold, BLOOM.red, BLOOM.daisy];
      spare.forEach((k, i) => {
        const q = g.cells[k], bg = this.pair(k, e)[0], st = [BLOOM.red, BLOOM.gold, BLOOM.pink, BLOOM.daisy].find(f => f.petal !== bg);
        flower(c, q[0] + q[2] / 2, q[1] + q[3] / 2, Math.min(q[2], q[3]) * 0.42, tick(e.u) * 0.52, clamp01((e.u - 0.4 - i * 0.1) / 0.6) * (1 - gone), st);
      });
      // middle band: pictures that shove each other wider and narrower
      const show = clamp01((e.u - 0.12) / 0.4), y = g.y1, h = (g.y2 - g.y1), sw = (swing(e.u / 2) + 1) / 2;
      const tiles = [];
      if (e.tall) {
        const a = W * (0.36 + 0.28 * sw), hh = h / 2;
        tiles.push([0, y, a, hh, 0], [a, y, W - a, hh, 1], [0, y + hh, W - a, hh, 2], [W - a, y + hh, a, hh, 3]);
      } else {
        const a = W * (0.17 + 0.16 * sw), b = W / 2 - a;
        tiles.push([0, y, a, h, 0], [a, y, b, h, 1], [W / 2, y, a, h, 2], [W / 2 + a, y, b, h, 3]);
      }
      tiles.forEach(([x, ty, w, th, i]) => {
        c.save(); c.beginPath(); c.rect(x, ty + (i % 2 ? th : 0) * (1 - easeOut(show)) , w + 0.6, (th + 0.6) * easeOut(show) * (1 - gone)); c.clip();
        c.fillStyle = [C.P, C.C, C.G, C.M][i]; c.fillRect(x, ty, w + 1, th + 1);
        const flowerTile = false, left = i % 2 === 0;
        if (i === 0) rays(c, x + w / 2, ty + th / 2, W, 11, tick(e.u) * 0.14, C.V);
        if (i === 1) flower(c, x + w * 0.5, ty + th / 2, th * 0.62, -tick(e.u) * 0.2, 1, BLOOM.pink);
        if (i === 2) flower(c, x + w * 0.5, ty + th / 2, th * 0.62, tick(e.u) * 0.2, 1, BLOOM.red);
        if (i === 3) rays(c, x + w / 2, ty + th / 2, W, 11, -tick(e.u) * 0.14, C.P);
        const s = th / 520, pic = [['flower', 285, 660], ['moon', 340, 610], null, ['flower', 285, 660]][i];
        if (!pic) { e.portrait(c, x, ty, w, th, 860, 440, 1.12, (1 - easeOut((e.u - 0.3 - i * 0.08) / 0.9)) * th * 1.05); c.restore(); return; }
        const hd = { img: pic[0], ax: pic[1], ay: pic[2], s, r: left ? -Math.PI / 2 : Math.PI / 2, x: x + w / 2, y: ty + th / 2, line: [C.M, C.M, C.P, C.C][i] };
        pull(hd, (1 - easeOut((e.u - 0.3 - i * 0.08) / 0.55)) * 1500 * s);
        e.hand(c, hd); c.restore();
      });
    }
  },

  /* 5. Three tall panels, one photo each. Whichever is having its moment gets more room. */
  {
    dur: 6.8,
    wipe(c, p, e) { const r = easeOut(p); for (let i = 0; i < 3; i++) { const h = e.H * clamp01(r * 1.3 - i * 0.15); c.rect(e.W * i / 3, 0, e.W / 3 + 1, h); } },
    foot: e => e.H * (e.tall ? 0.34 : 0.3),
    // panel edges ease between beats
    cuts(e) {
      const w = b => { const v = [1, e.tall ? 0 : 1.5, 1]; if (b >= 0) v[(e.tall ? [2, 0, 2] : [1, 2, 0])[b % 3]] *= 1.35; const t = v[0] + v[1] + v[2]; return [v[0] / t, (v[0] + v[1]) / t]; };
      const f = e.u / 2.2, b = Math.floor(f), k = back((f - b) * 2.2 / 1.1), A = w(b - 1), B = w(b);
      return [0, A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, 1].map(v => v * e.W);
    },
    letters(e) {
      const f = this.foot(e), g = e.gap, y = e.H - f + g, v = e.b % 5, w1 = [.6, 1, 1, 1, 1], w2 = [.6, 1, 1, 1]; w1[v] *= 1.5; w2[(v + 1) % 4] *= 1.5;
      if (e.tall) { const h = (f - 3 * g) / 2; return row(w1, g, y, e.W - 2 * g, h, g).concat(row(w2, g, y + h + g, e.W - 2 * g, h, g)); }
      const all = row([...w1, 0.45, ...w2], g, y, e.W - 2 * g, f - 2 * g, g); all.splice(5, 1); return all;
    },
    color: () => C.P,
    ground(c, e) {
      c.fillStyle = C.C; c.fillRect(0, 0, e.W, e.H);
      const x = this.cuts(e), h = e.H - this.foot(e);
      [C.M, C.P, C.V].forEach((k, i) => { c.fillStyle = k; c.fillRect(x[i], 0, x[i + 1] - x[i] + 1, h); });
      if (e.tall && e.W / e.H > 0.85) { const q = e.W * 0.36; [[0, 0, q, h / 2, C.M], [0, h / 2, q, h / 2, C.V], [q, 0, e.W - q, h, C.P]].forEach(([X, Y, w, t, k]) => { c.fillStyle = k; c.fillRect(X, Y, w + 1, t + 1); }); }
      else if (e.tall) { c.fillStyle = C.P; c.fillRect(0, h * 0.42, e.W, h * 0.58); }
    },
    over(c, e) {
      const x = this.cuts(e), h = e.H - this.foot(e), gone = easeIn(e.out * 1.3);
      if (gone >= 1) return;
      if (e.tall && e.W / e.H > 0.85) { // broad frames: hands stacked on the left, the shoulder photo whole beside them
        const q = e.W * 0.36, t = h / 2;
        [['flower', 275, 700, C.C], ['moon', 315, 760, C.P]].forEach(([img, ax, ay, line], i) => {
          const inn = easeOut((e.u - 0.25 - i * 0.14) / 0.9), hd = { img, ax, ay, s: q / 700, r: 0, x: q / 2, y: t * (i + 0.5), line };
          c.save(); c.beginPath(); c.rect(0, t * i, q, t); c.clip();
          flower(c, q / 2, t * (i + 0.5), t * 0.6, tick(e.u) * 0.2 * (i ? 1 : -1), clamp01((e.u - 0.4) / 1) * (1 - gone), i ? BLOOM.pink : BLOOM.candy);
          hd.x += (inn - 1 - gone) * q * 1.2; e.hand(c, hd); c.restore();
        });
        e.portrait(c, q, 0, e.W - q, h, 640, 560, 1, (1 - easeOut((e.u - 0.4) / 1) + gone) * h);
        return;
      }
      if (e.tall) { // upright screens: two hands above, the shoulder photo full width below
        const t = h * 0.42;
        [['flower', 275, 820, C.C, 0], ['moon', 315, 760, C.P, 2]].forEach(([img, ax, ay, line, i]) => {
          const w = x[i + 1] - x[i], inn = easeOut((e.u - 0.25 - i * 0.1) / 0.9), hd = { img, ax, ay, s: Math.max(e.W / 2 / 640, t / 1250), r: 0, x: x[i] + w / 2, y: t / 2, line };
          c.save(); c.beginPath(); c.rect(x[i], 0, w, t); c.clip();
          flower(c, hd.x, t / 2, t * 0.62, tick(e.u) * 0.2 * (i ? 1 : -1), clamp01((e.u - 0.4) / 1) * (1 - gone), i ? BLOOM.pink : BLOOM.candy);
          pull(hd, (1 - inn + gone) * h); e.hand(c, hd); c.restore();
        });
        c.save(); c.beginPath(); c.rect(0, t, e.W, h - t); c.clip();
        e.portrait(c, 0, t, e.W, h - t, 620, 740, 1, (1 - easeOut((e.u - 0.45) / 1) + gone) * h); c.restore();
        return;
      }
      [['flower', 275, BLOOM.candy], [null, 0, BLOOM.red], ['moon', 315, BLOOM.pink]].forEach(([img, ax, st], i) => {
        const w = x[i + 1] - x[i], mid = x[i] + w / 2, s = Math.min(h * 1.0 / 1500, e.W / 3 / (e.tall ? 540 : 640)), inn = easeOut((e.u - 0.25 - i * 0.16) / 0.9);
        c.save(); c.beginPath(); c.rect(x[i], 0, w, h); c.clip();
        flower(c, mid, h * 0.5, Math.min(h * 0.46, w * 0.62), tick(e.u) * 0.2 * (i % 2 ? -1 : 1), clamp01((e.u - 0.5 - i * 0.16) / 1) * (1 - gone), st);
        if (!img) { e.portrait(c, x[i], 0, w, h, 620, 740, 1, (1 - inn + gone) * h * 1.05); c.restore(); return; }
        const hd = { img, ax, ay: 0, s, r: 0, x: mid, y: Math.min(0, h * 0.95 - 1500 * s) - 4, line: [C.C, C.C, C.P][i] };
        if (1500 * s < h * 0.95) { hd.s = h * 0.95 / 1500; hd.y = -4; }
        pull(hd, (1 - inn + gone) * h * 1.1); e.hand(c, hd); c.restore();
      });
    }
  }
];
