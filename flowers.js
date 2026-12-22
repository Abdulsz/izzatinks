/* Flat vector flowers, suns and borders. p runs 0..1 and opens the flower. */
const TAU = Math.PI * 2;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const back = t => { t = clamp01(t); return 1 - Math.pow(1 - t, 3); };   // glides into place, no bounce
const easeOut = t => 1 - Math.pow(1 - clamp01(t), 4);
const easeIn = t => Math.pow(clamp01(t), 3);

const PETALS = {
  // notched, like the poppies on the arm
  poppy(c, r, w) {
    c.moveTo(0, 0); c.bezierCurveTo(-w * 0.55, -r * 0.3, -w * 1.25, -r * 0.92, -w * 0.42, -r);
    c.quadraticCurveTo(-w * 0.12, -r * 1.02, 0, -r * 0.9);
    c.quadraticCurveTo(w * 0.12, -r * 1.02, w * 0.42, -r);
    c.bezierCurveTo(w * 1.25, -r * 0.92, w * 0.55, -r * 0.3, 0, 0);
  },
  // pointed, like the lilies on the hand
  lily(c, r, w) {
    c.moveTo(0, 0); c.bezierCurveTo(-w * 1.15, -r * 0.35, -w * 0.95, -r * 0.72, 0, -r);
    c.bezierCurveTo(w * 0.95, -r * 0.72, w * 1.15, -r * 0.35, 0, 0);
  },
  round(c, r, w) {
    c.moveTo(0, 0); c.lineTo(-w * 0.72, -r + w * 0.72);
    c.arc(0, -r + w * 0.72, w * 0.72, Math.PI, 0); c.lineTo(0, 0);
  },
  ray(c, r, w) { c.moveTo(-w * 0.6, 0); c.lineTo(0, -r); c.lineTo(w * 0.6, 0); }
};

function flower(c, x, y, R, rot, p, o) {
  if (p <= 0 || R <= 1) return;
  const n = o.n || 6, kind = PETALS[o.kind || 'poppy'];
  c.save(); c.translate(x, y); c.rotate(rot - (1 - back(p)) * 1.1);
  const ring = (count, r, wide, color, lag, turn) => {
    c.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const k = back(clamp01(p * 1.7 - lag - (i / count) * 0.45));
      if (k <= 0.01) continue;
      c.save(); c.rotate((i + turn) / count * TAU); c.beginPath();
      kind(c, r * k, wide * k); c.fill(); c.restore();
    }
  };
  const w = R * Math.sin(Math.PI / n) * (o.fat || 1.02);
  if (o.back) ring(n, R * 1.13, w * 0.95, o.back, 0, 0.5);
  ring(n, R, w, o.petal, 0.08, 0);
  if (o.vein) ring(n, R * 0.72, w * 0.5, o.vein, 0.25, 0);
  const k = back(clamp01(p * 2 - 0.5));
  if (k > 0 && o.core) {
    c.fillStyle = o.core; c.beginPath(); c.arc(0, 0, R * 0.27 * k, 0, TAU); c.fill();
    if (o.seed) {
      c.fillStyle = o.seed;
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * TAU; c.beginPath();
        c.arc(Math.cos(a) * R * 0.185 * k, Math.sin(a) * R * 0.185 * k, R * 0.034 * k, 0, TAU); c.fill();
      }
      c.beginPath(); c.arc(0, 0, R * 0.085 * k, 0, TAU); c.fill();
    }
  }
  c.restore();
}

// Hard-edged rays filling a box from a centre point
function rays(c, x, y, R, n, rot, color) {
  c.fillStyle = color; c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + i / n * TAU, b = a + TAU / n / 2;
    c.moveTo(x, y); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.lineTo(x + Math.cos(b) * R, y + Math.sin(b) * R);
  }
  c.fill();
}

// Scalloped edge, like lace; h may be negative to point up
function teeth(c, x, y, w, h, size, color) {
  const n = Math.max(2, Math.round(w / size)), s = w / n;
  c.fillStyle = color; c.beginPath();
  for (let i = 0; i < n; i++) { c.moveTo(x + i * s, y); c.ellipse(x + (i + .5) * s, y, s / 2, Math.abs(h) * .7, 0, h > 0 ? Math.PI : 0, h > 0 ? 0 : Math.PI, true); }
  c.fill();
}

// Leafy sprig growing from 0,0 upwards
function sprig(c, x, y, len, rot, p, stem, leaf, bud) {
  if (p <= 0) return;
  const g = easeOut(p);
  c.save(); c.translate(x, y); c.rotate(rot);
  c.strokeStyle = stem; c.lineWidth = len * 0.045; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len * g); c.stroke();
  for (let i = 0; i < 4; i++) {
    const at = 0.28 + i * 0.17, k = back(clamp01((p - at * 0.6) * 3));
    if (k <= 0) continue;
    for (const s of [-1, 1]) {
      c.save(); c.translate(0, -len * at); c.rotate(s * 0.85); c.fillStyle = leaf; c.beginPath();
      PETALS.lily(c, len * (0.33 - i * 0.035) * k, len * 0.085 * k); c.fill(); c.restore();
    }
  }
  c.restore();
  const k = clamp01(p * 2 - 0.9);
  if (k > 0) flower(c, x + Math.sin(rot) * len * g, y - Math.cos(rot) * len * g, len * 0.24, rot, k, bud);
}
