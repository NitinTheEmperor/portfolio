// All movement lives here. If this file fails to load, the page still reads top to bottom.
{
const { animate, createTimeline, stagger } = window.anime;

const $ = (id) => document.getElementById(id);
const css = getComputedStyle(document.documentElement);
const PAPER = css.getPropertyValue('--paper').trim();
const root = document.documentElement; let still = root.classList.contains('still');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (p, a, b) => clamp((p - a) / (b - a));
const noise = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const loaded = (img) => (img.complete && img.naturalWidth ? Promise.resolve(img) : new Promise((ok, no) => { img.onload = () => ok(img); img.onerror = no; }));

function fit(canvas) { // match the canvas to its box; true when it changed
  const d = Math.min(devicePixelRatio, 2), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
  if (canvas.width === w && canvas.height === h) return false;
  canvas.width = w; canvas.height = h; return true;
}
// Runs draw(progress, entering) with a little inertia while a pinned section is on screen
function pinned(section, draw) {
  let on = false, p = null, e = 0;
  const frame = () => {
    if (!on) return;
    const r = section.getBoundingClientRect(), to = clamp(-r.top / (r.height - innerHeight)), enter = clamp(1 - r.top / innerHeight);
    p = p === null ? to : Math.abs(to - p) < .0004 ? to : p + (to - p) * .16; e = enter;
    draw(p, e); requestAnimationFrame(frame);
  };
  new IntersectionObserver(([x]) => { const was = on; on = x.isIntersecting; if (!on) p = null; if (on && !was) requestAnimationFrame(frame); }).observe(section);
}

/* ---------- Opening: everything bursts out of one small photo ---------- */
async function opening() {
  const box = $('collage'), hero = $('hero'), crop = $('crop'), lead = $('lead');
  const scraps = [...box.querySelectorAll('.scrap')].map((el) => ({ el, depth: +el.dataset.depth, out: 0, size: 0, px: 0, py: 0, hop: 0 }));
  const ready = () => root.classList.remove('wait');
  if (still) { ready(); return; }
  const hero0 = scraps.find((s) => s.el.classList.contains('pad'));
  const place = () => {
    const w = hero.clientWidth, h = Math.min(hero.clientHeight, innerHeight);
    scraps.forEach((s) => { s.cx = s.el.offsetLeft + s.el.offsetWidth / 2 + box.offsetLeft; s.cy = s.el.offsetTop + s.el.offsetHeight / 2; s.dx = w / 2 - s.cx; s.dy = h / 2 - s.cy; });
  };
  let mx = 0, my = 0, sx = 0, sy = 0, live = true, done = false;
  let seen = '';
  const render = () => {
    if (!live) return;
    const key = done && `${scrollY}|${Math.round(sx * 400)}|${Math.round(mx * 400)}|${Math.round(sy * 400)}|${Math.round(my * 400)}|${innerWidth}|${scraps.map((s) => s.px + s.py + s.hop)}`;
    if (done && key === seen) { requestAnimationFrame(render); return; } seen = key;
    sx += (mx - sx) * .07; sy += (my - sy) * .07;
    const y = scrollY, h = innerHeight, away = clamp(y / h);
    for (const s of scraps) {
      const back = 1 - s.out, k = s.depth;
      const x = s.dx * back - s.dx * away * .55 * k + sx * k * 13 + s.px, v = s.dy * back - y * .16 * k + sy * k * 9 + s.py - Math.sin(s.hop * Math.PI) * 46;
      s.el.style.transform = `translate3d(${x.toFixed(1)}px,${v.toFixed(1)}px,0) scale(${s.size.toFixed(3)}) rotate(${(away * (k - 1) * 9 + s.hop * 360).toFixed(2)}deg)`;
    }
    if (!done) { // crop marks hug the first photo until it lands
      const r = hero0.el.getBoundingClientRect(), b = box.getBoundingClientRect(), g = 14;
      Object.assign(crop.style, { left: `${r.left - b.left - g}px`, top: `${r.top - b.top - g}px`, width: `${r.width + g * 2}px`, height: `${r.height + g * 2}px` });
    }
    requestAnimationFrame(render);
  };
  await Promise.race([Promise.allSettled([...box.querySelectorAll('img')].map(loaded)), new Promise((ok) => setTimeout(ok, 1800))]);
  place(); addEventListener('resize', place);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = .5 - e.clientX / innerWidth; my = .5 - e.clientY / innerHeight; } }, { passive: true });
  new IntersectionObserver(([e]) => { const was = live; live = e.isIntersecting; hero.classList.toggle('rest', !live); if (live && !was) requestAnimationFrame(render); }).observe(hero);
  requestAnimationFrame(render);
  // Stickers: drag them with a mouse, tap them on a phone
  let top = 1;
  scraps.filter((s) => !s.el.classList.contains('swatch')).forEach((s) => {
    s.el.addEventListener('dragstart', (e) => e.preventDefault());
    s.el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button) return;
      e.preventDefault(); s.el.setPointerCapture(e.pointerId); s.el.style.zIndex = ++top;
      const x = e.clientX - s.px, y = e.clientY - s.py, move = (m) => { s.px = m.clientX - x; s.py = m.clientY - y; };
      s.el.addEventListener('pointermove', move);
      const stop = () => s.el.removeEventListener('pointermove', move);
      s.el.addEventListener('pointerup', stop, { once: true }); s.el.addEventListener('pointercancel', stop, { once: true });
    });
    s.el.addEventListener('click', (e) => { if (e.pointerType !== 'mouse') animate(s, { hop: [0, 1], duration: 750, ease: 'inOutQuad', onComplete: () => { s.hop = 0; } }); });
  });

  // Name and intro are already on screen; only the pictures wait
  const cut = lead.textContent.lastIndexOf(' ') + 1, tail = Object.assign(document.createElement('span'), { textContent: lead.textContent.slice(cut) });
  if (!lead.querySelector('.caret')) { tail.append(Object.assign(document.createElement('i'), { className: 'caret' })); lead.replaceChildren(lead.textContent.slice(0, cut), tail); }
  const rest = scraps.filter((s) => s !== hero0);
  ready();
  if (scrollY > 80) { scraps.forEach((s) => { s.out = s.size = 1; }); done = true; return; } // no show when arriving mid-page
  createTimeline({ defaults: { ease: 'outExpo' }, onComplete: () => { done = true; animate(crop, { opacity: 0, duration: 400 }); } })
    .add(crop, { opacity: [0, 1], duration: 200 }, 0)
    .add(hero0, { size: [0, .42], duration: 550 }, 60)
    .add(hero0, { size: 1, out: 1, duration: 1100, ease: 'inOutExpo' }, 560)
    .add(rest, { size: [0, 1], out: [0, 1], duration: 1250, delay: stagger(38) }, 930);
}

/* ---------- Film: drawing, model and rocket line up as the sentence changes ---------- */
function film() {
  if (still) return;
  const section = $('film'), says = [...section.querySelectorAll('.says p')].map((p) => {
    const caret = Object.assign(document.createElement('i'), { className: 'caret' }), label = p.textContent;
    p.setAttribute('aria-label', label);
    p.replaceChildren(...label.split(' ').flatMap((w) => [Object.assign(document.createElement('span'), { textContent: w }), ' '])); p.lastElementChild.append(caret);
    return { p, words: [...p.children] };
  });
  const el = (q) => section.querySelector(q);
  const cast = [ // which scene each one joins in, and where it comes from
    { el: el('.f1'), at: 0, from: { translateY: '70vh', rotate: -9 } },
    { el: el('.f2'), at: 1, from: { translateY: '90vh', rotate: 14 } },
    { el: el('.f3'), at: 1, from: { translateY: '90vh', rotate: -14 }, wait: 220 },
    { el: el('.team'), at: 2, from: { translateX: '70vw', rotate: 12 } },
    { el: el('.f4'), at: 2, from: { translateY: '-110vh', rotate: 8 }, wait: 260 },
  ];
  const zero = { translateX: '0vw', translateY: '0vh', rotate: 0 };
  const move = (c, on, ms) => { c.on = on; animate(c.el, { ...Object.fromEntries(Object.keys(c.from).map((k) => [k, on ? zero[k] : c.from[k]])), duration: ms, delay: on && ms > 1 ? c.wait || 0 : 0, ease: on ? 'outExpo' : 'inQuad' }); };
  cast.forEach((c) => move(c, false, 1));
  let now = -1;
  const show = (i) => {
    if (i === now) return; now = i;
    cast.forEach((c) => { if ((i >= c.at) !== c.on) move(c, i >= c.at, i >= c.at ? 1100 : 380); });
    says.forEach((s, k) => s.p.classList.toggle('on', k === i));
    if (i >= 0) animate(says[i].words, { opacity: [0, 1], translateY: ['.35em', '0em'], duration: 420, delay: stagger(110, { start: 120 }), ease: 'outQuad' });
  };
  pinned(section, (p, e) => show(e < .5 ? -1 : Math.min(2, Math.floor(p * 3))));
}

/* ---------- Wall of words, then the launch photo breaks through in blocks ---------- */
function wall() {
  const section = $('wall'), canvas = $('burst'), g = canvas.getContext('2d'), word = $('word'), img = section.querySelector('img');
  if (still) return;
  const vocab = 'airframe fins nozzle injector igniter payload rocket drone lidar schematic stability thrust apogee moon crater lander robot chassis motor tank launch flight sensor gimbal'.split(' ');
  const rows = Array.from({ length: Math.ceil(innerHeight / (Math.max(innerWidth * .051, 44) * 1.17)) + 1 }, (_, r) => { const el = document.createElement('div'), n = vocab.length; el.textContent = Array.from({ length: innerWidth < 700 ? 13 : 16 }, (_, i) => vocab[(i * 7 + r * 5) % n]).join(' '); $('rows').append(el); return el; });
  const say = ['3', '2', '1', 'launched.'], tags = [...section.querySelectorAll('.tags span')], cap = section.querySelector('figcaption'); let now = 0, last = -1;
  pinned(section, (p, enter) => {
    rows.forEach((el, i) => { el.style.transform = `translate3d(${(i % 2 ? -34 : -8) + (i % 2 ? 1 : -1) * (p * 22 + enter * 5)}vw,0,0)`; });
    const k = Math.min(3, Math.floor(p / .15));
    if (k !== now) { now = k; word.textContent = say[k]; animate(word, { opacity: [0, 1], scale: [1.5, 1], duration: 420, ease: 'outExpo' }); }
    const t = part(p, .58, .88); cap.style.opacity = part(t, .8, 1);
    tags.forEach((el, i) => { const up = p > .87 + i * .04; if (up !== el.up) { animate(el, { scale: up ? [0, 1] : 0, duration: el.up === undefined ? 1 : 520, ease: up ? 'outBack' : 'outQuad' }); el.up = up; } });
    if (!fit(canvas) && t === last) return; last = t;
    const W = canvas.width, H = canvas.height; g.clearRect(0, 0, W, H);
    if (!t || !img.naturalWidth) return;
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight), ox = (W - img.naturalWidth * s) / 2, oy = (H - img.naturalHeight * s) * .3;
    const c = Math.ceil(Math.max(W, H) / 34), cols = Math.ceil(W / c), nr = Math.ceil(H / c);
    if (t < 1) { g.beginPath(); for (let y = 0; y < nr; y++) for (let x = 0; x < cols; x++) { // spreads out from the word
      const d = Math.hypot((x + .5) / cols - .5, ((y + .5) / nr - .5) * H / W) * 1.25; if (d * .72 + noise(y * 97 + x) * .28 < t * 1.06) g.rect(x * c, y * c, c + .6, c + .6); } g.save(); g.clip(); }
    g.drawImage(img, ox, oy, img.naturalWidth * s, img.naturalHeight * s); if (t < 1) g.restore();
  });
}

/* ---------- Folders: open, then go to the project ---------- */
function folders() {
  document.querySelectorAll('.folder').forEach((a) => a.addEventListener('click', (e) => {
    if (still || e.metaKey || e.ctrlKey || e.shiftKey) return; // plain link behaviour
    e.preventDefault(); a.classList.add('open');
    setTimeout(() => document.querySelector(a.hash).scrollIntoView(), 380);
    setTimeout(() => a.classList.remove('open'), 1600);
  }));
}

/* ---------- Project pictures clear in blocks the first time you reach them ---------- */
function reveal() {
  if (still) return;
  const io = new IntersectionObserver((es) => es.forEach(async (e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const f = e.target, c = f.querySelector('canvas'); try { const i = f.querySelector('img'); if (i) await loaded(i); } catch { /* show whatever is there */ }
    const g = c.getContext('2d'), w = c.width, h = c.height, b = Math.max(10, Math.round(w / 22)), s = { t: 0 };
    animate(s, { t: 1, duration: 1000, ease: 'inOutQuad', onUpdate: () => { g.clearRect(0, 0, w, h); g.fillStyle = PAPER; for (let y = 0; y * b < h; y++) for (let x = 0; x * b < w; x++) if ((y * b / h) * .65 + noise(y * 71 + x) * .35 > s.t * 1.02) g.fillRect(x * b, y * b, b + .5, b + .5); }, onComplete: () => c.remove() });
  }), { threshold: .12 });
  document.querySelectorAll('.visuals figure').forEach((f) => { const r = f.getBoundingClientRect(); if (r.bottom < 0) return; const c = document.createElement('canvas'); c.width = f.clientWidth; c.height = f.clientHeight; const g = c.getContext('2d'); g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height); f.append(c); io.observe(f); });
}

/* ---------- Text: headings rise, sentences ink in, lists follow ---------- */
function text() {
  if (still) return;
  const about = document.querySelector('.about p'), words = about.textContent.split(' ').map((w) => Object.assign(document.createElement('span'), { textContent: w }));
  about.replaceChildren(...words.flatMap((w) => [w, ' ']));
  const ink = () => { const r = about.getBoundingClientRect(), t = clamp((innerHeight * .92 - r.top) / (innerHeight * .5)); words.forEach((w, i) => { w.style.opacity = .16 + .84 * clamp(t * (words.length + 6) - i, 0, 1); }); };
  addEventListener('scroll', ink, { passive: true }); addEventListener('resize', ink); ink();
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; io.unobserve(e.target); animate(e.target.kids, { opacity: [0, 1], translateY: [34, 0], duration: 800, delay: stagger(75), ease: 'outExpo' }); }), { threshold: .15 });
  document.querySelectorAll('.tools, .project .text, .log, .contact-grid > div').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.kids = [...el.children].flatMap((k) => (k.matches('.block') ? [...k.querySelectorAll('h3, li, p')] : k)); el.kids.forEach((k) => { k.style.opacity = 0; }); io.observe(el);
  });
}

const start = () => [opening, film, wall, reveal, text].forEach((run) => Promise.resolve().then(run).catch((err) => { console.warn('Animation skipped:', err); root.classList.remove('wait'); }));
folders();
start();
// Devices set to reduce motion get a calm page and a button to play it anyway
$('play').addEventListener('click', () => { still = false; root.classList.remove('still'); scrollTo(0, 0); start(); });
}
