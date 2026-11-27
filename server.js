const express = require('express');
const path = require('path');
const { search } = require('./rag');
const profile = require('./data/profile.json');
const projects = require('./data/projects.json');
const experience = require('./data/experience.json');
const skills = require('./data/skills.json');

const app = express();
const PORT = process.env.PORT || 3000;
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' });
  next();
});
app.use(express.json({ limit: '10kb' }));

// Tiny in-memory rate limiter (per IP and route)
const hits = new Map();
const limit = (max, windowMs) => (req, res, next) => {
  const key = req.ip + req.path, now = Date.now();
  const recent = (hits.get(key) || []).filter(t => now - t < windowMs);
  if (recent.length >= max) return res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
  recent.push(now); hits.set(key, recent); next();
};
setInterval(() => hits.clear(), 60 * 60 * 1000).unref();

app.get('/healthz', (req, res) => res.send('ok'));
app.get('/api/profile', (req, res) => res.json(profile));
app.get('/api/projects', (req, res) => res.json(projects));
app.get('/api/experience', (req, res) => res.json(experience));
app.get('/api/skills', (req, res) => res.json(skills));

app.post('/api/ask', limit(20, 60 * 1000), (req, res) => {
  const q = String((req.body && req.body.question) || '').trim().slice(0, 300);
  if (q.length < 2) return res.status(400).json({ error: 'Type a question first.' });
  res.json(search(q));
});

app.post('/api/contact', limit(5, 10 * 60 * 1000), async (req, res) => {
  const { name = '', email = '', message = '', website = '' } = req.body || {};
  if (website) return res.json({ ok: true }); // honeypot: bots fill this hidden field
  const n = String(name).trim().slice(0, 100), e = String(email).trim().slice(0, 200), m = String(message).trim().slice(0, 3000);
  if (!n || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) || m.length < 5) {
    return res.status(400).json({ error: 'Please enter your name, a valid email and a message.' });
  }
  console.log(`[contact] ${new Date().toISOString()} from ${n} <${e}>: ${m}`);
  if (process.env.RESEND_API_KEY && process.env.CONTACT_TO) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'Portfolio <onboarding@resend.dev>',
          to: [process.env.CONTACT_TO],
          reply_to: e,
          subject: `Portfolio message from ${n}`,
          text: `${m}\n\nFrom: ${n} <${e}>`
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (!r.ok) console.error('[contact] email failed:', r.status, await r.text());
    } catch (err) { console.error('[contact] email failed:', err.message); }
  }
  res.json({ ok: true });
});

app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'public', '404.html')));
app.listen(PORT, () => console.log(`Portfolio running on port ${PORT}`));
