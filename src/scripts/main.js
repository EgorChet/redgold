import { points } from '../data/site.js';
import { u } from '../lib/url.js';
import { phoneError, validEmail, prettyPhone, copyText } from '../lib/lead.js';

const q = new URLSearchParams(location.search);
const NORV = q.has('norv');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lockPage = (on) => { document.body.style.overflow = document.documentElement.style.overflow = on ? 'hidden' : ''; };

// ---- loader: a quiet fade; full length only on the first visit of the session.
// Ждём только обложку первого экрана, а не все картинки страницы.
(function () {
  const done = () => document.body.classList.add('loaded');
  let seen = false;
  try { seen = sessionStorage.getItem('splash-seen') === '1'; sessionStorage.setItem('splash-seen', '1'); } catch (e) {}
  if (q.has('noloader') || CALM) { done(); return; }
  const go = () => setTimeout(done, seen ? 0 : Math.max(0, 1300 - performance.now()));
  const hp = $('.hp');
  if (hp.complete) go(); else { hp.addEventListener('load', go, { once: true }); hp.addEventListener('error', go, { once: true }); }
  setTimeout(done, 3500);
})();

// ---- header
const nav = $('#nav');
function onScroll() { nav.classList.toggle('s', scrollY > 80); }
addEventListener('scroll', onScroll, { passive: true });
onScroll();
const burger = $('#burger');
function setMenu(open) {
  if (nav.classList.contains('open') === open) return;
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  $$('.skip, main, footer').forEach((el) => { el.inert = open; }); // фокус остаётся в шапке и меню
  lockPage(open);
}
// «К содержанию»: фокус ставим на время. С постоянным tabindex клик по тексту и Tab уводили бы в начало страницы
$('.skip').addEventListener('click', () => {
  const m = $('#top'); m.tabIndex = -1; m.focus({ preventScroll: true });
  m.addEventListener('blur', () => m.removeAttribute('tabindex'), { once: true });
});
burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
// любая ссылка шапки (меню, логотип, «Прайс-лист») закрывает меню и отпускает прокрутку
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); burger.focus(); } });
matchMedia('(min-width: 961px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

// ---- текущий раздел в меню
(function () {
  const links = new Map($$('#links > a').map((a) => [a.hash.slice(1), a]));
  const seen = new Set();
  const spy = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id)));
    links.forEach((a, id) => (seen.has(id) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }, { rootMargin: '-45% 0px -54.9% 0px' });
  links.forEach((a, id) => { const el = document.getElementById(id); if (el) spy.observe(el); });
})();

// ---- reveal: replays every time a block enters the viewport
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.intersectionRatio >= 0.14) e.target.classList.add('in');
  else if (e.intersectionRatio === 0) e.target.classList.remove('in');
}), { threshold: [0, 0.14] });
$$('.rv').forEach((el, i) => { el.style.transitionDelay = (i % 3) * 0.12 + 's'; io.observe(el); });
if (NORV) $$('.rv').forEach((e) => { e.style.transition = 'none'; e.classList.add('in'); });

// ---- counters: count up on every entry, reset on exit
if (!CALM) $$('.num b').forEach((el) => {
  const to = +el.dataset.to, from = +(el.dataset.from || 0), suf = el.dataset.suf || '';
  let raf = 0, tok = 0;
  el.textContent = from;
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.intersectionRatio >= 0.6) {
      const my = ++tok, t0 = performance.now(), dur = 2300;
      cancelAnimationFrame(raf);
      (function f(now) {
        if (my !== tok) return;
        const p = Math.min(1, Math.max(0, (now - t0) / dur)), k = 1 - Math.pow(1 - p, 4);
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
    const d = document.createElement('button');
    d.type = 'button'; d.setAttribute('aria-label', p[0]); d.setAttribute('aria-pressed', 'false');
    d.className = 'pt' + (i === 0 ? ' hub' : '') + (p[1] > 70 ? ' end' : ''); d.style.left = p[1] + '%'; d.style.top = p[2] + '%';
    d.style.setProperty('--d', (i * 0.13) + 's'); d.innerHTML = `<b>${p[0]}</b>`;
    map.appendChild(d); return d;
  });
  const cities = $$('[data-city]');
  const pick = (i) => {
    const on = i >= 0 && !els[i].classList.contains('act');
    els.forEach((x, k) => { const a = on && k === i; x.classList.toggle('act', a); x.setAttribute('aria-pressed', a); cities[k]?.setAttribute('aria-pressed', a); });
  };
  cities.forEach((c, i) => c.addEventListener('click', () => { pick(i); map.scrollIntoView({ block: 'nearest', behavior: CALM ? 'auto' : 'smooth' }); }));
  const near = (e, max) => {
    const r = map.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = -1, min = max;
    points.forEach((p, i) => { const k = Math.hypot(p[1] / 100 * r.width - x, p[2] / 100 * r.height - y); if (k < min) { min = k; best = i; } });
    return best;
  };
  // точки Дальнего Востока стоят вплотную: касание выбирает ближайшую к пальцу
  map.addEventListener('click', (e) => {
    if (!e.detail) { pick(els.indexOf(e.target.closest('.pt'))); return; } // клавиатура
    pick(near(e, 28));
  });
  // мышь: подпись у ближайшей точки, иначе соседняя перехватывает наведение (Анива, Владивосток, Санкт-Петербург)
  const hover = (i) => { els.forEach((x, k) => x.classList.toggle('hov', k === i)); map.classList.toggle('map-hov', i >= 0); map.style.cursor = i < 0 ? '' : 'pointer'; };
  map.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') hover(near(e, 20)); });
  map.addEventListener('pointerleave', () => hover(-1));
  map.addEventListener('keydown', (e) => { if (e.key === 'Escape') pick(-1); });
  if (CALM) { els.forEach((e) => e.classList.add('on')); return; }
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

// ---- rails: стрелки у лент этапов и каталога (телефон), работают вместе со свайпом
$$('.rail-h').forEach((h) => {
  const rail = h.nextElementSibling, btns = $$('[data-rail]', h);
  const sync = () => { btns[0].disabled = rail.scrollLeft < 8; btns[1].disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8; };
  btns.forEach((b) => b.addEventListener('click', () => rail.scrollBy({ left: +b.dataset.rail * rail.clientWidth * 0.85, behavior: CALM ? 'auto' : 'smooth' })));
  rail.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(sync).observe(rail);
});

// ---- товары, которые посетитель добавил в запрос (живут только в памяти вкладки)
const picked = [];
let lastCard = null; // карточка, с которой ушли в форму
function drawPicked() {
  const box = $('#fi');
  box.hidden = !picked.length;
  $('#fi-n').textContent = picked.length;
  $('#fi-l').replaceChildren(...picked.map((t, i) => {
    const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button');
    s.textContent = t; b.type = 'button'; b.textContent = '×'; b.setAttribute('aria-label', `Убрать из запроса: ${t}`);
    b.addEventListener('click', () => { picked.splice(i, 1); drawPicked(); (picked.length ? box : $('#f-name')).focus({ preventScroll: true }); });
    li.append(s, b); return li;
  }));
}

// «Добавить ещё товар»: назад к той же карточке каталога
$('#fi-more').addEventListener('click', () => {
  const c = lastCard || $('[data-pm]');
  c.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
  c.focus({ preventScroll: true });
});

// ---- form: с сервером (PUBLIC_FORM_ENDPOINT) отправляет сама, без него готовит письмо
const MAIL = 'info@redgold.ru';
const ENDPOINT = import.meta.env.PUBLIC_FORM_ENDPOINT || '';
const showForm = (id) => { ['f', 'step', 'ok'].forEach((x) => { document.getElementById(x).hidden = x !== id; }); };
(function () {
  const f = $('#f'), go = $('#f-go'), el = f.elements;
  let tried = false, body = '';
  f.noValidate = true;
  const rules = {
    name: (v) => (v ? '' : 'Укажите имя'),
    tel: (v) => (v ? phoneError(v) : 'Укажите телефон'),
    email: (v) => (!v || validEmail(v) ? '' : 'Проверьте адрес почты'),
    agree: () => (el.agree.checked ? '' : 'Нужно согласие на обработку данных'),
  };
  const check = () => Object.entries(rules).filter(([n, rule]) => {
    const msg = rule(el[n].value.trim());
    $(`#e-${n}`).textContent = msg;
    if (msg) el[n].setAttribute('aria-invalid', 'true'); else el[n].removeAttribute('aria-invalid');
    return msg;
  }).map(([n]) => el[n]);
  f.addEventListener('input', () => { if (tried) check(); });
  el.tel.addEventListener('blur', () => { el.tel.value = prettyPhone(el.tel.value); });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (el.rg_extra.value || go.disabled) return;
    tried = true; $('#e-send').textContent = '';
    const bad = check();
    if (bad.length) {
      // прокрутка отдельно: у поля, которое уже в фокусе, focus() страницу не двигает
      bad[0].focus({ preventScroll: true });
      bad[0].closest('.fl').scrollIntoView({ block: 'center', behavior: CALM ? 'auto' : 'smooth' });
      return;
    }
    const v = (n) => el[n].value.trim();
    const data = { org: v('org'), name: v('name'), phone: prettyPhone(v('tel')), email: v('email'), city: v('city'), volume: v('volume'), message: v('message'), items: [...picked] };
    if (ENDPOINT) {
      const label = go.textContent;
      go.disabled = true; go.textContent = 'Отправляем…';
      try {
        const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, page: location.href }) });
        if (!r.ok) throw new Error(String(r.status));
        f.reset(); picked.length = 0; drawPicked(); tried = false;
        showForm('ok'); $('#ok').focus();
      } catch (err) {
        $('#e-send').textContent = 'Не получилось отправить. Попробуйте ещё раз или позвоните: +7 (495) 128-24-24.';
      } finally { go.disabled = false; go.textContent = label; }
      return;
    }
    const row = (k, x) => (x ? `${k}: ${x}` : null);
    body = [
      'Запрос прайс-листа с сайта', '',
      row('Форма организации', data.org), row('Имя', data.name), row('Телефон', data.phone), row('Email', data.email),
      row('Город или регион', data.city), row('Планируемый объём закупки', data.volume), row('Дополнительная информация', data.message),
      data.items.length && `\nТовары:\n${data.items.map((t, i) => `${i + 1}. ${t}`).join('\n')}`,
    ].filter((x) => x === '' || x).join('\n');
    const href = `mailto:${MAIL}?subject=${encodeURIComponent('Запрос прайс-листа')}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;
    $('#step-open').href = href; $('#step-txt').textContent = body; $('#step-st').textContent = '';
    showForm('step'); $('#step').focus({ preventScroll: true });
    $('#request').scrollIntoView({ block: 'start', behavior: CALM ? 'auto' : 'smooth' });
    location.href = href;
  });
  $('#step-copy').addEventListener('click', async () => {
    if (await copyText(body)) { $('#step-st').textContent = 'Текст скопирован.'; return; }
    getSelection().selectAllChildren($('#step-txt'));
    $('#step-st').textContent = 'Не удалось скопировать автоматически: текст ниже выделен, скопируйте его вручную.';
  });
  $('#step-back').addEventListener('click', () => { showForm('f'); el.name.focus(); });
})();

// ---- hero video: starts after load, never on reduced motion / data saver / slow links
(function () {
  const v = document.getElementById('hvid');
  if (!v) return;
  const c = navigator.connection || {};
  if (CALM || c.saveData || /(^|-)2g$/.test(c.effectiveType || '')) return;
  const start = () => {
    // AV1 заметно легче H.264 при том же виде; где браузер его не умеет, остаётся mp4
    const base = innerWidth < 760 ? v.dataset.srcM : v.dataset.src;
    const av1 = v.canPlayType('video/webm; codecs="av01.0.05M.10"') === 'probably';
    v.addEventListener('error', () => { if (v.src.endsWith('.webm')) { v.src = base + '.mp4'; v.play().catch(() => {}); } });
    v.src = base + (av1 ? '.webm' : '.mp4');
    v.addEventListener('playing', () => v.classList.add('on'), { once: true });
    v.play().catch(() => {});
  };
  if (document.readyState === 'complete') setTimeout(start, 600); else addEventListener('load', () => setTimeout(start, 600));
  // не крутим ролик, когда вкладка скрыта или первый экран прокручен
  let onScreen = true;
  const sync = () => { if (!v.classList.contains('on')) return; if (document.hidden || !onScreen) v.pause(); else v.play().catch(() => {}); };
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(v);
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
  const label = (d) => `${d.t === d.b || d.t.startsWith(d.b) ? '' : d.b + ': '}${d.t}, ${d.w}, ${d.p}`;
  const show = (i) => {
    idx = (i + list.length) % list.length; const d = list[idx].dataset;
    const img = $('#pm-img'); img.removeAttribute('src'); img.src = d.src; img.alt = `${d.t}, ${d.w}`;
    $('#pm-b').textContent = d.b; $('#pm-t').textContent = d.t; $('#pm-w').textContent = d.w; $('#pm-p').textContent = d.p;
    $('#pm-facts').hidden = !!d.nf;
    $('#pm-n').textContent = `${idx + 1} / ${list.length}`;
    $('.pm-tx', dlg).scrollTop = 0;
    $('#pm-ask').textContent = picked.includes(label(d)) ? 'Товар в запросе' : 'Узнать о товаре';
  };
  $$('[data-pm]').forEach((c) => c.addEventListener('click', (e) => {
    e.preventDefault();
    list = $$('[data-pm]', c.closest('.cgrid')); show(list.indexOf(c));
    dlg.showModal(); lockPage(true);
  }));
  const close = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', () => lockPage(false));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  // «Узнать о товаре»: товар попадает в форму, форма открывается на экране
  $('#pm-ask').addEventListener('click', (e) => {
    e.preventDefault();
    const t = label(list[idx].dataset);
    lastCard = list[idx];
    if (!picked.includes(t)) picked.push(t);
    drawPicked(); showForm('f'); close();
    requestAnimationFrame(() => { $('#request').scrollIntoView({ block: 'start', behavior: 'instant' }); $('#fi').focus({ preventScroll: true }); });
  });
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
