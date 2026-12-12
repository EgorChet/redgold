import { points } from '../data/site.js';
import { u } from '../lib/url.js';

const q = new URLSearchParams(location.search);
const NORV = q.has('norv');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---- loader: a quiet fade; full length only on the first visit of the session
(function () {
  const t0 = Date.now();
  const done = () => document.body.classList.add('loaded');
  if (q.has('noloader')) { done(); return; }
  let seen = false;
  try { seen = sessionStorage.getItem('splash-seen') === '1'; sessionStorage.setItem('splash-seen', '1'); } catch (e) {}
  const go = () => setTimeout(done, Math.max(0, (seen ? 0 : 1300) - (Date.now() - t0)));
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
  setTimeout(done, 7000);
})();

// ---- header
const nav = $('#nav');
function onScroll() { nav.classList.toggle('s', scrollY > 80); }
addEventListener('scroll', onScroll, { passive: true });
onScroll();
const burger = $('#burger');
burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; document.documentElement.style.overflow = o ? 'hidden' : ''; });
$$('#links a').forEach((a) => a.addEventListener('click', () => { nav.classList.remove('open'); document.body.style.overflow = ''; document.documentElement.style.overflow = ''; }));

// ---- reveal: replays every time a block enters the viewport
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.intersectionRatio >= 0.14) e.target.classList.add('in');
  else if (e.intersectionRatio === 0) e.target.classList.remove('in');
}), { threshold: [0, 0.14] });
$$('.rv').forEach((el, i) => { el.style.transitionDelay = (i % 3) * 0.12 + 's'; io.observe(el); });
if (NORV) $$('.rv').forEach((e) => { e.style.transition = 'none'; e.classList.add('in'); });

// ---- counters: count up on every entry, reset on exit
$$('.num b').forEach((el) => {
  const to = +el.dataset.to, from = +(el.dataset.from || 0), suf = el.dataset.suf || '';
  let raf = 0, tok = 0;
  el.textContent = from;
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.intersectionRatio >= 0.6) {
      const my = ++tok, t0 = performance.now(), dur = 2300;
      cancelAnimationFrame(raf);
      (function f(now) {
        if (my !== tok) return;
        const p = Math.min(1, (now - t0) / dur), k = 1 - Math.pow(1 - p, 4);
        el.textContent = Math.round(from + (to - from) * k) + (p >= 1 ? suf : '');
        if (p < 1) raf = requestAnimationFrame(f);
      })(t0);
    } else if (e.intersectionRatio === 0) { tok++; cancelAnimationFrame(raf); el.textContent = from; }
  }), { threshold: [0, 0.6] }).observe(el);
});

// ---- map: points fly in from Kamchatka every time the map comes into view
(function () {
  const map = $('#map');
  if (!map) return;
  const NS = 'http://www.w3.org/2000/svg', W = 1600, H = 866;
  let run = 0;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'routes'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none');
  map.appendChild(svg);
  const els = points.map((p, i) => {
    const d = document.createElement('div');
    d.className = 'pt' + (i === 0 ? ' hub' : ''); d.style.left = p[1] + '%'; d.style.top = p[2] + '%';
    d.style.setProperty('--d', (i * 0.13) + 's'); d.innerHTML = `<b>${p[0]}</b>`;
    d.addEventListener('click', () => { const on = !d.classList.contains('act'); els.forEach((x) => x.classList.remove('act')); d.classList.toggle('act', on); });
    map.appendChild(d); return d;
  });
  const ease = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  function reset() { run++; els.forEach((e) => e.classList.remove('on')); while (svg.firstChild) svg.removeChild(svg.firstChild); $$('.fly', map).forEach((d) => d.remove()); }
  function fly(i, delay, id) {
    const o = points[0], t = points[i];
    const ox = o[1] * W / 100, oy = o[2] * H / 100, tx = t[1] * W / 100, ty = t[2] * H / 100;
    const dist = Math.hypot(tx - ox, ty - oy);
    const cx = (ox + tx) / 2, cy = (oy + ty) / 2 - Math.max(50, dist * 0.28);
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', `M${ox},${oy} Q${cx},${cy} ${tx},${ty}`); svg.appendChild(path);
    const len = path.getTotalLength(); path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
    const dot = document.createElement('div'); dot.className = 'fly'; dot.style.display = 'none'; map.appendChild(dot);
    const dur = 1300 + dist * 0.9, t0 = performance.now() + delay;
    (function frame(now) {
      if (id !== run) { dot.remove(); return; }
      let p = (now - t0) / dur;
      if (p < 0) { requestAnimationFrame(frame); return; }
      if (p > 1) p = 1;
      const e = ease(p), pt = path.getPointAtLength(len * e);
      path.style.strokeDashoffset = len * (1 - e);
      dot.style.display = 'block'; dot.style.left = (pt.x / W * 100) + '%'; dot.style.top = (pt.y / H * 100) + '%';
      if (p < 1) requestAnimationFrame(frame);
      else { dot.remove(); els[i].classList.add('on'); path.classList.add('done'); }
    })(performance.now());
  }
  function go() {
    reset(); const id = run;
    setTimeout(() => { if (id === run) els[0].classList.add('on'); }, 500);
    for (let i = 1; i < points.length; i++) fly(i, 900 + i * 190, id);
  }
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.intersectionRatio >= 0.35) go(); else if (e.intersectionRatio === 0) reset();
  }), { threshold: [0, 0.35] }).observe(map);
})();

// ---- partners: real colours on hover and in a slow wave on every entry
(function () {
  const L = $('#logos');
  if (!L) return;
  let wave = [];
  const stop = () => { wave.forEach(clearTimeout); wave = []; [...L.children].forEach((d) => d.classList.remove('lit')); };
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.intersectionRatio >= 0.4) {
      stop();
      [...L.children].forEach((d, i) => {
        wave.push(setTimeout(() => d.classList.add('lit'), i * 160));
        wave.push(setTimeout(() => d.classList.remove('lit'), i * 160 + 1500));
      });
    } else if (e.intersectionRatio === 0) stop();
  }), { threshold: [0, 0.4] }).observe(L);
})();

// ---- form
$('#f').addEventListener('submit', (e) => { e.preventDefault(); e.target.style.display = 'none'; $('#ok').style.display = 'block'; });



// ---- hero video: starts after load, never on reduced motion / data saver / slow links
(function () {
  const v = document.getElementById('hvid');
  if (!v) return;
  const c = navigator.connection || {};
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || c.saveData || /(^|-)2g$/.test(c.effectiveType || '')) return;
  const start = () => {
    v.src = innerWidth < 760 ? v.dataset.srcM : v.dataset.src;
    v.addEventListener('playing', () => v.classList.add('on'), { once: true });
    v.play().catch(() => {});
  };
  if (document.readyState === 'complete') setTimeout(start, 600); else addEventListener('load', () => setTimeout(start, 600));
  document.addEventListener('visibilitychange', () => (document.hidden ? v.pause() : v.classList.contains('on') && v.play().catch(() => {})));
})();

// ---- flip cards (steps): tap / Enter toggles, hover flips on desktop
$$('.flip').forEach((b) => b.addEventListener('click', () => { const on = b.classList.toggle('on'); b.setAttribute('aria-pressed', on); }));

// ---- "new version available" banner: compares build id with version.json every 5 min / on tab focus
(function () {
  const BUILD = typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : '';
  if (!BUILD) return;
  const KEY = 'rg-update-dismissed';
  let shown = false, busy = false;
  async function check() {
    if (shown || busy) return;
    busy = true;
    try {
      const r = await fetch(u('version.json'), { cache: 'no-store' });
      if (!r.ok) return;
      const latest = (await r.json()).build || '';
      if (!latest || latest === BUILD || sessionStorage.getItem(KEY) === latest) return;
      shown = true;
      const el = document.createElement('div');
      el.className = 'update-banner';
      el.setAttribute('role', 'status');
      el.innerHTML = '<span>Доступна новая версия сайта</span><div><button type="button" class="btn sm" data-a="r">Обновить</button><button type="button" class="btn ghost sm" data-a="d">Не сейчас</button></div>';
      el.addEventListener('click', (e) => {
        const a = e.target.closest('button')?.dataset.a;
        if (a === 'r') { sessionStorage.removeItem(KEY); location.reload(); }
        if (a === 'd') { sessionStorage.setItem(KEY, latest); el.remove(); shown = false; }
      });
      document.body.appendChild(el);
      requestAnimationFrame(() => el.classList.add('in'));
    } catch (e) { /* offline */ } finally { busy = false; }
  }
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
  setInterval(check, 5 * 60 * 1000);
})();

// ---- product modal: клик по карточке открывает увеличенное фото и состав
(function () {
  const dlg = $('#pm'); if (!dlg) return;
  let list = [], idx = 0;
  const show = (i) => {
    idx = (i + list.length) % list.length; const d = list[idx].dataset;
    const img = $('#pm-img'); img.src = d.src; img.alt = `${d.t}, ${d.w}`;
    $('#pm-b').textContent = d.b; $('#pm-t').textContent = d.t; $('#pm-w').textContent = d.w; $('#pm-p').textContent = d.p;
    $('#pm-facts').hidden = !!d.nf;
    $('#pm-n').textContent = `${idx + 1} / ${list.length}`;
    $('.pm-tx', dlg).scrollTop = 0;
  };
  $$('[data-pm]').forEach((c) => c.addEventListener('click', (e) => {
    e.preventDefault();
    list = $$('[data-pm]', c.closest('.cgrid')); show(list.indexOf(c));
    dlg.showModal(); document.body.style.overflow = 'hidden';
  }));
  const close = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', () => { document.body.style.overflow = ''; });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  $$('[data-pm-close]', dlg).forEach((b) => b.addEventListener('click', close));
  $('[data-pm-prev]', dlg).addEventListener('click', () => show(idx - 1));
  $('[data-pm-next]', dlg).addEventListener('click', () => show(idx + 1));
  // свайп по фото на телефоне
  let sx = 0, sy = 0;
  const im = $('.pm-im', dlg);
  im.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  im.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1)); }, { passive: true });
  dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
})();
