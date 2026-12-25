// Every topic must have all of its pieces, and nothing private or blocked may slip into the page.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html'), app = read('app.js'), { SKILLS } = require('../math.js'), LESSONS = new Function(read('lessons.js') + ';return LESSONS')(), DEEP = new Function(read('deep.js') + ';return DEEP')();
let bad = 0; const need = (what, pass) => { if (!pass) { console.log('FAIL', what); bad++; } };
const TOPICS = new Function('return ' + app.match(/TOPICS = (\[[^\]]*\])/)[1])();
for (const id of [...TOPICS, 'launch', 'catch', 'arm']) {
  need(`${id}: section`, html.includes(`id="v-${id}"`)); need(`${id}: menu link`, html.includes(`<a href="#${id}">`)); need(`${id}: practice box`, html.includes(`data-q="${id}"`)); need(`${id}: 7-step derivation`, DEEP[id]?.steps.length === 7);
  const sk = SKILLS.filter(s => s.topic === id); need(`${id}: basic problems`, sk.filter(s => !s.adv).length >= 3); need(`${id}: advanced problem`, sk.some(s => s.adv));
  if (!TOPICS.includes(id)) continue;
  for (const p of ['g', 'f', 'o', 'c', 't']) need(`${id}: #${p}-${id}`, html.includes(`id="${p}-${id}"`)); need(`${id}: front-page tile`, html.split(`<a href="#${id}">`).length > 2);
  need(`${id}: 4 lesson questions`, LESSONS[id]?.length === 4 && LESSONS[id].every(q => q.opts[q.ok] && q.why)); for (const t of ['START', 'CONTROLS', 'PRESETS', 'DRAW']) need(`${id}: in ${t}`, new RegExp(`const ${t} = \\{[\\s\\S]*?\\n  ${id}[:(]`).test(app));
}
need('arm: lesson', LESSONS.arm.length === 4 && LESSONS.arm.every(q => q.opts[q.ok] && q.why) && html.includes('id="g-arm"') && html.includes('id="t-arm"')); need('about page', html.includes('id="v-about"') && html.includes('<a href="#about">'));
const twice = l => l.filter((v, i) => l.indexOf(v) !== i); need('ids used twice: ' + twice([...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1])), !twice([...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1])).length); need('problem ids used twice', !twice(SKILLS.map(s => s.id)).length);
const ctl = [...app.slice(app.indexOf('const CONTROLS'), app.indexOf('const PRESETS')).matchAll(/\['(\w+)', '/g)].map(m => m[1]); { const made = ctl.flatMap(k => ['n-' + k, 'r-' + k]), hit = [...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]).filter(k => made.includes(k)); need('ids that clash with topic sliders: ' + hit, !hit.length); }
need('control keys used twice: ' + twice(ctl), !twice(ctl).length);
for (const [, f] of html.matchAll(/<script src="([^"]+)"/g)) need('script file ' + f, fs.existsSync(path.join(root, f))); need('search description under 600 characters', html.match(/claude:search" content="([^"]*)"/)[1].length < 600);
for (const f of fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f))) need(`${f}: no alert, confirm or prompt`, !/(^|[^.\w])(alert|confirm|prompt)\(/.test(read(f)));
console.log(TOPICS.length, 'topics,', SKILLS.length, 'problem types'); console.log('mismatches', bad); process.exitCode = bad ? 1 : 0;
