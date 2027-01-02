const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (tag, text) => { const e = document.createElement(tag); if (text != null) e.textContent = text; return e; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const say = t => { $('status').textContent = t; };
const sections = all('main>section');
let world = null, active = null;

/* ---- headline letters flip over like a departure board ---- */
all('h1,.pin h2').forEach(h => { const text = h.textContent; h.setAttribute('aria-label', text); h.textContent = ''; let n = 0;
  text.split(' ').forEach((w, i) => { if (i) h.append(' '); const s = el('span'); s.className = 'word'; s.setAttribute('aria-hidden', 'true'); [...w].forEach(c => { const q = el('span', c); q.className = 'ch'; q.style.setProperty('--i', n++); s.append(q); }); h.append(s); }); });

/* ---- the line along the bottom ---- */
const links = sections.map(s => { const a = el('a', s.dataset.label); a.href = '#' + s.id; a.setAttribute('aria-label', s.dataset.label); $('track').append(a); return a; });
const train = document.querySelector('#here svg');

/* ---- scroll position to track position: [on arrival, on departure] in blocks ---- */
const AT = {start: [4, 9], servers: [71, 77], plugins: [155, 159], networks: [228, 241], fixes: [297, 301], process: [347, 419], quote: [440, 445], work: [455, 460], contact: [474, 474]};
let marks = [];
const measure = () => { const vh = innerHeight; marks = sections.map(s => { const top = s.getBoundingClientRect().top + scrollY; return [top, Math.max(top, top + s.offsetHeight - vh)]; }); update(); };
const layout = id => {
  const open = !active?.classList.contains('on') && id !== 'start';
  if (innerWidth <= 860) return open ? {x: .5, y: .46} : {x: .5, y: {start: .24, process: .2, contact: .17}[id] || .27};
  return open ? {x: .5, y: .5} : {start: {x: .72, y: .52}, work: {x: .3, y: .52}, servers: {x: .68, y: .52}, plugins: {x: .3, y: .52}, networks: {x: .5, y: .34}, fixes: {x: .7, y: .5}, process: {x: .5, y: .32}, quote: {x: .6, y: .45}, contact: {x: .5, y: .27}}[id];
};
const steps = all('#steps li');
function update() {
  const y = scrollY, vh = innerHeight; let d = 4, line = 0, now = 0;
  for (let i = 0; i < sections.length; i++) { const [a, b] = marks[i], r = AT[sections[i].id];
    if (y >= a - 2) { const p = b > a ? clamp((y - a) / (b - a)) : 1; d = r[0] + (r[1] - r[0]) * p; line = i; now = i; if (sections[i].id === 'process') steps.forEach((l, k) => l.classList.toggle('on', k === Math.min(3, Math.floor(p * 4))));
      if (y > b && marks[i + 1]) { const q = clamp((y - b) / (marks[i + 1][0] - b)), n = AT[sections[i + 1].id]; d = r[1] + (n[0] - r[1]) * q; line = i + q; if (q > .5) now = i + 1; } } }
  // a board shows only while its stop is pinned
  sections.forEach((s, i) => s.classList.toggle('on', s.id === 'quote' ? y > marks[i][0] - vh * .75 && y < marks[i][1] + vh * .6 : y > marks[i][0] - vh * .16 && y < marks[i][1] + vh * .12));
  if (sections[now] !== active) { active = sections[now]; document.body.classList.toggle('writing', active.id === 'quote'); links.forEach((a, k) => k === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  $('track').style.setProperty('--go', (line / (sections.length - 1)).toFixed(4)); train.style.transform = `translateX(${line / (sections.length - 1) * train.parentNode.offsetWidth}px)`;
  if (world) { if (calm) d = AT[active.id][active.id === 'process' ? 1 : 0]; world.st.to = d; world.st.end = active.id === 'contact'; world.st.lay = layout(active.id); world.touch(); }
  return d;
}
let queued = false; const soon = f => () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; f(); }); } };
{ let seen = -1; const watch = () => { if (scrollY !== seen) { seen = scrollY; update(); } requestAnimationFrame(watch); }; requestAnimationFrame(watch); }
new ResizeObserver(soon(measure)).observe(document.body); addEventListener('resize', soon(measure));
measure();

/* ---- boards lean a little towards the pointer ---- */
if (!calm && matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', e => { const b = active?.querySelector('.pin .board'); if (!b) return; const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; b.style.setProperty('--tilt', `${(-y).toFixed(3)} ${x.toFixed(3)} 0 ${(Math.hypot(x, y) * (b.classList.contains('wide') ? 2.5 : 7)).toFixed(2)}deg`); }, {passive: true});

/* ---- repair: pressed here, or done on the way if the visitor scrolls on ---- */
const showRepair = on => { const b = $('repair'); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Break it again' : 'Repair the bridge'; };
$('repair').addEventListener('click', () => { const on = $('repair').getAttribute('aria-pressed') !== 'true'; showRepair(on); world?.repair(on); say(on ? 'The bridge is whole and the signal is green.' : 'The bridge is broken again.'); });

import('./world.js').then(m => m.start($('world'), {calm, lay: layout(active.id), d: update(), onGap: () => showRepair(true)})).then(w => { world = window.world = w; w.sync = update; $('world').classList.add('on'); w.repair($('repair').getAttribute('aria-pressed') === 'true'); w.st.crateTo = +($('crate').getAttribute('aria-pressed') === 'true'); w.mode(document.querySelector('[data-mode][aria-pressed=true]').dataset.mode); update(); })
  .catch(e => console.warn('3D scene is not available:', e));

/* ---- server types ---- */
const MODES = {
  smp: 'Ranks, homes, land claims and shops, so players can settle in and build together.',
  heart: 'Hearts won and lost in fights, with the items, recipes and rules you choose.',
  pick: 'Economy, crates and custom items on top of the survival your players already know.',
  crown: 'Describe the game you have in mind. We work out the rules, menus and items together, then I build it.'
};
all('[data-mode]').forEach(b => b.addEventListener('click', () => {
  all('[data-mode]').forEach(o => o.setAttribute('aria-pressed', o === b)); $('modetext').textContent = MODES[b.dataset.mode]; world?.mode(b.dataset.mode);
}));

/* ---- crate ---- */
$('crate').addEventListener('click', () => { const b = $('crate'), open = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', open); b.textContent = open ? 'Close the crate' : 'Open the crate'; if (world) { world.st.crateTo = +open; world.touch(); } say(open ? 'The crate opens and five rewards float out.' : 'The crate is closed.'); });

/* ---- quote ---- */
const LINE = {'Custom game mode': 'I want a Minecraft server with a custom game mode.', 'Custom plugin': 'I need a custom plugin for my Minecraft server.', 'Fix my existing server': 'I need help with my existing Minecraft server.'};
const PLAYERS = ['Not sure yet', 'Up to 20', '20 to 50', '50 to 100', 'More than 100'];
const option = (type, name, value, on) => { const l = el('label'), i = el('input'); i.type = type; i.name = name; i.value = value; i.defaultChecked = on; l.append(i, el('span', value)); return l; };
$('types').append(...['SMP', 'Lifesteal', 'Survival', 'Network', 'Custom game mode', 'Custom plugin', 'Fix my existing server'].map((t, i) => option('radio', 'type', t, !i)));
$('feats').append(...['Java + Bedrock crossplay', 'Ranks and permissions', 'Economy and shops', 'Crates', 'Land claims', 'Custom menus', 'Lag fix'].map(t => option('checkbox', 'feat', t, false)));
$('players').append(...PLAYERS.map((t, i) => option('radio', 'players', t, !i)));
const write = () => {
  const f = new FormData($('brief')), t = f.get('type'), w = f.getAll('feat'), p = f.get('players'), n = $('note').value.trim();
  const text = ['Hi Lucifer! ' + (LINE[t] || `I want ${t === 'SMP' ? 'an' : 'a'} ${t} Minecraft server.`), w.length && 'Features: ' + w.join(', '), p !== PLAYERS[0] && 'Players online at once: ' + p, n && 'Details: ' + n, 'Can you send me a quote?'].filter(Boolean).join('\n\n');
  $('tkind').textContent = t; $('msg').textContent = text;
  $('mailmsg').href = 'mailto:lucifer4760@gmail.com?subject=' + encodeURIComponent('Minecraft server quote: ' + t) + '&body=' + encodeURIComponent(text.replace(/\n/g, '\r\n'));
};
$('brief').addEventListener('input', write); $('brief').addEventListener('submit', e => e.preventDefault()); write();

/* ---- copy ---- */
const copy = async text => { // fall back to a hidden selection where the clipboard API is blocked
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const back = document.activeElement, t = el('textarea'); t.className = 'sr'; t.value = text; document.body.append(t); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); back?.focus({preventScroll: true}); return ok;
};
all('[data-copy],#copymsg').forEach(b => { const was = b.textContent; let timer; b.addEventListener('click', async () => {
  const ok = await copy(b.dataset.copy || $('msg').textContent); b.textContent = ok ? 'Copied' : 'Copy by hand'; say(b.textContent); const s = document.querySelector('.stamp'); if (ok && b.id === 'copymsg') s.classList.add('hit');
  clearTimeout(timer); timer = setTimeout(() => { b.textContent = was; s.classList.remove('hit'); }, 2000);
}); });

/* ---- videos (any link with data-film): nothing is downloaded until it is opened, and the 3D world rests while it plays ---- */
{
  const reel = $('reel'), film = $('film'), note = $('filmnote'), root = document.documentElement;
  const shut = () => history.state?.reel ? history.back() : reel.close(); // so the phone's back button closes the video too
  all('a[data-film]').forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || !reel.showModal) return;
    e.preventDefault(); if (reel.open) return;
    if (film.src !== a.href || film.error) { film.poster = a.dataset.film; film.src = a.href; }
    note.textContent = a.dataset.note; history.pushState({reel: true}, ''); root.classList.add('watching'); reel.showModal();
    film.currentTime = 0; film.play().catch(() => {}); // the player's own button is there if the browser refuses
  }));
  film.addEventListener('error', () => { note.textContent = 'The video did not load. Close it and try again.'; });
  reel.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  reel.addEventListener('close', () => { film.pause(); root.classList.remove('watching'); if (history.state?.reel) history.back(); });
  addEventListener('popstate', () => { if (reel.open) reel.close(); });
  $('filmshut').addEventListener('click', shut);
  if (history.state?.reel) history.replaceState(null, '');
}
