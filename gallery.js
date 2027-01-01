const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const viewer = $('viewer'), big = $('big'), shots = all('.shot');
const nameOf = a => a.closest('section')?.dataset.label || 'WaffleWars';
let at = 0, swap = 0;

/* ---- train stops at the server on screen ---- */
const links = all('#track a'), train = document.querySelector('#here svg'), rail = train.parentNode, sections = all('main>section');
let stop = 0;
const park = () => { train.style.transform = `translateX(${stop / (links.length - 1) * rail.offsetWidth}px)`; links.forEach((a, k) => k === stop ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
const seen = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { stop = sections.indexOf(e.target); park(); } }, {rootMargin: '-45% 0px -54% 0px'});
sections.forEach(s => seen.observe(s)); new ResizeObserver(park).observe(rail);

/* ---- viewer ---- */
const show = i => { // the small picture is on screen at once, the full one replaces it when it is ready
  at = (i + shots.length) % shots.length; const a = shots[at], img = a.querySelector('img'), mine = ++swap;
  big.src = img.currentSrc || img.src; big.alt = img.alt; $('cap').textContent = `${nameOf(a)}: ${img.alt}`;
  const full = new Image(); full.src = a.href; full.decode().then(() => { if (mine === swap) big.src = full.src; }).catch(() => {});
  for (const d of [1, -1]) new Image().src = shots[(at + d + shots.length) % shots.length].href;
};
const morph = (from, to, change) => { // the picture grows out of its tile and shrinks back into it
  if (calm || !document.startViewTransition || document.hidden) return change();
  from.style.viewTransitionName = 'shot';
  const t = document.startViewTransition(() => { from.style.viewTransitionName = ''; change(); to.style.viewTransitionName = 'shot'; });
  t.ready.catch(() => {}); t.finished.catch(() => {}).then(() => { from.style.viewTransitionName = to.style.viewTransitionName = ''; });
};
const open = (i, still) => { const go = () => { show(i); viewer.showModal(); }; history.pushState({viewer: true}, ''); still ? go() : morph(shots[i].querySelector('img'), big, go); };
const hide = () => { if (!viewer.open) return; const a = shots[at]; const go = () => { viewer.close(); swap++; a.scrollIntoView({block: 'nearest', behavior: 'instant'}); a.focus({preventScroll: true}); }; morph(big, a.querySelector('img'), go); };
const shut = () => history.state?.viewer ? history.back() : hide(); // so the phone's back button closes the picture too
addEventListener('popstate', hide);
shots.forEach((a, i) => a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); open(i, e.detail === 0); }));
viewer.addEventListener('cancel', e => { e.preventDefault(); shut(); });
$('shut').addEventListener('click', shut); $('prev').addEventListener('click', () => show(at - 1)); $('next').addEventListener('click', () => show(at + 1));
viewer.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(at + 1); else if (e.key === 'ArrowLeft') show(at - 1); });
{ let x = null, y = 0; const stage = document.querySelector('.stage');
  stage.addEventListener('pointerdown', e => { x = e.isPrimary && e.pointerType !== 'mouse' ? e.clientX : null; y = e.clientY; });
  stage.addEventListener('pointerup', e => { if (x === null || !e.isPrimary || visualViewport?.scale > 1.05) return; const d = e.clientX - x; x = null; if (Math.abs(d) > 45 && Math.abs(d) > Math.abs(e.clientY - y) * 1.4) show(at + (d < 0 ? 1 : -1)); });
  stage.addEventListener('pointercancel', () => { x = null; }); }
if (history.state?.viewer) history.replaceState(null, '');

/* ---- copy ---- */
all('[data-copy]').forEach(b => { const was = b.textContent; let timer; b.addEventListener('click', async () => {
  let ok = true; try { await navigator.clipboard.writeText(b.dataset.copy); } catch { ok = false; }
  b.textContent = ok ? 'Copied' : 'Copy by hand'; $('status').textContent = b.textContent; clearTimeout(timer); timer = setTimeout(() => { b.textContent = was; }, 2000);
}); });
