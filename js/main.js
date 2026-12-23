{
  document.getElementById('yr').textContent = new Date().getFullYear();

  // Menu on small screens
  const menuBtn = document.getElementById('menuBtn');
  const menu = o => { document.documentElement.classList.toggle('menu', o); menuBtn.setAttribute('aria-expanded', o); menuBtn.textContent = o ? 'Close' : 'Menu'; };
  menuBtn.addEventListener('click', () => menu(!document.documentElement.classList.contains('menu')));
  document.querySelectorAll('.sheet a, .bar a').forEach(a => a.addEventListener('click', () => menu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
  matchMedia('(min-width: 901px)').addEventListener('change', () => menu(false));

  document.querySelectorAll('.sheet a').forEach((a, i) => a.style.setProperty('--i', i));

  // The menu marks the section you are in
  const spots = ['about', 'work', 'log', 'certs', 'contact'].map(id => document.getElementById(id));
  let queued = false, here;
  const where = () => {
    queued = false;
    const now = spots.filter(s => s.getBoundingClientRect().top < innerHeight * .22).pop();
    if (now === here) return; here = now;
    document.querySelectorAll('.bar nav a, .sheet a').forEach(a => (now && a.hash === '#' + now.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  const look = () => { if (!queued) { queued = true; requestAnimationFrame(where); } };
  addEventListener('scroll', look, { passive: true }); addEventListener('resize', look); addEventListener('load', look); where();

  // Certifications
  const certs = window.CERTIFICATIONS || [];
  if (!certs.length) document.getElementById('certRows').innerHTML = '<div class="item"><h4>Soon to be added</h4></div>';
  certs.forEach(c => {
    const row = document.createElement('div'), h = document.createElement('h4'), p = document.createElement('p'), b = document.createElement('button');
    row.className = 'item'; h.textContent = c.name; p.textContent = [c.from, c.when].filter(Boolean).join(', ');
    b.type = 'button'; b.textContent = 'Ask for proof'; b.setAttribute('aria-label', `Ask for proof of ${c.name}`);
    b.addEventListener('click', () => ask('Certification proof', `Could you send proof of your ${c.name} certification?`));
    row.append(h, p, b); document.getElementById('certRows').append(row);
  });

  // Links that open the form with the request already chosen
  let drafted = '';
  function ask(kind, text = '') {
    const m = document.getElementById('m');
    document.getElementById('q').value = kind;
    if (m.value === drafted) m.value = drafted = text; // never overwrite what someone typed
    keep();
    document.getElementById('contact').scrollIntoView();
  }
  document.querySelectorAll('[data-ask]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); ask(a.dataset.ask); }));

  // Photo viewer: click, tap or press Enter to open; Close, Escape or a click anywhere to leave
  const lb = document.getElementById('lb'), pic = lb.querySelector('img'), shut = lb.querySelector('button');
  let from = null;
  const view = f => {
    const small = f.querySelector('img'), note = f.querySelector('figcaption');
    from = f; pic.classList.remove('in'); pic.onload = () => pic.classList.add('in');
    pic.src = f.dataset.full; pic.alt = small.alt; lb.querySelector('p').textContent = note ? note.textContent : '';
    lb.classList.add('open'); shut.focus({ preventScroll: true });
  };
  const leave = () => { if (!lb.classList.contains('open')) return; lb.classList.remove('open'); from.focus({ preventScroll: true }); };
  document.querySelectorAll('figure[data-full]').forEach(f => {
    f.tabIndex = 0; f.setAttribute('role', 'button'); f.setAttribute('aria-label', 'Enlarge photo: ' + f.querySelector('img').alt);
    f.addEventListener('click', () => view(f));
    f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); view(f); } });
  });
  lb.addEventListener('click', leave);
  lb.addEventListener('wheel', e => { if (!e.ctrlKey) e.preventDefault(); }, { passive: false }); // the page behind stays put, zooming still works
  lb.addEventListener('touchmove', e => { if (e.touches.length < 2) e.preventDefault(); }, { passive: false });
  addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') leave();
    else if (['Tab', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) e.preventDefault();
  });

  // Request form -> Web3Forms
  const f = document.getElementById('rf'), st = document.getElementById('st');
  const boxes = ['n', 'e', 'c', 'r', 'q', 'm'].map(id => document.getElementById(id)), cap = f.querySelector('.h-captcha');

  // Keep what someone typed if the page reloads. It stays in this browser tab only and is cleared once sent.
  function keep() { try { sessionStorage.setItem('request', JSON.stringify({ drafted, v: boxes.map(b => b.value) })); } catch {} }
  try { const old = JSON.parse(sessionStorage.getItem('request')); if (old) { drafted = old.drafted; boxes.forEach((b, i) => { b.value = old.v[i]; }); } } catch {}
  f.addEventListener('input', e => { if (boxes.includes(e.target)) { keep(); if (e.target.hasAttribute('aria-invalid')) check(e.target); } });

  // The captcha loads when someone heads for the form, so it never slows the opening
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return; near.disconnect(); cap.classList.add('soon');
    document.body.append(Object.assign(document.createElement('script'), { src: 'https://web3forms.com/client/script.js', async: true, onerror: () => cap.classList.remove('soon') }));
  }, { rootMargin: '1600px 0px' });
  near.observe(f);

  // Say what is missing under the exact box
  f.noValidate = true;
  const asks = { n: 'Please add your name.', e: 'Please add your email so I can reply.', c: 'Please add your company or school.', r: 'Please add your role.' };
  function check(b) {
    const id = b.id + '-why', old = document.getElementById(id), v = b.value.trim();
    const why = b.required && !v ? asks[b.id] : b.type === 'email' && !b.validity.valid ? 'That email looks off. Mind checking it?' : '';
    if (!why) { if (old) old.remove(); b.removeAttribute('aria-invalid'); b.removeAttribute('aria-describedby'); return true; }
    const p = old || Object.assign(document.createElement('p'), { id, className: 'why' });
    p.textContent = why; if (!old) b.after(p); b.setAttribute('aria-invalid', 'true'); b.setAttribute('aria-describedby', id); return false;
  }

  f.addEventListener('submit', async e => {
    e.preventDefault(); cap.classList.remove('miss'); st.className = 'status'; st.textContent = '';
    const wrong = boxes.filter(b => !check(b));
    if (wrong.length) { wrong[0].focus({ preventScroll: true }); wrong[0].closest('.f').scrollIntoView({ block: 'center' }); return; }
    const d = Object.fromEntries(new FormData(f));
    if (!d['h-captcha-response']) { cap.classList.add('miss'); st.className = 'status err'; st.textContent = window.hcaptcha ? 'Please complete the captcha first.' : "The captcha couldn't load. Message me on LinkedIn instead."; return; }
    d.subject = `Portfolio request: ${d.request} from ${d.name} (${d.company})`;
    const b = f.querySelector('button'); b.disabled = true; st.className = 'status'; st.textContent = 'Sending…';
    try {
      const r = await (await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(d) })).json();
      if (!r.success) throw 0;
      f.reset(); drafted = ''; try { sessionStorage.removeItem('request'); } catch {} st.className = 'status ok'; st.textContent = "Thanks, it's on its way. I'll reply by email soon.";
    } catch { st.className = 'status err'; st.textContent = 'Something went wrong. Try again or message me on LinkedIn.'; }
    finally { b.disabled = false; if (window.hcaptcha) hcaptcha.reset(); }
  });
}

// Folder textures load last
addEventListener('load', () => document.documentElement.classList.add('tex'));
