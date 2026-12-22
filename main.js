/* Conductor: keeps time, springs the letters, and prints one poster over the last. */
(() => {
  const canvas = document.getElementById('poster'), ctx = canvas.getContext('2d', { alpha: false });
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const WIPE = 1.15, STILL_POSTER = 3, STILL_TIME = 3.1;
  const images = {}, cutouts = {};
  const ptr = { on: false, x: 0, y: 0, dx: 0, tx: 0 };
  let resting = false; let W = 0, H = 0, dpr = 1, now = 0, prev = -1, u = 0, prevU = 0, last = 0, raf = 0;
  // each letter keeps four edges on springs: left, top, right, bottom
  const letters = [...NAME].map(ch => ({ ch, pos: [0, 0, 0, 0], vel: [0, 0, 0, 0], aim: [0, 0, 0, 0] }));

  // Flat paper edge around a cut-out hand, one per image and colour
  function paper(key, color) {
    const id = key + color; if (cutouts[id]) return cutouts[id];
    const im = images[key], m = 20, k = 0.6, cv = document.createElement('canvas');
    cv.width = (im.width + m * 2) * k; cv.height = (im.height + m * 2) * k;
    const c = cv.getContext('2d'); c.scale(k, k);
    for (let i = 0; i < 28; i++) c.drawImage(im, m + Math.cos(i / 28 * TAU) * 15, m + Math.sin(i / 28 * TAU) * 15);
    c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, 9999, 9999);
    return cutouts[id] = { cv, m, w: im.width + m * 2, h: im.height + m * 2 };
  }
  function hand(c, h) {
    const im = images[h.img]; if (!im) return;
    c.save(); c.translate(h.x, h.y); c.rotate(h.r); c.scale(h.flip ? -h.s : h.s, h.s); c.translate(-h.ax, -h.ay);
    const p = paper(h.img, h.line); c.drawImage(p.cv, -p.m, -p.m, p.w, p.h);
    c.drawImage(im, 0, 0); c.restore();
  }

  // fills a frame with the shoulder photo, looking at point fx,fy of it
  function portrait(c, x, y, w, h, fx, fy, zoom, rise = 0) {
    const im = images.bust; if (!im || w < 2 || h < 2) return;
    const s = Math.max(w / im.width, h / im.height) * zoom, iw = im.width * s, ih = im.height * s;
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.drawImage(im, x + Math.min(0, Math.max(w - iw, w / 2 - fx * s)), y + Math.min(0, Math.max(h - ih, h / 2 - fy * s)) + rise, iw, ih); c.restore();
  }
  const boxes = () => letters.map(l => [l.pos[0], l.pos[1], l.pos[2] - l.pos[0], l.pos[3] - l.pos[1]]);
  function env(time, out, bx) {
    const tall = W / H < 1.32;
    return { W, H, u: time, b: Math.floor(time / BEAT), out, tall, gap: Math.max(5, Math.min(W, H) * 0.014), ptr, boxes: bx, hand, portrait };
  }

  // all nine move on one clock, so neighbours never collide on the way
  function aim() {
    const e = env(u, 0, boxes());
    POSTERS[now].letters(e).forEach((b, i) => {
      letters[i].aim = [b[0], b[1], b[0] + b[2], b[1] + b[3]];
    });
  }
  function settle() { letters.forEach(l => { l.pos = l.aim.slice(); l.vel = [0, 0, 0, 0]; }); }

  function step(dt) {
    u += dt; prevU += dt;
    if (u >= POSTERS[now].dur) go((now + 1) % POSTERS.length);
    aim();
    for (const l of letters) for (let k = 0; k < 4; k++) {
      l.vel[k] += ((l.aim[k] - l.pos[k]) * 60 - l.vel[k] * 15) * dt; l.pos[k] += l.vel[k] * dt;
    }
    ptr.dx += (ptr.tx - ptr.dx) * Math.min(1, dt * 7);
  }
  function go(n) {
    prev = now; prevU = u; now = n; u = 0; document.body.dataset.poster = n;
  }

  function draw() {
    const c = ctx, bx = boxes(), wiping = prev >= 0 && u < WIPE, e = env(u, 0, bx), P = POSTERS[now];
    const old = wiping ? POSTERS[prev] : null, o = old && env(prevU, clamp01(u / 0.9), bx);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingQuality = 'medium';
    const inside = fn => { c.save(); c.beginPath(); P.wipe(c, u / WIPE, e); c.clip(); fn(); c.restore(); };
    const word = (poster, en) => letters.forEach((l, i) => {
      const [x, y, w, h] = bx[i]; GLYPHS.draw(c, l.ch, x, y, w, h, poster.color(i, en));
    });
    // ground, then hands and flowers, then the name, then anything allowed in front
    if (old) { old.ground(c, o); inside(() => P.ground(c, e)); old.over(c, o); } else P.ground(c, e);
    P.over(c, e);
    if (old) { word(old, o); inside(() => word(P, e)); if (old.front) old.front(c, o); } else word(P, e);
    if (P.front) P.front(c, e);
  }

  function size() {
    const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
    W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (still.matches) return seek(STILL_POSTER, STILL_TIME);
    const p = prev; prev = -1; aim(); prev = p; settle(); draw();
  }
  // Jump to an exact moment, stepping the springs there (also used for the reduced-motion still)
  function seek(n, time, from = -1) {
    now = n; prev = from; u = 0; prevU = from >= 0 ? POSTERS[from].dur : 0; document.body.dataset.poster = n;
    if (from >= 0) { now = from; prev = -1; u = POSTERS[from].dur - 0.1; aim(); settle(); now = n; prev = from; u = 0; }
    else { aim(); settle(); }
    for (let t = 0; t < time - 1e-6; t += 1 / 120) step(1 / 120);
    draw();
  }

  function frame(ms) {
    raf = requestAnimationFrame(frame);
    let dt = Math.min(0.05, (ms - last) / 1000); last = ms;
    for (; dt > 0; dt -= 1 / 120) step(Math.min(dt, 1 / 120));
    draw();
  }
  function run() {
    cancelAnimationFrame(raf);
    if (still.matches) return seek(STILL_POSTER, STILL_TIME);
    if (!document.hidden && !resting) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  canvas.addEventListener('pointermove', ev => {
    if (ev.pointerType === 'touch') return;
    ptr.on = true; ptr.x = ev.offsetX; ptr.y = ev.offsetY; ptr.tx = ev.offsetX / W * 2 - 1;
  });
  canvas.addEventListener('pointerleave', () => { ptr.on = false; ptr.tx = 0; });
  canvas.addEventListener('click', () => { if (!still.matches && u > WIPE) go((now + 1) % POSTERS.length); }); // a tap turns to the next poster
  document.addEventListener('visibilitychange', run);
  still.addEventListener('change', run);
  new ResizeObserver(size).observe(canvas);

  const load = (key, src) => new Promise(done => {
    const im = new Image(); im.onload = () => { images[key] = im; done(); }; im.onerror = done; im.src = src;
  });
  size();
  document.body.classList.add('drawn');
  const ready = Promise.all([load('flower', 'img/flower-arm.webp'), load('moon', 'img/moon-arm.webp'), load('bust', 'img/bust.webp')]).then(() => {
    // cut the paper edges up front so nothing stalls mid-dance
    if (images.flower) [C.P, C.M, C.C].forEach(k => paper('flower', k));
    if (images.moon) [C.P, C.M].forEach(k => paper('moon', k));
    u = 0; prev = -1; run();
  });
  window.__poster = { seek: (...a) => { cancelAnimationFrame(raf); seek(...a); }, run: () => { resting = false; run(); }, rest: () => { resting = true; cancelAnimationFrame(raf); }, ready };
})();
