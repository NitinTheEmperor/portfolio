// All movement lives here. If this file fails to load, the page still reads top to bottom.
{
const { animate, createTimeline, stagger } = window.anime;

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const loaded = (img) => (img.complete && img.naturalWidth ? Promise.resolve(img) : new Promise((ok, no) => { img.onload = () => ok(img); img.onerror = no; }));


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
      s.el.style.transform = `translate3d(${x.toFixed(1)}px,${v.toFixed(1)}px,0) scale(${s.size.toFixed(3)}) rotate(${(away * (k - 1) * 9).toFixed(2)}deg)`;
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
const reveal = (kids, wait = 0) => kids.length && animate(kids, { opacity: [0, 1], translateY: [34, 0], duration: 800, delay: stagger(75, { start: wait }), ease: 'outExpo' });
function folders() {
  const early = (a) => document.querySelectorAll(`${a.hash} img`).forEach((img) => { img.loading = 'eager'; });
  let busy = false;
  const enter = async (a) => {
    const project = document.querySelector(a.hash), title = project.querySelector('h2'), name = a.querySelector('.front b'), blocks = [...project.querySelectorAll('.text, .pics')];
    const land = () => project.scrollIntoView({ behavior: 'instant' }), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const cover = Object.assign(document.createElement('div'), { className: 'cover' }), big = Object.assign(document.createElement('b'), { textContent: title.textContent });
    try {
      early(a); a.classList.add('open'); await wait(170);
      const look = getComputedStyle(project), type = getComputedStyle(title), from = a.querySelector('.front').getBoundingClientRect(), small = name.getBoundingClientRect(), home = project.getBoundingClientRect(), spot = title.getBoundingClientRect();
      Object.assign(cover.style, { backgroundColor: look.backgroundColor, backgroundImage: look.backgroundImage, backgroundSize: look.backgroundSize });
      Object.assign(big.style, { left: `${spot.left}px`, top: `${spot.top - home.top}px`, color: look.color, fontSize: type.fontSize, lineHeight: type.lineHeight });
      cover.append(big); document.body.append(cover);
      const box = cover.getBoundingClientRect(), k = parseFloat(getComputedStyle(name).fontSize) / parseFloat(type.fontSize), go = { duration: 640, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'both' };
      const x = small.left - spot.left, y = small.top + small.height / 2 - box.top - (spot.top - home.top) - spot.height * k / 2;
      name.style.visibility = 'hidden';
      big.animate([{ transform: `translate(${x}px,${y}px) scale(${k})` }, { transform: 'none' }], go);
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

const start = () => [opening, film, text, tags].forEach((run) => Promise.resolve().then(run).catch((err) => { console.warn('Animation skipped:', err); root.classList.remove('wait'); }));
folders();
start();
}
