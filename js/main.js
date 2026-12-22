{
  document.getElementById('yr').textContent = new Date().getFullYear();

  // Menu on small screens
  const menuBtn = document.getElementById('menuBtn');
  const menu = o => { document.documentElement.classList.toggle('menu', o); menuBtn.setAttribute('aria-expanded', o); menuBtn.textContent = o ? 'Close' : 'Menu'; };
  menuBtn.addEventListener('click', () => menu(!document.documentElement.classList.contains('menu')));
  document.querySelectorAll('.sheet a, .bar a').forEach(a => a.addEventListener('click', () => menu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
  matchMedia('(min-width: 901px)').addEventListener('change', () => menu(false));

  // Certifications: placeholder rows never show on the live site
  const certs = (window.CERTIFICATIONS || []).filter(c => !(c.todo && location.hostname === 'nitinarockia.vercel.app'));
  document.getElementById('certs').hidden = !certs.length;
  if (!certs.length) document.querySelectorAll('[data-certs]').forEach(a => a.style.display = 'none');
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
    document.getElementById('contact').scrollIntoView();
  }
  document.querySelectorAll('[data-ask]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); ask(a.dataset.ask); }));

  // Lightbox
  const lb = document.getElementById('lb');
  document.querySelectorAll('figure[data-full]').forEach(f => f.addEventListener('click', () => { lb.querySelector('img').src = f.dataset.full; lb.classList.add('open'); }));
  lb.addEventListener('click', () => lb.classList.remove('open'));
  addEventListener('keydown', e => { if (e.key === 'Escape') lb.classList.remove('open'); });

  // Request form -> Web3Forms
  const f = document.getElementById('rf'), st = document.getElementById('st');
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    if (!d['h-captcha-response']) { st.className = 'status err'; st.textContent = window.hcaptcha ? 'Please complete the captcha first.' : "The captcha couldn't load. Message me on LinkedIn instead."; return; }
    d.subject = `Portfolio request: ${d.request} from ${d.name} (${d.company})`;
    const b = f.querySelector('button'); b.disabled = true; st.className = 'status'; st.textContent = 'Sending…';
    try {
      const r = await (await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(d) })).json();
      if (!r.success) throw 0;
      f.reset(); drafted = ''; st.className = 'status ok'; st.textContent = "Thanks, it's on its way. I'll reply by email soon.";
    } catch { st.className = 'status err'; st.textContent = 'Something went wrong. Try again or message me on LinkedIn.'; }
    finally { b.disabled = false; if (window.hcaptcha) hcaptcha.reset(); }
  });
}
