// All movement lives here. If this file fails to load, the page still reads top to bottom.
{
const { animate, createTimeline, stagger } = window.anime;

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const loaded = (img) => (img.complete && img.naturalWidth ? Promise.resolve(img) : new Promise((ok, no) => { img.onload = () => ok(img); img.onerror = no; }));


/* ---------- The page lies on a big drum: it curves up from the bottom, faces you in the middle and rolls away over the top ---------- */
const drum = { on: false, h: 1, end: 0 }; // sizes are measured once, not for every piece
// Where a point ends up when it sits y px from the top of the screen: shift, depth and tilt
function bend(y, scroll = scrollY) {
  const h = drum.h, r = h * .71, eye = h * 3, s = y - h / 2;
  const k = !drum.on ? 0 : Math.min(clamp(scroll / (h * (s < 0 ? .3 : .5))), clamp((drum.end - scroll) / (h * .5))); // flat at the very top and bottom of the page
  const top = 1.26, a = Math.max(-top, Math.min(top, s / r)), over = s - a * r, z = r * (Math.cos(a) - 1);
  return { shift: (r * Math.sin(a) * eye / (eye - z) + over - s) * k, z: z * k, tilt: -a * 180 / Math.PI * k, eye };
}
const lay = (b) => `translateY(${b.shift.toFixed(1)}px) perspective(${b.eye}px) translateZ(${b.z.toFixed(1)}px) rotateX(${b.tilt.toFixed(2)}deg)`;
function roll() {
  const find = (q) => [...document.querySelectorAll(q)], from = (el) => { let y = 0, x = 0; for (let e = el; e; e = e.offsetParent) { y += e.offsetTop; x += e.offsetLeft; } return [x, y]; };
  const pieces = find('.intro h1 > span, .intro .big, .intro .meta, .says, .about h2, .about figure, .about p, .tools, .folders h2, .folder, .project h2, .text > :not(ul), .did li, .skills, .pics > *, .label, .log .item, .contact h2, .contact .small, .contact .f, .h-captcha, .send, footer').map((el) => ({ el }));
  const sheets = find('.project, .contact').map((el) => { const skin = Object.assign(document.createElement('i'), { className: 'skin' }); el.prepend(skin); return { el, skin, tab: el.querySelector('.tab') }; });
  const hill = $('film').querySelector('.hill'), figs = find('.film img:not(.hill)'); let ground = 0, queued = false;
  root.classList.add('rolls'); drum.on = true;
  const measure = () => {
    drum.h = innerHeight; drum.end = root.scrollHeight - drum.h;
    pieces.forEach((p) => { const [x, y] = from(p.el); p.mid = y + p.el.offsetHeight / 2; p.half = p.el.offsetHeight / 2; p.el.style.transformOrigin = `${innerWidth / 2 - x}px 50%`; });
    sheets.forEach((s) => { s.top = from(s.el)[1]; s.end = s.top + s.el.offsetHeight; });
    ground = from($('film'))[1] + $('film').offsetHeight; draw();
  };
  const draw = () => {
    queued = false; const y = scrollY, h = drum.h;
    for (const p of pieces) {
      const at = p.mid - y, near = at + p.half > -h * .18 && at - p.half < h * 1.18;
      if (near) p.el.style.transform = lay(bend(at, y));
      if (near !== p.near) { p.near = near; p.el.style.willChange = near ? 'transform' : ''; }
    }
    for (const s of sheets) {
      // an edge that is off screen stays where it is, so big textures are not repainted for nothing
      const edge = (v) => (v < -h * .3 || v > h * 1.3 ? 0 : Math.round(bend(v, y).shift)), up = edge(s.top - y), low = s.el.id === 'contact' ? 0 : 160 - edge(s.end - y), cut = `inset(${160 + up}px 0 ${low}px)`;
      if (cut === s.cut) continue; s.skin.style.clipPath = s.cut = cut; if (s.tab) s.tab.style.transform = `translateY(${up}px)`;
    }
    if (ground - y > -h && ground - y < h * 2) { // the hill and its rockets lie back together
      const tall = h * .5, g = bend(ground - y, y).shift, flat = Math.max(.05, (tall + g - bend(ground - tall - y, y).shift) / tall);
      [hill, ...figs].forEach((el, i) => { el.style.scale = `1 ${flat.toFixed(4)}`; el.style.translate = i ? `-50% ${(g + h * .04 * (1 - flat)).toFixed(1)}px` : `0 ${g.toFixed(1)}px`; });
    }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  measure(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', measure); new ResizeObserver(measure).observe(document.body); document.fonts.ready.then(measure);
}

/* ---------- Opening: everything bursts out of one small photo ---------- */
async function opening() {
  const box = $('collage'), hero = $('hero'), crop = $('crop'), lead = $('lead');
  const scraps = [...box.querySelectorAll('.scrap')].map((el) => ({ el, depth: +el.dataset.depth, out: 0, size: 0 }));
  const ready = () => root.classList.remove('wait');
  const hero0 = scraps.find((s) => s.el.classList.contains('pad'));
  const place = () => {
    const w = hero.clientWidth, h = Math.min(hero.clientHeight, innerHeight);
    scraps.forEach((s) => { s.cx = s.el.offsetLeft + s.el.offsetWidth / 2 + box.offsetLeft; s.cy = s.el.offsetTop + s.el.offsetHeight / 2; s.dx = w / 2 - s.cx; s.dy = h / 2 - s.cy; });
  };
  let mx = 0, my = 0, sx = 0, sy = 0, live = true, done = false;
  // Draws only while something moves, then sleeps until the next scroll or mouse move
  let awake = false;
  const wake = () => { if (!awake && live) { awake = true; requestAnimationFrame(render); } };
  const render = () => {
    if (!live) { awake = false; return; }
    sx += (mx - sx) * .07; sy += (my - sy) * .07;
    const y = scrollY, h = innerHeight, away = clamp(y / h);
    for (const s of scraps) {
      const back = 1 - s.out, k = s.depth;
      const x = s.dx * back - s.dx * away * .55 * k + sx * k * 13, v = s.dy * back - y * .16 * k + sy * k * 9;
      s.el.style.transform = `${done ? lay(bend(s.cy + v - y, y)) : ''} translate3d(${x.toFixed(1)}px,${v.toFixed(1)}px,0) scale(${s.size.toFixed(3)}) rotate(${(away * (k - 1) * 9).toFixed(2)}deg)`;
    }
    if (!done) { // crop marks hug the first photo until it lands
      const r = hero0.el.getBoundingClientRect(), b = box.getBoundingClientRect(), g = 14;
      Object.assign(crop.style, { transform: `translate3d(${r.left - b.left - g}px,${r.top - b.top - g}px,0)`, width: `${r.width + g * 2}px`, height: `${r.height + g * 2}px` });
    }
    awake = !done || Math.abs(mx - sx) + Math.abs(my - sy) > .0015;
    if (awake) requestAnimationFrame(render);
  };
  await Promise.race([Promise.allSettled([...box.querySelectorAll('img')].map(loaded)), new Promise((ok) => setTimeout(ok, 1800))]);
  place(); addEventListener('resize', () => { place(); wake(); }); addEventListener('scroll', wake, { passive: true });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = .5 - e.clientX / innerWidth; my = .5 - e.clientY / innerHeight; wake(); } }, { passive: true });
  new IntersectionObserver(([e]) => { live = e.isIntersecting; hero.classList.toggle('rest', !live); wake(); }).observe(hero);
  wake();
  box.addEventListener('dragstart', (e) => e.preventDefault()); // the pictures stay put

  // Name and intro are already on screen; only the pictures wait
  const cut = lead.textContent.lastIndexOf(' ') + 1, tail = Object.assign(document.createElement('span'), { textContent: lead.textContent.slice(cut) });
  if (!lead.querySelector('.caret')) { tail.append(Object.assign(document.createElement('i'), { className: 'caret' })); lead.replaceChildren(lead.textContent.slice(0, cut), tail); }
  const rest = scraps.filter((s) => s !== hero0);
  ready();
  if (scrollY > 80) { scraps.forEach((s) => { s.out = s.size = 1; }); done = true; wake(); return; } // no show when arriving mid-page
  createTimeline({ defaults: { ease: 'outExpo' }, onComplete: () => { done = true; animate(crop, { opacity: 0, duration: 400 }); } })
    .add(crop, { opacity: [0, 1], duration: 200 }, 0)
    .add(hero0, { size: [0, .42], duration: 550 }, 60)
    .add(hero0, { size: 1, out: 1, duration: 1100, ease: 'inOutExpo' }, 560)
    .add(rest, { size: [0, 1], out: [0, 1], duration: 1250, delay: stagger(38) }, 930);
}

/* ---------- Story: each line brings in its rocket, about two seconds in all ---------- */
function film() {
  const section = $('film'), lines = [...section.querySelectorAll('.says span')], [drawing, model, real] = ['.f1', '.f2', '.f3'].map((q) => section.querySelector(q));
  if (section.getBoundingClientRect().bottom < 0) return;
  [...lines, drawing, model, real].forEach((el) => { el.style.opacity = 0; });
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return; io.disconnect();
    const tl = createTimeline({ defaults: { ease: 'outExpo', duration: 900 } });
    lines.forEach((l, i) => tl.add(l, { opacity: [0, 1], translateY: [26, 0], duration: 600 }, i * 520));
    tl.add(drawing, { opacity: { to: [0, 1], duration: 150 }, translateY: ['60vh', '0vh'], rotate: [-8, 0] }, 60)
      .add(model, { opacity: { to: [0, 1], duration: 150 }, translateY: ['60vh', '0vh'], rotate: [8, 0] }, 580)
      .add(real, { opacity: { to: [0, 1], duration: 150 }, translateY: ['-110vh', '0vh'], rotate: [5, 0], duration: 1100 }, 1100);
  }, { threshold: .4 });
  io.observe(section);
}

/* ---------- Folders: step inside. The folder's colour grows over the screen, its name becomes the big title ---------- */
let watch; // reveals blocks as they scroll in (set up in text())
const reveal = (kids, wait = 0) => kids.length && animate(kids, { opacity: [0, 1], translate: ['0px 34px', '0px 0px'], duration: 800, delay: stagger(75, { start: wait }), ease: 'outExpo' });
function folders() {
  const early = (a) => document.querySelectorAll(`${a.hash} img`).forEach((img) => { img.loading = 'eager'; });
  let busy = false;
  const enter = async (a) => {
    const project = document.querySelector(a.hash), title = project.querySelector('h2'), name = a.querySelector('.front b'), blocks = [...project.querySelectorAll('.text, .pics')];
    const land = () => project.scrollIntoView({ behavior: 'instant' }), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const cover = Object.assign(document.createElement('div'), { className: 'cover' }), big = Object.assign(document.createElement('b'), { textContent: title.textContent });
    try {
      early(a); a.classList.add('open'); await wait(170);
      const look = getComputedStyle(project.querySelector('.skin') || project), type = getComputedStyle(title), from = a.querySelector('.front').getBoundingClientRect(), small = name.getBoundingClientRect(), spot = { left: title.offsetLeft, top: title.offsetTop, height: title.offsetHeight }, ox = innerWidth / 2 - title.offsetLeft, oy = spot.height / 2;
      Object.assign(cover.style, { backgroundColor: look.backgroundColor, backgroundImage: look.backgroundImage, backgroundSize: look.backgroundSize, backgroundPosition: drum.on ? '0 -160px' : '0 0' });
      Object.assign(big.style, { left: `${spot.left}px`, top: `${spot.top}px`, transformOrigin: `${ox}px 50%`, color: getComputedStyle(project).color, fontSize: type.fontSize, lineHeight: type.lineHeight });
      cover.append(big); document.body.append(cover);
      const box = cover.getBoundingClientRect(), k = parseFloat(getComputedStyle(name).fontSize) / parseFloat(type.fontSize), go = { duration: 640, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'both' };
      const x = small.left - spot.left, y = small.top + small.height / 2 - box.top - spot.top - spot.height * k / 2;
      const goal = Math.min(scrollY + project.getBoundingClientRect().top - 50, root.scrollHeight - innerHeight), rest = bend(50 + spot.top + oy + scrollY + project.getBoundingClientRect().top - 50 - goal, goal);
      name.style.visibility = 'hidden';
      big.animate([{ transform: `translate(${x - ox * (1 - k)}px,${y - oy * (1 - k)}px) perspective(${rest.eye}px) translateZ(0px) rotateX(0deg) scale(${k})` }, { transform: `translate(0px,${rest.shift}px) perspective(${rest.eye}px) translateZ(${rest.z}px) rotateX(${rest.tilt}deg) scale(1)` }], go);
      await cover.animate([{ clipPath: `inset(${from.top - box.top}px ${box.right - from.right}px ${box.bottom - from.bottom}px ${from.left}px round 12px)` }, { clipPath: 'inset(-24px -24px -24px -24px round 24px)' }], go).finished;
      // The screen is covered: move the page underneath, then let the project settle in
      blocks.forEach((el) => { if (watch) watch.unobserve(el); [...el.children].forEach((c) => { c.style.opacity = 0; }); });
      land(); title.tabIndex = -1; title.focus({ preventScroll: true });
      await Promise.race([Promise.allSettled([...project.querySelectorAll('.pics img')].slice(0, 3).map((img) => img.decode())), wait(350)]);
      cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'both' }).finished.then(() => cover.remove());
      blocks.forEach((el, i) => reveal([...el.children], i * 90));
    } catch (err) { console.warn('Folder animation skipped:', err); cover.remove(); blocks.forEach((el) => [...el.children].forEach((c) => { c.style.opacity = 1; })); land(); }
    a.classList.remove('open'); name.style.visibility = ''; busy = false;
  };
  document.querySelectorAll('.folder').forEach((a) => {
    a.addEventListener('pointerenter', () => early(a), { once: true });
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // plain link behaviour
      e.preventDefault(); if (!busy) { busy = true; enter(a); }
    });
  });
}

/* ---------- Text: headings rise, sentences ink in, lists follow ---------- */
function text() {
  // Wrap every word in both About paragraphs, links included, then darken them one by one as you scroll
  const paras = [...document.querySelectorAll('.about p')], words = [], span = (t) => { const s = Object.assign(document.createElement('span'), { textContent: t }); words.push(s); return s; };
  const wrap = (node) => [...node.childNodes].forEach((c) => (c.nodeType === 3 ? c.replaceWith(...c.textContent.split(/(\s+)/).filter(Boolean).map((t) => (t.trim() ? span(t) : t))) : wrap(c)));
  paras.forEach(wrap);
  const shade = []; let inked = -1;
  const ink = () => {
    const t = clamp((innerHeight * .92 - paras[0].getBoundingClientRect().top) / (innerHeight * .6)); if (t === inked) return; inked = t;
    words.forEach((w, i) => { const o = (.16 + .84 * clamp(t * (words.length + 6) - i)).toFixed(2); if (o !== shade[i]) w.style.opacity = shade[i] = o; }); // touch only the words that change
  };
  addEventListener('scroll', ink, { passive: true }); addEventListener('resize', ink); ink();
  watch = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; watch.unobserve(e.target); reveal(e.target.kids); }), { threshold: .15 });
  document.querySelectorAll('.tools, .project .text, .pics, .log, .contact-grid > div').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.kids = [...el.children]; el.kids.forEach((k) => { k.style.opacity = 0; }); watch.observe(el);
  });
}

/* ---------- "Active now" tags only wobble while you can see them ---------- */
function tags() {
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('rest', !e.isIntersecting)));
  document.querySelectorAll('.now').forEach((el) => io.observe(el));
}

const start = () => [roll, opening, film, text, tags].forEach((run) => Promise.resolve().then(run).catch((err) => { console.warn('Animation skipped:', err); root.classList.remove('wait'); }));
folders();
start();
}
