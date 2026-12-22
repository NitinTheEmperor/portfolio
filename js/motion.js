// All movement lives here. If this file fails to load, the page still reads top to bottom.
import { animate, createTimeline, stagger } from '../vendor/anime.esm.min.js';

const $ = (id) => document.getElementById(id);
const css = getComputedStyle(document.documentElement);
const [PAPER, INK, FLAME] = ['--paper', '--ink', '--flame'].map((v) => css.getPropertyValue(v).trim());
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (p, a, b) => clamp((p - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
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
  const scraps = [...box.querySelectorAll('.scrap')].map((el) => ({ el, depth: +el.dataset.depth, out: 0, size: 0 }));
  const ready = () => document.documentElement.classList.remove('wait');
  if (still) { ready(); return; }
  const hero0 = scraps.find((s) => s.el.classList.contains('pad'));
  const place = () => {
    const w = hero.clientWidth, h = Math.min(hero.clientHeight, innerHeight);
    scraps.forEach((s) => { s.cx = s.el.offsetLeft + s.el.offsetWidth / 2 + box.offsetLeft; s.cy = s.el.offsetTop + s.el.offsetHeight / 2; s.dx = w / 2 - s.cx; s.dy = h / 2 - s.cy; });
  };
  let mx = 0, my = 0, sx = 0, sy = 0, live = true, done = false;
  const render = () => {
    if (!live) return;
    sx += (mx - sx) * .07; sy += (my - sy) * .07;
    const y = scrollY, h = innerHeight, away = clamp(y / h);
    for (const s of scraps) {
      const back = 1 - s.out, k = s.depth;
      const x = s.dx * back - s.dx * away * .55 * k + sx * k * 13, v = s.dy * back - y * .16 * k + sy * k * 9;
      s.el.style.transform = `translate3d(${x.toFixed(1)}px,${v.toFixed(1)}px,0) scale(${s.size.toFixed(3)}) rotate(${(away * (k - 1) * 9).toFixed(2)}deg)`;
    }
    if (!done) { // crop marks hug the first photo until it lands
      const r = hero0.el.getBoundingClientRect(), b = box.getBoundingClientRect(), g = 14;
      Object.assign(crop.style, { left: `${r.left - b.left - g}px`, top: `${r.top - b.top - g}px`, width: `${r.width + g * 2}px`, height: `${r.height + g * 2}px` });
    }
    requestAnimationFrame(render);
  };
  await Promise.race([Promise.allSettled([...box.querySelectorAll('img')].map(loaded)), new Promise((ok) => setTimeout(ok, 2500))]);
  place(); addEventListener('resize', place);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = .5 - e.clientX / innerWidth; my = .5 - e.clientY / innerHeight; } }, { passive: true });
  new IntersectionObserver(([e]) => { const was = live; live = e.isIntersecting; if (live && !was) requestAnimationFrame(render); }).observe(hero);
  requestAnimationFrame(render);

  // The sentence arrives word by word behind an orange cursor
  const words = lead.textContent.trim().split(/[ \n]+/), caret = document.createElement('i'); caret.className = 'caret';
  lead.replaceChildren(...words.flatMap((w) => { const n = document.createElement('span'); n.textContent = w; n.style.opacity = 0; return [n, ' '] }), caret);
  const spans = [...lead.children].slice(0, -1); lead.prepend(caret);
  const lines = document.querySelectorAll('.intro h1 span');
  lines.forEach((l) => { l.innerHTML = `<b style="display:block;font-weight:400">${l.textContent}</b>`; });
  const rest = scraps.filter((s) => s !== hero0), quick = scrollY > 80 ? 0 : 1; // no waiting when arriving mid-page
  const letters = document.querySelectorAll('.intro h1 b');
  if (quick) letters.forEach((b) => { b.style.transform = 'translateY(105%)'; }); else letters.forEach((b) => { b.style.transform = ''; });
  ready();
  if (!quick) { scraps.forEach((s) => { s.out = s.size = 1; }); spans.forEach((n) => { n.style.opacity = 1; }); spans.at(-1).append(caret); done = true; return; }
  createTimeline({ defaults: { ease: 'outExpo' }, onComplete: () => { done = true; animate(crop, { opacity: 0, duration: 400 }); } })
    .add(crop, { opacity: [0, 1], duration: 200 }, 0)
    .add(hero0, { size: [0, .42], duration: 550 }, 60)
    .add(hero0, { size: 1, out: 1, duration: 1100, ease: 'inOutExpo' }, 560)
    .add(rest, { size: [0, 1], out: [0, 1], duration: 1250, delay: stagger(38) }, 930)
    .add(letters, { translateY: ['105%', '0%'], duration: 950, delay: stagger(80) }, 900)
    .call(() => spans.forEach((n, i) => setTimeout(() => { n.style.opacity = 1; n.append(caret); }, i * 34)), 1300);
}

/* ---------- Wall of words, then the launch photo breaks through in blocks ---------- */
function wall() {
  const section = $('wall'), canvas = $('burst'), g = canvas.getContext('2d'), word = $('word'), img = section.querySelector('img');
  if (still) { canvas.remove(); return; }
  const vocab = 'airframe fins nozzle injector igniter payload rocket drone lidar schematic stability thrust apogee moon crater lander robot chassis motor tank launch flight sensor gimbal'.split(' ');
  const rows = Array.from({ length: 19 }, (_, r) => { const el = document.createElement('div'), n = vocab.length; el.textContent = Array.from({ length: 42 }, (_, i) => vocab[(i * 7 + r * 5) % n]).join(' '); $('rows').append(el); return el; });
  const say = ['design', 'build', 'test', 'fly.'], cap = section.querySelector('figcaption'); let now = 0, last = -1;
  pinned(section, (p, enter) => {
    rows.forEach((el, i) => { el.style.transform = `translate3d(${(i % 2 ? -34 : -8) + (i % 2 ? 1 : -1) * (p * 22 + enter * 5)}vw,0,0)`; });
    const k = Math.min(3, Math.floor(p / .15));
    if (k !== now) { now = k; word.textContent = say[k]; animate(word, { opacity: [0, 1], scale: [.94, 1], duration: 380, ease: 'outQuad' }); }
    const t = part(p, .58, .88); cap.style.opacity = part(t, .8, 1);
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

/* ---------- Plate: each project falls apart into dots and comes back as the next ---------- */
async function plate() {
  const section = $('work'), canvas = $('dots'), g = canvas.getContext('2d');
  const words = [...$('plateWords').children], links = [...$('index').children], no = $('plateNo');
  const src = ['cut-rocket', 'cut-part', 'cut-moon', 'cut-robot'];
  const pics = src.map((n) => Object.assign(new Image(), { src: `images/${n}.webp` }));
  let active = -1;
  const pick = (i) => { if (i === active) return; active = i; words.forEach((w, k) => w.classList.toggle('on', k === i)); links.forEach((a, k) => a.classList.toggle('on', k === i)); no.textContent = i + 1; };
  pick(0);
  await Promise.all(pics.map(loaded));
  let figs, cell, cols, nrows, X0, Y0;
  const layout = () => {
    const W = canvas.width, H = canvas.height, phone = canvas.clientWidth <= 900, bw = W * (phone ? .86 : .42), bh = H * (phone ? .44 : .7), cx = W * (phone ? .5 : .54), cy = H * (phone ? .46 : .5);
    cell = Math.max(5 * (W / canvas.clientWidth), Math.min(bw, bh) / 84); cols = Math.ceil(bw * 1.14 / cell); nrows = Math.ceil(bh * 1.14 / cell); X0 = cx - cols * cell / 2; Y0 = cy - nrows * cell / 2;
    const tmp = document.createElement('canvas'); tmp.width = cols; tmp.height = nrows; const q = tmp.getContext('2d', { willReadFrequently: true });
    figs = pics.map((im, n) => {
      const lean = n === 0 ? .2 : 0, iw = im.naturalWidth, ih = im.naturalHeight, ew = iw * Math.cos(lean) + ih * Math.sin(lean), eh = ih * Math.cos(lean) + iw * Math.sin(lean), s = Math.min(bw / ew, bh / eh) * (n === 2 ? .94 : 1);
      const art = document.createElement('canvas'); art.width = cols * cell; art.height = nrows * cell; const a = art.getContext('2d');
      a.imageSmoothingQuality = 'high'; a.translate(art.width / 2, art.height / 2); a.rotate(lean); a.drawImage(im, -iw * s / 2, -ih * s / 2, iw * s, ih * s);
      q.clearRect(0, 0, cols, nrows); q.imageSmoothingQuality = 'high'; q.drawImage(art, 0, 0, cols, nrows); const px = q.getImageData(0, 0, cols, nrows).data, d = new Float32Array(cols * nrows), solid = new Uint8Array(cols * nrows);
      for (let i = 0; i < d.length; i++) { const al = px[i * 4 + 3] / 255, l = (px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11) / 255; d[i] = al * (.13 + .87 * (1 - l)); solid[i] = al > .3 ? 1 : 0; }
      const dust = new Uint8Array(d.length); // loose specks around the outline
      for (let y = 0; y < nrows; y++) for (let x = 0; x < cols; x++) { const i = y * cols + x; if (solid[i]) continue; for (let k = 1; k <= 4; k++) if (solid[i + k] || solid[i - k] || solid[i + k * cols] || solid[i - k * cols]) { if (noise(i * 3 + n) > .3 + k * .15) dust[i] = 1; break; } }
      const hw = ew * s / 2 + cell * 3, hh = eh * s / 2 + cell * 3; return { art, d, dust, box: [cx - hw, cy - hh, hw * 2, hh * 2] };
    });
  };
  const draw = (f) => { // whole numbers are finished pictures, in between is dots
    const i = Math.min(figs.length - 1, Math.floor(f)), t = f - i, A = figs[i], B = figs[Math.min(figs.length - 1, i + 1)];
    pick(t > .5 ? Math.min(figs.length - 1, i + 1) : i);
    const W = canvas.width, H = canvas.height; g.clearRect(0, 0, W, H);
    const gone = part(t, .2, .46), back = part(t, .56, .84), morph = part(t, .42, .6), fig = back > 0 ? B : A, soft = 9;
    const edge = back > 0 ? back * (nrows + soft * 2) - soft : gone * (nrows + soft * 2) - soft, dotsBelow = back > 0;
    const line = (x) => clamp(Math.round(edge + (noise(x * 5 + i) - .5) * soft + Math.sin(x * .16 + i) * 3), 0, nrows);
    if (!(gone >= 1 && back <= 0)) for (let x = 0; x < cols; x++) { // finished part, one column at a time so the edge is ragged
      const y = line(x), a = dotsBelow ? 0 : y, b = dotsBelow ? y : nrows; if (b > a) g.drawImage(fig.art, x * cell, a * cell, cell, (b - a) * cell, X0 + x * cell, Y0 + a * cell, cell + .5, (b - a) * cell);
    }
    if (gone > 0 && back < 1) for (const pass of [0, 1]) {
      g.beginPath();
      for (let x = 0; x < cols; x++) { const l = line(x), a = dotsBelow ? l : 0, b = dotsBelow ? nrows : l;
        for (let y = a; y < b; y++) { const k = y * cols + x, m = clamp(morph * 2 - noise(k)); let v;
          if (pass) v = mix(A.dust[k], B.dust[k], m) * .16; else v = mix(A.d[k], B.d[k], smooth(m));
          if (v < .05) continue; const z = cell * Math.sqrt(Math.min(1, v)) * .94, o = (cell - z) / 2; g.rect(X0 + x * cell + o, Y0 + y * cell + o, z, z); } }
      g.fillStyle = pass ? FLAME : INK; g.fill();
    }
    // brackets and dimension line
    const u = W / canvas.clientWidth, m = smooth(part(t, .4, .66)), [bx, by, w, h] = A.box.map((v, k) => mix(v, B.box[k], m)), L = 16 * u;
    g.strokeStyle = FLAME; g.lineWidth = 1.5 * u; g.beginPath();
    for (const [x, y, sx, sy] of [[bx, by, 1, 1], [bx + w, by, -1, 1], [bx, by + h, 1, -1], [bx + w, by + h, -1, -1]]) { g.moveTo(x + sx * L, y); g.lineTo(x, y); g.lineTo(x, y + sy * L); }
    const dx = bx + w + 26 * u; if (dx < W - 12 * u) { g.moveTo(dx, by); g.lineTo(dx, by + h); g.moveTo(dx - 5 * u, by); g.lineTo(dx + 5 * u, by); g.moveTo(dx - 5 * u, by + h); g.lineTo(dx + 5 * u, by + h); } g.stroke();
  };
  if (still) { const show = (i) => { fit(canvas); layout(); draw(i); }; show(0); links.forEach((a, i) => ['pointerenter', 'focus'].forEach((n) => a.addEventListener(n, () => show(i)))); addEventListener('resize', () => show(active)); return; }
  let last = -1;
  pinned(section, (p, enter) => {
    if (fit(canvas) || !figs) { layout(); last = -1; }
    const f = p > 0 ? part(p, .03, .95) * (figs.length - 1) : 0; if (f === last) return; last = f; draw(f);
  });
}

/* ---------- Project pictures clear in blocks the first time you reach them ---------- */
function reveal() {
  if (still) return;
  const io = new IntersectionObserver((es) => es.forEach(async (e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const f = e.target, c = f.querySelector('canvas'); try { await loaded(f.querySelector('img')); } catch { /* show whatever is there */ }
    const g = c.getContext('2d'), w = c.width, h = c.height, b = Math.max(10, Math.round(w / 22)), s = { t: 0 };
    animate(s, { t: 1, duration: 1000, ease: 'inOutQuad', onUpdate: () => { g.clearRect(0, 0, w, h); g.fillStyle = PAPER; for (let y = 0; y * b < h; y++) for (let x = 0; x * b < w; x++) if ((y * b / h) * .65 + noise(y * 71 + x) * .35 > s.t * 1.02) g.fillRect(x * b, y * b, b + .5, b + .5); }, onComplete: () => c.remove() });
  }), { threshold: .12 });
  document.querySelectorAll('.visuals figure').forEach((f) => { const r = f.getBoundingClientRect(); if (r.bottom < 0) return; const c = document.createElement('canvas'); c.width = f.clientWidth; c.height = f.clientHeight; const g = c.getContext('2d'); g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height); f.append(c); io.observe(f); });
}

for (const run of [opening, wall, plate, reveal]) Promise.resolve().then(run).catch((err) => { console.warn('Animation skipped:', err); document.documentElement.classList.remove('wait'); });
