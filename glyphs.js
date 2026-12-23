/* Fashion masthead capitals: thick stems, fine hairlines. Every glyph fills whatever box it is given,
   and keeps its own stem and hairline weights as the box stretches. */
const GLYPHS = (() => {
  const box = (c, x, y, w, h) => c.rect(x, y, w, h);
  const poly = (c, ...p) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
  // hairline foot with a soft bracket into the stem
  const serif = (c, x0, x1, a, b, y, t, up) => {
    const d = up ? -1 : 1, k = Math.min(a - x0, x1 - b, t * 3) * .9;
    poly(c, x0, y, x1, y, x1, y - d * t, x0, y - d * t);
    for (const [x, s] of [[a, -1], [b, 1]]) if (k > 1) { c.moveTo(x, y - d * t); c.lineTo(x + s * k, y - d * t); c.quadraticCurveTo(x, y - d * t, x, y - d * (t + k * 1.6)); c.closePath(); }
  };
  const map = {
    I(c, w, h, t) { const s = w * .4, a = (w - s) / 2; box(c, a, 0, s, h); serif(c, 0, w, a, a + s, h, t); serif(c, 0, w, a, a + s, 0, t, true); },
    Z(c, w, h, t) {
      const s = w * .42, d = Math.min(h * .2, w * .55);
      poly(c, w - s, t, w, t, s, h - t, 0, h - t); box(c, 0, 0, w, t); box(c, 0, h - t, w, t);
      c.moveTo(0, 0); c.lineTo(w * .5, 0); c.lineTo(w * .5, t); c.quadraticCurveTo(t * 1.6, t, t * .9, d); c.lineTo(0, d); c.closePath();
      c.moveTo(w, h); c.lineTo(w * .5, h); c.lineTo(w * .5, h - t); c.quadraticCurveTo(w - t * 1.6, h - t, w - t * .9, h - d); c.lineTo(w, h - d); c.closePath();
    },
    A(c, w, h, t) {
      const s = w * .36, m = w * .46, f = w * .07;
      poly(c, m - t * .3, 0, m + s * .42, 0, w - f, h, w - f - s, h); poly(c, m - t * .3, 0, m + t * .9, t, f + t * 1.5, h, f, h);
      const y = h * .66, at = v => m + (f - m) * v / h; box(c, at(y), y, m + (w - f - s - m) * y / h - at(y) + s * .3, t);
      box(c, 0, h - t, w * .3, t); box(c, w - f - s - w * .05, h - t, s + f + w * .05, t);
    },
    T(c, w, h, t) {
      const s = w * .34, a = (w - s) / 2, d = Math.min(h * .2, w * .5); box(c, a, 0, s, h); box(c, 0, 0, w, t); serif(c, a - w * .16, a + s + w * .16, a, a + s, h, t);
      c.moveTo(0, 0); c.lineTo(a, 0); c.lineTo(a, t); c.quadraticCurveTo(t * 1.6, t, t * .9, d); c.lineTo(0, d); c.closePath();
      c.moveTo(w, 0); c.lineTo(a + s, 0); c.lineTo(a + s, t); c.quadraticCurveTo(w - t * 1.6, t, w - t * .9, d); c.lineTo(w, d); c.closePath();
    },
    N(c, w, h, t) {
      const f = w * .12, s = w * .38, l = t * 1.4;
      box(c, f, 0, l, h); box(c, w - f - l, 0, l, h); poly(c, f, 0, f + s, 0, w - f, h, w - f - s, h);
      box(c, 0, 0, f + s * .5, t); box(c, 0, h - t, f * 2 + l, t); box(c, w - 2 * f - l, 0, 2 * f + l, t);
    },
    K(c, w, h, t) {
      const f = w * .05, s = w * .33, x = f + s, l = t * 1.5;
      box(c, f, 0, s, h); box(c, 0, 0, x + f, t); box(c, 0, h - t, x + f, t);
      poly(c, x, h * .6, x, h * .6 - l * 1.6, w - f * 2.4 - l, 0, w - f * 2.4 + l * .4, 0); box(c, w - w * .3, 0, w * .3, t);
      const y = h * .43, q = x + (w - f * 2.4 - x) * (1 - y / (h * .6)); poly(c, q - s * .12, y + l, q + s * .55, y - l, w - f * .4, h, w - f * .4 - s, h); box(c, w - f - s * 1.25, h - t, s * 1.25 + f, t);
    },
    S(c, w, h, t) {
      // a ribbon along the spine: hairline over the top and bottom, full weight through the middle
      const s = Math.min(w * .37, h * .3), P = [[.9, .2], [.84, .07], [.52, .0], [.14, .08], [.14, .25], [.3, .4], [.7, .57], [.86, .75], [.82, .93], [.48, 1], [.14, .93], [.08, .79]];
      const R = [t * .5, t * .6, t * .5, s * .3, s * .46, s * .5, s * .5, s * .46, s * .3, t * .5, t * .6, t * .5], L = [], Q = [], n = P.length;
      const X = p => Math.min(1, Math.max(0, p[0])) * w, Y = p => t * .5 + p[1] * (h - t);
      const at = (f, i, u) => { const a = f(Math.max(0, i - 1)), b = f(i), d = f(i + 1), e = f(Math.min(n - 1, i + 2)); return .5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u); };
      const pts = []; for (let i = 0; i < n - 1; i++) for (let k = 0; k < 12; k++) pts.push([at(j => X(P[j]), i, k / 12), at(j => Y(P[j]), i, k / 12), Math.max(t * .5, at(j => R[j], i, k / 12))]);
      pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; L.push([p[0] + nx * p[2], p[1] + ny * p[2]]); Q.push([p[0] - nx * p[2], p[1] - ny * p[2]]); });
      poly(c, ...L.concat(Q.reverse()).flat()); const d = Math.min(h * .27, w * .7); box(c, w * .9 - t * .5, t, t, d * .85); box(c, w * .08 - t * .5, h - t - d * .85, t, d * .85);
    }
  };
  /* Numerals for the booking page, cut from the same parts */
  // one side of a bowl: hairline at top and bottom, full weight at the outer edge X
  const side = (c, x, X, y0, y1, s, t) => {
    const m = (y0 + y1) / 2, a = (X - x) * .62, b = (y1 - y0) * .31, N = X - Math.sign(X - x) * s, e = (N - x) * .72, f = ((y1 - y0) / 2 - t) * .66;
    c.moveTo(x, y0); c.bezierCurveTo(x + a, y0, X, m - b, X, m); c.bezierCurveTo(X, m + b, x + a, y1, x, y1);
    c.lineTo(x, y1 - t); c.bezierCurveTo(x + e, y1 - t, N, m + f, N, m); c.bezierCurveTo(N, m - f, x + e, y0 + t, x, y0 + t); c.closePath();
  };
  // a hairline that leaves the bowl at x,y and ends in a drop at bx,by
  const hook = (c, x, y, bx, by, t, r) => {
    const d = Math.sign(by - y), k = Math.sign(x - bx), q = t * k;
    c.moveTo(x, y); c.bezierCurveTo(x - (x - bx) * .62, y, bx, y + (by - y) * .4, bx, by); c.lineTo(bx + q, by);
    c.bezierCurveTo(bx + q, y + (by - y) * .45, x - (x - bx) * .58, y + d * t, x, y + d * t); c.closePath();
    c.ellipse(bx + k * r, by, r, r * 1.12, 0, 0, Math.PI * 2); c.closePath();
  };
  const drop = (w, h) => Math.min(w * .13, h * .075);
  Object.assign(map, {
    0(c, w, h, t) { const s = w * .35; side(c, w / 2, 0, 0, h, s, t); side(c, w / 2, w, 0, h, s, t); },
    1(c, w, h, t) {
      const s = w * .46, a = w * .3; box(c, a, 0, s, h); serif(c, 0, w, a, a + s, h, t);
      c.moveTo(a, 0); c.lineTo(a, Math.min(h * .2, w * .7)); c.quadraticCurveTo(a * .7, h * .1 + t, 0, h * .1 + t); c.lineTo(0, h * .1); c.quadraticCurveTo(a * .75, h * .09, a, 0); c.closePath();
    },
    2(c, w, h, t) {
      const s = w * .36, X = w * .96, N = X - s, m = w * .48, b = Math.min(h * .14, w * .4);
      c.moveTo(m, 0); c.bezierCurveTo(w * .8, 0, X, h * .1, X, h * .26); c.bezierCurveTo(X, h * .5, w * .24, h * .62, t * 1.6, h - b);
      c.lineTo(0, h - b); c.bezierCurveTo(w * .08, h * .62, N, h * .52, N, h * .26); c.bezierCurveTo(N, h * .1, w * .62, t, m, t); c.closePath();
      hook(c, m, 0, w * .05, h * .23, t, drop(w, h)); box(c, 0, h - b, w, b);
      c.moveTo(w, h); c.lineTo(w, h - b * 2.1); c.lineTo(w - t, h - b * 2.1); c.quadraticCurveTo(w - t * 1.6, h - b, w * .7, h - b); c.lineTo(w * .7, h); c.closePath();
    },
    3(c, w, h, t) {
      const m = w * .46, y = h * .46; side(c, m, w * .93, 0, y, w * .34, t); side(c, m, w, y - t, h, w * .37, t); box(c, w * .28, y - t, m - w * .28, t);
      hook(c, m, 0, w * .06, h * .19, t, drop(w, h)); hook(c, m, h, 0, h * .77, t, drop(w, h));
    },
    4(c, w, h, t) {
      const s = w * .34, a = w * .5, y = h * .68; box(c, a, 0, s, h); poly(c, a - t * .2, 0, a + t * 1.6, 0, t * 1.9, y, 0, y);
      box(c, 0, y, w, t); serif(c, w * .32, w, a, a + s, h, t);
    },
    5(c, w, h, t) {
      const m = w * .46, y = h * .36, l = w * .1, b = Math.min(h * .13, w * .38); side(c, m, w, y, h, w * .37, t);
      box(c, l, 0, t, h * .47); c.moveTo(l, 0); c.lineTo(w * .92, 0); c.lineTo(w * .86, b); c.lineTo(l, b); c.closePath();
      c.moveTo(l, h * .47); c.quadraticCurveTo(w * .2, y, m, y); c.lineTo(m, y + t); c.quadraticCurveTo(w * .22, y + t, l + t, h * .47); c.closePath();
      hook(c, m, h, 0, h * .77, t, drop(w, h));
    },
    6(c, w, h, t) {
      const m = w * .52, y = h * .4, s = w * .35; side(c, m, 0, 0, h, s, t); side(c, m, w, y, h, s, t);
      c.moveTo(s * .9, h * .56); c.quadraticCurveTo(s * 1.05, y, m, y); c.lineTo(m, y + t); c.quadraticCurveTo(s * 1.1, y + t, s * .9, h * .62); c.closePath();
      hook(c, m, 0, w * .95, h * .19, t, drop(w, h));
    },
    7(c, w, h, t) {
      const s = w * .4, d = Math.min(h * .24, w * .6), b = Math.min(h * .11, w * .3); box(c, 0, 0, w, b);
      c.moveTo(w, b * .6); c.bezierCurveTo(w * .86, h * .36, w * .28 + s, h * .5, w * .28 + s, h); c.lineTo(w * .28, h); c.bezierCurveTo(w * .28, h * .56, w * .7, h * .36, w - t * 2, b * .6); c.closePath();
      c.moveTo(0, 0); c.lineTo(w * .5, 0); c.lineTo(w * .5, b); c.quadraticCurveTo(t * 1.8, b, t, d); c.lineTo(0, d); c.closePath();
    },
    8(c, w, h, t) { const m = w / 2, y = h * .46; for (const [X, Z] of [[w * .06, 0], [w * .94, w]]) { side(c, m, X, 0, y, w * .31, t); side(c, m, Z, y - t, h, w * .35, t); } },
    9(c, w, h, t) { c.save(); c.translate(w, h); c.rotate(Math.PI); map[6](c, w, h, t); c.restore(); }
  });
  return {
    draw(c, ch, x, y, w, h, color) {
      if (w < 2 || h < 2) return;
      const t = Math.max(1.6, Math.min(w * .075, h * .06, 9));
      c.save(); c.translate(x, y); c.fillStyle = c.strokeStyle = color; c.lineWidth = .7;
      // parts wind in different directions, so each is filled on its own
      const pen = new Proxy(c, { get: (o, k) => k === 'closePath' ? () => { o.closePath(); o.fill(); o.stroke(); o.beginPath(); } : k === 'rect' ? (...a) => { o.fillRect(...a); o.strokeRect(...a); } : typeof o[k] === 'function' ? o[k].bind(o) : o[k] });
      c.beginPath(); map[ch](pen, w, h, t); c.restore();
    }
  };
})();
