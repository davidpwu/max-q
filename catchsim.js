// Landing a ship in a tower's arms, in one vertical plane, SI units. x: distance from the catch point, + away from the tower.
// y: height of the center of mass. th: nose angle from vertical, + away from the tower. The ship starts belly-down, th = -90°.
const CV = { g: 9.80665, dry: 120e3, len: 50, rad: 4.5, cg: 20, pin: 38, rail: 75, Tmax: 6.9e6, one: 2.3e6, min: .4, isp: 330, gim: 15 * Math.PI / 180, side: 520, axial: 75, soft: 1.5, x0: 193,
  ok: { v: 3.5, vx: 1.5, x: 3, th: 5 * Math.PI / 180 } };
CV.K = { floor: 4.6, early: 2.12, lead: .58, p: 5, d: 3.62, max: 6.2, a: 2.66, w: 3.27, top: 6.1 }; // steering gains, tuned over many simulated landings
CV.M = [.03, .94, 15.6, .4, .32, .68]; // hand steering: drift speeds and how firmly it holds a spot
CV.hang = CV.rail - CV.pin; // height of the engine end when it hangs from the arms
CV.tMin = CV.one * CV.min / CV.Tmax;
const airAt = h => 1.225 * Math.exp(-Math.max(0, h) / 8500), clampTo = (v, a, b) => Math.min(b, Math.max(a, v));

function newCatch(fuel = 22e3, wind = 0, seed = 0) {
  const s = { status: 'ready', t: 0, x: CV.x0 + seed * 14, y: 1500 + CV.hang + CV.cg, vx: 0, vy: -72, th: -Math.PI / 2, om: 0, prop: fuel, fuel0: fuel, wind, lit: false, T: 0, thr: 0, gimbal: 0, arms: 0, engines: 0, events: [], log: [], used: 0, dv: 0, grav: 0, tLit: null, dLit: null, gee: 1, why: '', dry: false };
  return measure(s);
}
function measure(s) { // everything the page shows
  s.m = CV.dry + s.prop; s.h = s.y - CV.cg; s.d = s.h - CV.hang; s.v = -s.vy; s.W = s.m * CV.g;
  const flip = s.lit ? Math.max(0, Math.abs(s.th) - .35) * 2 : 3.1, d = Math.max(.5, s.d - Math.max(0, s.v) * flip), vc = CV.soft;
  s.need = s.d <= 0 ? 0 : (s.v > vc ? CV.g + (s.v ** 2 - vc ** 2) / 2 / d : CV.g * (1 - .06 * (vc - s.v))) * s.m / CV.Tmax; return s;
}
const mark = (s, id, more) => { if (!s.events.some(e => e.id === id)) s.events.push({ id, t: s.t, ...more }); };
function light(s) { if (s.status !== 'fly' || s.lit || s.dry) return false; s.lit = true; s.tLit = s.t; s.dLit = s.d; s.vLit = s.v; mark(s, 'lit'); return true; }

// c: { mode: 'auto' | 'assist' | 'manual', throttle: 0..1, lean: -1..1 }
function catchStep(s, c, dt) {
  if (s.status === 'ready') s.status = 'fly'; if (s.status !== 'fly') return s;
  const g = CV.g, m = s.m, I = m * CV.len ** 2 / 12, sin = Math.sin(s.th), cos = Math.cos(s.th), ux = s.vx - s.wind, uy = s.vy, rho = airAt(s.y);
  // Air: broad side and end-on drag, each along its own axis of the ship
  const along = ux * sin + uy * cos, across = ux * cos - uy * sin, Fa = -.5 * rho * CV.axial * along * Math.abs(along), Fn = -.5 * rho * CV.side * across * Math.abs(across), Ax = Fa * sin + Fn * cos, Ay = Fa * cos - Fn * sin;
  if (c.mode === 'auto' && !s.lit && s.d < 540) light(s);
  // Guidance: where to point
  let want = -Math.PI / 2; const up = s.lit && Math.abs(s.th) < .5;
  if (s.lit) { const K = CV.K, tgo = Math.max(K.floor, 2 * s.d / (Math.max(0, s.v) + 1.5) - K.early), at = (s.T * sin + Ax) / m, xp = s.x + s.vx * K.lead, vp = s.vx + at * K.lead, hold = c.lean ? c.lean * clampTo(s.d * CV.M[0], CV.M[1], CV.M[2]) : clampTo(CV.M[3] * ((s.ref ?? xp) - xp), -3, 3), ax = clampTo(c.mode === 'manual' ? CV.M[4] * (hold - vp) : -K.p * xp / tgo ** 2 - K.d * vp / tgo, -K.max, K.max) - Ax / m, cap = clampTo(s.d / 200, .13, .4); want = clampTo(Math.atan2(ax, Math.max(8, s.T * cos / m)), -cap, cap); if (s.d < 6) want = clampTo(want, -.075, .075); }
  else want += c.mode === 'manual' ? c.lean * .2 : clampTo((s.x - CV.x0) * .004 + s.vx * .02, -.2, .2) * -1;
  if (c.lean || s.ref == null || !s.lit) s.ref = s.x + s.vx * CV.M[5]; // letting go holds this spot
  // Throttle: the engines take a moment to respond
  let cmd = 0; if (s.lit && s.prop > 0) { if (c.mode === 'auto') { const vd = Math.sqrt(CV.soft ** 2 + 2 * 5.5 * Math.max(0, s.d - CV.K.top)), a = s.v > vd * .6 ? 5.5 * Math.min(2, (s.v / vd) ** 2) : 0; cmd = up ? (m * (g + a + 1.1 * (s.v - vd)) - Ay) / CV.Tmax / Math.max(.6, cos) : .45; } else cmd = c.throttle; cmd = clampTo(cmd, CV.tMin, 1); }
  s.thr += (cmd - s.thr) * Math.min(1, dt / .28); if (!s.lit || s.prop <= 0) s.thr = 0; s.T = s.thr * CV.Tmax; const nMin = Math.ceil(s.T / CV.one - 1e-9), nMax = Math.floor(s.T / (CV.one * CV.min) + 1e-9); s.engines = s.T > 0 ? clampTo(Math.abs(s.th) > .6 ? 3 : nMin, 1, Math.max(1, Math.min(3, nMax))) : 0;
  // Turning: engines swivel when lit; flaps do the work while falling
  const al = clampTo((s.lit ? CV.K.a : 1) * (want - s.th) - (s.lit ? CV.K.w : 1.6) * s.om, -.7, .7), lever = CV.cg * s.T; let flap = 0;
  if (s.T > 0) { const gd = clampTo(-Math.asin(clampTo(al * I / lever, -1, 1)), -CV.gim, CV.gim); flap = clampTo(al + lever * Math.sin(gd) / I, -.15, .15); s.gimbal += (gd - s.gimbal) * Math.min(1, dt / .1); } else { s.gimbal = 0; flap = clampTo(al, -.25, .25) * Math.min(1, rho * (ux * ux + uy * uy) / 3000); }
  s.flap = flap; const tau = -lever * Math.sin(s.gimbal), om1 = s.om + (tau / I + flap) * dt; s.th += (s.om + om1) / 2 * dt; s.om = om1;
  // Motion
  const dir = s.th + s.gimbal, ax = (s.T * Math.sin(dir) + Ax) / m, ay = (s.T * Math.cos(dir) + Ay) / m - g; s.x += s.vx * dt + ax * dt * dt / 2; s.y += s.vy * dt + ay * dt * dt / 2; s.vx += ax * dt; s.vy += ay * dt; s.gee = Math.hypot(ax, ay + g) / g; s.drag = Math.hypot(Ax, Ay); s.ax = ax; s.ay = ay;
  const burn = Math.min(s.prop, s.T / (CV.isp * g) * dt); s.prop -= burn; s.used += burn; if (s.T > 0) { s.dv += s.T / m * dt; s.grav += g * dt; } s.t += dt; const was = s.d; measure(s);
  if (s.lit && s.prop <= 0 && !s.dry) { s.dry = true; s.lit = false; s.T = s.thr = 0; mark(s, 'dry'); }
  if (s.lit && Math.abs(s.th) < .12) mark(s, 'up'); if (s.d < 90 && s.lit && Math.abs(s.x) < 9) { s.arms = Math.min(1, s.arms + dt / 2.6); mark(s, 'arms'); }
  if (!s.log.length || s.t - s.log.at(-1)[0] > .2) s.log.push([s.t, s.d, s.v, s.thr, s.x]);
  const end = (st, why) => { s.status = st; s.why = why; s.T = 0; s.end = { v: s.v, vx: s.vx, x: s.x, th: s.th }; s.log.push([s.t, s.d, s.v, s.thr, s.x]); };
  if (was > 0 && s.d <= 0) { const k = CV.ok, e = s; if (Math.abs(e.x) <= k.x && e.v <= k.v && Math.abs(e.vx) <= k.vx && Math.abs(e.th) <= k.th && s.arms > .95) { mark(s, 'caught'); end('caught', ''); } else if (Math.abs(e.x) < 16) end('broken', e.v > k.v ? 'fast' : Math.abs(e.x) > k.x ? 'off' : Math.abs(e.vx) > k.vx ? 'sideways' : Math.abs(e.th) > k.th ? 'tilted' : 'arms'); }
  if (s.status === 'fly') { const lo = s.y - Math.abs(Math.cos(s.th)) * CV.cg - Math.abs(Math.sin(s.th)) * CV.rad; if (lo <= 0) end('broken', s.dry ? 'dry' : s.lit ? 'ground' : 'nolight'); else if (s.d < 80 && s.x - CV.rad - Math.max(20 * Math.sin(s.th), -28 * Math.sin(s.th)) < -12.5) end('broken', 'tower'); }
  return s;
}
if (typeof module !== 'undefined') module.exports = { CV, newCatch, catchStep, light, measure };
