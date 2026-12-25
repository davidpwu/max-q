// Two-stage launch in the orbital plane, SI units. Round Earth that spins, standard atmosphere, real staging.
const LV = {
  R: 6378137, mu: 3.986004418e14, spin: 408 / 6378137, g0: 9.80665, area: 21.2, // 5.2 m fairing
  s1: { dry: 25600, prop: 395700, Tvac: 8227e3, Tsl: 7607e3, isp: 311 },
  s2: { dry: 4000, prop: 107500, Tvac: 981e3, Tsl: 700e3, isp: 348 },
  fairing: 1900, qMax: 37e3, qaMax: 500e3, // Pa, Pa·deg: air loads that break this rocket
  minThrottle: .4, target: 200e3, orbitFloor: 140e3,
};
const ATM = [[0, 288.15, -.0065, 101325], [11e3, 216.65, 0, 22632.1], [20e3, 216.65, .001, 5474.89], [32e3, 228.65, .0028, 868.019], [47e3, 270.65, 0, 110.906], [51e3, 270.65, -.0028, 66.9389], [71e3, 214.65, -.002, 3.95642], [84852, 186.95, 0, .3734]];
function air(h) {
  h = Math.max(0, h); const H = h < 9e4 ? h * 6356766 / (6356766 + h) : h; let l = ATM[0]; for (const q of ATM) if (H >= q[0]) l = q;
  const [b, T0, L, p0] = l, T = Math.max(180, T0 + L * (H - b)), k = .0341632, p = L ? p0 * (T / T0) ** (-k / L) : p0 * Math.exp(-k * (H - b) / T0);
  return { p, T, rho: p / (287.053 * T), a: Math.sqrt(1.4 * 287.053 * T) };
}
const dragCoef = M => M < .8 ? .28 : M < 1.1 ? .28 + .27 * (M - .8) / .3 : .24 + .31 * Math.exp(-(M - 1.1) / 1.3);

function newFlight(payload) {
  const s = { t: 0, x: 0, y: LV.R, vx: 408, vy: 0, stage: 1, prop1: LV.s1.prop, prop2: LV.s2.prop, payload, fairing: true, pitch: 0, throttle: 0, lit: false, relight: 0,
    status: 'pad', why: '', events: [], maxq: { q: 0 }, loss: { ideal: 0, gravity: 0, drag: 0, steer: 0, back: 0 }, log: [], path: [] };
  derive(s, 0); return s;
}
const mass = s => s.payload + (s.fairing ? LV.fairing : 0) + LV.s2.dry + s.prop2 + (s.stage === 1 ? LV.s1.dry + s.prop1 : 0);
const say = (s, id, data) => { if (!s.events.some(e => e.id === id)) s.events.push({ id, t: s.t, ...data }); };
function forces(s, throttle) {
  const r = Math.hypot(s.x, s.y), ux = s.x / r, uy = s.y / r, ex = uy, ey = -ux, h = r - LV.R, A = air(h), wx = s.vx - LV.spin * r * ex, wy = s.vy - LV.spin * r * ey, w = Math.hypot(wx, wy);
  const bx = Math.cos(s.pitch) * ux + Math.sin(s.pitch) * ex, by = Math.cos(s.pitch) * uy + Math.sin(s.pitch) * ey; // where the nose points
  const st = s.stage === 1 ? LV.s1 : LV.s2, fuel = s.stage === 1 ? s.prop1 : s.prop2, on = s.lit && fuel > 0 ? throttle : 0, m = mass(s);
  const Tv = on * st.Tvac, T = Math.max(0, Tv - on * (st.Tvac - st.Tsl) * A.p / 101325), q = A.rho * w * w / 2, M = w / A.a, D = q * LV.area * dragCoef(M);
  let alpha = 0; if (w > 20) alpha = Math.atan2(wx * by - wy * bx, wx * bx + wy * by);
  const dx = w > .1 ? wx / w : ux, dy = w > .1 ? wy / w : uy, N = q * LV.area * 2.2 * Math.sin(alpha) * Math.cos(alpha), g = LV.mu / r / r;
  return { r, ux, uy, ex, ey, h, A, w, wx, wy, bx, by, dx, dy, T, Tv, mdot: Tv / (st.isp * LV.g0), q, M, D, N, alpha, g, m,
    ax: (T * bx - D * dx - N * dy) / m - g * ux, ay: (T * by - D * dy + N * dx) / m - g * uy };
}
function derive(s, throttle) {
  const f = forces(s, throttle), v2 = s.vx ** 2 + s.vy ** 2, En = v2 / 2 - LV.mu / f.r, hh = s.x * s.vy - s.y * s.vx, a = -LV.mu / 2 / En, e = Math.sqrt(Math.max(0, 1 + 2 * En * hh * hh / LV.mu ** 2));
  s.h = f.h; s.speed = f.w; s.vin = Math.sqrt(v2); s.vr = s.vx * f.ux + s.vy * f.uy; s.vt = s.vx * f.ex + s.vy * f.ey; s.q = f.q; s.mach = f.M; s.T = f.T; s.D = f.D; s.N = f.N; s.W = f.m * f.g; s.m = f.m; s.alpha = f.alpha;
  s.load = f.q / LV.qMax + Math.abs(f.alpha) * 57.2958 * f.q / LV.qaMax; s.heat = 1.7415e-4 * Math.sqrt(f.A.rho / 1) * f.w ** 3; s.gee = Math.hypot(f.T * f.bx - f.D * f.dx - f.N * f.dy, f.T * f.by - f.D * f.dy + f.N * f.dx) / f.m / LV.g0;
  s.phi = Math.atan2(s.x, s.y); s.down = (s.phi - LV.spin * s.t) * LV.R; s.pAir = f.A.p; s.flight = Math.atan2(f.wx * f.ex + f.wy * f.ey, f.wx * f.ux + f.wy * f.uy); // from vertical
  s.a = a; s.e = e; s.apo = En < 0 ? a * (1 + e) - LV.R : Infinity; s.peri = En < 0 ? a * (1 - e) - LV.R : LV.R; return f;
}
// Steering: tilt with altitude while hugging the airflow, then solve for the burn that ends level at the target altitude.
function autopilot(s) {
  let pitch = 0, throttle = 1; const D = Math.PI / 180;
  if (s.stage === 1) {
    pitch = s.h < 300 ? 0 : 78 * D * Math.min(1, (s.h - 300) / 7e4) ** .6;
    if (s.speed > 60) { const lim = (s.q > 4000 ? 3 : 12) * D; pitch = Math.max(s.flight - lim, Math.min(s.flight + lim, pitch)); }
    if (s.load > .76) throttle = Math.max(LV.minThrottle, 1 - (s.load - .76) * 5);
    if (s.T / s.m > 4 * LV.g0) throttle = Math.max(LV.minThrottle, s.throttle * 4 * LV.g0 * s.m / s.T);
  } else {
    const ve = LV.s2.isp * LV.g0, acc = LV.s2.Tvac / s.m, r = LV.R + s.h, vc = Math.sqrt(LV.mu / (LV.R + LV.target)), need = Math.max(30, vc - s.vt), go = Math.max(8, ve / acc * (1 - Math.exp(-need / ve)));
    const up = 6 * (LV.target - s.h) / go ** 2 - 4 * s.vr / go + LV.mu / r / r - s.vt ** 2 / r; pitch = Math.acos(Math.max(-.35, Math.min(.85, up / acc)));
  }
  return { pitch, throttle };
}
function stageNow(s) {
  if (s.status !== 'fly' || s.stage !== 1) return false;
  s.stage = 2; s.lit = false; s.relight = s.t + 3; say(s, 'sep', { v: s.speed, h: s.h, left: s.prop1 }); return true;
}
// ctrl: { mode: 'auto' | 'assist' | 'manual', throttle, pitch }
function step(s, ctrl, dt) {
  if (s.status === 'broken' || s.status === 'down') return;
  if (s.status === 'pad') { s.status = 'fly'; s.lit = true; say(s, 'go'); }
  const ap = autopilot(s), done = s.status === 'orbit';
  if (!done) {
    let th = ctrl.mode === 'auto' ? ap.throttle : ctrl.throttle; if (th > 0) th = Math.max(LV.minThrottle, th); s.throttle = th;
    // Manual: nudge steers; hands off, the first stage follows the airflow (a gravity turn) and the second holds its angle.
    if (ctrl.mode === 'manual') { if (ctrl.nudge) ctrl.pitch = s.pitch + ctrl.nudge * .2; else if (s.stage === 1 && s.speed > 60) ctrl.pitch = s.flight; else if (ctrl.was) ctrl.pitch = s.pitch; ctrl.was = ctrl.nudge; }
    const want = ctrl.mode === 'manual' ? ctrl.pitch : ap.pitch, rate = (s.stage === 1 ? 4 : 6) * Math.PI / 180 * dt; s.pitch += Math.max(-rate, Math.min(rate, want - s.pitch));
    if (s.stage === 1 && s.prop1 <= 0) { say(s, 'meco'); if (ctrl.mode === 'auto') stageNow(s); }
    if (s.stage === 2 && !s.lit && s.t >= s.relight) { s.lit = true; say(s, 'ses'); }
  } else { s.throttle = 0; s.pitch += (s.flight - s.pitch) * Math.min(1, dt * .2); }
  const th = done ? 0 : s.throttle, f = forces(s, th);
  if (s.h <= .5 && f.ax * f.ux + f.ay * f.uy + (LV.spin * f.r) ** 2 / f.r <= 0 && s.speed < 1) { const a = LV.spin * (s.t + dt); s.x = LV.R * Math.sin(a); s.y = LV.R * Math.cos(a); s.vx = 408 * Math.cos(a); s.vy = -408 * Math.sin(a); }
  else { // midpoint rule
    const mid = { ...s, x: s.x + s.vx * dt / 2, y: s.y + s.vy * dt / 2, vx: s.vx + f.ax * dt / 2, vy: s.vy + f.ay * dt / 2 }, g = forces(mid, th);
    s.x += mid.vx * dt; s.y += mid.vy * dt; s.vx += g.ax * dt; s.vy += g.ay * dt;
    const L = s.loss, cosd = f.bx * f.dx + f.by * f.dy; L.ideal += f.Tv / f.m * dt; L.back += (f.Tv - f.T) / f.m * dt; L.steer += f.T / f.m * (1 - cosd) * dt; L.drag += f.D / f.m * dt; L.gravity += f.g * (f.dx * f.ux + f.dy * f.uy) * dt;
  }
  const burn = f.mdot * dt; if (s.stage === 1) s.prop1 = Math.max(0, s.prop1 - burn); else s.prop2 = Math.max(0, s.prop2 - burn);
  s.t += dt; derive(s, th);
  if (s.h > 30) say(s, 'lift', { tw: s.T / s.W });
  if (s.mach > 1 && s.h < 5e4) say(s, 'mach');
  if (s.q > s.maxq.q) s.maxq = { q: s.q, t: s.t, h: s.h, v: s.speed, mach: s.mach }; else if (s.h > 3000 && s.q < .93 * s.maxq.q) say(s, 'maxq', s.maxq);
  if (s.fairing && s.h > 110e3 && s.stage === 2) { s.fairing = false; say(s, 'fair'); }
  if (s.h > 100e3) say(s, 'space');
  if (!s.nextLog || s.t >= s.nextLog) { s.nextLog = s.t + (done ? 30 : 1); if (!done) s.log.push([s.t, s.q, s.h, s.speed]); if (s.path.length < 900) s.path.push([s.x, s.y]); }
  if (s.load > 1 && !done) { s.status = 'broken'; s.why = s.q / LV.qMax > .75 ? 'pressure' : 'angle'; return; }
  if (s.h < -1 || (s.h < 5 && s.vr < -5)) { s.status = 'down'; s.why = 'ground'; return; }
  if (!done && s.peri > (ctrl.mode === 'manual' ? LV.orbitFloor : 185e3) && s.h > LV.orbitFloor) { s.status = 'orbit'; s.lit = false; say(s, 'orbit'); }
  if (!done && s.stage === 2 && s.prop2 <= 0 && s.status === 'fly') { say(s, 'dry'); if (s.vr < 0 && s.h < 6e4) { s.status = 'down'; s.why = 'fuel'; } }
}
const idealDv = payload => { const top = payload + LV.s2.dry + LV.s2.prop + LV.fairing, all = top + LV.s1.dry + LV.s1.prop; return LV.s1.isp * LV.g0 * Math.log(all / (all - LV.s1.prop)) + LV.s2.isp * LV.g0 * Math.log((top - LV.fairing) / (top - LV.fairing - LV.s2.prop)); };
if (typeof module !== 'undefined') module.exports = { LV, air, newFlight, step, stageNow, autopilot, idealDv, dragCoef };
