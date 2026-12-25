// Runs every test at once:  node tests/run.js
// Some tests print the numbers the models give. Those are compared with tests/snapshots.
// If you changed a model on purpose, check the difference, then:  node tests/run.js --update
const { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const SNAP = ['basics', 'cycles-control', 'materials', 'advanced', 'lessons'], update = process.argv.includes('--update');
// Compare long decimals to 9 significant digits: the last few differ between kinds of computer
const lines = t => t.split('\n').map(l => l.replace(/-?\d+\.\d{8,}(e[+-]?\d+)?/gi, x => String(+Number(x).toPrecision(9))));
const run = name => new Promise(done => { const p = spawn(process.execPath, [path.join(__dirname, name + '.js')]); let out = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
  p.on('close', code => { const why = []; if (code) why.push(`exit code ${code}`); for (const l of out.split('\n')) if (/^\s*(FAIL|MISMATCH|TEXT|NaN)\b|mismatches [1-9]|NaN [1-9]|no check|Error/.test(l)) why.push(l.slice(0, 220));
    if (SNAP.includes(name) && !why.length) { const f = path.join(__dirname, 'snapshots', name + '.txt'); if (update) fs.writeFileSync(f, out); else { const old = fs.existsSync(f) ? lines(fs.readFileSync(f, 'utf8')) : [], now = lines(out); for (const l of old) if (!now.includes(l)) why.push('was: ' + l.slice(0, 160)); for (const l of now) if (!old.includes(l)) why.push('now: ' + l.slice(0, 160)); } }
    console.log(why.length ? 'FAIL' : 'pass', name); why.slice(0, 12).forEach(w => console.log('     ' + w)); done(!why.length); }); });
Promise.all(fs.readdirSync(__dirname).filter(f => f.endsWith('.js') && f !== 'run.js').map(f => run(f.slice(0, -3)))).then(r => { const n = r.filter(x => !x).length; console.log(n ? `\n${n} of ${r.length} failed` : `\nAll ${r.length} passed`); process.exitCode = n ? 1 : 0; });
