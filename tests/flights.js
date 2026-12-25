// Flies both 3D simulators without graphics and checks how each flight ends.
const L = require('../launchsim.js'), C = require('../catchsim.js');
let bad = 0; const ok = (name, pass, got) => { console.log(pass ? 'ok' : 'FAIL', name, got ?? ''); if (!pass) bad++; };
const live = s => (s.status === 'ready' || s.status === 'fly') && s.t < 150;
// Tower catch: the autopilot must land every fuel load and wind the sliders allow
{ let won = 0, n = 0; for (let f = 12; f <= 40; f += 2) for (let w = -15; w <= 15; w += 5) for (const z of [-1, 0, 1]) { const s = C.newCatch(f * 1e3, w, z), c = { mode: 'auto', throttle: .5, lean: 0 }; while (live(s)) C.catchStep(s, c, 1 / 60); n++; if (s.status === 'caught') won++; } ok('catch autopilot', won === n, `${won}/${n}`); }
// A person matching the throttle bar with a slow reaction, flipping at different heights
{ const fly = (at, mode) => { const s = C.newCatch(22e3, 0, 0), c = { mode, throttle: .5, lean: 0 }, q = []; let last = 0; while (live(s)) { if (!s.lit && s.d < at && !s.dry) C.light(s); q.push([s.need, s.x, s.vx]); const e = q[Math.max(0, q.length - 19)]; if (s.lit && s.t - last > .24) { last = s.t; c.throttle = Math.min(1, Math.max(.13, e[0])); const p = e[1] + e[2] * 1.5; c.lean = Math.abs(p) < 1.5 ? 0 : -Math.sign(p); } C.catchStep(s, c, 1 / 60); } return s; };
  ok('catch, engines by hand, flip at 520 m', fly(520, 'assist').status === 'caught'); ok('catch, steering by hand, flip at 1000 m', fly(1000, 'manual').status === 'caught'); ok('catch, flip far too late', fly(300, 'assist').status === 'broken'); ok('catch, never lit', fly(-1, 'assist').status === 'broken'); }
// Rocket launch
{ const fly = (load, ctl, dt = .05) => { const s = L.newFlight(load), c = { mode: 'auto', throttle: 1, pitch: 0 }; while (s.t < 1200 && ['pad', 'fly'].includes(s.status)) { ctl && ctl(s, c); L.step(s, c, dt); if (s.vr < 0 && s.h < 9e4 && s.stage === 2 && s.t > 300) break; } return s; };
  const engines = throttle => (s, c) => { c.mode = 'assist'; c.throttle = throttle(s, c); if (s.stage === 1 && s.prop1 <= 0) L.stageNow(s); }, ease = engines((s, c) => s.load > .85 ? .6 : s.load < .7 ? 1 : c.throttle);
  const a = fly(12e3), b = fly(12e3, null, .1), x = a.loss; ok('launch autopilot reaches orbit', a.status === 'orbit'); ok('same result at twice the time step', b.status === 'orbit' && Math.abs(a.prop2 - b.prop2) < 500);
  ok('delta-v losses add up', Math.abs(x.ideal - x.gravity - x.drag - x.steer - x.back - a.speed) < 20); ok('full throttle breaks up', fly(12e3, engines(() => 1)).status === 'broken'); ok('easing off reaches orbit', fly(12e3, ease).status === 'orbit'); ok('22 t challenge can be won', fly(22e3, ease).status === 'orbit');
  const a0 = a.a; for (let i = 0; i < 27000; i++) L.step(a, { mode: 'auto', throttle: 0, pitch: 0 }, .2); ok('orbit holds for 90 minutes', Math.abs(a.a - a0) < 50); }
console.log('mismatches', bad); process.exitCode = bad ? 1 : 0;
