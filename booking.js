/* Booking: a page-a-day poster that shows the date in the house lettering, beside a calendar.
   Hours, services and bookings come from Cal.com. Nothing here needs an admin page.

   To connect it, fill in `username`. Until then the page runs on sample services and dates. */
const BOOKING = {
  username: 'izzatinks',        // the part after cal.com/
  zone: 'America/New_York',     // where the appointments happen, such as America/New_York
  email: 'izzatinks@gmail.com',
  api: 'https://api.cal.com/v2',
  sample: [
    { id: 1, name: 'Hand', mins: 45 }, { id: 2, name: 'Hand and arm', mins: 90 }, { id: 3, name: 'Shoulder', mins: 90 },
    { id: 4, name: 'Back', mins: 120 }, { id: 5, name: 'Spine', mins: 105 }
  ]
};

(() => {
  const $ = id => document.getElementById(id), make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const root = $('booking'), landing = $('landing'), gallery = $('gallery'), sheet = root.querySelector('.sheet'), canvas = $('day'), ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), live = !!BOOKING.username;
  const zone = BOOKING.zone || Intl.DateTimeFormat().resolvedOptions().timeZone;

  /* ---------- dates, kept as plain y-m-d so no time zone can shift them ---------- */
  const pad2 = n => String(n).padStart(2, '0'), key = (y, m, d) => `${y}-${pad2(m + 1)}-${pad2(d)}`;
  const parts = k => { const [y, m, d] = k.split('-').map(Number); return { y, m: m - 1, d, at: new Date(Date.UTC(y, m - 1, d, 12)) }; };
  const say = (k, o) => parts(k).at.toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
  const today = new Date().toLocaleDateString('en-CA', { timeZone: zone });
  const clock = iso => { let [h, m] = iso.slice(11, 16).split(':').map(Number); return `${h % 12 || 12}:${pad2(m)}\u00a0${h < 12 ? 'AM' : 'PM'}`; };
  const long = mins => { const h = Math.floor(mins / 60), m = mins % 60; return [h && `${h} hour${h > 1 ? 's' : ''}`, m && `${m} min`].filter(Boolean).join(' '); };

  /* ---------- where the hours come from ---------- */
  const ask = async (path, version, o = {}) => {
    const r = await fetch(BOOKING.api + path, { ...o, headers: { 'cal-api-version': version, ...(o.body ? { 'Content-Type': 'application/json' } : {}) } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error?.message || r.statusText), { status: r.status });
    return j.data;
  };
  /* ---------- where it happens, as set on each service in Cal.com ---------- */
  const PLACES = { attendeeAddress: 'at your place', attendeeDefined: 'where you choose', address: 'in person', integration: 'video call', organizersDefaultApp: 'video call', link: 'online', phone: 'phone call', attendeePhone: 'phone call' };
  const spotOf = l => (l?.address || '').replace(/, USA$/, '');
  const place = (l, full) => ((full || spotOf(l).length < 23) && spotOf(l)) || PLACES[l.type] || '';
  const places = (s, full) => [...new Set((s.at || []).map(l => place(l, full)).filter(Boolean))].join(' or ');
  const visits = l => l?.type === 'attendeeAddress' || l?.type === 'attendeeDefined', cap = t => t && t[0].toUpperCase() + t.slice(1);
  // Cal.com only needs telling when the client supplies the place, or picks between several
  const where = (s, l, who, tel) => {
    if (!l || (s.at.length < 2 && !visits(l) && l.type !== 'attendeePhone')) return {};
    const more = { attendeeAddress: { address: who.address }, attendeeDefined: { location: who.address }, attendeePhone: { phone: tel || who.phone }, integration: { integration: l.integration } }[l.type];
    return { location: { type: l.type, ...more } };
  };
  const cal = {
    services: async () => (await ask(`/event-types?username=${encodeURIComponent(BOOKING.username)}`, '2024-06-14')).map(e => ({ id: e.id, name: e.title, mins: e.lengthInMinutes, at: e.locations || [] })),
    async month(s, y, m) {
      const end = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      const data = await ask(`/slots?eventTypeId=${s.id}&start=${key(y, m, 1)}&end=${key(y, m, end)}&timeZone=${encodeURIComponent(zone)}`, '2024-09-04');
      return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.map(x => x.start)]));
    },
    book: (s, start, who, at) => {
      const digits = who.phone.replace(/\D/g, ''), tel = who.phone.trim().startsWith('+') ? '+' + digits : digits.length === 10 ? '+1' + digits : '';
      const notes = [who.notes, who.phone && `Phone: ${who.phone}`].filter(Boolean).join('\n');
      return ask('/bookings', '2026-02-25', { method: 'POST', body: JSON.stringify({ eventTypeId: s.id, start: new Date(start).toISOString(),
        attendee: { name: who.name, email: who.email, timeZone: zone, language: 'en', ...(tel ? { phoneNumber: tel } : {}) }, ...(notes ? { bookingFieldsResponses: { notes } } : {}), ...where(s, at, who, tel) }) });
    }
  };
  const sample = {
    services: async () => BOOKING.sample,
    async month(s, y, m) {
      const out = {}, end = new Date(y, m + 1, 0).getDate(), hours = ['10:00', '11:30', '13:00', '14:30', '16:00', '17:30', '19:00'];
      for (let d = 1; d <= end; d++) {
        const k = key(y, m, d), w = parts(k).at.getUTCDay(), r = (d * 37 + m * 11 + s.id * 5) % 17;
        if (k <= today || w === 1 || r < 3) continue;
        const list = hours.filter((_, i) => (r * 7 + i * 5) % 11 > (w === 0 ? 5 : 3)); if (list.length) out[k] = list.map(h => `${k}T${h}:00`);
      }
      return out;
    },
    book: () => new Promise(r => setTimeout(r, 700))
  };
  const source = live ? cal : sample, store = new Map();
  const fetchMonth = (s, y, m) => { const id = `${s.id}/${y}/${m}`; if (!store.has(id)) { const p = source.month(s, y, m); store.set(id, p); p.catch(() => store.delete(id)); } return store.get(id); };

  /* ---------- the poster ---------- */
  const K = { rose: '#DF9C93', apricot: '#F2CDAE', mulberry: '#8C3349', wine: '#5E1530', petal: '#F9E4DD', night: '#2B0D1A' };
  // each service has its own colours
  const PRINTS = [[K.apricot, K.wine], [K.rose, K.wine], [K.rose, K.wine], [K.mulberry, K.petal], [K.wine, K.rose]].map(([ground, ink]) => ({ ground, ink }));
  const spring = (v, s = 90, d = 19) => ({ v, to: v, w: 0, s, d });
  const move = (q, dt) => { q.w += ((q.to - q.v) * q.s - q.w * q.d) * dt; q.v += q.w * dt; };
  const split = spring(0, 70, 17), box = [0, 0, 0, 0].map(() => spring(0)), lean = spring(0, 40, 13), tens = spring(1, 80, 18);
  const slots = [0, 1].map(() => ({ now: '', old: '', next: null, k: 1 }));
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0, clockT = 0, print = PRINTS[0], under = null, wipe = 1, finished = false, on = false, aimX = 0;

  const upright = () => { const w = W || innerWidth, h = H || innerHeight; return w / h <= 1 || (w <= 820 && h > 520); };
  const share = () => { const s = getComputedStyle(root).getPropertyValue('--split'); const probe = share.el || (share.el = root.appendChild(Object.assign(make('i'), { style: 'position:absolute;visibility:hidden;width:var(--split);height:0' }))); return probe.getBoundingClientRect().width || parseFloat(s); };
  function measure() {
    const r = root.getBoundingClientRect(); if (!r.width) return;
    W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    aim(); [split, tens, ...box].forEach(q => { q.v = q.to; q.w = 0; }); draw();
  }
  // The number sits on the same line as its times: top with the summary, bottom with Continue.
  const wide = c => c === '1' ? .66 : 1, word = root.querySelector('.when');
  // distance from the top of the sheet, unaffected by anything still moving
  const down = el => { let y = 0; while (el && el !== sheet) { y += el.offsetTop; el = el.offsetParent; } return y; };
  let line = null;
  function aim() {
    const up = upright(), s = share(); split.to = finished ? (up ? H * .4 : W * .42) : s;
    root.style.setProperty('--open', H * .4 + 'px');
    if (!up && !finished && next.offsetHeight) { const end = down(next) + next.offsetHeight; line = { end, top: step === 'pick' ? down(sum) + 5 : end - (line ? line.end - line.top : 107) }; }
    const x = parseFloat(getComputedStyle(word).paddingLeft) || 24; let y, h;
    if (finished) { h = up ? H * .4 * .52 : H * .34; y = (up ? H * .4 : line ? line.end : H - 40) - h - (up ? 20 : 0); }
    else if (up) { h = split.to - 36; y = 18; }
    else { const l = line || { top: H - 150, end: H - 40 }; h = l.end - l.top; y = l.top; }
    const f = slots.map(q => q.next || q.now), w = h * .64 * ((tens.to ? wide(f[0]) : 0) + wide(f[1]));
    [x, y, w, h].forEach((v, i) => box[i].to = v);
  }
  // each figure is pushed up and out by the next, stretching as it goes
  function show(k) {
    const d = String(parts(k).d), two = d.length > 1; tens.to = two ? 1 : 0;
    [two ? d[0] : '', d[d.length - 1]].forEach((c, i) => { const s = slots[i]; if (!i && !c) return; if (s.k < 1 && s.now !== c) { s.next = c; return; } if (s.now !== c) { s.old = s.now; s.now = c; s.k = calm.matches ? 1 : 0; s.next = null; } else s.next = null; });
    aim(); label($('wd'), say(k, { weekday: 'long' }) ); label($('mo'), say(k, { month: 'long' }));
    if (!on || calm.matches) { [tens, ...box].forEach(q => q.v = q.to); draw(); }
  }
  function label(el, text) {
    if (el.dataset.t === text) return; el.dataset.t = text; const b = make('b', '', text); el.replaceChildren(b);
    if (on && !calm.matches) b.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function dress(p) {
    if (p === print) return;
    under = print; print = p; wipe = calm.matches ? 1 : 0; root.style.setProperty('--ink', p.ink); word.style.color = p.ink; aim();
    if (!on || calm.matches) { wipe = 1; box.forEach(q => q.v = q.to); draw(); }
  }

  function figures(ink) {
    const [x, y, w, h] = box.map(q => q.v), g = Math.max(6, Math.min(w, h) * .025), one = wide;
    const sway = calm.matches ? 0 : Math.sin(clockT * .9) * .035 + lean.v * .06;
    let a = one(slots[0].now) * tens.v * (1 - sway), b = one(slots[1].now) * (1 + sway * tens.v); const sum = a + b || 1, free = w - g * tens.v;
    [[x, free * a / sum], [x + free * a / sum + g * tens.v, free * b / sum]].forEach(([cx, cw], i) => {
      const s = slots[i]; if (cw < 3) return; const k = s.k < 1 ? 1 - Math.pow(1 - s.k, 3) : 1, gap = k < 1 ? g * Math.min(1, (1 - k) * 4, k * 4) : 0;
      if (k < 1 && s.old) GLYPHS.draw(ctx, s.old, cx, y, cw, Math.max(0, (h - gap) * (1 - k)), ink);
      if (s.now) { const nh = (h - gap) * k; GLYPHS.draw(ctx, s.now, cx, y + h - nh, cw, nh, ink); }
    });
  }
  function draw() {
    if (!W) return; const up = upright(), S = split.v;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, up ? W : S + 1, up ? S + 1 : H); ctx.clip();
    const k = wipe < 1 ? 1 - Math.pow(1 - wipe, 4) : 1;
    const scene = p => { ctx.fillStyle = p.ground; ctx.fillRect(0, 0, W, H); figures(p.ink); };
    if (k < 1 && under) { scene(under); ctx.beginPath(); const h = up ? S : H; ctx.rect(0, h * (1 - k), W, h * k + 1); ctx.clip(); }
    scene(print); ctx.restore();
    const low = up && !finished, [bx, by, bw, bh] = box.map(q => q.v);   // the weekday and month stay with the number
    word.style.transform = low ? `translate(${bw + 14}px,${by + bh / 2 - word.offsetHeight / 2}px)` : `translate(0px,${by - word.offsetHeight - bh * .07}px)`;
    sheet.style.transform = up ? `translateY(${S}px)` : `translateX(${S}px)`;
  }
  function tickOn(ms) {
    raf = requestAnimationFrame(tickOn); let dt = Math.min(.05, (ms - last) / 1000); last = ms; clockT += dt; lean.to = aimX;
    if (wipe < 1) wipe = Math.min(1, wipe + dt / .95);
    slots.forEach(s => { if (s.k < 1) { s.k = Math.min(1, s.k + dt / .5); if (s.k === 1 && s.next !== null && s.next !== s.now) { s.old = s.now; s.now = s.next; s.next = null; s.k = 0; } } });
    for (; dt > 0; dt -= 1 / 120) [split, tens, lean, ...box].forEach(q => move(q, Math.min(dt, 1 / 120)));
    draw();
  }
  const run = () => { cancelAnimationFrame(raf); raf = 0; if (on && !document.hidden && !calm.matches) { last = performance.now(); raf = requestAnimationFrame(tickOn); } else if (on) { [split, ...box, tens].forEach(q => q.v = q.to); draw(); } };
  root.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') aimX = e.clientX / W * 2 - 1; });
  document.addEventListener('visibilitychange', run); new ResizeObserver(measure).observe(root);

  /* ---------- the calendar ---------- */
  let services = [], svc = null, view = null, day = '', time = '', open = {}, stamp = 0;
  const rail = $('rail'), months = $('months'), times = $('times'), sum = $('sum'), next = $('go');
  const first = { y: parts(today).y, m: parts(today).m }, shift = (v, n) => { const d = new Date(Date.UTC(v.y, v.m + n, 1)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() }; };
  const index = v => v.y * 12 + v.m, FAR = 6, two = () => matchMedia('(min-width:1220px)').matches && !upright();

  function drawMonth(v) {
    const box = make('div', 'month'), days = make('div', 'days'), dow = make('div', 'dow'), n = new Date(Date.UTC(v.y, v.m + 1, 0)).getUTCDate(), lead = (new Date(Date.UTC(v.y, v.m, 1)).getUTCDay() + 6) % 7;
    box.append(make('h3', '', say(key(v.y, v.m, 1), { month: 'long', year: 'numeric' })));
    ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].forEach(d => dow.append(make('span', '', d))); dow.setAttribute('aria-hidden', 'true');
    for (let d = 1; d <= n; d++) {
      const k = key(v.y, v.m, d), slots = open[k], b = make(slots ? 'button' : 'div', `d ${slots ? 'open' : 'shut'}${k === today ? ' today' : ''}`);
      b.append(make('span', '', d)); if (d === 1) b.style.gridColumnStart = lead + 1; b.style.setProperty('--col', (lead + d - 1) % 7);
      if (slots) { b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', `${say(k, { weekday: 'long', month: 'long', day: 'numeric' })}, ${slots.length} time${slots.length > 1 ? 's' : ''} open`); }
      days.append(b);
    }
    box.append(dow, days); return box;
  }
  function paint(dir = 0) {
    months.querySelectorAll('.month').forEach(m => m.remove()); const list = [view, shift(view, 1)].map(drawMonth); months.append(...list);
    $('prev').disabled = index(view) <= index(first); $('next').disabled = index(view) >= index(first) + FAR;
    mark();
    if (dir && !calm.matches) list.forEach((m, i) => m.animate([{ opacity: 0, transform: `translateX(${dir * 46}px)` }, { opacity: 1, transform: 'none' }], { duration: 560, delay: i * 50, easing: 'cubic-bezier(.16,.8,.24,1)', fill: 'backwards' }));
  }
  function mark() {
    months.querySelectorAll('.d.open').forEach(b => { const me = b.dataset.k === day, had = b.getAttribute('aria-pressed') === 'true'; if (me === had) return; b.setAttribute('aria-pressed', me); });
  }
  const complain = retry => { const p = make('p', 'msg', 'The open times didn’t load. '), b = make('button', '', 'Try again'), a = make('a', '', 'email us'); b.type = 'button'; b.onclick = retry; a.href = `mailto:${BOOKING.email}`; p.append(b, ' or ', a, '.'); times.replaceChildren(p); };

  async function refresh(dir = 0, seek = false) {
    const my = ++stamp; months.classList.add('waiting'); if (dir) { open = open; paint(dir); }
    try {
      const [a, b] = await Promise.all([fetchMonth(svc, view.y, view.m), fetchMonth(svc, ...Object.values(shift(view, 1)))]); if (my !== stamp) return;
      open = { ...a, ...b }; months.classList.remove('waiting');
      if (seek && !open[day]) { // offer the next opening straight away
        const k = Object.keys(open).sort()[0];
        if (k) { const p = parts(k); if (!two() && index(p) > index(view)) view = { y: p.y, m: p.m }; paint(); pickDay(k); return; }
        if (index(view) < index(first) + FAR) { view = shift(view, 2); return refresh(0, true); }
        day = ''; time = ''; footer(); show(today);
      }
      paint(); if (seek) pickDay(day);
      fetchMonth(svc, ...Object.values(shift(view, 2))).catch(() => {});
    } catch { if (my === stamp) { months.classList.remove('waiting'); complain(() => refresh(0, seek)); } }
  }

  // the form asks for an address only when the henna comes to the client
  let chosen = null;
  function spots(pick) {
    const all = svc.at || [], ways = $('ways'); chosen = pick || (all.length === 1 ? all[0] : null);
    if (!pick) ways.replaceChildren(...(all.length > 1 ? all : []).map((l, i) => { const b = make('button', 't', cap(place(l, true)) || 'Other'); b.type = 'button'; b.setAttribute('role', 'radio'); b.onclick = () => { spots(l); title(); $('oops').textContent = ''; }; return b; }));
    [...ways.children].forEach((b, i) => { const me = all[i] === chosen; b.setAttribute('aria-checked', me); b.tabIndex = me || (!chosen && !i) ? 0 : -1; });
    ways.hidden = all.length < 2; $('spot').hidden = !visits(chosen);
  }
  function pickService(s, quiet) {
    svc = s; time = ''; spots(); [...rail.children].forEach((b, i) => { const me = services[i] === s; b.setAttribute('aria-checked', me); b.tabIndex = me ? 0 : -1; if (me && !quiet) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); });
    dress(PRINTS[services.indexOf(s) % PRINTS.length]); return refresh(0, true);
  }
  function pickDay(k) { if (k !== day) time = ''; day = k; mark(); show(k); footer(true); }
  function footer(fresh) {
    if (!day) { sum.textContent = 'No open days right now'; times.replaceChildren(); return ready(); }
    title(); const list = open[day] || [];
    times.replaceChildren(...list.map((t, i) => {
      const b = make('button', 't', clock(t)); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', t === time); b.tabIndex = t === time || (!time && !i) ? 0 : -1;
      b.onclick = () => { time = t; [...times.children].forEach(x => { const me = x === b; x.setAttribute('aria-checked', me); x.tabIndex = me ? 0 : -1; }); title(); ready(); };
      if (fresh && !calm.matches) b.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 32, easing: 'cubic-bezier(.16,.8,.24,1)', fill: 'backwards' });
      return b;
    })); ready();
  }
  function title() { sum.replaceChildren(say(day, { weekday: 'long', month: 'long', day: 'numeric' }) + (time ? ` at ${clock(time)}` : ''), make('em', '', [svc.name, long(svc.mins), chosen ? place(chosen, true) : places(svc, true)].filter(Boolean).join(', '))); }
  const ready = () => { next.setAttribute('aria-disabled', step === 'pick' && !time); };

  months.addEventListener('click', e => { const b = e.target.closest('.d.open'); if (b) pickDay(b.dataset.k); });
  months.addEventListener('keydown', e => {
    const b = e.target.closest('.d.open'), by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!b || !by) return; e.preventDefault();
    const all = [...months.querySelectorAll('.d.open')].filter(x => x.offsetParent), at = parts(b.dataset.k).at.getTime() + by * 864e5, go = all.filter(x => by > 0 ? parts(x.dataset.k).at.getTime() >= at : parts(x.dataset.k).at.getTime() <= at);
    (by > 0 ? go[0] : go[go.length - 1])?.focus();
  });
  const roving = el => el.addEventListener('keydown', e => { const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!by) return; const all = [...el.querySelectorAll('[role=radio]')], b = all[(all.indexOf(e.target) + by + all.length) % all.length]; if (b) { e.preventDefault(); b.focus(); b.click(); } });
  roving(rail); roving(times); roving($('ways'));
  $('prev').onclick = () => { view = shift(view, -1); refresh(-1); }; $('next').onclick = () => { view = shift(view, 1); refresh(1); };
  matchMedia('(min-width:1220px)').addEventListener('change', () => svc && paint());

  /* ---------- pick, details, done ---------- */
  let step = 'pick'; const views = { pick: $('pick'), form: $('form'), done: $('done') }, back = $('leave');
  function to(name, dir = 1) {
    const from = views[step], el = views[name]; step = name; root.classList.toggle('filling', name === 'form'); root.classList.toggle('done-now', name === 'done');
    from.hidden = true; el.hidden = false; sheet.querySelector('.stage').scrollTop = 0; $('foot').hidden = name === 'done'; next.firstChild.textContent = name === 'form' ? 'Book' : 'Continue'; back.textContent = name === 'form' ? 'Change day' : 'Back'; back.hidden = name === 'done'; ready();
    finished = name === 'done'; aim(); if (!raf) run();
    if (!calm.matches) [...el.children].forEach((c, i) => c.animate([{ opacity: 0, transform: `translateX(${dir * 40}px)` }, { opacity: 1, transform: 'none' }], { duration: 640, delay: (name === 'done' ? 380 : 40) + i * 60, easing: 'cubic-bezier(.16,.8,.24,1)', fill: 'backwards' }));
  }
  const form = $('form'), field = n => form.elements[n];
  function check(el, quiet) {
    const v = el.value.trim(), why = !v && el.required ? 'Needed' : el.type === 'email' && v && !/^\S+@\S+\.\S+$/.test(v) ? 'Check this address' : '';
    let s = el.parentNode.querySelector('small'); if (!why) { s?.remove(); el.removeAttribute('aria-invalid'); return true; }
    if (!quiet) { if (!s) { s = make('small'); s.id = el.name + '-why'; el.parentNode.append(s); } s.textContent = why; el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', s.id); } return false;
  }
  form.addEventListener('input', e => e.target.getAttribute('aria-invalid') && check(e.target));
  form.addEventListener('submit', e => { e.preventDefault(); next.click(); });
  let sending = false, spotted = '';
  next.onclick = async () => {
    if (sending) return;
    if (step === 'pick') { if (!time) { if (day && !calm.matches) [...times.children].forEach((b, i) => b.animate([{ transform: 'none' }, { transform: 'translateY(-6px)' }, { transform: 'none' }], { duration: 380, delay: i * 40, easing: 'ease-in-out' })); return; } to('form'); if (matchMedia('(hover:hover)').matches) field('name').focus({ preventScroll: true }); return; }
    const all = ['name', 'phone', 'email', 'address', 'notes'].map(field).filter(x => !x.closest('[hidden]')), bad = all.filter(x => !check(x)); if (bad.length) return bad[0].focus();
    if (svc.at?.length > 1 && !chosen) { $('oops').textContent = 'Choose where first.'; return $('ways').firstChild.focus(); }
    sending = true; next.firstChild.textContent = 'Booking'; next.setAttribute('aria-disabled', 'true'); $('oops').textContent = '';
    try {
      const sent = await source.book(svc, time, Object.fromEntries(all.map(x => [x.name, x.value.trim()])), chosen);
      spotted = visits(chosen) ? field('address').value.trim() : spotOf(chosen);
      const k = day; const asked = sent?.status === 'pending'; $('see').textContent = asked ? 'Request sent' : `See you ${say(k, { weekday: 'long' })}`; $('told').textContent = `${say(k, { month: 'long', day: 'numeric' })} at ${clock(time)}. ${svc.name}, ${long(svc.mins)}.${spotted ? ` ${spotted}.` : chosen && place(chosen) ? ` ${cap(place(chosen))}.` : ''}`;
      $('sent').textContent = asked ? 'You’ll get an email once it’s confirmed.' : live ? `The details are on their way to ${field('email').value.trim()}.` : 'This is a preview with sample dates, so nothing was booked.';
      show(k); to('done'); $('done').focus({ preventScroll: true });
    } catch (err) {
      store.clear(); const gone = err.status === 400 || err.status === 409;
      $('oops').replaceChildren(gone ? 'That time couldn’t be booked. Pick another one, or ' : 'That didn’t go through. Try again, or ', Object.assign(make('a', '', 'email us'), { href: `mailto:${BOOKING.email}` }), '.');
      next.firstChild.textContent = 'Book'; next.setAttribute('aria-disabled', 'false');
    } finally { sending = false; }
  };
  $('keep').onclick = () => {
    const z = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''), end = new Date(new Date(time).getTime() + svc.mins * 6e4);
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Izzat Inks//Booking//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@izzatinks`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(time)}`, `DTEND:${z(end)}`, 'SUMMARY:Henna with Izzat Inks', ...(spotted ? [`LOCATION:${spotted.replace(/[\\,;]/g, '\\$&')}`] : []), `DESCRIPTION:${svc.name}. Questions: ${BOOKING.email}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = make('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'izzat-inks.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const leave = () => { if (step === 'form') { to('pick', -1); return; } visit(false); };
  back.onclick = leave; $('finish').onclick = () => visit(false);

  /* ---------- coming and going ---------- */
  let shown = false, moves = [], opener = null, began = null;
  const begin = () => began || (began = source.services().then(async list => {
    services = list; if (!list.length) throw new Error('No services'); view = { ...first };
    rail.replaceChildren(...list.map(s => { const b = make('button', 'svc', s.name); b.type = 'button'; b.setAttribute('role', 'radio'); b.append(make('small', '', long(s.mins))); if (places(s)) b.append(make('small', '', cap(places(s)))); b.onclick = () => svc !== s && pickService(s); return b; }));
    await pickService(list[0], true);
  }).catch(() => { began = null; view = view || { ...first }; paint(); show(today); sum.textContent = ''; complain(begin); }));

  function plan() {
    if (calm.matches) return [root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: 'both' })];
    const IN = 'cubic-bezier(.7,0,.2,1)', SOFT = 'cubic-bezier(.16,.8,.24,1)', H = innerHeight, list = [], add = (el, f, o) => el && list.push(el.animate(f, { fill: 'both', ...o }));
    const rise = [{ translate: `0 ${H + 4}px` }, { translate: '0 0' }];
    add(canvas, rise, { duration: 820, easing: IN }); add(word, rise, { duration: 820, easing: IN }); add(sheet, rise, { duration: 820, delay: 95, easing: IN });
    add(gallery.hidden ? landing : gallery, [{ transform: 'none' }, { transform: 'translateY(-7vh)' }], { duration: 880, easing: IN });
    const late = (el, d) => add(el, [{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }], { duration: 640, delay: d, easing: SOFT });
    [...rail.children].forEach((b, i) => late(b, 640 + i * 45)); months.querySelectorAll('h3,.dow,.step').forEach(e => late(e, 680));
    months.querySelectorAll('.d').forEach(d => late(d, 700 + (+d.style.getPropertyValue('--col')) * 26 + [...d.parentNode.children].indexOf(d) * 5)); late($('foot'), 900); late(back, 760);
    return list;
  }
  async function go(want) {
    if (want === shown) return; shown = want; document.body.classList.toggle('booking', want);
    if (want) {
      opener = document.activeElement; root.hidden = false; await Promise.race([begin(), new Promise(r => setTimeout(r, 350))]); if (!shown) return;
      measure(); on = true; window.__poster.rest(); landing.inert = gallery.inert = true; root.inert = false;
      if (!calm.matches) { slots.forEach(s => { s.old = ''; s.k = -.9; }); } run();
    }
    const busy = moves.some(m => m.playState === 'running');
    if (busy) moves.forEach(m => m.reverse());
    else { moves.forEach(m => m.cancel()); moves = plan(); const total = Math.max(...moves.map(m => m.effect.getComputedTiming().endTime)); moves.forEach(m => { m.effect.updateTiming({ endDelay: total - m.effect.getComputedTiming().endTime }); if (!want) { m.currentTime = Math.min(total, 1000); m.playbackRate = -1.2; } }); }
    const mine = moves; await Promise.all(mine.map(m => m.finished)).catch(() => {});
    if (shown !== want || mine !== moves || mine.some(m => m.playState === 'running')) return; moves.forEach(m => m.cancel()); moves = [];
    if (want) return back.focus({ preventScroll: true, focusVisible: false });
    on = false; cancelAnimationFrame(raf); raf = 0; root.hidden = true; const inGallery = !gallery.hidden; gallery.inert = !inGallery; landing.inert = inGallery; if (!inGallery) window.__poster.run();
    if (step === 'done') { form.reset(); time = ''; store.clear(); to('pick'); began = null; } else if (step === 'form') to('pick');
    opener?.focus?.({ preventScroll: true, focusVisible: false });
  }
  const visit = want => { try { if (want) history.pushState({ book: 1 }, '', '#book'); else if (history.state && history.state.book) return history.back(); else history.replaceState(null, '', '#'); } catch {} go(want); };
  document.querySelectorAll('[data-book]').forEach(a => { a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); visit(true); }); a.addEventListener('pointerenter', begin, { once: true }); });
  addEventListener('popstate', () => go(location.hash === '#book'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && shown && !sending) leave(); });
  root.inert = true; if (location.hash === '#book') window.__poster.ready.then(() => go(true));
  window.__booking = { ready: () => began, state: () => ({ step, day, time, svc: svc?.name, live }) };
})();
