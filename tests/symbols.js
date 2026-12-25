// Every letter in every equation, derivation and practice problem must be defined in symbols.js,
// and the live numbers under each equation must agree with the models. Print what each problem shows:  node tests/symbols.js --list
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
for (const f of ['math', 'launchsim', 'catchsim', 'armsim']) for (const [k, v] of Object.entries(require(`../${f}.js`))) if (!(k in global)) global[k] = v;
global.airAt = h => 1.225 * Math.exp(-Math.max(0, h) / 8500);
const { SYMBOLS, LIVE, symDict, equationSymbols, problemSymbols } = require('../symbols.js'), DEEP = new Function(read('deep.js') + ';return DEEP')(), html = read('index.html'), app = read('app.js');
let bad = 0; const fail = (...a) => { console.log('FAIL', ...a); bad++; }, list = process.argv.includes('--list');
const cut = (a, b) => app.slice(app.indexOf(a), app.indexOf(b)), { START, CONTROLS, PRESETS } = new Function(cut('const START', '// key, label') + cut('const CONTROLS', '// topic: [key') + ';return { START, CONTROLS, PRESETS }')();
const PAGES = [...Object.keys(START), 'launch', 'catch', 'arm'];

for (const id of PAGES) {
  const page = html.split(`id="v-${id}"`)[1].split('</section>')[0], eqs = [...page.split('<ul class="eq">')[1].split('</ul>')[0].matchAll(/<b>(.*?)<\/b>/g)].map(m => m[1]), used = new Set();
  if (eqs.length !== SYMBOLS[id].eq.length) fail(id, 'has', eqs.length, 'equations but', SYMBOLS[id].eq.length, 'explanations');
  if (!SYMBOLS[id].math) fail(id, 'does not say what math the derivation needs');
  const check = (what, h, part) => { const miss = [], got = equationSymbols(id, h, part, miss); got.forEach(k => used.add(k)); if (miss.length) fail(id, what, 'undefined:', miss.join(' '), ' in ', h); };
  eqs.forEach((h, i) => { check('recap ' + (i + 1), h); const q = SYMBOLS[id].eq[i]; if (!q?.words || !(q.now || q.eg)) fail(id, 'recap', i + 1, 'needs words, and now or eg'); });
  DEEP[id].steps.forEach((s, i) => check('step ' + (i + 1), s[1], 'deep'));
  for (const [k, v] of Object.entries(SYMBOLS[id].sym)) { if (!used.has(k)) fail(id, 'defines', k, 'but never uses it'); if (!v[0] || !v[1]) fail(id, k, 'needs a meaning and a unit'); if (v[2] && !CONTROLS[id]?.some(c => c[0] === v[2])) fail(id, k, 'names a slider that does not exist:', v[2]); }
}

const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (const s of SKILLS) {
  const miss = new Set(), got = new Set(); let one = '';
  for (let n = 1; n <= 40; n++) { const r = rng(n * 7919), q = s.g((a, b, st) => +(a + st * Math.floor(r() * (Math.round((b - a) / st) + 1))).toFixed(4)), m = [], t = [q.q, q.hint, ...q.steps].join(' ; '); one = t; problemSymbols(s.id, s.topic, t, m).forEach(k => got.add(k)); m.forEach(k => miss.add(k)); }
  if (miss.size) fail(s.id, 'undefined:', [...miss].join(' ')); for (const k of Object.keys(SYMBOLS[s.topic].prob?.[s.id] || {})) if (!got.has(k) && !s.id.startsWith('orbit') && s.id !== 'adv-mission') fail(s.id, 'defines', k, 'but never uses it');
  if (list) console.log(s.id.padEnd(18), [...got].join(' '), '\n   ', one.replace(/<[^>]+>/g, '').slice(0, 260));
}

let n = 0; const tryLive = (id, s, c) => { const r = LIVE[id](s, c); SYMBOLS[id].eq.forEach((q, i) => { if (!q.now) return; let o; try { o = q.now(s, r); } catch (e) { return fail(id, i + 1, e.message); } n++;
  if (/NaN|undefined|Infinity/.test(o[0])) fail(id, 'line', i + 1, o[0], JSON.stringify(s).slice(0, 200)); if (o[2] !== undefined && Math.abs(o[1] - o[2]) > Math.max(1e-9, Math.abs(o[2]) * .004)) fail(id, 'line', i + 1, 'formula', o[1], 'model', o[2], JSON.stringify(s).slice(0, 200)); if (list && s === START[id]) console.log(id, i + 1, o[0]); }); };
const r = rng(4242);
for (const id in START) { tryLive(id, START[id]); PRESETS[id].forEach(p => tryLive(id, { ...START[id], ...p[1] })); for (let k = 0; k < 150; k++) { const s = { ...START[id] }; for (const c of CONTROLS[id]) s[c[0]] = +(c[2] + r() * (c[3] - c[2])).toFixed(3); if (id === 'beams') s.a = Math.min(s.a, s.L); if (id === 'columns') s.wall = Math.min(s.wall, s.dia / 2); tryLive(id, s); } }
{ const s = newFlight(1e4), c = { mode: 'auto', throttle: 1, nudge: 0 }; tryLive('launch', s); for (let i = 0; i < 12000 && !['broken', 'down'].includes(s.status); i++) { step(s, c, .05); if (i % 200 === 0) tryLive('launch', s); } console.log('launch ended:', s.status); }
{ const s = newCatch(); tryLive('catch', s); for (let i = 0; i < 9000 && s.status !== 'caught' && s.status !== 'broken'; i++) { catchStep(s, { mode: 'auto', throttle: 0, lean: 0 }, .01); if (i % 50 === 0) tryLive('catch', s); } tryLive('catch', s); console.log('catch ended:', s.status); }
for (let k = 0; k < 100; k++) { const c = { load: Math.floor(r() * 6), stiff: 5 + r() * 30, damp: r(), comp: true, up: 1, job: 'drag' }; tryLive('arm', newArm([.2 + r() * .5, .2 + r() * .6, r() * .4], c), c); }
console.log(n, 'live lines checked'); console.log('mismatches', bad); process.exitCode = bad ? 1 : 0;
