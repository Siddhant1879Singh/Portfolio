const $ = (s, r = document) => r.querySelector(s);
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === 'class' ? (e.className = v) : k === 'text' ? (e.textContent = v) : e.setAttribute(k, v);
  kids.flat().forEach(x => e.append(x && x.nodeType ? x : document.createTextNode(x == null ? '' : x)));
  return e;
};
const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const fail = (el) => el.replaceChildren(h('p', { class: 'err', text: 'Could not load this section. Please refresh the page.' }));

// Theme
const root = document.documentElement;
try { const t = localStorage.getItem('theme'); if (t) root.dataset.theme = t; } catch (e) {}
document.addEventListener('click', e => {
  if (!e.target.closest('#theme')) return;
  const dark = getComputedStyle(root).colorScheme === 'dark';
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
});

const NS = 'http://www.w3.org/2000/svg';
const PATHS = {
  github: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  linkedin: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'
};
const icon = n => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(NS, 'path'); p.setAttribute('d', PATHS[n]); s.append(p); return s; };
const ext = (href, name, label) => h('a', { class: 'ext', href, target: '_blank', rel: 'noopener noreferrer' }, icon(name), label);

const fact = f => h('div', { class: 'fact' }, f.big, h('small', { text: f.small }));
function projectRow(p, i, full) {
  const body = [h('h3', {}, p.title, h('span', { class: 'pill', text: p.status })), h('div', { class: 'stack', text: p.stack.join(', ') }), h('p', { text: p.summary })];
  if (full) body.push(h('ul', {}, p.bullets.map(b => h('li', { text: b }))));
  if (p.github) body.push(h('p', {}, ext(p.github, 'github', 'GitHub repository')));
  return h('article', { class: 'row', id: p.id }, h('span', { class: 'tag', text: '[' + (i + 1) + ']' }), h('div', {}, body), fact(p.fact));
}
function expRow(x, i) {
  return h('article', { class: 'row', id: x.id }, h('span', { class: 'tag', text: '[' + (i + 1) + ']' }),
    h('div', {}, h('h3', { text: x.role }), h('div', { class: 'meta', text: `${x.org}, ${x.place}, ${x.period}` }), h('p', { text: x.summary }), h('ul', {}, x.bullets.map(b => h('li', { text: b })))), fact(x.fact));
}
const jumpToHash = () => { if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView({ block: 'center' }); } };

const pages = {
  async home() {
    const box = $('#featured');
    try { const ps = await get('/api/projects'); box.replaceChildren(...ps.slice(0, 3).map((p, i) => projectRow(p, i, false))); } catch (e) { fail(box); }
    const out = $('#answer'), input = $('#q');
    async function ask(q) {
      if (!q.trim()) return;
      out.replaceChildren(h('p', { class: 'none', text: 'Searching my notes…' }));
      try {
        const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q }) });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Something went wrong.');
        out.replaceChildren(h('p', { class: d.found ? '' : 'none', text: d.answer }),
          ...d.sources.map(s => h('div', { class: 'hit' }, h('small', { text: s.title }), h('p', {}, s.text, h('a', { class: 'cite', href: s.link, 'aria-label': 'Open source ' + s.n, text: '[' + s.n + ']' })))));
      } catch (err) { out.replaceChildren(h('p', { class: 'err', text: err.message })); }
    }
    $('#ask').addEventListener('submit', e => { e.preventDefault(); ask(input.value); });
    ['How did you evaluate DocuMind?', 'Tell me about FinVoice', 'Tell me about your Oracle internship', 'Do you know Redis?'].forEach(t =>
      $('#chips').append(h('li', {}, h('button', { type: 'button', text: t}))));
    $('#chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { input.value = b.textContent; ask(b.textContent); } });
  },
  async experience() {
    const box = $('#list');
    try { const xs = await get('/api/experience'); box.replaceChildren(...xs.map(expRow)); jumpToHash(); } catch (e) { fail(box); }
  },
  async projects() {
    const box = $('#list');
    try { const ps = await get('/api/projects'); box.replaceChildren(...ps.map((p, i) => projectRow(p, i, true))); jumpToHash(); } catch (e) { fail(box); }
  },
  async skills() {
    const box = $('#list');
    try {
      const [gs, pr] = await Promise.all([get('/api/skills'), get('/api/profile')]);
      box.replaceChildren(...gs.map(g => h('div', { class: 'group' }, h('h3', { text: g.name }), h('p', { text: g.items.join(', ') }))));
      $('#edu').replaceChildren(...pr.education.map(t => h('li', { text: t })));
      $('#ach').replaceChildren(...pr.achievements.map(t => h('li', { text: t })));
    } catch (e) { fail(box); }
  },
  contact() {
    const form = $('#contact-form'), status = $('#status');
    get('/api/profile').then(p => { $('#links').replaceChildren(h('a', { href: 'mailto:' + p.email, text: p.email }), h('br'), ext(p.github, 'github', 'GitHub'), ' ', ext(p.linkedin, 'linkedin', 'LinkedIn')); }).catch(() => {});
    form.addEventListener('submit', async e => {
      e.preventDefault();
      status.textContent = 'Sending…';
      try {
        const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Could not send your message.');
        status.textContent = 'Message sent. Thank you, I’ll reply by email.'; form.reset();
      } catch (err) { status.textContent = err.message; }
    });
  }
};
get('/api/profile').then(pr => { const f = $('#flinks'); if (f) f.replaceChildren(ext(pr.github, 'github', 'GitHub'), ext(pr.linkedin, 'linkedin', 'LinkedIn')); }).catch(() => {});
const page = document.body.dataset.page;
if (pages[page]) pages[page]();
