// Small retrieval-augmented Q&A over my own data (BM25 + light synonym expansion).
// It only answers from the notes below and says so when it has nothing relevant.
const profile = require('./data/profile.json');
const projects = require('./data/projects.json');
const experience = require('./data/experience.json');
const skills = require('./data/skills.json');

const STOP = new Set('a an the of to in on for and or is are was were how did do does you your i me my what which with about it this that tell can have has be at as by from who why when where'.split(' '));
const SYN = {
  intern: ['internship', 'oracle', 'experience'], school: ['education'], college: ['education'],
  university: ['education'], degree: ['education'], cgpa: ['education'], study: ['education'],
  award: ['achievements'], achievement: ['achievements'], rank: ['achievements'], hackathon: ['achievements'],
  skill: ['skills'], tech: ['skills'], stack: ['skills'], tools: ['skills'],
  work: ['experience'], job: ['experience'], built: ['project'], build: ['project'], projects: ['project'],
  building: ['project'], now: ['project'], current: ['project'], currently: ['project'], latest: ['project'],
  contact: ['email'], reach: ['email'], hire: ['email'], evaluate: ['evaluation', 'benchmark'], evaluated: ['evaluation', 'benchmark'],
  metrics: ['evaluation'], accuracy: ['evaluation'], leader: ['led', 'lead'], team: ['led', 'lead']
};
const stem = w => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w);
const tokens = s => s.toLowerCase().replace(/[^a-z0-9+#@.\- ]/g, ' ').split(/\s+/).map(w => w.replace(/^[.\-]+|[.\-]+$/g, '')).filter(w => w && !STOP.has(w));
const norm = s => tokens(s).map(stem);

const chunks = [];
const add = (label, link, text, extra = '') => chunks.push({ label, link, text, toks: norm(label + ' ' + text + ' ' + extra) });

add('About me', '/', profile.about, 'about summary introduction');
profile.education.forEach(e => add('Education', '/skills', e, 'education school college university degree'));
profile.achievements.forEach(a => add('Achievements', '/skills', a, 'achievements awards leadership'));
projects.forEach(p => {
  add(p.title, '/projects#' + p.id, `${p.title} (${p.status}). ${p.summary}`, 'project');
  add(p.title, '/projects#' + p.id, `${p.title} uses ${p.stack.join(', ')}.${p.github ? ' Source code: ' + p.github : ''}`, 'project stack technologies built with');
  p.bullets.forEach(b => add(p.title, '/projects#' + p.id, b, 'project ' + p.status));
});
experience.forEach(x => {
  add(`${x.org}: ${x.role}`, '/experience#' + x.id, `${x.role} at ${x.org}, ${x.place}, ${x.period}. ${x.summary}`, 'experience work internship');
  x.bullets.forEach(b => add(`${x.org}: ${x.role}`, '/experience#' + x.id, b, 'experience work internship'));
});
skills.forEach(g => add('Skills: ' + g.name, '/skills', `${g.name}: ${g.items.join(', ')}.`, 'skills technologies'));
add('Contact', '/contact', `You can reach me at ${profile.email}, on GitHub or on LinkedIn, or use the contact form.`, 'contact email hire reach github linkedin');

// BM25 index
const N = chunks.length, K1 = 1.5, B = 0.75;
const avgdl = chunks.reduce((a, c) => a + c.toks.length, 0) / N;
const df = new Map();
chunks.forEach(c => new Set(c.toks).forEach(t => df.set(t, (df.get(t) || 0) + 1)));
const idf = t => Math.log(1 + (N - (df.get(t) || 0) + 0.5) / ((df.get(t) || 0) + 0.5));

function expand(q) {
  const base = tokens(q);
  const extra = base.flatMap(t => SYN[t] || []);
  return [...new Set([...base, ...extra].map(stem))];
}

const MIN_SCORE = 2.2;
function search(question, k = 4) {
  const q = expand(question);
  const scored = chunks.map(c => {
    const tf = new Map();
    c.toks.forEach(t => tf.set(t, (tf.get(t) || 0) + 1));
    let s = 0;
    for (const t of q) {
      const f = tf.get(t);
      if (f) s += idf(t) * (f * (K1 + 1)) / (f + K1 * (1 - B + B * c.toks.length / avgdl));
    }
    return { c, s };
  }).filter(x => x.s > 0).sort((a, b) => b.s - a.s);

  if (!scored.length || scored[0].s < MIN_SCORE) {
    return { found: false, answer: "That isn't in my notes, so I won't guess. Try asking about my projects, my Oracle internship, my skills or my education.", sources: [] };
  }
  const seen = new Set(), sources = [];
  for (const { c } of scored) {
    if (seen.has(c.text)) continue;
    seen.add(c.text);
    sources.push({ n: sources.length + 1, title: c.label, link: c.link, text: c.text });
    if (sources.length === k) break;
  }
  return { found: true, answer: 'Here is what my notes say:', sources };
}
module.exports = { search };
