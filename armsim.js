// Three-joint robot arm: base turn (psi), shoulder and elbow. SI units, y up. No graphics.
// a and b are the upper and lower arm's angles above horizontal, so the elbow joint's own angle is b - a.
const AR = {
  h: .46, L1: .5, L2: .42, tool: .14, g: 9.81, // shoulder height, link lengths, gripper length
  m1: 8, me: 3, m2: 4, mg: 1, J: .5, // upper arm, elbow motor, lower arm, gripper; base inertia
  late: 20, fric: 1.5, max: [120, 170, 75], // control delay (steps of 1 ms), joint friction (N·m·s), torque limits (N·m): base, shoulder, elbow
  I: [2.6, 3.4, .55], // typical inertia each motor sees; the controller's gains are built from these
  lap: 4, circle: { x: .55, y: .5, r: .16 },
};
const armMass = load => { const mt = AR.mg + load, { m1, me, m2, L1, L2, g } = AR; return { A: m1 * L1 * L1 / 3 + (me + m2 + mt) * L1 * L1, B: m2 * L2 * L2 / 3 + mt * L2 * L2, C: (m2 / 2 + mt) * L1 * L2, ga: g * (m1 / 2 + me + m2 + mt) * L1, gb: g * (m2 / 2 + mt) * L2 }; };
const armTip = q => { const r = AR.L1 * Math.cos(q[1]) + AR.L2 * Math.cos(q[2]); return [r * Math.cos(q[0]), AR.h - AR.tool + AR.L1 * Math.sin(q[1]) + AR.L2 * Math.sin(q[2]), r * Math.sin(q[0])]; };
// Joint angles for a tip position. up = 1 puts the elbow above the line to the wrist, -1 below. near keeps the base from unwinding.
function armIK([x, y, z], up = 1, near = 0) {
  const r = Math.hypot(x, z), v = y + AR.tool - AR.h, d = Math.hypot(r, v), lo = Math.abs(AR.L1 - AR.L2) + .004, hi = AR.L1 + AR.L2 - .0004, D = Math.min(hi, Math.max(lo, d));
  const line = d > 1e-9 ? Math.atan2(v, r) : Math.PI / 2, a = line + up * Math.acos(Math.min(1, Math.max(-1, (AR.L1 ** 2 + D * D - AR.L2 ** 2) / (2 * AR.L1 * D)))), k = D / (d || 1), wr = (d > 1e-9 ? r * k : 0) - AR.L1 * Math.cos(a), wv = (d > 1e-9 ? v * k : D) - AR.L1 * Math.sin(a), b = Math.atan2(wv, wr);
  let psi = r > 1e-6 ? Math.atan2(z, x) : near; psi += 2 * Math.PI * Math.round((near - psi) / 2 / Math.PI); return { q: [psi, a, b], ok: d <= hi + 1e-6 && d >= lo - 1e-6, far: d > hi };
}
// Torque each motor needs just to hold still
const armHold = (q, load) => { const m = armMass(load), Ga = m.ga * Math.cos(q[1]), Gb = m.gb * Math.cos(q[2]); return [0, Ga + Gb, Gb]; };
// Longest and shortest axis of the tip's speed ellipse in the arm's own plane, for 1 rad/s of joint speed, and the angle of the longest
function armEllipse(q) {
  const { L1, L2 } = AR, J = [[-L1 * Math.sin(q[1]) - L2 * Math.sin(q[2]), -L2 * Math.sin(q[2])], [L1 * Math.cos(q[1]) + L2 * Math.cos(q[2]), L2 * Math.cos(q[2])]];
  const p = J[0][0] ** 2 + J[0][1] ** 2, s = J[0][0] * J[1][0] + J[0][1] * J[1][1], t = J[1][0] ** 2 + J[1][1] ** 2, m = (p + t) / 2, d = Math.hypot((p - t) / 2, s); return { long: Math.sqrt(m + d), short: Math.sqrt(Math.max(0, m - d)), dir: .5 * Math.atan2(2 * s, p - t) };
}
const ARM_PICK = [[.5, -.42], [.5, .42]], ease = u => u * u * u * (10 - 15 * u + 6 * u * u);
// Where each job wants the tip at time t
function armPath(job, t) {
  if (job === 'circle') { const c = AR.circle, w = 2 * Math.PI * t / AR.lap; return [c.x, c.y + c.r * Math.cos(w), c.r * Math.sin(w)]; }
  if (job === 'over') { const u = t % 6, k = u < 3 ? ease(u / 3) : 1 - ease(u / 3 - 1); return [.05, .72, -.4 + .8 * k]; }
  if (job === 'pick') { const u = t % 10, side = u < 5 ? 0 : 1, v = u % 5, A = ARM_PICK[side], B = ARM_PICK[1 - side], lo = .1, hi = .42, k = v < .9 ? 0 : v < 3.4 ? ease((v - .9) / 2.5) : 1, y = v < .9 ? lo + (hi - lo) * ease(v / .9) : v < 3.4 ? hi : v < 4.3 ? hi + (lo - hi) * ease((v - 3.4) / .9) : lo; const p = Math.atan2(A[1], A[0]) + k * (Math.atan2(B[1], B[0]) - Math.atan2(A[1], A[0])), r = Math.hypot(...A); return [r * Math.cos(p), y, r * Math.sin(p)]; }
  return null;
}
function newArm(target = [.55, .45, .2], o = {}) {
  const i = armIK(target, o.up ?? 1); return { t: 0, q: [...i.q], w: [0, 0, 0], tau: armHold(i.q, o.load || 0), line: [], cmd: [...target], cv: [0, 0, 0], des: [...i.q], job: 'drag', jt: 0, err: 0, worst: 0, laps: 0, lapWorst: 0, top: [0, 0, 0], wild: 0, stopped: false, ok: i.ok, far: i.far };
}
// One control and physics step. Always use dt = .001. c: { target, stiff (rad/s), damp (ratio), comp, load, up, job }
function armStep(s, c, dt) {
  if (s.stopped) return;
  if (c.job !== s.job) { s.job = c.job; s.jt = 0; s.worst = s.laps = 0; s.wait = 1.6; s.lapWorst = 0; }
  // Where the tip should be. Every move is smoothed, as a real controller would do.
  let goal = c.target; if (s.job !== 'drag') { if (s.wait > 0) { s.wait -= dt; goal = armPath(s.job, 0); } else { s.jt += dt; goal = armPath(s.job, s.jt); } }
  if (s.job !== 'drag' && s.wait <= 0) { for (let i = 0; i < 3; i++) { s.cv[i] = (goal[i] - s.cmd[i]) / dt; s.cmd[i] = goal[i]; } } else for (let i = 0; i < 3; i++) { s.cv[i] += (49 * (goal[i] - s.cmd[i]) - 14 * s.cv[i]) * dt; s.cmd[i] += s.cv[i] * dt; }
  const k = armIK(s.cmd, c.up, s.des[0]); s.ok = k.ok; s.far = k.far; const wd = k.q.map((v, i) => Math.max(-14, Math.min(14, (v - s.des[i]) / dt))); s.des = k.q;
  // Motors: a spring and a damper on each joint, acting on where the arm was 20 ms ago
  const q = s.q, w = s.w, e = [s.des[0] - q[0], s.des[1] - q[1], s.des[2] - s.des[1] - q[2] + q[1]], ed = [wd[0] - w[0], wd[1] - w[1], wd[2] - wd[1] - w[2] + w[1]], hold = c.comp ? armHold(q, 0) : [0, 0, 0], now = [0, 0, 0];
  for (let i = 0; i < 3; i++) { const want = AR.I[i] * (c.stiff ** 2 * e[i] + 2 * c.damp * c.stiff * ed[i]) + hold[i]; now[i] = Math.max(-AR.max[i], Math.min(AR.max[i], want)); }
  s.line.push(now); if (s.line.length > AR.late) s.tau = s.line.shift();
  const m = armMass(c.load), ca = Math.cos(q[1]), sa = Math.sin(q[1]), cb = Math.cos(q[2]), sb = Math.sin(q[2]), cd = Math.cos(q[1] - q[2]), sd = Math.sin(q[1] - q[2]), f = AR.fric, fe = f * (w[2] - w[1]);
  const I0 = AR.J + m.A * ca * ca + m.B * cb * cb + 2 * m.C * ca * cb, dI = -2 * (m.A * ca * sa * w[1] + m.B * cb * sb * w[2] + m.C * (sa * cb * w[1] + ca * sb * w[2]));
  const Ra = s.tau[1] - s.tau[2] - f * w[1] + fe - m.ga * ca - m.C * sd * w[2] ** 2 - w[0] ** 2 * (m.A * sa * ca + m.C * sa * cb), Rb = s.tau[2] - fe - m.gb * cb + m.C * sd * w[1] ** 2 - w[0] ** 2 * (m.B * sb * cb + m.C * ca * sb);
  // The floor pushes back if the gripper or its load touches it
  const low = (c.load ? .095 : .01) - armTip(q)[1]; let Fa = 0, Fb = 0; if (low > 0) { const F = Math.max(0, 8000 * low - 250 * (AR.L1 * ca * w[1] + AR.L2 * cb * w[2])); Fa = F * AR.L1 * ca; Fb = F * AR.L2 * cb; }
  const X = m.C * cd, det = m.A * m.B - X * X; w[0] += (s.tau[0] - f * w[0] - dI * w[0]) / I0 * dt; w[1] += (m.B * (Ra + Fa) - X * (Rb + Fb)) / det * dt; w[2] += (m.A * (Rb + Fb) - X * (Ra + Fa)) / det * dt; for (let i = 0; i < 3; i++) q[i] += w[i] * dt;
  s.t += dt; const tip = armTip(q), want = armTip(s.des); s.err = Math.hypot(tip[0] - want[0], tip[1] - want[1], tip[2] - want[2]); const j = [Math.abs(w[0]), Math.abs(w[1]), Math.abs(w[2] - w[1])]; for (let i = 0; i < 3; i++) s.top[i] = Math.max(j[i], s.top[i] * (1 - dt * .6));
  // Emergency stop when it has clearly shaken itself out of control
  s.wild = s.err > .3 && Math.max(j[1], j[2]) > 5 ? s.wild + dt : Math.max(0, s.wild - dt * .2); if (s.wild > .12) { s.stopped = true; s.w = [0, 0, 0]; }
  if (s.job === 'circle' && s.wait <= 0) { s.worst = Math.max(s.worst, s.err); if (s.jt >= (s.laps + 1) * AR.lap) { s.laps++; s.lapWorst = s.worst; s.worst = 0; } }
}
if (typeof module !== 'undefined') module.exports = { AR, armMass, armTip, armIK, armHold, armEllipse, armPath, newArm, armStep };
