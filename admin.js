/* The owner's photo page. What anyone may change is decided by the database, not by this file. */
(() => {
  const $ = id => document.getElementById(id), door = $('door'), room = $('room'), grid = $('grid'), edit = $('edit');
  const enter = (why = '') => { room.hidden = true; door.hidden = false; $('why').textContent = why; };
  if (!PHOTOS.url) { enter('Photo uploads aren’t set up yet.'); $('enter').hidden = true; return; }
  const db = supabase.createClient(PHOTOS.url, PHOTOS.key, { auth: { flowType: 'pkce' } }), bucket = db.storage.from('gallery');
  const src = (path, small) => path.startsWith('img/') ? '/' + path : bucket.getPublicUrl(small ? path.replace('.', '-s.') : path).data.publicUrl;
  const say = t => { $('say').textContent = t; };
  let list = [];

  /* ---------- getting in ---------- */
  $('enter').onclick = async () => {
    $('enter').disabled = true;
    const { error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/admin', queryParams: { prompt: 'select_account' } } });
    if (error) { $('enter').disabled = false; enter('Google sign-in didn’t open. Try again.'); }
  };
  $('leave').onclick = async () => { await db.auth.signOut({ scope: 'local' }); enter(); $('enter').disabled = false; };
  async function start() {
    const back = new URLSearchParams(location.search + '&' + location.hash.slice(1)), refused = back.has('error') || back.has('error_code');
    const { data: { session } } = await db.auth.getSession();
    if (location.search || location.hash) history.replaceState(null, '', '/admin');
    if (!session) return enter(refused ? 'That Google account can’t manage these photos. Use the Izzat Inks one.' : '');
    const { data: mine, error } = await db.rpc('is_owner');
    if (error) return enter('Couldn’t reach your photos. Check your connection and reload the page.');
    if (!mine) { await db.auth.signOut({ scope: 'local' }); return enter('That Google account can’t manage these photos. Use the Izzat Inks one.'); }
    door.hidden = true; room.hidden = false; load();
  }
  db.auth.onAuthStateChange(e => { if (e === 'SIGNED_OUT' && !room.hidden) enter('You’ve been signed out. Sign in again to carry on.'); });

  /* ---------- the photos ---------- */
  async function load() {
    const { data, error } = await db.from('photos').select('*').order('position').order('created_at');
    if (error) return say('Your photos didn’t load. Reload the page to try again.');
    list = data; paint();
  }
  function paint() {
    grid.querySelectorAll('.tile:not(.add):not(.busy)').forEach(t => t.remove());
    grid.append(...list.map((p, i) => {
      const b = document.createElement('button'), img = new Image(); b.type = 'button'; b.className = 'tile'; b.setAttribute('aria-label', `Edit photo ${i + 1}: ${p.alt || 'no description'}`);
      img.src = src(p.path, true); img.alt = ''; img.loading = 'lazy'; img.style.objectPosition = `${p.focus_x}% ${p.focus_y}%`; b.append(img); b.onclick = () => openEdit(p); return b;
    }));
    say(list.length ? 'Tap a photo to move, describe or delete it.' : 'No photos yet. Add your first one.');
  }

  /* ---------- adding: each picture is redrawn, which shrinks it and drops hidden details such as location ---------- */
  async function redraw(img, max) {
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    const as = type => new Promise(r => c.toBlob(r, type, .82));
    let b = await as('image/webp'); if (!b || b.type !== 'image/webp') b = await as('image/jpeg');   // Safari can't write webp
    if (!b) throw new Error('unreadable'); return b;
  }
  async function add(file) {
    const url = URL.createObjectURL(file), t = document.createElement('div'), img = new Image(); t.className = 'tile busy'; t.append(img, document.createElement('i'));
    $('add').after(t); img.alt = 'Adding ' + file.name; img.src = url;
    const put = [];
    try {
      await img.decode().catch(() => { throw new Error('unreadable'); });
      const big = await redraw(img, 1600), small = await redraw(img, 800), ext = big.type === 'image/webp' ? 'webp' : 'jpg', id = crypto.randomUUID();
      for (const [name, blob] of [[`${id}.${ext}`, big], [`${id}-s.${ext}`, small]]) {
        const { error } = await bucket.upload(name, blob, { contentType: blob.type, cacheControl: '31536000' }); if (error) throw error; put.push(name);
      }
      const first = list.length ? Math.min(...list.map(p => p.position)) : 1;
      const { data, error } = await db.from('photos').insert({ path: `${id}.${ext}`, position: first - 1 }).select().single(); if (error) throw error;
      list.unshift(data); return '';
    } catch (e) {
      if (put.length) await bucket.remove(put).catch(() => {});
      return e.message === 'unreadable' ? `${file.name} couldn’t be opened. Try saving it as a JPEG.` : `${file.name} didn’t upload. Try it again.`;
    } finally { t.remove(); URL.revokeObjectURL(url); }
  }
  let queue = Promise.resolve();
  const addAll = files => { queue = queue.then(async () => {
    const all = [...files].reverse(), bad = [];   // the first one chosen ends up first
    for (const [i, f] of all.entries()) { say(`Adding ${i + 1} of ${all.length}. Keep this page open.`); const why = await add(f); if (why) bad.push(why); paint(); }
    const n = all.length - bad.length; say([n && `${n} photo${n > 1 ? 's' : ''} added.`, ...bad].filter(Boolean).join(' '));
  }); };
  $('files').onchange = e => { addAll([...e.target.files]); e.target.value = ''; };
  ['dragover', 'dragleave', 'drop'].forEach(k => addEventListener(k, e => { if (room.hidden) return; e.preventDefault(); $('add').classList.toggle('over', k === 'dragover'); if (k === 'drop') { const f = [...e.dataTransfer.files].filter(x => x.type.startsWith('image/')); if (f.length) addAll(f); } }));

  /* ---------- editing one ---------- */
  let now = null, fx = 50, fy = 50, sure = false;
  const shot = $('shot'), frame = $('frame'), aim = () => { shot.style.objectPosition = `${fx}% ${fy}%`; }, hold = v => Math.max(0, Math.min(100, v));
  const wait = on => ['save', 'remove', 'earlier', 'later'].forEach(k => { $(k).disabled = on; });
  const ends = () => { const i = list.indexOf(now); $('earlier').disabled = i <= 0; $('later').disabled = i >= list.length - 1; };
  function openEdit(p) { now = p; fx = p.focus_x; fy = p.focus_y; sure = false; $('remove').textContent = 'Delete'; $('oops').textContent = ''; $('alt').value = p.alt; shot.src = src(p.path); aim(); wait(false); ends(); edit.showModal(); }
  // how far the picture can slide inside its frame, in pixels
  const spare = () => { const w = frame.clientWidth, h = frame.clientHeight, k = Math.max(w / shot.naturalWidth, h / shot.naturalHeight) || 1; return [shot.naturalWidth * k - w, shot.naturalHeight * k - h]; };
  const slide = (dx, dy) => { const [sx, sy] = spare(); if (sx > 1) fx = hold(fx - dx / sx * 100); if (sy > 1) fy = hold(fy - dy / sy * 100); aim(); };
  frame.onpointerdown = e => { frame.setPointerCapture(e.pointerId); let x = e.clientX, y = e.clientY; frame.onpointermove = m => { slide(m.clientX - x, m.clientY - y); x = m.clientX; y = m.clientY; }; };
  frame.onpointerup = frame.onpointercancel = () => { frame.onpointermove = null; };
  frame.onkeydown = e => { const d = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key]; if (d) { e.preventDefault(); slide(...d); } };
  async function change(p, set) { const { data, error } = await db.from('photos').update(set).eq('id', p.id).select(); if (error || !data.length) throw error || new Error('refused'); Object.assign(p, data[0]); }
  const attempt = async (job, sorry) => { wait(true); $('oops').textContent = ''; try { await job(); } catch { $('oops').textContent = sorry; } wait(false); ends(); };
  const save = () => attempt(async () => { await change(now, { alt: $('alt').value.trim(), focus_x: Math.round(fx), focus_y: Math.round(fy) }); edit.close(); paint(); say('Saved.'); }, 'That didn’t save. Try again.');
  $('save').onclick = save; $('alt').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); save(); } };
  const shift = by => attempt(async () => {
    const i = list.indexOf(now), rest = list.filter(p => p !== now), at = i + by, a = rest[at - 1]?.position, b = rest[at]?.position;
    await change(now, { position: a === undefined ? b - 1 : b === undefined ? a + 1 : (a + b) / 2 });
    rest.splice(at, 0, now); list = rest; paint(); say(`Now photo ${at + 1} of ${list.length}.`);
  }, 'That didn’t move. Try again.');
  $('earlier').onclick = () => shift(-1); $('later').onclick = () => shift(1);
  $('remove').onclick = () => {
    if (!sure) { sure = true; $('remove').textContent = 'Delete for good?'; return; }
    attempt(async () => {
      const { data, error } = await db.from('photos').delete().eq('id', now.id).select(); if (error || !data.length) throw error || new Error('refused');
      if (!now.path.startsWith('img/')) await bucket.remove([now.path, now.path.replace('.', '-s.')]).catch(() => {});
      list = list.filter(p => p !== now); edit.close(); paint(); say('Deleted.');
    }, 'That didn’t delete. Try again.');
  };
  edit.addEventListener('click', e => { if (e.target === edit) edit.close(); });
  start();
})();
