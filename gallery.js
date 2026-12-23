/* The way into the gallery: six colour panels rise and cover the poster edge to edge,
   then each one draws in to become the frame of a picture. Leaving plays it backwards. */
(() => {
  const $ = id => document.getElementById(id);
  const landing = $('landing'), gallery = $('gallery'), zoom = $('zoom'), tiles = [...gallery.querySelectorAll('.tile')];
  const top = gallery.querySelector('.top'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const RISE = 760, LAG = 85, DRAW = 1050, IN = 'cubic-bezier(.7,0,.2,1)', OUT = 'cubic-bezier(.65,0,.12,1)', SOFT = 'cubic-bezier(.16,.8,.24,1)';
  const bg = document.createElement('div'); bg.className = 'bg'; gallery.prepend(bg);
  let open = false, moves = [];

  function plan() {
    if (calm.matches) return [gallery.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: 'both' })];
    const W = innerWidth, H = innerHeight, cols = getComputedStyle(tiles[0].parentNode).gridTemplateColumns.split(' ').length, rows = Math.ceil(tiles.length / cols);
    const full = RISE + LAG * (cols - 1) + 40, list = [], add = (el, frames, o) => list.push(el.animate(frames, { fill: 'both', ...o }));
    tiles.forEach((t, i) => {
      const r = t.getBoundingClientRect(), c = i % cols, row = Math.floor(i / cols), cw = W / cols, ch = H / rows;
      const at = (y, h) => `translate(${c * cw - 1 - r.left}px,${y - r.top}px) scale(${(cw + 2) / r.width},${h / r.height})`;
      const from = full, end = from + DRAW, wait = c * LAG;
      // a column rises as one tall sheet
      const cover = at(row * ch - 1, ch + 2), below = `translateY(${H + 4}px) ${cover}`;
      add(t.firstElementChild, [
        { transform: below, easing: 'linear' },
        { transform: below, offset: wait / end, easing: IN },
        { transform: `translateY(0px) ${cover}`, offset: (wait + RISE) / end, easing: 'linear' },
        { transform: `translateY(0px) ${cover}`, offset: from / end, easing: OUT },
        { transform: 'translateY(0px) translate(0px,0px) scale(1,1)' }
      ], { duration: end });
      // pictures surface inside their settled frames, one after another
      const when = { delay: from + DRAW * .8 + i * 70, easing: SOFT };
      add(t.lastElementChild, [{ opacity: 0 }, { opacity: 1 }], { ...when, duration: 600 });
      add(t.lastElementChild.firstElementChild, [{ transform: 'translateY(9%)' }, { transform: 'none' }], { ...when, duration: 1000 });
    });
    add(bg, [{ opacity: 0 }, { opacity: 1 }], { delay: full - 20, duration: 1, easing: 'steps(1)' });
    add(top, [{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { delay: full + DRAW * .6, duration: 800, easing: SOFT });
    add(landing, [{ transform: 'none' }, { transform: 'translateY(-7vh)' }], { duration: full, easing: IN });
    return list;
  }

  async function go(to, focus = true) {
    if (to === open) return;
    open = to;
    document.body.style.cursor = '';
    const busy = moves.length && moves.some(m => m.playState === 'running');
    if (to) { gallery.hidden = false; if (!busy) gallery.scrollTop = 0; }
    gallery.classList.add('moving'); landing.inert = to; gallery.inert = !to;
    window.__poster.rest();                          // the poster holds still while the panels move
    if (busy) moves.forEach(m => m.reverse());
    else {
      moves.forEach(m => m.cancel()); moves = plan();
      // every part shares one clock, so the way back is the exact mirror of the way in
      const total = Math.max(...moves.map(m => m.effect.getComputedTiming().endTime));
      moves.forEach(m => { m.effect.updateTiming({ endDelay: total - m.effect.getComputedTiming().endTime }); if (!to) { m.currentTime = total; m.playbackRate = -1.25; } });
    }
    const mine = moves;
    await Promise.all(mine.map(m => m.finished)).catch(() => {});
    if (open !== to || mine !== moves || mine.some(m => m.playState === 'running')) return;
    moves.forEach(m => m.cancel()); moves = [];
    gallery.classList.remove('moving');
    if (!to) { gallery.hidden = true; window.__poster.run(); }
    if (focus) $(to ? 'close' : 'open').focus({ preventScroll: true, focusVisible: false });
  }

  // the address keeps up, so the browser's own Back button works
  const visit = to => { try { if (to) history.pushState({ gallery: 1 }, '', '#gallery'); else if (history.state && history.state.gallery) return history.back(); else history.replaceState(null, '', '#'); } catch {} go(to); };
  $('open').onclick = () => visit(true);
  $('close').onclick = () => visit(false);
  addEventListener('popstate', () => go(location.hash === '#gallery'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && open && !zoom.open && !document.body.classList.contains('booking')) visit(false); });

  // scrolling or swiping up on the poster leads into the gallery too
  let pushed = 0, last = 0, y0 = null, x0 = 0;
  landing.addEventListener('wheel', e => { if (e.ctrlKey) return; if (e.timeStamp - last > 250) pushed = 0; last = e.timeStamp; pushed += e.deltaY; if (pushed > 60 && !open) { pushed = 0; visit(true); } }, { passive: true });
  landing.addEventListener('touchstart', e => { y0 = e.touches.length === 1 ? e.touches[0].clientY : null; x0 = e.touches[0].clientX; }, { passive: true });
  landing.addEventListener('touchend', e => { const t = e.changedTouches[0]; if (y0 !== null && y0 - t.clientY > 56 && Math.abs(t.clientX - x0) < y0 - t.clientY && !open) visit(true); y0 = null; }, { passive: true });

  /* a picture steps forward out of its frame, and goes back to it */
  let shown = null;
  const glide = { duration: 720, easing: 'cubic-bezier(.3,0,.1,1)', fill: 'both' };
  function place(t) {
    const r = t.getBoundingClientRect(), h = Math.min(innerHeight * .8, (innerWidth - 40) / .75, 760), w = h * .75;
    return { w, h, x: (innerWidth - w) / 2, y: (innerHeight - h) / 2, from: s => `translate(${r.left - (innerWidth - w) / 2}px,${r.top - (innerHeight - h) / 2}px) scale(${r.width / w})` };
  }
  function enlarge(t) {
    const p = place(t), veil = document.createElement('div'), big = document.createElement('div');
    veil.className = 'veil'; big.className = 'big'; big.append(t.querySelector('img').cloneNode());
    big.style.cssText = `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;background:${t.style.getPropertyValue('--g')}`;
    zoom.prepend(veil, big); zoom.showModal(); t.style.visibility = 'hidden';
    const o = calm.matches ? { ...glide, duration: 1 } : glide;
    shown = { t, veil, big, a: big.animate([{ transform: p.from() }, { transform: 'none' }], o), v: veil.animate([{ opacity: 0 }, { opacity: .94 }], o) };
  }
  async function shrink() {
    const s = shown; if (!s || s.leaving) return; s.leaving = true;
    s.a.reverse(); s.v.reverse(); await s.a.finished.catch(() => {});
    s.t.style.visibility = ''; zoom.close(); s.big.remove(); s.veil.remove(); shown = null; s.t.focus({ preventScroll: true, focusVisible: false });
  }
  tiles.forEach(t => { if (t.tagName === 'BUTTON') t.onclick = () => { if (!shown) enlarge(t); }; });
  zoom.onclick = shrink; zoom.addEventListener('cancel', e => { e.preventDefault(); shrink(); });
  addEventListener('resize', () => { if (shown && !shown.leaving) { const p = place(shown.t); Object.assign(shown.big.style, { left: p.x + 'px', top: p.y + 'px', width: p.w + 'px', height: p.h + 'px' }); shown.a.effect.setKeyframes([{ transform: p.from() }, { transform: 'none' }]); } });

  // pictures are decoded before anyone asks for them
  const warm = () => tiles.forEach(t => { const i = t.querySelector('img'); if (i) i.decode().catch(() => {}); });
  $('open').addEventListener('pointerenter', warm); addEventListener('load', () => setTimeout(warm, 600));

  gallery.inert = true;
  if (location.hash === '#gallery') { gallery.hidden = false; gallery.inert = false; landing.inert = true; open = true; window.__poster.ready.then(() => open && window.__poster.rest()); }
})();
