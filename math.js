// Pure engineering functions and practice-problem generators. SI units throughout unless a name says otherwise.
const MATERIALS = {
  steel: { name: 'A36 steel', E: 200e9, sy: 250e6, rho: 7850 },
  alum: { name: '6061-T6 aluminum', E: 69e9, sy: 276e6, rho: 2700 },
  ti: { name: 'Ti-6Al-4V titanium', E: 114e9, sy: 880e6, rho: 4430 },
};

// Euler-Bernoulli beam, rectangular section. Cantilever is fixed at x = 0.
function beam({ type, L, P, a, w, b, h, mat }) {
  const m = MATERIALS[mat], I = b * h ** 3 / 12, EI = m.E * I, cant = type === 'cant';
  a = Math.min(a, L);
  const R = cant ? P + w * L : P * (L - a) / L + w * L / 2;
  const M0 = cant ? -(P * a + w * L * L / 2) : 0;
  const V = x => R - w * x - (x > a ? P : 0);
  const M = x => M0 + R * x - w * x * x / 2 - (x > a ? P * (x - a) : 0);
  const y = x => { // downward positive
    if (cant) return (x <= a ? P * x * x * (3 * a - x) : P * a * a * (3 * x - a)) / (6 * EI)
      + w * x * x * (6 * L * L - 4 * L * x + x * x) / (24 * EI);
    const c = L - a;
    return (x <= a ? P * c * x * (L * L - c * c - x * x) : P * a * (L - x) * (L * L - a * a - (L - x) ** 2)) / (6 * L * EI)
      + w * x * (L ** 3 - 2 * L * x * x + x ** 3) / (24 * EI);
  };
  let Mx = 0, xM = 0, yx = 0;
  const xs = Array.from({ length: 401 }, (_, i) => L * i / 400).concat(a).sort((p, q) => p - q);
  if (!cant && w > 0) { const z = R / w; if (z < a) xs.push(z); const z2 = (R - P) / w; if (z2 > a && z2 < L) xs.push(z2); }
  for (const x of xs) { if (Math.abs(M(x)) > Math.abs(Mx)) { Mx = M(x); xM = x; } yx = Math.max(yx, y(x)); }
  const stress = Math.abs(Mx) * (h / 2) / I;
  return { R, R2: cant ? 0 : P + w * L - R, M0, V, M, y, I, Mmax: Mx, xM, ymax: yx, stress, sf: m.sy / stress, mass: m.rho * b * h * L, a };
}

const isaRho = alt => 1.225 * (1 - 2.25577e-5 * alt) ** 4.2559; // troposphere
const isaA = alt => Math.sqrt(1.4 * 287.05 * (288.15 - 0.0065 * alt));
const WING = { S: 16, W: 10000, e: 0.8, CD0: 0.027 };

// Thin-airfoil theory + lifting-line slope correction; the rounding at stall is a generic shape.
function wing({ alpha, camber, V, alt, AR }) {
  const { S, e, CD0 } = WING, a0 = 2 * Math.PI, slope = a0 / (1 + a0 / (Math.PI * e * AR));
  const aL0 = -2 * camber / 100, CLmax = 1.3 + 0.06 * camber;
  const a1 = aL0 + 0.85 * CLmax / slope, k = slope ** 2 / (0.6 * CLmax), aStall = a1 + 0.3 * CLmax / slope;
  const CLof = deg => {
    const r = deg * Math.PI / 180, d = r - a1;
    if (d <= 0) return slope * (r - aL0);
    const c = 0.85 * CLmax + slope * d - k * d * d;
    return r > aStall ? Math.max(c, 0.65 * CLmax) : c;
  };
  const CL = CLof(alpha), sep = Math.max(0, alpha * Math.PI / 180 - a1);
  const CDi = CL * CL / (Math.PI * e * AR), CD = CD0 + CDi + 4 * sep * sep;
  const rho = isaRho(alt), q = rho * V * V / 2;
  return { CL, CD, CDi, CLof, CLmax, slope, rho, q, L: q * S * CL, D: q * S * CD, LD: CL / CD,
    aStall: aStall * 180 / Math.PI, aL0: aL0 * 180 / Math.PI, stalled: alpha * Math.PI / 180 > aStall,
    Vs: Math.sqrt(2 * WING.W / (rho * S * CLmax)), mach: V / isaA(alt) };
}

const MU = 398600.4418, RE = 6378.137, G0 = 9.80665; // km^3/s^2, km, m/s^2
const vCirc = r => Math.sqrt(MU / r);
const period = a => 2 * Math.PI * Math.sqrt(a ** 3 / MU);
// Two-burn Hohmann transfer; any plane change is combined with the burn at the higher orbit, where it is cheapest.
function hohmann({ h1, h2, inc, isp }) {
  const r1 = RE + h1, r2 = RE + h2, at = (r1 + r2) / 2, v1 = vCirc(r1), v2 = vCirc(r2);
  const vt1 = Math.sqrt(MU * (2 / r1 - 1 / at)), vt2 = Math.sqrt(MU * (2 / r2 - 1 / at));
  const c = Math.cos(inc * Math.PI / 180), mix = (p, q) => Math.sqrt(Math.max(0, p * p + q * q - 2 * p * q * c));
  const up = r2 >= r1, dv1 = up ? Math.abs(vt1 - v1) : mix(vt1, v1), dv2 = up ? mix(vt2, v2) : Math.abs(vt2 - v2);
  const dv = dv1 + dv2;
  return { r1, r2, at, e: Math.abs(r2 - r1) / (r1 + r2), v1, v2, vt1, vt2, dv1, dv2, dv, tof: period(at) / 2,
    prop: 1 - Math.exp(-dv * 1000 / (isp * G0)) };
}
function kepler(M, e) { let E = M + e * Math.sin(M); for (let i = 0; i < 30; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; }

// Typical room-temperature values for comparing materials, not for design. E GPa; sy, su MPa; eu, ef strain; K MPa·√m; rho kg/m^3.
// sy: null means brittle: it breaks at su with no yielding. g groups materials that share a stiffness label.
const ALLOYS = {
  mild: { name: '1040 steel', g: 'Steels', E: 207, sy: 290, su: 520, eu: .12, ef: .18, K: 54, rho: 7850 },
  hss: { name: '4340 steel, high strength', short: '4340 steel', g: 'Steels', E: 207, sy: 1420, su: 1550, eu: .05, ef: .12, K: 87, rho: 7850 },
  al2024: { name: '2024-T3 aluminum', short: 'Al 2024', g: 'Aluminum', E: 72, sy: 345, su: 483, eu: .13, ef: .18, K: 44, rho: 2780 },
  al7075: { name: '7075-T6 aluminum', short: 'Al 7075', g: 'Aluminum', E: 71.7, sy: 503, su: 572, eu: .08, ef: .11, K: 24, rho: 2810 },
  ti64: { name: 'Ti-6Al-4V titanium', short: 'Titanium', E: 114, sy: 880, su: 950, eu: .08, ef: .14, K: 55, rho: 4430 },
  cfrp: { name: 'Carbon/epoxy, quasi-isotropic', short: 'Carbon/epoxy', left: 1, E: 55, sy: null, su: 550, K: 30, rho: 1600 },
  alumina: { name: 'Alumina ceramic', short: 'Alumina', E: 380, sy: null, su: 300, K: 4, rho: 3970 },
  spruce: { name: 'Sitka spruce, along the grain', short: 'Spruce', chart: 1, E: 11, su: 76, rho: 430 },
  pmma: { name: 'Acrylic', short: 'Acrylic', chart: 1, E: 2.9, su: 63, rho: 1190 },
};
const GOALS = { // merit index = property^p / density; bigger is lighter
  tieE: { name: 'Stiff tie (in tension)', prop: 'E', p: 1, sym: 'E/ρ' }, beamE: { name: 'Stiff beam (in bending)', prop: 'E', p: 1 / 2, sym: 'E^½/ρ' }, panelE: { name: 'Stiff panel (in bending)', prop: 'E', p: 1 / 3, sym: 'E^⅓/ρ' },
  tieS: { name: 'Strong tie (in tension)', prop: 's', p: 1, sym: 'σ/ρ' }, beamS: { name: 'Strong beam (in bending)', prop: 's', p: 2 / 3, sym: 'σ^⅔/ρ' },
};
const strength = m => m.sy || m.su, propOf = (m, goal) => GOALS[goal].prop === 'E' ? m.E : strength(m), merit = (m, goal) => propOf(m, goal) ** GOALS[goal].p / m.rho;
const breakStrain = m => m.sy ? m.ef : m.su / m.E / 1e3;
// Engineering stress (MPa). Elastic to yield, a smooth hump to the ultimate strength, then necking.
function stressAt(m, e) {
  const E = m.E * 1e3; if (!m.sy) return E * e;
  const ey = m.sy / E; if (e <= ey) return E * e;
  if (e <= m.eu) return m.su - (m.su - m.sy) * ((m.eu - e) / (m.eu - ey)) ** 2.5;
  return m.su * (1 - .18 * ((e - m.eu) / (m.ef - m.eu)) ** 2);
}
function toughness(m) { const n = 4000, b = breakStrain(m); let a = 0; for (let i = 0; i < n; i++) a += stressAt(m, b * (i + .5) / n) * b / n; return a; } // MJ/m^3
// Edge crack of length a (mm) in a wide plate: K = 1.12 σ√(πa)
function crack(m, a, service) {
  const Kf = s => (m.K / (1.12 * s)) ** 2 / Math.PI * 1e3, brittle = m.K / (1.12 * Math.sqrt(Math.PI * a / 1e3)), cap = strength(m);
  return { brittle, fail: Math.min(brittle, cap), fast: brittle < cap, crit: Kf(service), trans: Kf(cap) };
}

// Air-standard cycles with constant specific heats. Temperatures in K, pressures in kPa, energies in kJ/kg.
const AIR = { cp: 1.005, k: 1.4 }; AIR.cv = AIR.cp / AIR.k; AIR.R = AIR.cp - AIR.cv;
function cycle({ cyc, ratio, T3, T1, eta }) {
  const { cp, cv, k, R } = AIR, p1 = 101.325, g = (k - 1) / k, otto = cyc === 'otto', n = eta / 100;
  let T2, T4, p2, p3, p4, qin, qout, wc, wt;
  if (otto) {
    T2 = T1 * ratio ** (k - 1); T4 = T3 / ratio ** (k - 1); p2 = p1 * ratio ** k; p3 = p2 * T3 / T2; p4 = p1 * T4 / T1;
    qin = cv * (T3 - T2); qout = cv * (T4 - T1); wc = cv * (T2 - T1); wt = cv * (T3 - T4);
  } else {
    T2 = T1 + T1 * (ratio ** g - 1) / n; T4 = T3 - n * T3 * (1 - ratio ** -g); p2 = p3 = p1 * ratio; p4 = p1;
    qin = cp * (T3 - T2); qout = cp * (T4 - T1); wc = cp * (T2 - T1); wt = cp * (T3 - T4);
  }
  const st = [[T1, p1], [T2, p2], [T3, p3], [T4, p4]].map(([T, p]) => ({ T, p, v: R * T / p, s: cp * Math.log(T / T1) - R * Math.log(p / p1) }));
  // Every process here is a straight line in ln T against ln p, so geometric interpolation gives its path.
  const path = (i, f) => { const a = st[i], b = st[(i + 1) % 4], T = a.T * (b.T / a.T) ** f, p = a.p * (b.p / a.p) ** f; return { T, p, v: R * T / p, s: a.s + (b.s - a.s) * f }; };
  const w = wt - wc;
  return { st, path, qin, qout, wc, wt, w, eff: w / qin, carnot: 1 - T1 / T3, bwr: wc / wt, ok: qin > 0 };
}

// PID position control of a mass-spring-damper, unit step target. The derivative acts on the measurement.
function roots3(a, b, c, d) { // a s^3 + b s^2 + c s + d, by Durand-Kerner
  const m = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]], sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
  const div = (p, q) => { const n = q[0] ** 2 + q[1] ** 2 || 1e-30; return [(p[0] * q[0] + p[1] * q[1]) / n, (p[1] * q[0] - p[0] * q[1]) / n]; };
  const s = 1 + Math.max(Math.abs(b), Math.abs(c), Math.abs(d)) / a, R = Math.min(s, 2 * Math.max(b / a, Math.sqrt(Math.abs(c / a)), Math.cbrt(Math.abs(d / a))) || 1);
  let r = [0, 1, 2].map(i => [R * Math.cos(.4 + i * 2.0944), R * Math.sin(.4 + i * 2.0944)]);
  for (let n = 0; n < 200; n++) r = r.map((z, i) => { let f = [1, 0]; for (const q of [b / a, c / a, d / a]) { f = m(f, z); f = [f[0] + q, f[1]]; } const o = r.filter((_, j) => j !== i); return sub(z, div(f, m(sub(z, o[0]), sub(z, o[1])))); });
  return r;
}
function loop({ m, c, k, Kp, Ki, Kd }, Tend = 10, dt = .0025) {
  const K = k + Kp, B = c + Kd, final = Ki > 0 ? 1 : Kp / K, stable = Ki > 0 ? B * K > m * Ki : B > 0;
  const f = ([x, v, i]) => [v, (Kp * (1 - x) + Ki * i - B * v - k * x) / m, 1 - x], add = (s, d, h) => s.map((q, j) => q + d[j] * h);
  let s = [0, 0, 0], peak = 0, last = 0; const xs = [0], N = Math.round(Tend / dt);
  for (let n = 1; n <= N; n++) {
    const a = f(s), b = f(add(s, a, dt / 2)), e = f(add(s, b, dt / 2)), g = f(add(s, e, dt));
    s = s.map((q, j) => q + dt / 6 * (a[j] + 2 * b[j] + 2 * e[j] + g[j])); xs.push(s[0]);
    peak = Math.max(peak, s[0]); if (Math.abs(s[0] - final) > .02 * Math.abs(final)) last = n * dt;
  }
  const poles = Ki > 0 ? roots3(m, B, K, Ki) : (d => d < 0 ? [[-B / 2 / m, Math.sqrt(-d) / 2 / m], [-B / 2 / m, -Math.sqrt(-d) / 2 / m]] : [[(-B + Math.sqrt(d)) / 2 / m, 0], [(-B - Math.sqrt(d)) / 2 / m, 0]])(B * B - 4 * m * K);
  return { xs, dt, Tend, final, stable, poles, over: final > 0 ? Math.max(0, peak / final - 1) : 0, settle: stable && last < Tend * .98 ? last : Infinity, err: 1 - final, wn: Math.sqrt(K / m), zeta: B / (2 * Math.sqrt(K * m)) };
}

// Rotation: three bodies racing down a 10 m ramp. b = I/mr².
const RACERS = [['Solid ball', .4], ['Solid cylinder', .5], ['Hoop', 1]], RAMP = 10;
function race({ slope, grip }) {
  const th = slope * Math.PI / 180, s = Math.sin(th), c = Math.cos(th), g = 9.80665;
  return RACERS.map(([name, b]) => {
    const need = Math.tan(th) * b / (1 + b), rolls = grip >= need, a = rolls ? g * s / (1 + b) : g * (s - grip * c), w = rolls ? a : grip * g * c / b; // w: rim acceleration
    const t = Math.sqrt(2 * RAMP / a), E = g * RAMP * s, fwd = a * RAMP / E, turn = b * (w * t) ** 2 / 2 / E;
    return { name, b, need, rolls, a, w, t, v: a * t, fwd, turn, heat: Math.max(0, 1 - fwd - turn) };
  });
}
// A box spinning freely: Euler's equations in the body's own axes, plus a quaternion for its attitude.
const AXES = { long: 'Longest side', mid: 'Middle side', short: 'Shortest side' };
let tumbleKey = '', tumbleOut = null;
function tumble({ boxA, boxB, boxC, axis, spin, nudge }) {
  const key = [boxA, boxB, boxC, axis, spin, nudge].join(); if (key === tumbleKey) return tumbleOut;
  const d = [boxA, boxB, boxC], I = [d[1] ** 2 + d[2] ** 2, d[0] ** 2 + d[2] ** 2, d[0] ** 2 + d[1] ** 2], ord = [0, 1, 2].sort((p, q) => d[q] - d[p] || p - q), i = ord[{ long: 0, mid: 1, short: 2 }[axis]], j = (i + 1) % 3, k = (i + 2) % 3, w0 = 2 * Math.PI * spin;
  let y = [0, 0, 0, 1, 0, 0, 0]; y[i] = w0; y[j] = w0 * nudge / 100;
  const f = ([p, q, r, a, b, c, e]) => [(I[1] - I[2]) * q * r / I[0], (I[2] - I[0]) * r * p / I[1], (I[0] - I[1]) * p * q / I[2], (-b * p - c * q - e * r) / 2, (a * p + c * r - e * q) / 2, (a * q + e * p - b * r) / 2, (a * r + b * q - c * p) / 2], add = (u, v, h) => u.map((x, n) => x + h * v[n]);
  const n = 1000, h = .005, w = [], q = []; let flips = 0;
  for (let s = 0; s <= n; s++) {
    w.push(y.slice(0, 3)); q.push(y.slice(3)); if (s && w[s][i] * w[s - 1][i] < 0) flips++;
    for (let u = 0; u < 2; u++) { const a = f(y), b = f(add(y, a, h / 2)), c = f(add(y, b, h / 2)), e = f(add(y, c, h)); y = y.map((x, m) => x + h / 6 * (a[m] + 2 * b[m] + 2 * c[m] + e[m])); const l = Math.hypot(...y.slice(3)); for (let m = 3; m < 7; m++) y[m] /= l; }
  }
  const lo = Math.min(I[j], I[k]), hi = Math.max(I[j], I[k]), stable = I[i] <= lo || I[i] >= hi, rate = stable ? 0 : w0 * Math.sqrt((I[i] - lo) * (hi - I[i]) / (lo * hi));
  tumbleKey = key; return tumbleOut = { I, i, j, k, w, q, flips, stable, rate, d, dt: .01 };
}
const turnBy = ([a, b, c, d], [x, y, z]) => { const tx = 2 * (c * z - d * y), ty = 2 * (d * x - b * z), tz = 2 * (b * y - c * x); return [x + a * tx + c * tz - d * ty, y + a * ty + d * tx - b * tz, z + a * tz + b * ty - c * tx]; };

// Columns and shafts: one round bar or tube under a push and a twist.
const METALS = {
  steel: { name: 'Mild steel', E: 200, G: 77, sy: 250, rho: 7850 },
  hss: { name: 'High-strength steel', E: 200, G: 77, sy: 690, rho: 7850 },
  alu: { name: '6061-T6 aluminum', E: 69, G: 26, sy: 276, rho: 2700 },
  ti: { name: 'Ti-6Al-4V titanium', E: 114, G: 44, sy: 880, rho: 4430 },
};
const ENDS = { pinned: { name: 'Pinned at both ends', K: 1 }, flag: { name: 'Fixed at the base, free on top', K: 2 }, fixpin: { name: 'Fixed at the base, pinned on top', K: .699 }, fixed: { name: 'Fixed at both ends', K: .5 } };
function column({ metal, ends, load, torque, len, dia, wall, ramp }) { // kN, N·m, m, mm, mm, %
  const M = METALS[metal], K = ENDS[ends].K, D = dia / 1e3, d = Math.max(0, D - 2 * wall / 1e3), A = Math.PI * (D * D - d * d) / 4, I = Math.PI * (D ** 4 - d ** 4) / 64, J = 2 * I, r = Math.sqrt(I / A), lam = K * len / r, E = M.E * 1e9, sy = M.sy * 1e6;
  const lamC = Math.sqrt(2 * Math.PI ** 2 * E / sy), crit = l => l > lamC ? Math.PI ** 2 * E / l ** 2 : sy * (1 - sy * l * l / (4 * Math.PI ** 2 * E)), Pcr = crit(lam) * A, P = load * 1e3, sig0 = P / A, tau = torque * D / 2 / J, vm = Math.sqrt(sig0 ** 2 + 3 * tau ** 2), f = ramp / 100;
  return { K, A, I, J, r, lam, lamC, crit, Pcr, sig0, tau, vm, sfB: P ? Pcr / P : Infinity, sfY: vm ? sy / vm : Infinity, twist: torque * len / (M.G * 1e9 * J) * 180 / Math.PI, mass: M.rho * A * len, now: P * f / Pcr, solid: d === 0, f, euler: lam > lamC };
}
const MODES = { pinned: x => Math.sin(Math.PI * x), flag: x => 1 - Math.cos(Math.PI * x / 2), fixed: x => (1 - Math.cos(2 * Math.PI * x)) / 2, fixpin: x => { const k = 4.4934; return (Math.sin(k * x) - k * Math.cos(k * x) + k * (1 - x)) / 6.283; } };

// Converging-diverging nozzle, ideal gas in one dimension, with every regime from no flow to vacuum. Throat 200 mm across.
const NGAS = { kero: { name: 'Kerosene and oxygen exhaust', g: 1.2, M: 22 }, hydro: { name: 'Hydrogen and oxygen exhaust', g: 1.2, M: 13 }, air: { name: 'Air', g: 1.4, M: 28.97 } }, THROAT = .2;
const pRatio = (M, g) => (1 + (g - 1) / 2 * M * M) ** (-g / (g - 1)); // p/p0
const areaMach = (M, g) => ((2 / (g + 1)) * (1 + (g - 1) / 2 * M * M)) ** ((g + 1) / (2 * (g - 1))) / M; // A/A*
const machArea = (A, g, sup) => { let lo = sup ? 1 : 1e-6, hi = sup ? 60 : 1; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; (areaMach(m, g) < A) === sup ? lo = m : hi = m; } return (lo + hi) / 2; };
const shock = (M, g) => { const M2 = Math.sqrt((1 + (g - 1) / 2 * M * M) / (g * M * M - (g - 1) / 2)), p = 1 + 2 * g / (g + 1) * (M * M - 1); return { M2, p, p0: p * pRatio(M, g) / pRatio(M2, g) }; }; // p2/p1 and p02/p01
const prandtl = (M, g) => M <= 1 ? 0 : (Math.sqrt((g + 1) / (g - 1)) * Math.atan(Math.sqrt((g - 1) / (g + 1) * (M * M - 1))) - Math.atan(Math.sqrt(M * M - 1))) * 180 / Math.PI;
function airPressure(km) { // 1976 standard atmosphere to 71 km, then a simple decay. Pa
  let p = 101325, T = 288.15, h0 = 0; const h = 6356.766 * km / (6356.766 + km);
  for (const [top, L] of [[11, -6.5], [20, 0], [32, 1], [47, 2.8], [51, 0], [71, -2.8], [1e9, 0]]) { const d = Math.min(h, top) - h0; if (d <= 0) break; p *= L ? (T / (T + L * d)) ** (34.1632 / L) : Math.exp(-34.1632 * d / T); T += L * d; h0 = top; }
  return p;
}
function nozzle({ ngas, chamb, nT0, areaR, climb }) { // bar, K, exit area / throat area, km
  const G = NGAS[ngas], g = G.g, R = 8314.46 / G.M, p0 = chamb * 1e5, At = Math.PI * THROAT ** 2 / 4, Ae = At * areaR, star = Math.sqrt(g) * (2 / (g + 1)) ** ((g + 1) / (2 * (g - 1)));
  const Msub = machArea(areaR, g, false), Msup = machArea(areaR, g, true), sh = shock(Msup, g), pD = p0 * pRatio(Msup, g), pSub = p0 * pRatio(Msub, g), pSh = pD * sh.p;
  const at = pb => {
    const vac = M => M * Math.sqrt(g * R * nT0 / (1 + (g - 1) / 2 * M * M)), out = (state, Me, pe, md, x) => { const ve = vac(Me), F = md * ve + (pe - pb) * Ae; return { state, Me, pe, md, ve, F, isp: md > 0 ? F / md / 9.80665 : 0, ...x }; }, choke = p0 * At * star / Math.sqrt(R * nT0);
    if (pb >= p0 * .9999) return out('none', 0, pb, 0);
    if (pb >= pSub) { const Me = Math.sqrt(((pb / p0) ** (-(g - 1) / g) - 1) * 2 / (g - 1)); return out('sub', Me, pb, choke * areaR / areaMach(Me, g)); }
    if (pb > pSh && areaR > 1.0001) { let lo = 1, hi = areaR, Me = 0; for (let i = 0; i < 50; i++) { const a = (lo + hi) / 2, k = shock(machArea(a, g, true), g).p0; Me = machArea(areaR * k, g, false); k * p0 * pRatio(Me, g) > pb ? lo = a : hi = a; } const as = (lo + hi) / 2, M1 = machArea(as, g, true), k = shock(M1, g); return out('shock', Me, pb, choke, { as, M1, k: k.p0 }); }
    return out(pD > pb * 1.05 ? 'under' : pD < pb * .95 ? 'over' : 'match', Msup, pD, choke);
  };
  const pb = airPressure(climb), r = at(pb), sl = at(101325), vac = at(0);
  const mach = (A, down) => r.state === 'none' ? 0 : r.state === 'sub' ? machArea(A * areaMach(r.Me, g) / areaR, g, false) : !down ? machArea(A, g, false) : r.state === 'shock' && A > r.as ? machArea(A * r.k, g, false) : machArea(A, g, true);
  const pres = (A, down) => pRatio(mach(A, down), g) * (r.state === 'shock' && down && A > r.as ? r.k : 1);
  // An always-perfect nozzle: exit pressure equal to the outside air
  const best = q => { const M = Math.sqrt(((Math.max(q, 1) / p0) ** (-(g - 1) / g) - 1) * 2 / (g - 1)); return M * Math.sqrt(g * R * nT0 / (1 + (g - 1) / 2 * M * M)) / 9.80665; };
  return { ...r, g, R, p0, pb, pD, At, Ae, Msup, at, mach, pres, best, sl, vac, torn: sl.state === 'shock' || sl.state === 'over' && sl.pe < .4 * 101325, tears: r.state === 'shock' || r.state === 'over' && r.pe < .4 * pb, turn: r.state === 'under' ? prandtl(Math.sqrt(((Math.max(pb, 1) / p0) ** (-(g - 1) / g) - 1) * 2 / (g - 1)), g) - prandtl(r.Me, g) : 0 };
}

// A bolted joint, a gear pair and the bearings on the small gear's shaft. Steel throughout, 40 mm of plate under the bolt.
const BOLTS = { M6: [6, 20.1], M8: [8, 36.6], M10: [10, 58], M12: [12, 84.3], M16: [16, 157], M20: [20, 245] }, BGRADE = { 'g8': { name: '8.8 (standard)', Sp: 600, Su: 830, Se: 129 }, 'g10': { name: '10.9 (strong)', Sp: 830, Su: 1040, Se: 162 }, 'g12': { name: '12.9 (strongest)', Sp: 970, Su: 1220, Se: 190 } }, GRIP = 40, TOOTH = 400;
const LEWIS = [[12, .245], [14, .277], [17, .303], [20, .322], [24, .337], [30, .359], [38, .384], [50, .409], [75, .435], [100, .447], [150, .46]];
const lewis = z => { const i = Math.max(1, LEWIS.findIndex(q => q[0] >= z)), [a, b] = [LEWIS[i - 1], LEWIS[i]]; return a[1] + (b[1] - a[1]) * (1 / a[0] - 1 / z) / (1 / a[0] - 1 / b[0]); };
function machine({ mbolt, mgrade, mtight, mpull, mturn, mtq, mrpm, mz1, mz2, mmod, mbrg }) { // % of proof, kN, % of two turns, N·m, rpm, teeth, mm, kN
  const [d, At] = BOLTS[mbolt], B = BGRADE[mgrade], E = 207e3, kb = At * E / GRIP, km = .5774 * Math.PI * E * d / (2 * Math.log(5 * (.5774 * GRIP + .5 * d) / (.5774 * GRIP + 2.5 * d))), C = kb / (kb + km);
  const Fi = mtight / 100 * B.Sp * At / 1e3, sep = Fi / (1 - C), feel = P => P >= sep ? P : Fi + C * P, Fmax = feel(mpull), sa = (Fmax - Fi) * 1e3 / 2 / At, si = Fi * 1e3 / At;
  const now = mpull * (1 - Math.cos(4 * Math.PI * mturn / 100)) / 2, z1 = Math.round(mz1), z2 = Math.round(mz2), d1 = mmod * z1, d2 = mmod * z2, Ft = 2e3 * mtq / d1, v = Math.PI * d1 * mrpm / 6e4, Kv = (6.1 + v) / 6.1, width = 10 * mmod, st = Kv * Ft / (width * mmod * lewis(z1)), Pb = Ft / Math.cos(20 * Math.PI / 180) / 2 / 1e3;
  return { d, At, C, Fi, sep, feel, Fmax, now, Fb: feel(now), clamp: Math.max(0, feel(now) - now), gap: now > sep, sa, nf: sa > 0 ? B.Se * (B.Su - si) / (sa * (B.Su + B.Se)) : Infinity, np: B.Sp * At / 1e3 / Fmax, proof: B.Sp * At / 1e3, wrench: .2 * Fi * d, z1, z2, d1, d2, Ft, v, st, nt: TOOTH / st, ratio: z2 / z1, outT: mtq * z2 / z1, outN: mrpm * z1 / z2, center: (d1 + d2) / 2, width, Pb, life: Pb > 0 ? (mbrg / Pb) ** 3 * 1e6 / 60 / mrpm : Infinity, watts: mtq * mrpm * Math.PI / 30 };
}

// Thin-walled wing box: a cantilever with lift at the tip, offset from the box's center line. 2024-T3 aluminum.
const BOXMAT = { E: 73e3, G: 28e3, nu: .33, sy: 324, rho: 2780 }, STRINGER = 100; // MPa, kg/m³, mm² each
function wingbox({ sect, tipLift, offs, boxL, boxW, boxH, skin, nstr, gload }) { // kN, mm, m, mm, mm, mm, count, %
  const M = BOXMAT, n = Math.round(nstr), w = boxW, h = boxH, t = skin, V = tipLift * 1e3, L = boxL * 1e3, T = V * offs, A = w * h, s = 2 * (w + h);
  const I = 2 * (w * t + n * STRINGER) * (h / 2) ** 2 + 2 * t * h ** 3 / 12, sig0 = V * L * (h / 2) / I;
  const Qs = (w * t + n * STRINGER) * h / 2, qc = V * Qs / (2 * I), qm = V * (Qs + 2 * t * h * h / 8) / (2 * I); // shear flow at the corner and mid-web
  const open = sect === 'slit', Jc = 4 * A * A * t / s, Jo = s * t ** 3 / 3, J = open ? Jo : Jc, tauT = open ? T * t / Jo : T / (2 * A * t), qT = open ? 0 : T / (2 * A);
  const tau = qm / t + Math.abs(tauT), vm = Math.max(Math.hypot(sig0, Math.sqrt(3) * (qc / t + Math.abs(tauT))), Math.sqrt(3) * tau), D = Math.PI ** 2 * M.E / (12 * (1 - M.nu ** 2));
  const bay = w / (n + 1), crAt = b => 4 * D * (t / b) ** 2, cr = crAt(bay), crW = 5.35 * D * (t / h) ** 2;
  return { n, A, I, J, Jc, Jo, sig0, qc, qm, qT, T, tau, tauT, vm, bay, crAt, cr, crW, open, f: gload / 100, sfS: V ? cr / sig0 : Infinity, sfW: V ? crW / (qm / t + qT / t) : Infinity, sfY: V ? M.sy / vm : Infinity, twist: T * L / (M.G * J) * 180 / Math.PI, mass: M.rho * (s * t + 2 * n * STRINGER) * L * 1e-9 };
}

// A satellite in a circular orbit with the sun in the orbit plane: power, temperature and radio link over three orbits.
const FINISH = { alpaint: { name: 'Aluminum paint', a: .3, e: .3 }, white: { name: 'White paint', a: .2, e: .9 }, black: { name: 'Black paint', a: .95, e: .9 }, polished: { name: 'Bare polished aluminum', a: .15, e: .05 } };
const SAT = { side: .8, heatCap: 9e4, sun: 1361, cell: .28 * .85, charge: .9, f: 2.2e9, ground: 3, Ts: 150, loss: 2, ebn0: 5.6, radio: .4 };
let satKey = '', satOut = null;
function satellite({ finish, satAlt, panelA, battery, payload, radioW, satDish }) { // km, m², Wh, W, W, m
  const key = [finish, satAlt, panelA, battery, payload, radioW, satDish].join(); if (key === satKey) return satOut;
  const R = 6378.137, a = R + satAlt, T = 2 * Math.PI * Math.sqrt(a ** 3 / 398600.4418), half = Math.asin(R / a), dark = half / Math.PI, use = payload + radioW / SAT.radio, make = SAT.sun * SAT.cell * panelA;
  const F = finish && FINISH[finish], A = SAT.side ** 2, view = (R / a) ** 2, sig = 5.670374e-8, n = 720, dt = T / n;
  const lit = u => { const x = ((u % 1) + 1) % 1 * 2 * Math.PI, d = Math.abs(x - Math.PI); return d >= half; }, noon = u => Math.max(0, Math.cos(u * 2 * Math.PI)); // u = 0 at noon
  const heatIn = u => use + (lit(u) ? F.a * SAT.sun * A : 0) + F.a * .3 * SAT.sun * noon(u) * A * view + F.e * 237 * A * view;
  let K = 280, avg = 0; for (let i = 0; i < n; i++) avg += heatIn(i / n) / n; K = (avg / (6 * A * F.e * sig)) ** .25;
  const u0 = .5 + dark / 2; for (let i = 0; i < n * 40; i++) K += dt / SAT.heatCap * (heatIn(u0 + i / n) - 6 * A * F.e * sig * K ** 4); // settle to the repeating cycle
  const bat = [], temp = [], sun = []; let B = battery, off = -1;
  for (let i = 0; i <= 3 * n; i++) { const u = u0 + i / n, L = lit(u + .5 / n); bat.push(B); temp.push(K - 273.15); sun.push(L); const p = (L ? make : 0) - use; B = Math.min(battery, B + (p > 0 ? p * SAT.charge : p) * dt / 3600); if (B <= 0) { B = 0; if (off < 0) off = i; } K += dt / SAT.heatCap * (heatIn(u + .5 / n) - 6 * A * F.e * sig * K ** 4); }
  const lam = 299792458 / SAT.f, el = 10 * Math.PI / 180, range = Math.sqrt((R * Math.sin(el)) ** 2 + a * a - R * R) - R * Math.sin(el), G = D => .55 * (Math.PI * D / lam) ** 2;
  const rate = r => radioW * G(satDish) * G(SAT.ground) * (lam / (4 * Math.PI * r * 1e3)) ** 2 / SAT.loss / (1.380649e-23 * SAT.Ts * SAT.ebn0) / 1e6;
  satKey = key; return satOut = { T, dark, half, a, R, use, make, bat, temp, sun, off, n, u0, range, rate, mbps: rate(range), lamb: lam, net: make * (1 - dark) * SAT.charge, low: Math.min(...bat) / battery, rangeAt: q => { const e = q * Math.PI / 180, z = R * Math.sin(e); return Math.sqrt(z * z + a * a - R * R) - z; }, drift: bat[3 * n] - bat[2 * n], hot: Math.max(...temp), cold: Math.min(...temp), kg: 4 * panelA + battery / 150 + 20 * satDish ** 2 };
}

// Pipe flow: a centrifugal pump lifting fluid from one open tank to another. SI units inside, friendly units outside.
const FLUIDS = {
  water: { name: 'Water at 20 °C', rho: 998, mu: 1.002e-3 },
  hot: { name: 'Water at 80 °C', rho: 971.8, mu: 3.54e-4 },
  oil: { name: 'Motor oil at 20 °C', rho: 891, mu: .29 },
};
const PUMP = { H0: 50, Qmax: .02, Qbep: .012, eta: .78, K: 2.1 }; // K: entrance, two bends and exit
function friction(Re, rel) { // Darcy factor: 64/Re, Colebrook, and a straight blend between them
  if (Re <= 2300) return 64 / Math.max(Re, 1e-9);
  const cole = R => { let x = 7; for (let i = 0; i < 30; i++) x = -2 * Math.log10(rel / 3.7 + 2.51 * x / R); return 1 / (x * x); };
  if (Re >= 4000) return cole(Re);
  const u = (Re - 2300) / 1700; return 64 / 2300 * (1 - u) + cole(4000) * u;
}
function pipe({ fluid, pipeD, pipeL, lift, speed, rough }) { // mm, m, m, %, mm
  const F = FLUIDS[fluid], D = pipeD / 1e3, A = Math.PI * D * D / 4, n = speed / 100;
  const at = Q => { const V = Q / A, Re = F.rho * V * D / F.mu, f = friction(Re, rough / pipeD); return { V, Re, f, hf: Q ? (f * pipeL / D) * V * V / 19.6133 : 0, hk: PUMP.K * V * V / 19.6133 }; };
  const sys = Q => { const q = at(Q); return lift + q.hf + q.hk; }, pump = Q => PUMP.H0 * n * n - PUMP.H0 * (Q / PUMP.Qmax) ** 2;
  const runs = pump(0) > lift; let lo = 0, hi = PUMP.Qmax * n; if (runs) for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; pump(m) > sys(m) ? lo = m : hi = m; }
  const Q = runs ? lo : 0, s = at(Q), H = runs ? pump(Q) : pump(0), eta = Math.max(.02, PUMP.eta * (1 - (Q / (PUMP.Qbep * n) - 1) ** 2));
  return { runs, Q, ...s, H, eta, hyd: F.rho * 9.80665 * Q * H, power: runs ? F.rho * 9.80665 * Q * H / eta : 0, sys, pump, lam: s.Re < 2300, turb: s.Re > 4000, dp: F.rho * 9.80665 * s.hf, qMax: PUMP.Qmax * n };
}
// Speed at radius r (0 to 1) over the mean speed: a parabola, or a power law whose exponent depends on friction.
function profile(r, Re, f) { r = Math.min(1, Math.abs(r)); const lam = 2 * (1 - r * r); if (Re <= 2300) return lam; const n = 1 / Math.sqrt(f), tb = (n + 1) * (2 * n + 1) / (2 * n * n) * (1 - r) ** (1 / n), u = Math.min(1, (Re - 2300) / 1700); return lam * (1 - u) + tb * u; }

// Heat: a chip under a finned heat sink, 80 × 80 mm base, air blown between the fins.
const SINKS = {
  alu: { name: 'Aluminum', k: 200, rho: 2700, c: 900 },
  copper: { name: 'Copper', k: 390, rho: 8960, c: 385 },
  steel: { name: 'Stainless steel', k: 16, rho: 8000, c: 500 },
};
const SINK = { W: .08, L: .08, tb: .005, paste: .15 }, AIRF = { k: .0263, nu: 1.589e-5, Pr: .707 };
const maxFins = finT => Math.floor((SINK.W * 1e3 + .6) / (finT + .6)); // keep at least 0.6 mm of air between fins
function heat({ sink, watts, air, fins, finH, finT, amb, warm }) {
  const M = SINKS[sink], N = Math.min(Math.round(fins), maxFins(finT)), t = finT / 1e3, H = finH / 1e3, b = (SINK.W - N * t) / (N - 1);
  // Developing flow between plates, based on the incoming air temperature (Teertstra, Yovanovich and Culham)
  const Re = air * b / AIRF.nu * b / SINK.L, Nu = ((Re * AIRF.Pr / 2) ** -3 + (.664 * Math.sqrt(Re) * AIRF.Pr ** (1 / 3) * Math.sqrt(1 + 3.65 / Math.sqrt(Re))) ** -3) ** (-1 / 3), h = Nu * AIRF.k / b;
  const m = Math.sqrt(2 * h / (M.k * t)), eta = Math.tanh(m * H) / (m * H), Af = 2 * N * H * SINK.L, Ab = (N - 1) * b * SINK.L;
  const Rair = 1 / (h * (eta * Af + Ab)), Rbase = SINK.tb / (M.k * SINK.W * SINK.L), R = SINK.paste + Rbase + Rair, mass = M.rho * (SINK.W * SINK.L * SINK.tb + N * t * H * SINK.L), tau = mass * M.c * Rair;
  const at = s => { const g = 1 - Math.exp(-s / tau); return { base: amb + watts * Rair * g, chip: amb + watts * (SINK.paste + Rbase + Rair * g) }; }, now = at(warm / 100 * 600);
  return { N, b, h, m, eta, area: Af + Ab, Rair, Rbase, R, mass, tau, at, now, chip: amb + watts * R, base: amb + watts * Rair, fin: x => Math.cosh(m * H * (1 - x)) / Math.cosh(m * H), Re };
}

function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Stress at a point, from every angle. MPa and degrees; tension is positive.
function stress({ strx, stry, shr, cutA, sigy }) {
  const avg = (strx + stry) / 2, half = (strx - stry) / 2, R = Math.hypot(half, shr), at = deg => { const u = 2 * deg * Math.PI / 180; return { n: avg + half * Math.cos(u) + shr * Math.sin(u), t: shr * Math.cos(u) - half * Math.sin(u) }; };
  const s1 = avg + R, s2 = avg - R, vm = Math.sqrt(strx * strx - strx * stry + stry * stry + 3 * shr * shr), tresca = Math.max(Math.abs(s1), Math.abs(s2), s1 - s2);
  return { avg, R, s1, s2, vm, tresca, at, cut: at(cutA), thp: Math.atan2(2 * shr, strx - stry) * 90 / Math.PI, nf: vm > 1e-9 ? sigy / vm : Infinity, nt: tresca > 1e-9 ? sigy / tresca : Infinity };
}
const erf = x => { // series near zero, continued fraction far out
  const a = Math.abs(x); if (a > 6) return Math.sign(x); if (a < 2.5) { let t = a, s = a; for (let n = 1; n < 80; n++) { t *= -a * a / n; s += t / (2 * n + 1); } return Math.sign(x) * s * 2 / Math.sqrt(Math.PI); }
  let f = 0; for (let n = 60; n > 0; n--) f = n / 2 / (a + f); return Math.sign(x) * (1 - Math.exp(-a * a) / (a + f) / Math.sqrt(Math.PI)); };
// Slowly cooled plain-carbon steel, with the phase boundaries drawn as straight lines. Percent by weight, °C, µm, hours.
const STEEL = { eut: .76, fer: .022, cem: 6.7, Te: 727, Ta: 912, top: 2.14, Ttop: 1147, surf: 1.1, s0: 70, ky: .74 };
function micro({ carb, mtemp, grainD, soakH }) {
  const Z = STEEL, A3 = Z.Ta - (Z.Ta - Z.Te) * carb / Z.eut, Acm = Z.Te + (Z.Ttop - Z.Te) * (carb - Z.eut) / (Z.top - Z.eut), upper = carb < Z.eut ? A3 : Acm; let phases, c1 = carb, c2 = carb, w1 = 1;
  if (mtemp >= upper) phases = 'aust'; else if (mtemp > Z.Te) { if (carb < Z.eut) { phases = 'fer+aust'; c1 = Z.fer * (Z.Ta - mtemp) / (Z.Ta - Z.Te); c2 = Z.eut * (Z.Ta - mtemp) / (Z.Ta - Z.Te); } else { phases = 'aust+cem'; c1 = Z.eut + (Z.top - Z.eut) * (mtemp - Z.Te) / (Z.Ttop - Z.Te); c2 = Z.cem; } } else { phases = 'fer+cem'; c1 = Z.fer; c2 = Z.cem; }
  if (c2 > c1) w1 = Math.min(1, Math.max(0, (c2 - carb) / (c2 - c1)));
  const pearl = carb <= Z.eut ? Math.max(0, (carb - Z.fer) / (Z.eut - Z.fer)) : (Z.cem - carb) / (Z.cem - Z.eut), hot = phases === 'aust', TK = mtemp + 273.15, D = mtemp > Z.Te ? 2.3e-5 * Math.exp(-148e3 / 8.314 / TK) : 6.2e-7 * Math.exp(-80e3 / 8.314 / TK), t = soakH * 3600;
  return { phases, upper, c1, c2, w1, w2: 1 - w1, pearl, D, hot, reach: Math.sqrt(D * t) * 1e3, conc: mm => Z.surf - (Z.surf - carb) * erf(mm / 1e3 / 2 / Math.sqrt(D * t)), yield: Z.s0 + Z.ky / Math.sqrt(grainD * 1e-6) };
}
// A small airplane in pitch: balance, stability and what it does after a gust. cgPos is % of chord behind the leading edge.
const PLANE = { m: 1100, S: 16, c: 1.5, aw: 4.6, at: 4, wash: .4, ac: .25, cmac: -.05, Iy: 1900, CD0: .03, K: .055, set: -2, tau: .5, rho: 1.112 };
function stability({ cgPos, tailA, tailL, flyV, gust }) {
  const B = PLANE, g = 9.80665, h = cgPos / 100, W = B.m * g, q = B.rho * flyV * flyV / 2, k = B.at * (1 - B.wash), VH = tailA * tailL / (B.S * B.c), a = B.aw + k * tailA / B.S, hn = B.ac + VH * k / a, SM = hn - h, cma = a * (h - hn);
  const lt = tailL - (h - B.ac) * B.c, Mac = B.cmac * q * B.S * B.c, Lt = (W * (h - B.ac) * B.c + Mac) / tailL, Lw = W - Lt, alpha = Lw / (q * B.S * B.aw), elev = (Lt / (q * tailA * B.at) - alpha * (1 - B.wash) - B.set * Math.PI / 180) / B.tau * 180 / Math.PI;
  const Z = q * B.S * a / (B.m * flyV), Ma = q * B.S * B.c * cma / B.Iy, Mq = -q * tailA * B.at * lt * lt / flyV / B.Iy, Md = Mq * B.wash, w2 = -Ma - Z * Mq, sum = Z - Mq - Md, Tph = Math.SQRT2 * Math.PI * flyV / g;
  // Full motion: speed, climb angle, pitch and pitch rate after an upward gust tilts the airflow
  const CL0 = W / (q * B.S), drag = CL => B.CD0 + B.K * CL * CL, thrust = q * B.S * drag(CL0), f = ([V, gm, th, r]) => { const da = th - gm, qq = B.rho * V * V / 2, CL = CL0 + a * da, gd = (qq * B.S * CL - W * Math.cos(gm)) / (B.m * V); return [(thrust - qq * B.S * drag(CL)) / B.m - g * Math.sin(gm), gd, r, (qq * B.S * B.c * cma * da - qq * tailA * B.at * lt * lt / V * (r + B.wash * (r - gd))) / B.Iy, V * Math.sin(gm)]; };
  const fly = () => { let y = [flyV, 0, gust * Math.PI / 180, 0, 0], t = 0, end = 'flying'; const dt = .02, out = [[0, y[2], 0, y[2], flyV]], add = (u, v, s) => u.map((x, i) => x + v[i] * s);
    while (t < 60 - 1e-9) { const k1 = f(y), k2 = f(add(y, k1, dt / 2)), k3 = f(add(y, k2, dt / 2)), k4 = f(add(y, k3, dt)); y = y.map((x, i) => x + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); t += dt; const da = y[2] - y[1]; out.push([t, da, y[4], y[2], y[0]]); if (Math.abs(da) > .28 || y[0] < 12) { end = 'lost'; break; } } return { out, end }; };
  return { h, hn, SM, VH, a, cma, q, W, Lt, Lw, alpha: alpha * 180 / Math.PI, elev, Tph, stable: SM > 0, wsp: w2 > 0 ? Math.sqrt(w2) : 0, zsp: w2 > 0 ? sum / 2 / Math.sqrt(w2) : 0, Mac, fly };
}
// Supersonic air meeting a wedge, then turning away again over its shoulder. Degrees; air with γ = 1.4.
const RAD = Math.PI / 180, turnFor = (M, b) => { const s = Math.sin(b) ** 2; return Math.atan(2 / Math.tan(b) * (M * M * s - 1) / (M * M * (1.4 + Math.cos(2 * b)) + 2)); };
const pmAngle = M => Math.sqrt(6) * Math.atan(Math.sqrt((M * M - 1) / 6)) - Math.atan(Math.sqrt(M * M - 1));
function wedge({ shM, wedgeA, turnO }) {
  const M = shM, th = wedgeA * RAD, mu = Math.asin(1 / M); let lo = mu, hi = Math.PI / 2; for (let i = 0; i < 80; i++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; turnFor(M, a) < turnFor(M, b) ? lo = a : hi = b; } const bm = (lo + hi) / 2, thMax = turnFor(M, bm), detached = th > thMax;
  let b = Math.PI / 2; if (!detached) { let l = mu, u = bm; for (let i = 0; i < 80; i++) { const c = (l + u) / 2; turnFor(M, c) < th ? l = c : u = c; } b = (l + u) / 2; }
  const Mn = Math.max(1, M * Math.sin(b)), n2 = Mn * Mn, p = 1 + 7 / 6 * (n2 - 1), rho = 2.4 * n2 / (.4 * n2 + 2), p0 = (rho) ** 3.5 * (1 / p) ** 2.5, Mn2 = Math.sqrt((1 + .2 * n2) / (1.4 * n2 - .2)), M2 = detached ? Mn2 : Mn2 / Math.sin(b - th);
  let M3 = null, p32 = 1; if (M2 > 1) { const goal = Math.min(pmAngle(M2) + turnO * RAD, 129 * RAD); let l = M2, u = 200; for (let i = 0; i < 80; i++) { const c = (l + u) / 2; pmAngle(c) < goal ? l = c : u = c; } M3 = (l + u) / 2; p32 = ((1 + .2 * M2 * M2) / (1 + .2 * M3 * M3)) ** 3.5; }
  return { mu: mu / RAD, beta: b / RAD, thMax: thMax / RAD, bMax: bm / RAD, detached, Mn, p, rho, T: p / rho, p0, M2, M3, p31: p * p32, T0: 1 + .2 * M * M, nu2: M2 > 1 ? pmAngle(M2) / RAD : 0, nu3: M3 ? pmAngle(M3) / RAD : 0 };
}
// A machine on springs, shaken by a steady rhythm and starting from rest. kg, kN/m, N, Hz.
function vibration({ vibM, vibK, vibZ, vibF, drvF }) {
  const k = vibK * 1e3, wn = Math.sqrt(k / vibM), w = 2 * Math.PI * drvF, r = w / wn, mag = x => 1 / Math.hypot(1 - x * x, 2 * vibZ * x), pass = x => Math.hypot(1, 2 * vibZ * x) * mag(x), lag = x => Math.atan2(2 * vibZ * x, 1 - x * x), X0 = vibF / k, X = X0 * mag(r), ph = lag(r), wd = wn * Math.sqrt(1 - vibZ * vibZ), A = X * Math.sin(ph), Bc = (vibZ * wn * A - X * w * Math.cos(ph)) / wd;
  return { k, wn, fn: wn / 2 / Math.PI, r, w, X0, X, mag, pass, lag, phase: ph * 180 / Math.PI, T: pass(r), peak: vibZ < Math.SQRT1_2 ? 1 / (2 * vibZ * Math.sqrt(1 - vibZ * vibZ)) : 1, sag: 9.80665 / wn / wn, c: 2 * vibZ * Math.sqrt(k * vibM), x: t => X * Math.sin(w * t - ph) + Math.exp(-vibZ * wn * t) * (A * Math.cos(wd * t) + Bc * Math.sin(wd * t)) };
}
// A heat pump using a fluid close to R-134a. Property fits near 0–40 °C: heat capacities and boiling pressure slope are constants.
const FRIDGE = { cl: 1.41, cv: 1.1, hg0: 198.6, hgT: .56, p0: 292.8, B: 2662 }, hLiq = t => FRIDGE.cl * t, hVap = t => FRIDGE.hg0 + FRIDGE.hgT * t, sLiq = t => FRIDGE.cl * Math.log((t + 273.15) / 273.15), sVap = t => sLiq(t) + (hVap(t) - hLiq(t)) / (t + 273.15), pBoil = t => FRIDGE.p0 * Math.exp(-FRIDGE.B * (1 / (t + 273.15) - 1 / 273.15));
function heatpump({ job, outT, inT, gapT, compE, leakUA }) {
  const heatUp = job === 'warm', src = heatUp ? outT : inT, dst = heatUp ? inT : outT, need = Math.max(0, leakUA * (heatUp ? inT - outT : outT - inT)) / 1e3, te = src - gapT, tc = Math.max(te + 2, dst + gapT), K = 273.15, h1 = hVap(te), T2s = (tc + K) * Math.exp((sVap(te) - sVap(tc)) / FRIDGE.cv), h2s = hVap(tc) + FRIDGE.cv * (T2s - tc - K), h2 = h1 + (h2s - h1) / (compE / 100), h3 = hLiq(tc), w = h2 - h1, qL = h1 - h3, qH = h2 - h3, cop = (heatUp ? qH : qL) / w, W = need / cop, lift = dst - src;
  return { te, tc, h1, h2, h2s, h3, w, qL, qH, cop, need, W, QL: heatUp ? need - W : need, QH: heatUp ? need : need + W, carnot: lift > 0 ? ((heatUp ? dst : src) + K) / lift : Infinity, p1: pBoil(te), p2: pBoil(tc), t2: tc + (h2 - hVap(tc)) / FRIDGE.cv, x4: (h3 - hLiq(te)) / (hVap(te) - hLiq(te)), md: need / (heatUp ? qH : qL) };
}
// Heat spreading along a bar whose ends are held at 0 °C, built from sine waves. mm²/s, m, % of 10 minutes.
const SHAPES = { block: 'Hot middle half', left: 'Hot left half', full: 'Hot all over' };
function heatbar({ shape, warmT, terms, diffA, barL }) {
  const a = diffA * 1e-6, t = warmT * 6, N = Math.round(terms), b = n => 200 / (n * Math.PI) * (shape === 'block' ? Math.cos(n * Math.PI / 4) - Math.cos(3 * n * Math.PI / 4) : shape === 'left' ? 1 - Math.cos(n * Math.PI / 2) : 1 - Math.cos(n * Math.PI)), rate = n => a * (n * Math.PI / barL) ** 2;
  const T = (f, time = t, m = N) => { let s = 0; for (let n = 1; n <= m; n++) s += b(n) * Math.sin(n * Math.PI * f) * Math.exp(-rate(n) * time); return s; };
  return { a, t, N, b, rate, T, mid: T(.5), start: f => shape === 'full' ? 100 : shape === 'left' ? (f < .5 ? 100 : 0) : f > .25 && f < .75 ? 100 : 0, tau: 1 / rate(1), amp: n => b(n) * Math.exp(-rate(n) * t) };
}

const sig = (x, n = 4) => { if (!isFinite(x)) return '–'; if (x === 0) return '0'; const d = Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(x)))); return Number(x.toFixed(Math.min(d, 8))).toLocaleString('en-US', { maximumFractionDigits: Math.min(d, 8) }); };

// Each skill: g(pick) -> { q, unit, ans, hint, steps }. pick(lo, hi, step) draws a random value.
const SKILLS = [
  { id: 'beam-reactions', topic: 'beams', name: 'Support reactions', g(p) {
    const L = p(3, 10, 1), a = p(1, L - 1, .5), P = p(4, 30, 1), w = p(1, 6, .5), A = P * (L - a) / L + w * L / 2;
    return { q: `A simply supported beam spans ${L} m. It carries ${P} kN at ${a} m from the left support, plus ${w} kN/m over its full length. What is the reaction at the left support?`, unit: 'kN', ans: A,
      hint: 'Take moments about the right support so its reaction drops out.',
      steps: [`ΣM about the right support: R·${L} = ${P}·(${L} − ${a}) + ${w}·${L}·(${L}/2)`, `R = ${sig(P * (L - a) / L)} + ${sig(w * L / 2)} = <b>${sig(A)} kN</b>`] }; } },
  { id: 'beam-moment', topic: 'beams', name: 'Maximum bending moment', g(p) {
    const L = p(2, 8, .5), P = p(2, 25, 1), w = p(1, 6, .5), c = p(0, 1, 1), M = c ? P * L + w * L * L / 2 : P * L / 4 + w * L * L / 8;
    return { q: c ? `A ${L} m cantilever carries ${P} kN at its free tip and ${w} kN/m along its length. What is the magnitude of the moment at the wall?` : `A ${L} m simply supported beam carries ${P} kN at midspan and ${w} kN/m along its length. What is the maximum bending moment?`, unit: 'kN·m', ans: M,
      hint: 'Superpose the two loads. Both peak at the same section.',
      steps: c ? [`Point load: PL = ${sig(P * L)} kN·m`, `Distributed load: wL²/2 = ${sig(w * L * L / 2)} kN·m`, `Total = <b>${sig(M)} kN·m</b>`] : [`Point load: PL/4 = ${sig(P * L / 4)} kN·m`, `Distributed load: wL²/8 = ${sig(w * L * L / 8)} kN·m`, `Total = <b>${sig(M)} kN·m</b>`] }; } },
  { id: 'beam-stress', topic: 'beams', name: 'Bending stress', g(p) {
    const M = p(4, 24, 1), b = p(40, 100, 10), h = p(140, 260, 20), s = 6 * M * 1e6 / (b * h * h);
    return { q: `A solid rectangular section ${b} mm wide and ${h} mm deep carries a bending moment of ${M} kN·m about its strong axis. What is the peak bending stress?`, unit: 'MPa', ans: s,
      hint: 'σ = Mc/I with c = h/2. For a rectangle this reduces to 6M/(bh²).',
      steps: [`I = bh³/12 = ${sig(b * h ** 3 / 12 / 1e6)} × 10⁶ mm⁴`, `c = ${h / 2} mm`, `σ = Mc/I = ${M} × 10⁶ · ${h / 2} / I = <b>${sig(s)} MPa</b>`] }; } },
  { id: 'beam-deflection', topic: 'beams', name: 'Deflection', g(p) {
    const L = p(1, 2.5, .25), P = p(1, 4, .5), b = p(40, 80, 10), h = p(120, 200, 20), al = p(0, 1, 1), E = al ? 69 : 200, I = b * h ** 3 / 12, d = P * 1e3 * (L * 1e3) ** 3 / (3 * E * 1e3 * I);
    return { q: `A ${L} m cantilever of ${al ? 'aluminum (E = 69 GPa)' : 'steel (E = 200 GPa)'} has a ${b} × ${h} mm section (width × depth). What is the tip deflection under a ${P} kN tip load?`, unit: 'mm', ans: d,
      hint: 'δ = PL³/(3EI). Work in N and mm, where 1 GPa = 1000 N/mm².',
      steps: [`I = bh³/12 = ${sig(I / 1e6)} × 10⁶ mm⁴`, `δ = PL³/(3EI) = ${P * 1e3}·${L * 1e3}³ / (3·${E * 1e3}·I)`, `δ = <b>${sig(d)} mm</b>`] }; } },
  { id: 'wing-lift', topic: 'wings', name: 'Lift from dynamic pressure', g(p) {
    const V = p(30, 90, 5), S = p(10, 40, 2), C = p(.3, 1.3, .1), r = [1.225, 1.007, .819][p(0, 2, 1)], L = r * V * V / 2 * S * C / 1e3;
    return { q: `A wing of ${S} m² flies at ${V} m/s in air of density ${r} kg/m³ with C<sub>L</sub> = ${C}. How much lift does it make?`, unit: 'kN', ans: L,
      hint: 'Find the dynamic pressure first: q = ½ρV².', steps: [`q = ½·${r}·${V}² = ${sig(r * V * V / 2)} Pa`, `L = qSC<sub>L</sub> = <b>${sig(L)} kN</b>`] }; } },
  { id: 'wing-slope', topic: 'wings', name: 'Finite-wing lift coefficient', g(p) {
    const AR = p(5, 14, 1), al = p(3, 9, 1), z = p(-4, 0, 1), s = 2 * Math.PI / (1 + 2 / (.8 * AR)), C = s * (al - z) * Math.PI / 180;
    return { q: `A wing has aspect ratio ${AR}, span efficiency e = 0.8, and zero-lift angle ${String(z).replace('-', '−')}°. Starting from the thin-airfoil slope of 2π per radian, what is C<sub>L</sub> at α = ${al}°?`, unit: '', ans: C,
      hint: 'a = a₀/(1 + a₀/(πeAR)). Convert the angle to radians.', steps: [`a = 2π/(1 + 2/(0.8·${AR})) = ${sig(s)} per rad`, `α − α<sub>L=0</sub> = ${al - z}° = ${sig((al - z) * Math.PI / 180)} rad`, `C<sub>L</sub> = <b>${sig(C)}</b>`] }; } },
  { id: 'wing-drag', topic: 'wings', name: 'Drag polar and L/D', g(p) {
    const AR = p(6, 16, 1), C = p(.3, 1.1, .1), c0 = p(.018, .034, .002), i = C * C / (Math.PI * .8 * AR), r = C / (c0 + i);
    return { q: `An aircraft has C<sub>D0</sub> = ${c0}, aspect ratio ${AR}, and e = 0.8. What is its lift-to-drag ratio at C<sub>L</sub> = ${C}?`, unit: '', ans: r,
      hint: 'C<sub>D</sub> = C<sub>D0</sub> + C<sub>L</sub>²/(πeAR).', steps: [`Induced drag: C<sub>L</sub>²/(πeAR) = ${sig(i)}`, `C<sub>D</sub> = ${c0} + ${sig(i)} = ${sig(c0 + i)}`, `L/D = <b>${sig(r)}</b>`] }; } },
  { id: 'wing-stall', topic: 'wings', name: 'Stall speed', g(p) {
    const W = p(6, 30, 2), S = p(12, 30, 2), C = p(1.3, 2.1, .1), n = p(1, 2, .5), V = Math.sqrt(2 * n * W * 1e3 / (1.225 * S * C));
    return { q: `An aircraft weighs ${W} kN, with ${S} m² of wing and C<sub>L,max</sub> = ${C}. What is its stall speed at sea level (ρ = 1.225 kg/m³) ${n === 1 ? 'in level flight' : `in a turn at a load factor of ${n}`}?`, unit: 'm/s', ans: V,
      hint: 'At stall, lift nW equals ½ρV²·S·C<sub>L,max</sub>.', steps: [`Lift needed: nW = ${n * W} kN`, `V = √(2nW/(ρSC<sub>L,max</sub>)) = <b>${sig(V)} m/s</b>`] }; } },
  { id: 'orbit-speed', topic: 'orbits', name: 'Circular orbit speed', g(p) {
    const h = p(200, 2000, 50), v = Math.sqrt(398600 / (6378 + h));
    return { q: `What is the speed of a satellite in a circular Earth orbit at ${h} km altitude? Use μ = 398,600 km³/s² and R<sub>E</sub> = 6,378 km.`, unit: 'km/s', ans: v,
      hint: 'Measure r from Earth’s centre, not its surface.', steps: [`r = 6378 + ${h} = ${6378 + h} km`, `v = √(μ/r) = <b>${sig(v)} km/s</b>`] }; } },
  { id: 'orbit-period', topic: 'orbits', name: 'Orbital period', g(p) {
    const hp = p(200, 1000, 50), ha = p(1000, 20000, 500), a = 6378 + (hp + ha) / 2, T = 2 * Math.PI * Math.sqrt(a ** 3 / 398600) / 60;
    return { q: `An Earth orbit has a perigee altitude of ${hp} km and an apogee altitude of ${ha} km. What is its period? Use μ = 398,600 km³/s² and R<sub>E</sub> = 6,378 km.`, unit: 'min', ans: T,
      hint: 'Only the semi-major axis matters: average the perigee and apogee radii.', steps: [`a = 6378 + (${hp} + ${ha})/2 = ${sig(a, 6)} km`, `T = 2π√(a³/μ) = ${sig(T * 60)} s = <b>${sig(T)} min</b>`] }; } },
  { id: 'orbit-transfer', topic: 'orbits', name: 'Hohmann departure burn', g(p) {
    const h1 = p(200, 600, 50), h2 = p(5000, 36000, 1000), r1 = 6378 + h1, r2 = 6378 + h2, a = (r1 + r2) / 2, v = Math.sqrt(398600 / r1), t = Math.sqrt(398600 * (2 / r1 - 1 / a));
    return { q: `A spacecraft leaves a ${h1} km circular orbit on a Hohmann transfer to ${h2.toLocaleString('en-US')} km altitude. What Δv does the first burn need? Use μ = 398,600 km³/s² and R<sub>E</sub> = 6,378 km.`, unit: 'km/s', ans: t - v,
      hint: 'Use vis-viva, v² = μ(2/r − 1/a), at the perigee of the transfer ellipse.', steps: [`r₁ = ${r1} km, r₂ = ${r2} km, a = ${sig(a, 6)} km`, `Circular speed: ${sig(v)} km/s`, `Transfer perigee speed: ${sig(t)} km/s`, `Δv₁ = <b>${sig(t - v)} km/s</b>`] }; } },
  { id: 'orbit-rocket', topic: 'orbits', name: 'Rocket equation', g(p) {
    const m = p(500, 5000, 250), I = p(220, 450, 10), d = p(1, 4.5, .25), mp = m * (Math.exp(d * 1e3 / (I * 9.81)) - 1);
    return { q: `A stage has a burnout mass of ${m.toLocaleString('en-US')} kg and an I<sub>sp</sub> of ${I} s. How much propellant does it need for a Δv of ${d} km/s? Use g₀ = 9.81 m/s².`, unit: 'kg', ans: mp,
      hint: 'Δv = I<sub>sp</sub>g₀ ln(m₀/m<sub>f</sub>). Propellant is m₀ − m<sub>f</sub>.', steps: [`Exhaust speed: I<sub>sp</sub>g₀ = ${sig(I * 9.81)} m/s`, `m₀/m<sub>f</sub> = e^(${d * 1e3}/${sig(I * 9.81)}) = ${sig(mp / m + 1)}`, `m<sub>p</sub> = ${m}·(${sig(mp / m + 1)} − 1) = <b>${sig(mp)} kg</b>`] }; } },
  { id: 'cycle-carnot', topic: 'cycles', name: 'Carnot limit', g(p) {
    const H = p(600, 1800, 50), C = p(280, 320, 10), Q = p(50, 500, 25), e = 1 - C / H;
    return { q: `An engine takes in ${Q} kW of heat at ${H} K and rejects heat at ${C} K. What is the most power it could possibly deliver?`, unit: 'kW', ans: Q * e,
      hint: 'No engine beats η = 1 − T<sub>C</sub>/T<sub>H</sub>, with absolute temperatures.', steps: [`η<sub>max</sub> = 1 − ${C}/${H} = ${sig(e)}`, `W = ηQ = <b>${sig(Q * e)} kW</b>`] }; } },
  { id: 'cycle-otto', topic: 'cycles', name: 'Otto cycle efficiency', g(p) {
    const r = p(7, 13, .5), e = 100 * (1 - r ** -.4);
    return { q: `What is the ideal thermal efficiency of an air-standard Otto cycle with a compression ratio of ${r}? Use k = 1.4.`, unit: '%', ans: e,
      hint: 'It depends only on the compression ratio and k.', steps: [`η = 1 − r^(1−k) = 1 − ${r}^(−0.4)`, `η = <b>${sig(e)}%</b>`] }; } },
  { id: 'cycle-compressor', topic: 'cycles', name: 'Compressor exit temperature', g(p) {
    const T = p(260, 310, 10), r = p(5, 30, 1), n = p(.78, .92, .02), i = T * r ** (1 / 3.5), o = T + (i - T) / n;
    return { q: `A compressor takes in air at ${T} K and raises its pressure by a factor of ${r}. Its isentropic efficiency is ${n}. What is the exit temperature? Use k = 1.4.`, unit: 'K', ans: o,
      hint: 'Find the ideal exit temperature first. The real temperature rise is larger by 1/η.', steps: [`Ideal: T<sub>2s</sub> = ${T}·${r}^(0.4/1.4) = ${sig(i)} K`, `T₂ = T₁ + (T<sub>2s</sub> − T₁)/η = ${T} + ${sig(i - T)}/${n}`, `T₂ = <b>${sig(o)} K</b>`] }; } },
  { id: 'cycle-brayton', topic: 'cycles', name: 'Brayton net work', g(p) {
    const H = p(1100, 1700, 50), r = p(6, 24, 2), t = r ** (1 / 3.5), c = 1.005 * 300 * (t - 1), w = 1.005 * H * (1 - 1 / t);
    return { q: `An ideal Brayton cycle takes in air at 300 K, with a pressure ratio of ${r} and a turbine inlet temperature of ${H} K. What is the net work per kilogram of air? Use c<sub>p</sub> = 1.005 kJ/(kg·K) and k = 1.4.`, unit: 'kJ/kg', ans: w - c,
      hint: 'Net work is turbine work minus compressor work. Both temperature ratios equal r^((k−1)/k).', steps: [`Temperature ratio: ${r}^(0.4/1.4) = ${sig(t)}`, `Compressor: 1.005·300·(${sig(t)} − 1) = ${sig(c)} kJ/kg`, `Turbine: 1.005·${H}·(1 − 1/${sig(t)}) = ${sig(w)} kJ/kg`, `Net = <b>${sig(w - c)} kJ/kg</b>`] }; } },
  { id: 'control-frequency', topic: 'control', name: 'Natural frequency', g(p) {
    const m = p(1, 20, 1), k = p(100, 5000, 100), f = Math.sqrt(k / m) / 2 / Math.PI;
    return { q: `A ${m} kg mass hangs on a spring of stiffness ${k} N/m. What is its undamped natural frequency in hertz?`, unit: 'Hz', ans: f,
      hint: 'ω<sub>n</sub> = √(k/m) is in rad/s. Divide by 2π.', steps: [`ω<sub>n</sub> = √(${k}/${m}) = ${sig(Math.sqrt(k / m))} rad/s`, `f = ω<sub>n</sub>/2π = <b>${sig(f)} Hz</b>`] }; } },
  { id: 'control-damping', topic: 'control', name: 'Damping ratio', g(p) {
    const m = p(1, 10, 1), k = p(50, 800, 50), c = p(4, 60, 2), z = c / (2 * Math.sqrt(k * m));
    return { q: `A system has m = ${m} kg, c = ${c} N·s/m, and k = ${k} N/m. What is its damping ratio?`, unit: '', ans: z,
      hint: 'Compare c with the critical damping 2√(km).', steps: [`c<sub>crit</sub> = 2√(${k}·${m}) = ${sig(2 * Math.sqrt(k * m))} N·s/m`, `ζ = c/c<sub>crit</sub> = <b>${sig(z)}</b>, so it is ${z < 1 ? 'underdamped' : z > 1 ? 'overdamped' : 'critically damped'}`] }; } },
  { id: 'control-overshoot', topic: 'control', name: 'Step overshoot', g(p) {
    const z = p(.1, .7, .05), x = Math.PI * z / Math.sqrt(1 - z * z), o = 100 * Math.exp(-x);
    return { q: `A standard second-order system has a damping ratio of ${z}. By what percentage does its step response overshoot?`, unit: '%', ans: o,
      hint: 'Overshoot = exp(−πζ/√(1−ζ²)). Frequency doesn’t matter.', steps: [`πζ/√(1−ζ²) = ${sig(x)}`, `Overshoot = e^(−${sig(x)}) = <b>${sig(o)}%</b>`] }; } },
  { id: 'control-error', topic: 'control', name: 'Steady-state error', g(p) {
    const k = p(5, 50, 5), K = p(10, 200, 10), e = 100 * k / (k + K);
    return { q: `A spring-loaded positioner of stiffness ${k} N/m is driven by a proportional controller with K<sub>p</sub> = ${K} N/m. For a constant target, what is the steady-state error as a percentage of the target?`, unit: '%', ans: e,
      hint: 'At rest, the controller force K<sub>p</sub>(r − x) balances the spring force kx.', steps: [`K<sub>p</sub>(r − x) = kx, so x/r = K<sub>p</sub>/(k + K<sub>p</sub>) = ${sig(K / (k + K))}`, `Error = k/(k + K<sub>p</sub>) = <b>${sig(e)}%</b>`] }; } },
  { id: 'mat-elastic', topic: 'materials', name: 'Elastic stretch', g(p) {
    const d = p(10, 20, 1), L = p(1, 5, .5), F = p(4, 14, 1), al = p(0, 1, 1), E = al ? 72 : 207, A = Math.PI * d * d / 4, x = F * 1e3 * L * 1e3 / (A * E * 1e3);
    return { q: `A ${al ? 'aluminum (E = 72 GPa)' : 'steel (E = 207 GPa)'} rod ${d} mm in diameter and ${L} m long carries ${F} kN in tension. How much does it stretch, assuming it stays elastic?`, unit: 'mm', ans: x,
      hint: 'δ = FL/(AE). In N and mm, 1 GPa = 1000 N/mm².', steps: [`A = πd²/4 = ${sig(A)} mm²`, `σ = F/A = ${sig(F * 1e3 / A)} MPa`, `δ = σL/E = <b>${sig(x)} mm</b>`] }; } },
  { id: 'mat-permanent', topic: 'materials', name: 'Strain left after unloading', g(p) {
    const e = p(1.5, 6, .5), s = p(350, 550, 10), E = 72, el = s / (E * 1e3) * 100;
    return { q: `An aluminum bar (E = 72 GPa) is pulled to a total strain of ${e}%, where the stress is ${s} MPa, and then unloaded. What strain remains?`, unit: '%', ans: e - el,
      hint: 'Unloading follows a line parallel to the original elastic slope.', steps: [`Elastic strain recovered: σ/E = ${s}/72,000 = ${sig(el)}%`, `Remaining: ${e} − ${sig(el)} = <b>${sig(e - el)}%</b>`] }; } },
  { id: 'mat-fracture', topic: 'materials', name: 'Critical crack length', g(p) {
    const K = p(24, 90, 2), s = p(150, 400, 10), a = (K / (1.12 * s)) ** 2 / Math.PI * 1e3;
    return { q: `A wide plate with K<sub>Ic</sub> = ${K} MPa·√m carries a tensile stress of ${s} MPa. How long can an edge crack grow before the plate breaks? Use K = 1.12σ√(πa).`, unit: 'mm', ans: a,
      hint: 'Set K equal to K<sub>Ic</sub> and solve for a. The result comes out in meters.', steps: [`a = (1/π)·(K<sub>Ic</sub>/(1.12σ))²`, `K<sub>Ic</sub>/(1.12σ) = ${sig(K / 1.12 / s)} √m`, `a = ${sig(a / 1e3)} m = <b>${sig(a)} mm</b>`] }; } },
  { id: 'mat-fatigue', topic: 'materials', name: 'Fatigue with a mean stress', g(p) {
    const Se = p(200, 400, 20), Su = p(600, 1200, 50), am = p(40, 120, 10), me = p(50, 200, 10), n = 1 / (am / Se + me / Su);
    return { q: `A steel shaft has an endurance limit of ${Se} MPa and an ultimate strength of ${Su} MPa. Its stress alternates by ±${am} MPa about a mean of ${me} MPa. What is the Goodman safety factor for infinite life?`, unit: '', ans: n,
      hint: '1/n = σ<sub>a</sub>/S<sub>e</sub> + σ<sub>m</sub>/S<sub>u</sub>.', steps: [`σ<sub>a</sub>/S<sub>e</sub> = ${sig(am / Se)}`, `σ<sub>m</sub>/S<sub>u</sub> = ${sig(me / Su)}`, `n = 1/${sig(1 / n)} = <b>${sig(n)}</b>`] }; } },
  { id: 'mat-select', topic: 'materials', name: 'Mass from a merit index', g(p) {
    const al = p(0, 1, 1), M = p(5, 40, 1), [n, E, r] = al ? ['aluminum', 72, 2780] : ['titanium', 114, 4430], x = M * r / 7850 * Math.sqrt(207 / E);
    return { q: `A solid steel beam (E = 207 GPa, ρ = 7850 kg/m³) has a mass of ${M} kg. You replace it with ${n} (E = ${E} GPa, ρ = ${r} kg/m³), with the same length and bending stiffness and a square section scaled to suit. What is the new mass?`, unit: 'kg', ans: x,
      hint: 'Stiffness goes as EA², so the mass goes as ρ/E^½.', steps: [`Same EI, with I ∝ A²: A₂/A₁ = √(207/${E}) = ${sig(Math.sqrt(207 / E))}`, `m₂/m₁ = (${r}/7850)·${sig(Math.sqrt(207 / E))} = ${sig(x / M)}`, `m₂ = <b>${sig(x)} kg</b>`] }; } },
  { id: 'launch-liftoff', topic: 'launch', name: 'Liftoff acceleration', g(p) {
    const m = p(300, 700, 20), k = p(1.2, 1.7, .05), T = Math.round(m * 9.81 * k / 10) * 10, a = T / m - 9.81;
    return { q: `A rocket with a mass of ${m} t lifts off with ${T.toLocaleString('en-US')} kN of thrust. What is its initial upward acceleration?`, unit: 'm/s²', ans: a,
      hint: 'Net force is thrust minus weight. Kilonewtons divided by tonnes gives m/s².', steps: [`T/m = ${T}/${m} = ${sig(T / m)} m/s²`, `a = T/m − g = <b>${sig(a)} m/s²</b>`] }; } },
  { id: 'launch-q', topic: 'launch', name: 'Dynamic pressure in flight', g(p) {
    const h = p(4, 20, 1), v = p(200, 700, 20), r = 1.225 * Math.exp(-h / 8), q = r * v * v / 2 / 1e3;
    return { q: `A rocket passes ${h} km at ${v} m/s. Model density as ρ = 1.225·e^(−h/H) kg/m³ with H = 8 km. What is the dynamic pressure?`, unit: 'kPa', ans: q,
      hint: 'Find the density first, then use q = ½ρv².', steps: [`ρ = 1.225·e^(−${h}/8) = ${sig(r)} kg/m³`, `q = ½·${sig(r)}·${v}² = <b>${sig(q)} kPa</b>`] }; } },
  { id: 'launch-stages', topic: 'launch', name: 'Two-stage Δv', g(p) {
    const I1 = p(280, 320, 10), I2 = p(330, 450, 10), r1 = p(2.8, 4, .1), r2 = p(3, 6, .2), d = 9.81e-3 * (I1 * Math.log(r1) + I2 * Math.log(r2));
    return { q: `A two-stage rocket has these values. Stage 1: I<sub>sp</sub> = ${I1} s, mass ratio ${r1}. Stage 2: I<sub>sp</sub> = ${I2} s, mass ratio ${r2}. What total Δv can it produce? Use g₀ = 9.81 m/s².`, unit: 'km/s', ans: d,
      hint: 'Use the rocket equation for each stage, then add. Don’t multiply by the combined ratio with one I<sub>sp</sub>.', steps: [`Stage 1: ${I1}·9.81·ln ${r1} = ${sig(9.81 * I1 * Math.log(r1))} m/s`, `Stage 2: ${I2}·9.81·ln ${r2} = ${sig(9.81 * I2 * Math.log(r2))} m/s`, `Total = <b>${sig(d)} km/s</b>`] }; } },
  { id: 'fluid-bernoulli', topic: 'fluids', name: 'Pressure drop in a contraction', g(p) {
    const D = p(60, 120, 10), d = D / 2, V = p(1, 3, .25), v = V * 4, dp = 998 * (v * v - V * V) / 2 / 1e3;
    return { q: `Water (ρ = 998 kg/m³) flows at ${V} m/s in a ${D} mm pipe that narrows smoothly to ${d} mm. Ignoring friction and height, how far does the pressure fall?`, unit: 'kPa', ans: dp,
      hint: 'The same flow passes both sections, so find the second speed from the areas. Then use Bernoulli.', steps: [`V₂ = V₁(D₁/D₂)² = ${V}·4 = ${sig(v)} m/s`, `Δp = ½ρ(V₂² − V₁²) = <b>${sig(dp)} kPa</b>`] }; } },
  { id: 'fluid-laminar', topic: 'fluids', name: 'Laminar pressure drop', g(p) {
    const mu = p(.1, .4, .05), D = p(20, 40, 5), V = p(.2, .8, .1), L = p(5, 30, 5), Re = 890 * V * D / 1e3 / mu, dp = 32 * mu * L * V / (D / 1e3) ** 2 / 1e3;
    return { q: `Oil with ρ = 890 kg/m³ and μ = ${mu} Pa·s flows at ${V} m/s through ${L} m of ${D} mm pipe. What pressure drop does friction cause?`, unit: 'kPa', ans: dp,
      hint: 'Check the Reynolds number first. Below about 2,300 the flow is laminar and f = 64/Re.', steps: [`Re = ρVD/μ = ${sig(Re)}, so the flow is laminar`, `f = 64/Re = ${sig(64 / Re)}`, `Δp = f(L/D)·½ρV² = <b>${sig(dp)} kPa</b>`] }; } },
  { id: 'fluid-loss', topic: 'fluids', name: 'Head loss in a turbulent pipe', g(p) {
    const D = p(50, 150, 10), Q = +(p(1, 3, .25) * (D / 50) ** 2 * 1.9635).toFixed(1), L = p(50, 400, 50), f = p(.018, .03, .002), V = Q / 1e3 / (Math.PI * (D / 1e3) ** 2 / 4), h = f * L / (D / 1e3) * V * V / 19.62;
    return { q: `${Q} L/s of water flows through ${L} m of ${D} mm pipe with a Darcy friction factor of ${f}. What is the friction head loss? Use g = 9.81 m/s².`, unit: 'm', ans: h,
      hint: 'Find the mean speed from the flow and the area, then use Darcy–Weisbach.', steps: [`V = Q/A = ${sig(V)} m/s`, `h<sub>f</sub> = f(L/D)V²/2g = <b>${sig(h)} m</b>`] }; } },
  { id: 'fluid-pump', topic: 'fluids', name: 'Pump shaft power', g(p) {
    const Q = p(5, 40, 1), H = p(10, 60, 2), n = p(.55, .8, .05), P = 998 * 9.81 * Q / 1e3 * H / n / 1e3;
    return { q: `A pump raises ${Q} L/s of water (ρ = 998 kg/m³) through a total head of ${H} m at ${Math.round(n * 100)}% efficiency. How much shaft power does it need? Use g = 9.81 m/s².`, unit: 'kW', ans: P,
      hint: 'Water power is ρgQH, with Q in m³/s. Divide by the efficiency.', steps: [`ρgQH = ${sig(P * n)} kW`, `Shaft power = ${sig(P * n)}/${n} = <b>${sig(P)} kW</b>`] }; } },
  { id: 'fluid-bl', topic: 'fluids', name: 'Laminar boundary layer', g(p) {
    const V = p(2, 10, 1), x = p(.1, .7, .05), Re = V * x / 1.5e-5, d = 5 * x / Math.sqrt(Re) * 1e3;
    return { q: `Air (ν = 1.5×10⁻⁵ m²/s) flows at ${V} m/s along a smooth flat plate. How thick is the laminar boundary layer ${x} m from the front edge?`, unit: 'mm', ans: d,
      hint: 'Blasius: δ ≈ 5x/√Re<sub>x</sub>, with Re<sub>x</sub> based on distance from the front edge.', steps: [`Re<sub>x</sub> = Vx/ν = ${sig(Re)}, below about 500,000, so laminar`, `δ = 5·${x}/√${sig(Re)} = <b>${sig(d)} mm</b>`] }; } },
  { id: 'heat-wall', topic: 'heat', name: 'Heat loss through a layered wall', g(p) {
    const A = p(8, 30, 2), t = p(50, 200, 10), k = p(.03, .05, .005), dT = p(15, 40, 5), R = .12 + .1 / .7 + t / 1e3 / k + .04, q = A * dT / R;
    return { q: `A ${A} m² wall has 100 mm of brick (k = 0.7 W/m·K) and ${t} mm of insulation (k = ${k} W/m·K). The air films add 0.12 m²·K/W inside and 0.04 outside. The air temperatures differ by ${dT} °C. How much heat leaks through?`, unit: 'W', ans: q,
      hint: 'Resistances in series add. Per square meter, each layer has thickness/k.', steps: [`Brick: 0.1/0.7 = 0.1429. Insulation: ${t / 1e3}/${k} = ${sig(t / 1e3 / k)} m²·K/W`, `Total R = ${sig(R)} m²·K/W`, `q = AΔT/R = <b>${sig(q)} W</b>`] }; } },
  { id: 'heat-sink', topic: 'heat', name: 'Chip temperature from resistances', g(p) {
    const P = p(20, 90, 10), a = p(.1, .3, .05), h = p(20, 80, 5), A = p(.08, .3, .02), T = p(20, 40, 5), R = a + 1 / (h * A), c = T + P * R;
    return { q: `A ${P} W chip sits on a heat sink. The paste between them has a resistance of ${a} K/W. The fins have an effective area of ${A} m² and h = ${h} W/m²·K, in ${T} °C air. How hot does the chip get?`, unit: '°C', ans: c,
      hint: 'Convection has a resistance of 1/(hA). Add it to the paste, then multiply by the power.', steps: [`1/(hA) = ${sig(1 / (h * A))} K/W`, `R = ${sig(R)} K/W`, `T = ${T} + ${P}·${sig(R)} = <b>${sig(c)} °C</b>`] }; } },
  { id: 'heat-fin', topic: 'heat', name: 'Fin efficiency', g(p) {
    const k = [200, 390, 16][p(0, 2, 1)], h = p(20, 80, 10), t = p(.5, 2, .5), H = p(20, 50, 5), m = Math.sqrt(2 * h / (k * t / 1e3)), x = m * H / 1e3, e = Math.tanh(x) / x * 100;
    return { q: `A thin straight fin is ${H} mm tall and ${t} mm thick, with k = ${k} W/m·K and h = ${h} W/m²·K. Treat the tip as insulated. What is the fin efficiency?`, unit: '%', ans: e,
      hint: 'η = tanh(mH)/(mH), with m = √(2h/kt).', steps: [`m = √(2·${h}/(${k}·${t / 1e3})) = ${sig(m)} m⁻¹`, `mH = ${sig(x)}`, `η = tanh(${sig(x)})/${sig(x)} = <b>${sig(e)}%</b>`] }; } },
  { id: 'heat-lumped', topic: 'heat', name: 'Cooling time of a small part', g(p) {
    const D = p(10, 30, 2), h = p(30, 120, 10), T0 = p(200, 500, 50), T = p(50, 100, 10), tau = 7850 * 475 * D / 1e3 / 6 / h, t = tau * Math.log((T0 - 25) / (T - 25)) / 60;
    return { q: `A ${D} mm steel ball (ρ = 7,850 kg/m³, c = 475 J/kg·K, k = 45 W/m·K) leaves a furnace at ${T0} °C into 25 °C air with h = ${h} W/m²·K. How long until it reaches ${T} °C?`, unit: 'min', ans: t,
      hint: 'Check that Bi = h(D/6)/k is below 0.1. If it is, the ball stays nearly uniform and cools exponentially.', steps: [`Bi = ${sig(h * D / 6e3 / 45, 2)}, so treat it as one temperature`, `τ = ρcD/(6h) = ${sig(tau)} s`, `t = τ ln((${T0} − 25)/(${T} − 25)) = <b>${sig(t)} min</b>`] }; } },
  { id: 'heat-rad', topic: 'heat', name: 'Radiator in space', g(p) {
    const P = p(200, 2000, 100), T = p(280, 340, 10), e = p(.8, .9, .05), A = P / (e * 5.67e-8 * T ** 4);
    return { q: `A satellite must shed ${P} W from a radiator at ${T} K with emissivity ${e}. The panel radiates from one side and absorbs nothing. How much area does it need? Use σ = 5.67×10⁻⁸ W/m²·K⁴.`, unit: 'm²', ans: A,
      hint: 'With no air, radiation is the only way out: P = εσAT⁴.', steps: [`εσT⁴ = ${sig(e * 5.67e-8 * T ** 4)} W/m²`, `A = P/(εσT⁴) = <b>${sig(A)} m²</b>`] }; } },
  { id: 'rot-roll', topic: 'rotation', name: 'Speed of a rolling body', g(p) {
    const [n, b, t] = [['solid ball', .4, '2/5'], ['solid cylinder', .5, '1/2'], ['thin hollow ball', 2 / 3, '2/3'], ['thin hoop', 1, '1']][p(0, 3, 1)], h = p(.5, 5, .25), v = Math.sqrt(19.62 * h / (1 + b));
    return { q: `A ${n} (I = ${t === '1' ? '' : t + ' '}mr²) starts from rest and rolls without slipping down a drop of ${h} m. How fast is it moving at the bottom? Use g = 9.81 m/s².`, unit: 'm/s', ans: v,
      hint: 'Potential energy becomes both forward and spinning energy, with ω = v/r. The mass and radius cancel.', steps: [`mgh = ½mv²(1 + ${t})`, `v = √(2·9.81·${h}/${sig(1 + b)}) = <b>${sig(v)} m/s</b>`] }; } },
  { id: 'rot-spinup', topic: 'rotation', name: 'Spinning up a flywheel', g(p) {
    const m = p(10, 80, 5), R = p(.1, .4, .05), T = p(5, 40, 5), N = p(600, 3000, 200), I = m * R * R / 2, t = I * N * Math.PI / 30 / T;
    return { q: `A solid disc flywheel has a mass of ${m} kg and a radius of ${R} m. A motor applies a steady ${T} N·m. How long does it take to go from rest to ${N.toLocaleString('en-US')} rpm?`, unit: 's', ans: t,
      hint: 'τ = Iα, with I = ½mR² for a disc. Convert rpm to rad/s.', steps: [`I = ½·${m}·${R}² = ${sig(I)} kg·m²`, `ω = ${N}·2π/60 = ${sig(N * Math.PI / 30)} rad/s`, `t = Iω/τ = <b>${sig(t)} s</b>`] }; } },
  { id: 'rot-pendulum', topic: 'rotation', name: 'Swinging rod', g(p) {
    const L = p(.4, 2, .1), x = +(L * p(.1, .5, .1)).toFixed(3), T = 2 * Math.PI * Math.sqrt((L * L / 12 + x * x) / (9.81 * x));
    return { q: `A uniform rod ${L} m long swings from a pivot ${x} m from its center. What is the period of small swings? Use g = 9.81 m/s².`, unit: 's', ans: T,
      hint: 'Use the parallel-axis theorem for I about the pivot, then T = 2π√(I/mgx).', steps: [`I/m = L²/12 + x² = ${sig(L * L / 12 + x * x)} m²`, `T = 2π√(${sig(L * L / 12 + x * x)}/(9.81·${x})) = <b>${sig(T)} s</b>`] }; } },
  { id: 'rot-wheel', topic: 'rotation', name: 'Turning a satellite with a reaction wheel', g(p) {
    const Is = p(20, 200, 10), Iw = p(.01, .05, .005), N = p(1000, 5000, 500), a = p(30, 180, 30), w = Iw * N * Math.PI / 30 / Is, t = a * Math.PI / 180 / w;
    return { q: `A satellite at rest has a moment of inertia of ${Is} kg·m². It spins up an internal wheel of ${Iw} kg·m² to ${N.toLocaleString('en-US')} rpm, measured against the stars. How long does the satellite take to turn ${a}°? Ignore the spin-up time.`, unit: 's', ans: t,
      hint: 'Total angular momentum stays zero, so the satellite turns the other way.', steps: [`Wheel: Iω = ${Iw}·${sig(N * Math.PI / 30)} = ${sig(Iw * N * Math.PI / 30)} N·m·s`, `Satellite: ω = ${sig(w)} rad/s`, `t = ${sig(a * Math.PI / 180)}/${sig(w)} = <b>${sig(t)} s</b>`] }; } },
  { id: 'rot-gyro', topic: 'rotation', name: 'Gyroscope precession', g(p) {
    const m = p(.5, 3, .5), R = p(.05, .2, .05), x = p(.05, .2, .05), N = p(1500, 6000, 500), w = N * Math.PI / 30, O = 9.81 * x / (m * R * R / 2 / m * w);
    return { q: `A ${m} kg solid disc of radius ${R} m spins at ${N.toLocaleString('en-US')} rpm on a light horizontal axle. The axle is held at one end, ${x} m from the disc. How fast does the axle swing around the support? Use g = 9.81 m/s².`, unit: 'rad/s', ans: O,
      hint: 'Torque changes the direction of the angular momentum: Ω = τ/(Iω).', steps: [`τ = mgx = ${sig(m * 9.81 * x)} N·m`, `Iω = ½mR²ω = ${sig(m * R * R / 2 * w)} kg·m²/s`, `Ω = <b>${sig(O)} rad/s</b>`] }; } },
  { id: 'col-slender', topic: 'columns', name: 'Slenderness ratio', g(p) {
    const D = p(40, 100, 5), t = p(2, 6, 1), L = p(1, 3, .5), [n, K] = [['pinned at both ends', 1], ['fixed at the base and free on top', 2], ['fixed at both ends', .5]][p(0, 2, 1)], d = D - 2 * t, r = Math.sqrt(D * D + d * d) / 4, l = K * L * 1e3 / r;
    return { q: `A tube has an outer diameter of ${D} mm, a wall ${t} mm thick, and a length of ${L} m. It is ${n}. What is its slenderness ratio KL/r<sub>g</sub>?`, unit: '', ans: l,
      hint: `The radius of gyration of a tube is r<sub>g</sub> = √(D² + d²)/4. Here K = ${K}.`, steps: [`d = ${d} mm, so r<sub>g</sub> = √(${D}² + ${d}²)/4 = ${sig(r)} mm`, `KL/r<sub>g</sub> = ${K}·${L * 1e3}/${sig(r)} = <b>${sig(l)}</b>`] }; } },
  { id: 'col-euler', topic: 'columns', name: 'Euler buckling load', g(p) {
    const [n, E] = [['steel', 200], ['aluminum', 69]][p(0, 1, 1)], d = p(16, 30, 2), L = p(1.5, 3, .25), I = Math.PI * d ** 4 / 64, P = Math.PI ** 2 * E * I / (L * 1e3) ** 2;
    return { q: `A solid round ${n} rod (E = ${E} GPa) is ${d} mm across, ${L} m long, and pinned at both ends. At what compressive load does it buckle?`, unit: 'kN', ans: P,
      hint: 'P = π²EI/L² with I = πd⁴/64. The rod is slender, so Euler applies.', steps: [`I = π·${d}⁴/64 = ${sig(I)} mm⁴`, `P = π²EI/L² = <b>${sig(P)} kN</b>`] }; } },
  { id: 'shaft-stress', topic: 'columns', name: 'Shear stress in a hollow shaft', g(p) {
    const D = p(30, 90, 5), d = +(D * p(.5, .8, .1)).toFixed(1), T = p(200, 1000, 50), J = Math.PI * (D ** 4 - d ** 4) / 32, s = T * 1e3 * D / 2 / J;
    return { q: `A hollow shaft has an outer diameter of ${D} mm and an inner diameter of ${d} mm. It carries ${T} N·m of torque. What is the largest shear stress?`, unit: 'MPa', ans: s,
      hint: 'τ = Tr/J at the outer surface, with J = π(D⁴ − d⁴)/32.', steps: [`J = ${sig(J)} mm⁴`, `τ = ${T * 1e3}·${D / 2}/${sig(J)} = <b>${sig(s)} MPa</b>`] }; } },
  { id: 'shaft-twist', topic: 'columns', name: 'Angle of twist', g(p) {
    const d = p(30, 45, 5), L = p(.5, 2, .25), T = p(200, 600, 50), [n, G] = [['steel', 77], ['aluminum', 26]][p(0, 1, 1)], J = Math.PI * d ** 4 / 32, a = T * 1e3 * L * 1e3 / (G * 1e3 * J) * 180 / Math.PI;
    return { q: `A solid ${n} shaft (G = ${G} GPa) is ${d} mm across and ${L} m long. How far does ${T} N·m twist it?`, unit: '°', ans: a,
      hint: 'θ = TL/(GJ) in radians, with J = πd⁴/32. Convert to degrees.', steps: [`J = ${sig(J)} mm⁴`, `θ = TL/(GJ) = ${sig(a * Math.PI / 180)} rad = <b>${sig(a)}°</b>`] }; } },
  { id: 'shaft-power', topic: 'columns', name: 'Shaft size from power', g(p) {
    const P = p(5, 100, 5), N = p(500, 3000, 250), t = p(30, 80, 10), T = P * 1e3 / (N * Math.PI / 30), d = Math.cbrt(16 * T * 1e3 / (Math.PI * t));
    return { q: `A solid shaft must deliver ${P} kW at ${N.toLocaleString('en-US')} rpm without the shear stress passing ${t} MPa. How wide must it be?`, unit: 'mm', ans: d,
      hint: 'Torque is power divided by ω. For a solid shaft, τ = 16T/(πd³).', steps: [`T = P/ω = ${sig(T)} N·m`, `d = ∛(16T/πτ) = <b>${sig(d)} mm</b>`] }; } },
  { id: 'catch-vt', topic: 'catch', name: 'Falling belly-first', g(p) {
    const m = p(100, 200, 10), A = p(300, 500, 20), C = p(1, 1.4, .1), v = Math.sqrt(2 * m * 1e3 * 9.81 / (1.2 * C * A));
    return { q: `A ${m} t ship falls belly-first through air of 1.2 kg/m³. It shows the air an area of ${A} m², with a drag coefficient of ${sig(C)}. What is its terminal velocity? Use g = 9.81 m/s².`, unit: 'm/s', ans: v,
      hint: 'At terminal velocity, drag equals weight.', steps: [`½ρv²C<sub>d</sub>A = mg = ${sig(m * 9.81)} kN`, `v = √(2mg/ρC<sub>d</sub>A) = <b>${sig(v)} m/s</b>`] }; } },
  { id: 'catch-stop', topic: 'catch', name: 'Last chance to brake', g(p) {
    const m = p(120, 180, 10), v = p(50, 90, 5), T = p(3.5, 7, .5), a = T * 1e3 / m - 9.81, d = v * v / 2 / a;
    return { q: `A ${m} t ship is upright and falling at ${v} m/s. Its engines can give ${T} MN. What is the lowest height at which full thrust can still stop it? Ignore the air and fuel burned. Use g = 9.81 m/s².`, unit: 'm', ans: d,
      hint: 'Find the net upward acceleration first: a = T/m − g.', steps: [`a = ${T * 1e3}/${m} − 9.81 = ${sig(a)} m/s²`, `d = v²/2a = <b>${sig(d)} m</b>`] }; } },
  { id: 'catch-lean', topic: 'catch', name: 'Holding against the wind', g(p) {
    const m = p(120, 180, 10), w = p(8, 20, 1), A = p(300, 500, 20), F = .5 * 1.2 * w * w * 1.1 * A / 1e3, a = Math.atan(F / (m * 9.81)) * 180 / Math.PI;
    return { q: `An upright ${m} t ship hovers in a ${w} m/s crosswind. It shows the wind ${A} m² with a drag coefficient of 1.1. How far must it lean its thrust into the wind to stay put? Use ρ = 1.2 kg/m³ and g = 9.81 m/s².`, unit: '°', ans: a,
      hint: 'The sideways part of the thrust balances the wind, and the vertical part balances the weight.', steps: [`Wind force = ½ρw²C<sub>d</sub>A = ${sig(F)} kN`, `Weight = ${sig(m * 9.81)} kN`, `tan θ = ${sig(F / (m * 9.81))}, so θ = <b>${sig(a)}°</b>`] }; } },
  { id: 'adv-flip', adv: 1, topic: 'catch', name: 'Height for the flip and burn', g(p) {
    const m = p(120, 180, 10), L = p(45, 55, 5), l = p(18, 24, 2), T = p(2.5, 4, .5), del = p(8, 15, 1), v = p(60, 85, 5), Tb = p(4, 7, .5), I = m * 1e3 * L * L / 12, al = T * 1e6 * l * Math.sin(del * Math.PI / 180) / I, tf = 2 * Math.sqrt(Math.PI / 2 / al), a = Tb * 1e3 / m - 9.81, d = v * tf + v * v / 2 / a;
    return { q: `A ${m} t ship falls belly-first at ${v} m/s. Treat it as a uniform rod ${L} m long. To flip, its engines give ${T} MN, ${l} m behind the center of mass, swiveled ${del}° one way for the first 45° of the turn and the other way for the rest. Assume it keeps falling at ${v} m/s during the flip. It then brakes with ${Tb} MN straight up. How high must it start the flip to stop exactly at the arms? Use g = 9.81 m/s².`, unit: 'm', ans: d,
      hint: 'Get the angular acceleration from torque over mL²/12, then the time for half the turn. Add the falling distance to the braking distance.', steps: [`I = mL²/12 = ${sig(I / 1e6)}×10⁶ kg·m²`, `α = Tℓ sin δ/I = ${sig(al)} rad/s²`, `t = 2√((π/2)/α) = ${sig(tf)} s, falling ${sig(v * tf)} m`, `Braking: a = ${sig(a)} m/s², so v²/2a = ${sig(v * v / 2 / a)} m`, `Total = <b>${sig(d)} m</b>`] }; } },
  { id: 'arm-reach', topic: 'arm', name: 'Where is the gripper?', g(p) {
    const L1 = p(.4, .8, .05), L2 = p(.3, .6, .05), a = p(40, 75, 5), k = p(30, 80, 5), R = Math.PI / 180, x = L1 * Math.cos(a * R) + L2 * Math.cos((a - k) * R);
    return { q: `A robot’s upper arm is ${sig(L1)} m long and points ${a}° above horizontal. At the elbow, the ${sig(L2)} m lower arm bends down by ${k}° from the upper arm’s direction. How far is the gripper from the shoulder, measured horizontally?`, unit: 'm', ans: x,
      hint: 'Add the angles first. The lower arm’s angle above horizontal is the shoulder angle minus the elbow bend.', steps: [`Lower arm’s angle = ${a}° − ${k}° = ${String(a - k).replace('-', '−')}°`, `x = L₁cos θ₁ + L₂cos(θ₁ − β)`, `x = ${sig(L1 * Math.cos(a * R))} + ${sig(L2 * Math.cos((a - k) * R))} = <b>${sig(x)} m</b>`] }; } },
  { id: 'arm-bend', topic: 'arm', name: 'How far to bend the elbow', g(p) {
    const L1 = p(.4, .8, .05), L2 = p(.3, .6, .05), f = p(.55, .9, .05), d = +(f * (L1 + L2)).toFixed(2), C = (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), b = Math.acos(C) * 180 / Math.PI;
    return { q: `A two-link arm has lengths ${sig(L1)} m and ${sig(L2)} m. The gripper must reach a point ${sig(d)} m from the shoulder in a straight line. How far must the elbow bend, where 0° means a straight arm?`, unit: '°', ans: b,
      hint: 'Use the law of cosines on the triangle of shoulder, elbow, and gripper. The bend is 180° minus the angle inside the triangle.', steps: ['d² = L₁² + L₂² + 2L₁L₂cos β', `cos β = (${sig(d * d)} − ${sig(L1 * L1)} − ${sig(L2 * L2)})/${sig(2 * L1 * L2)} = ${sig(C).replace('-', '−')}`, `β = <b>${sig(b)}°</b>`] }; } },
  { id: 'arm-hold', topic: 'arm', name: 'Torque to hold a load', g(p) {
    const L1 = p(.4, .8, .05), L2 = p(.3, .6, .05), m1 = p(5, 12, 1), m2 = p(2, 6, 1), m = p(2, 10, 1), T = 9.81 * (m1 * L1 / 2 + m2 * (L1 + L2 / 2) + m * (L1 + L2));
    return { q: `A robot arm is stretched out straight and level. Its upper arm is ${sig(L1)} m long with a mass of ${m1} kg, and its lower arm is ${sig(L2)} m long with a mass of ${m2} kg. Both are uniform. It holds a ${m} kg load at the end. What torque must the shoulder motor supply? Use g = 9.81 m/s².`, unit: 'N·m', ans: T,
      hint: 'Each weight acts at its own center. Multiply each by its horizontal distance from the shoulder.', steps: [`Upper arm: ${m1}·9.81·${sig(L1 / 2)} = ${sig(m1 * 9.81 * L1 / 2)} N·m`, `Lower arm: ${m2}·9.81·${sig(L1 + L2 / 2)} = ${sig(m2 * 9.81 * (L1 + L2 / 2))} N·m`, `Load: ${m}·9.81·${sig(L1 + L2)} = ${sig(m * 9.81 * (L1 + L2))} N·m`, `Total = <b>${sig(T)} N·m</b>`] }; } },
  { id: 'arm-gear', topic: 'arm', name: 'Best gear ratio', g(p) {
    const J = p(1, 9, .5), I = p(1, 8, .5), n = Math.sqrt(I / (J * 1e-4));
    return { q: `A joint motor’s rotor has an inertia of ${sig(J)}×10⁻⁴ kg·m². It turns an arm with an inertia of ${sig(I)} kg·m² through a gearbox with no losses. Which gear ratio accelerates the arm fastest for a given motor torque? Ignore gravity.`, unit: ': 1', ans: n,
      hint: 'The arm’s acceleration is nT/(I + n²J). Find the n that makes it largest.', steps: ['α = nT/(I + n²J)', 'dα/dn = 0 gives I = n²J, so the two inertias match when seen from the same side', `n = √(I/J) = √(${sig(I)}/${sig(J)}×10⁻⁴) = <b>${sig(n)}</b>`] }; } },
  { id: 'arm-sag', topic: 'arm', name: 'Sag under load', g(p) {
    const k = p(600, 2000, 50), m = p(1, 5, .5), L = p(.5, 1, .05), th = m * 9.81 * L / k, d = L * th * 1e3;
    return { q: `A controller holds a level, ${sig(L)} m arm by acting like a spring at the shoulder, with a stiffness of ${k} N·m per radian. It already cancels the arm’s own weight. A ${sig(m)} kg load is then placed at the tip. About how far does the tip sag? Treat the angle as small. Use g = 9.81 m/s².`, unit: 'mm', ans: d,
      hint: 'The spring needs an error to push back. Find the angle where stiffness × angle equals the load’s torque.', steps: [`Torque = mgL = ${sig(m * 9.81 * L)} N·m`, `Angle = ${sig(m * 9.81 * L)}/${k} = ${sig(th)} rad`, `Sag = L·angle = <b>${sig(d)} mm</b>`] }; } },
  { id: 'adv-arm', adv: 1, topic: 'arm', name: 'Elbow speed and power', g(p) {
    const L1 = p(.4, .7, .05), L2 = p(.3, .6, .05), a = p(45, 75, 5), k = p(25, 70, 5), v = p(.2, 1, .1), m = p(2, 8, 1), R = Math.PI / 180, b = (a - k) * R, x = L1 * Math.cos(a * R) + L2 * Math.cos(b), w = v * x / (L1 * L2 * Math.sin(k * R)), T = m * 9.81 * L2 * Math.cos(b), P = T * w;
    return { q: `A light two-link arm has lengths ${sig(L1)} m (upper) and ${sig(L2)} m (lower). The upper arm points ${a}° above horizontal, and the elbow is bent down ${k}° from it. The gripper carries ${m} kg and moves horizontally, straight away from the shoulder, at a steady ${sig(v)} m/s. How much mechanical power does the elbow motor handle at this instant, as a positive number? Measure the elbow’s speed between the two links. Ignore the arm’s own mass and any acceleration. Use g = 9.81 m/s².`, unit: 'W', ans: P,
      hint: 'Set the gripper’s vertical speed to zero to relate the two joint speeds. The elbow torque is the load’s weight times its horizontal distance from the elbow.', steps: [`Gripper’s horizontal distance from the shoulder: x = L₁cos θ₁ + L₂cos(θ₁ − β) = ${sig(x)} m`, `Inverting the Jacobian for a purely horizontal velocity: |β̇| = v·x/(L₁L₂ sin β) = ${sig(w)} rad/s`, `Elbow torque = mg·L₂cos(θ₁ − β) = ${sig(T)} N·m`, `Power = ${sig(T)}·${sig(w)} = <b>${sig(P)} W</b>`] }; } },
  { id: 'nz-mach', topic: 'nozzle', name: 'Mach number', g(p) {
    const V = p(200, 900, 25), T0 = p(210, 300, 5), a = Math.sqrt(1.4 * 287 * T0);
    return { q: `A jet flies at ${V} m/s through air at ${T0} K. What is its Mach number? Use γ = 1.4 and R = 287 J/kg·K.`, unit: '', ans: V / a,
      hint: 'The speed of sound is √(γRT), with T in kelvin.', steps: [`a = √(1.4·287·${T0}) = ${sig(a)} m/s`, `M = V/a = <b>${sig(V / a)}</b>`] }; } },
  { id: 'nz-throat', topic: 'nozzle', name: 'Pressure at the throat', g(p) {
    const P0 = p(300, 2000, 50), g = p(1.2, 1.4, .1), k = pRatio(1, g);
    return { q: `Gas with γ = ${sig(g)} flows from a ${P0.toLocaleString('en-US')} kPa tank through a nozzle and reaches the speed of sound at the throat. What is the pressure there?`, unit: 'kPa', ans: P0 * k,
      hint: 'Use p/p₀ = [1 + (γ − 1)M²/2]^(−γ/(γ − 1)) with M = 1.', steps: [`p/p₀ = [2/(γ + 1)]^(γ/(γ − 1)) = ${sig(k)}`, `p = <b>${sig(P0 * k)} kPa</b>`] }; } },
  { id: 'nz-flow', topic: 'nozzle', name: 'Choked mass flow', g(p) {
    const P0 = p(300, 1500, 100), T0 = p(290, 600, 10), d = p(5, 40, 5), A = Math.PI * d * d / 4e6, md = P0 * 1e3 * A * Math.sqrt(1.4 / (287 * T0)) * (2 / 2.4) ** 3;
    return { q: `Air at ${P0.toLocaleString('en-US')} kPa and ${T0} K leaks through a smooth hole ${d} mm across into the room. The flow is choked. What is the mass flow rate? Use γ = 1.4 and R = 287 J/kg·K.`, unit: 'kg/s', ans: md,
      hint: 'ṁ = p₀A√(γ/RT₀)·[2/(γ + 1)]^((γ + 1)/(2(γ − 1))). For air the last part is 0.5787.', steps: [`A = π·${d}²/4 = ${sig(A * 1e6)} mm²`, `ṁ = p₀A√(γ/RT₀)·0.5787 = <b>${sig(md)} kg/s</b>`, 'Once choked, lowering the pressure outside changes nothing.'] }; } },
  { id: 'nz-area', topic: 'nozzle', name: 'How wide to make the exit', g(p) {
    const M = p(1.5, 5, .1), g = p(1.2, 1.4, .1), a = areaMach(M, g);
    return { q: `A nozzle must speed gas with γ = ${sig(g)} up to Mach ${sig(M)}. How many times larger than the throat must the exit area be?`, unit: '×', ans: a,
      hint: 'A/A* = (1/M)·[(2/(γ + 1))(1 + (γ − 1)M²/2)]^((γ + 1)/(2(γ − 1))).', steps: [`(2/(γ + 1))(1 + (γ − 1)M²/2) = ${sig(2 / (g + 1) * (1 + (g - 1) / 2 * M * M))}`, `Raise it to (γ + 1)/(2(γ − 1)) = ${sig((g + 1) / (2 * (g - 1)))}, then divide by M`, `A/A* = <b>${sig(a)}</b>`] }; } },
  { id: 'nz-thrust', topic: 'nozzle', name: 'Rocket thrust', g(p) {
    const md = p(50, 500, 25), ve = p(2400, 3400, 100), pe = p(30, 90, 5), De = p(.6, 1.4, .2), pa = p(0, 60, 20), A = Math.PI * De * De / 4, F = md * ve / 1e3 + (pe - pa) * A;
    return { q: `An engine burns ${md} kg/s. Its exhaust leaves at ${ve.toLocaleString('en-US')} m/s and ${pe} kPa, through an exit ${sig(De)} m wide. The air outside is at ${pa} kPa. What is the thrust?`, unit: 'kN', ans: F,
      hint: 'Thrust has two parts: momentum ṁv, plus the pressure difference pushing on the exit area.', steps: [`ṁv<sub>e</sub> = ${sig(md * ve / 1e3)} kN`, `(p<sub>e</sub> − p<sub>a</sub>)A<sub>e</sub> = (${pe} − ${pa})·${sig(A)} = ${sig((pe - pa) * A).replace('-', '−')} kN`, `F = <b>${sig(F)} kN</b>`] }; } },
  { id: 'adv-shock', adv: 1, topic: 'nozzle', name: 'A shock at the exit', g(p) {
    const P0 = p(300, 1500, 100), M = p(1.6, 3, .2), k = shock(M, 1.4), p1 = P0 * pRatio(M, 1.4), pb = p1 * k.p;
    return { q: `A supersonic wind tunnel’s nozzle is designed for Mach ${sig(M)}. It is fed with air at ${P0.toLocaleString('en-US')} kPa. What outside pressure would hold a normal shock exactly at the exit? Use γ = 1.4.`, unit: 'kPa', ans: pb,
      hint: 'Find the exit pressure before the shock from the Mach number, then multiply by the pressure jump, 1 + (2γ/(γ + 1))(M² − 1).', steps: [`Before the shock: p₁ = p₀(1 + 0.2M²)<sup>−3.5</sup> = ${sig(p1)} kPa`, `Across it: p₂/p₁ = 1 + 1.1667(M² − 1) = ${sig(k.p)}`, `The flow behind is subsonic, so it leaves at the outside pressure: p₂ = <b>${sig(pb)} kPa</b>`, `The shock also wastes ${sig((1 - k.p0) * 100, 3)}% of the stagnation pressure.`] }; } },
  { id: 'mp-wrench', topic: 'machine', name: 'Tightening a bolt', g(p) {
    const [n, [d, A]] = Object.entries(BOLTS)[p(0, 5, 1)], Sp = [600, 830, 970][p(0, 2, 1)], F = .75 * Sp * A / 1e3;
    return { q: `An ${n} bolt has a stress area of ${A} mm² and a proof strength of ${Sp} MPa. What wrench torque tightens it to 75% of proof? Use T = 0.2Fd.`, unit: 'N·m', ans: .2 * F * d,
      hint: 'Find the clamp force first: 0.75 × proof strength × stress area.', steps: [`F = 0.75·${Sp}·${A} = ${sig(F)} kN`, `T = 0.2·${sig(F)}·${d} = <b>${sig(.2 * F * d)} N·m</b>`] }; } },
  { id: 'mp-share', topic: 'machine', name: 'What the bolt feels', g(p) {
    const Fi = p(20, 60, 5), C = p(.12, .3, .02), P = p(5, 15, 1), F = Fi + C * P;
    return { q: `A bolt is tightened to ${Fi} kN. The bolt supplies ${sig(C * 100)}% of the joint’s stiffness, and the plates supply the rest. A ${P} kN pull is then applied to the joint. What is the force in the bolt?`, unit: 'kN', ans: F,
      hint: 'While the plates still touch, the bolt picks up only its share of the pull.', steps: [`Joint opens at F<sub>i</sub>/(1 − C) = ${sig(Fi / (1 - C))} kN, so it stays shut`, `F = F<sub>i</sub> + CP = ${Fi} + ${sig(C)}·${P} = <b>${sig(F)} kN</b>`] }; } },
  { id: 'mp-gear', topic: 'machine', name: 'Gear ratio', g(p) {
    const a = p(14, 30, 1), b = p(40, 120, 2), T0 = p(5, 60, 5), out = T0 * b / a;
    return { q: `A motor gives ${T0} N·m to a gear with ${a} teeth, which drives one with ${b} teeth. Ignoring friction, what torque comes out?`, unit: 'N·m', ans: out,
      hint: 'Power is unchanged, so torque goes up by the same factor that speed goes down.', steps: [`Ratio = ${b}/${a} = ${sig(b / a)}`, `T = ${T0}·${sig(b / a)} = <b>${sig(out)} N·m</b>`] }; } },
  { id: 'mp-tooth', topic: 'machine', name: 'Stress in a gear tooth', g(p) {
    const [z, Y] = LEWIS[p(0, 6, 1)], m = p(2, 4, .5), T0 = p(20, 60, 5), b = 10 * m, F = 2e3 * T0 / (m * z), s = F / (b * m * Y);
    return { q: `A gear has ${z} teeth, a module of ${sig(m)} mm, and a face ${sig(b)} mm wide. It carries ${T0} N·m. Use the Lewis equation with Y = ${Y} to find the bending stress in a tooth. Ignore dynamic effects.`, unit: 'MPa', ans: s,
      hint: 'The pitch diameter is module × teeth. The tooth force is torque over pitch radius. Then σ = F/(bmY).', steps: [`d = ${sig(m)}·${z} = ${sig(m * z)} mm`, `F = 2T/d = ${sig(F)} N`, `σ = F/(bmY) = <b>${sig(s)} MPa</b>`] }; } },
  { id: 'mp-life', topic: 'machine', name: 'Bearing life', g(p) {
    const C = p(10, 30, 2), P = p(1.5, 5, .5), n = p(600, 3600, 200), L = (C / P) ** 3 * 1e6 / 60 / n;
    return { q: `A ball bearing is rated at ${C} kN for a million turns. It carries ${sig(P)} kN at ${n.toLocaleString('en-US')} rpm. For how many hours will 90% of these bearings last?`, unit: 'h', ans: L,
      hint: 'Life in millions of turns is (C₁₀/F<sub>r</sub>)³ for ball bearings.', steps: [`(C₁₀/F<sub>r</sub>)³ = ${sig((C / P) ** 3)} million turns`, `L = ${sig((C / P) ** 3)}×10⁶/(60·${n}) = <b>${sig(L)} h</b>`] }; } },
  { id: 'adv-bolt', adv: 1, topic: 'machine', name: 'Bolt fatigue', g(p) {
    const [n, [d, A]] = Object.entries(BOLTS)[p(2, 5, 1)], f = p(50, 80, 5), kb = p(200, 500, 50), r = p(3, 6, .5), Fi = f / 100 * 600 * A / 1e3, C = 1 / (1 + r), P = Math.max(1, Math.round(p(.3, .8, .1) * Fi)), sa = C * P * 1e3 / 2 / A, si = Fi * 1e3 / A, nf = 129 * (830 - si) / (sa * 959);
    return { q: `A class 8.8 ${n} bolt (stress area ${A} mm², proof strength 600 MPa) is tightened to ${f}% of proof. Its stiffness is ${kb} N/µm, and the plates it clamps are ${sig(r)} times stiffer. The joint is pulled by a force that cycles between 0 and ${P} kN. Find the safety factor against fatigue with the Goodman line, using S<sub>e</sub> = 129 MPa and S<sub>u</sub> = 830 MPa. The preload stays constant.`, unit: '', ans: nf,
      hint: 'The bolt sees only the share C = k<sub>b</sub>/(k<sub>b</sub> + k<sub>m</sub>) of the pull. Half of that swing is the alternating stress. The mean stress is the preload stress plus the same amount.', steps: [`C = 1/(1 + ${sig(r)}) = ${sig(C)}`, `σ<sub>i</sub> = ${sig(si)} MPa. The joint would open at ${sig(Fi / (1 - C))} kN, so it stays shut`, `σ<sub>a</sub> = CP/2A = ${sig(sa)} MPa`, `n<sub>f</sub> = S<sub>e</sub>(S<sub>u</sub> − σ<sub>i</sub>)/[σ<sub>a</sub>(S<sub>u</sub> + S<sub>e</sub>)] = <b>${sig(nf)}</b>`] }; } },
  { id: 'tw-hoop', topic: 'thinwall', name: 'Pressurized cabin', g(p) {
    const r = p(1, 3, .25), P = p(35, 60, 5), t = p(1, 2.5, .25), s = P * r / t;
    return { q: `An airliner cabin is a cylinder of radius ${r} m with a skin ${t} mm thick. The inside is ${P} kPa above the outside. What is the hoop stress in the skin?`, unit: 'MPa', ans: s,
      hint: 'Cut the cylinder in half lengthwise: the pressure on the cut is balanced by two walls. That gives σ = pr/t.', steps: [`σ = pr/t = ${P}×10³·${r}/${t}×10⁻³`, `σ = <b>${sig(s)} MPa</b>. The stress along the length is half that.`] }; } },
  { id: 'tw-bredt', topic: 'thinwall', name: 'Shear stress in a closed box', g(p) {
    const w = p(300, 800, 50), h = p(100, 200, 20), t = p(1, 3, .5), T = p(2, 10, 1), s = T * 1e6 / (2 * w * h * t);
    return { q: `A closed rectangular box is ${w} mm by ${h} mm, measured to the middle of its walls, which are ${t} mm thick. It carries ${T} kN·m of torque. What is the shear stress in the walls?`, unit: 'MPa', ans: s,
      hint: 'Shear flow is the same all the way around: q = T/2A, with A the enclosed area. Then τ = q/t.', steps: [`A = ${w}·${h} = ${sig(w * h)} mm²`, `q = T/2A = ${sig(s * t)} N/mm`, `τ = q/t = <b>${sig(s)} MPa</b>`] }; } },
  { id: 'tw-twist', topic: 'thinwall', name: 'Twist of a closed box', g(p) {
    const w = p(300, 600, 50), h = p(120, 240, 20), t = p(1.5, 3, .5), T = p(2, 10, 1), L = p(2, 6, .5), A = w * h, a = T * 1e6 * L * 1e3 * 2 * (w + h) / (4 * A * A * 28e3 * t) * 180 / Math.PI;
    return { q: `A closed aluminum box (G = 28 GPa) is ${w} mm by ${h} mm to the middle of its ${t} mm walls, and ${L} m long. How far does ${T} kN·m twist it?`, unit: '°', ans: a,
      hint: 'For a closed section with even walls, J = 4A²t/s, where s is the distance around the wall. Then θ = TL/GJ.', steps: [`A = ${sig(A)} mm², s = ${2 * (w + h)} mm`, `J = 4A²t/s = ${sig(4 * A * A * t / (2 * (w + h)))} mm⁴`, `θ = TL/GJ = ${sig(a * Math.PI / 180)} rad = <b>${sig(a)}°</b>`] }; } },
  { id: 'tw-open', topic: 'thinwall', name: 'Twisting an open channel', g(p) {
    const b = p(30, 80, 10), h = p(80, 200, 20), t = p(2, 5, .5), T = p(5, 30, 5), s = 2 * b + h, tau = 3 * T * 1e3 / (s * t * t);
    return { q: `A C-channel has two ${b} mm flanges and a ${h} mm web, all ${t} mm thick. It carries ${T} N·m of pure torque and its ends are free to warp. What is the largest shear stress?`, unit: 'MPa', ans: tau,
      hint: 'An open section twists like one long flat strip: J = st³/3 and τ = Tt/J.', steps: [`s = 2·${b} + ${h} = ${s} mm`, `J = st³/3 = ${sig(s * t ** 3 / 3)} mm⁴`, `τ = Tt/J = <b>${sig(tau)} MPa</b>`] }; } },
  { id: 'tw-panel', topic: 'thinwall', name: 'Skin wrinkling', g(p) {
    const b = p(80, 200, 10), t = p(1, 2.5, .25), s = 4 * Math.PI ** 2 * 73e3 / (12 * (1 - .33 ** 2)) * (t / b) ** 2;
    return { q: `A long aluminum skin panel (E = 73 GPa, ν = 0.33) is ${t} mm thick, with stringers ${b} mm apart. Treat its edges as simply supported, so k = 4. At what compressive stress does it buckle elastically?`, unit: 'MPa', ans: s,
      hint: 'σ = kπ²E/[12(1 − ν²)]·(t/b)². This is the elastic value, even if it comes out above yield.', steps: [`kπ²E/[12(1 − ν²)] = ${sig(4 * Math.PI ** 2 * 73e3 / (12 * (1 - .33 ** 2)))} MPa`, `(t/b)² = ${sig((t / b) ** 2 * 1e6)}×10⁻⁶`, `σ = <b>${sig(s)} MPa</b>`] }; } },
  { id: 'sat-shadow', topic: 'satellite', name: 'Time in shadow', g(p) {
    const h = p(300, 2000, 50), a = 6378 + h, T = 2 * Math.PI * Math.sqrt(a ** 3 / 398600) / 60, f = Math.asin(6378 / a) / Math.PI;
    return { q: `A satellite is in a circular orbit ${h.toLocaleString('en-US')} km up, with the sun in the plane of its orbit. How long does it spend in Earth’s shadow on each orbit? Use R<sub>E</sub> = 6,378 km and μ = 398,600 km³/s². Treat the shadow as a cylinder.`, unit: 'min', ans: T * f,
      hint: 'Shadow covers an angle of 2·asin(R<sub>E</sub>/a) out of the full circle.', steps: [`a = ${a.toLocaleString('en-US')} km, so T = 2π√(a³/μ) = ${sig(T)} min`, `Fraction in shadow = asin(R<sub>E</sub>/a)/π = ${sig(f)}`, `Time = <b>${sig(T * f)} min</b>`] }; } },
  { id: 'sat-panel', topic: 'satellite', name: 'Sizing solar panels', g(p) {
    const P = p(100, 1000, 50), te = p(30, 37, 1), ts = p(56, 66, 2), e = p(.2, .3, .02), n = .9, A = P * (ts + te / n) / ts / (1361 * e);
    return { q: `A satellite uses a steady ${P} W. Each orbit has ${ts} min of sun and ${te} min of shadow. Its panels always face the sun and turn ${sig(e * 100)}% of the light into power. 90% of the energy sent through the battery comes back. What panel area does it need? Sunlight is 1,361 W/m².`, unit: 'm²', ans: A,
      hint: 'In sunlight the panels must run the satellite and also recharge what the shadow used.', steps: [`Energy balance: P<sub>panel</sub>·${ts} = ${P}·${ts} + ${P}·${te}/0.9`, `P<sub>panel</sub> = ${sig(P * (ts + te / n) / ts)} W`, `A = P<sub>panel</sub>/(1361·${sig(e)}) = <b>${sig(A)} m²</b>`] }; } },
  { id: 'sat-battery', topic: 'satellite', name: 'Sizing the battery', g(p) {
    const P = p(100, 1000, 50), te = p(30, 37, 1), d = p(20, 40, 5), C = P * te / 60 / (d / 100);
    return { q: `A satellite uses ${P} W through ${te} min of shadow. To last for years, its battery should give up no more than ${d}% of its charge each time. What capacity does it need? Ignore discharge losses.`, unit: 'Wh', ans: C,
      hint: 'Work out the energy used in shadow, then divide by the depth of discharge.', steps: [`Energy = ${P}·${te}/60 = ${sig(P * te / 60)} Wh`, `Capacity = ${sig(P * te / 60)}/${d / 100} = <b>${sig(C)} Wh</b>`] }; } },
  { id: 'sat-temp', topic: 'satellite', name: 'Temperature in sunlight', g(p) {
    const a = p(.1, .9, .1), e = p(.1, .9, .1), T = (a * 1361 / (4 * e * 5.67e-8)) ** .25;
    return { q: `A small sphere floats in sunlight far from any planet. It absorbs ${sig(a * 100)}% of sunlight and has an infrared emissivity of ${sig(e)}. Heat spreads evenly through it. What temperature does it settle at? Use 1,361 W/m² and σ = 5.67×10⁻⁸ W/m²K⁴.`, unit: 'K', ans: T,
      hint: 'It catches sunlight over πr² but radiates from 4πr².', steps: ['αS·πr² = εσT⁴·4πr²', `T⁴ = ${sig(a)}·1361/(4·${sig(e)}·σ) = ${sig(T ** 4 / 1e9)}×10⁹ K⁴`, `T = <b>${sig(T)} K</b> (${sig(T - 273.15)} °C)`] }; } },
  { id: 'sat-gain', topic: 'satellite', name: 'Antenna gain', g(p) {
    const D = p(.3, 5, .1), f = p(2, 12, .5), l = .2998 / f, G = 10 * Math.log10(.55 * (Math.PI * D / l) ** 2);
    return { q: `A dish antenna is ${sig(D)} m wide and 55% efficient. What is its gain at ${f} GHz, in decibels?`, unit: 'dBi', ans: G,
      hint: 'G = η(πD/λ)², then 10·log₁₀G.', steps: [`λ = c/f = ${sig(l * 1e3)} mm`, `G = 0.55·(π·${sig(D)}/λ)² = ${sig(10 ** (G / 10))}`, `10·log₁₀G = <b>${sig(G)} dBi</b>`] }; } },
  // Advanced: multi-step, offered once every basic skill in the topic has been tried.
  { id: 'adv-propped', adv: 1, topic: 'beams', name: 'Statically indeterminate beam', g(p) {
    const L = p(2, 8, .5), w = p(2, 12, 1), a = p(.5, 1, .1), x = +(a * L).toFixed(2), R = w * (x * x * (6 * L * L - 4 * L * x + x * x) / 24) / (x ** 3 / 3);
    return { q: `A cantilever ${L} m long is fixed at the left wall and carries ${w} kN/m over its full length. A rigid prop also supports it ${x} m from the wall, with no gap. What force does the prop carry?`, unit: 'kN', ans: R,
      hint: 'Statics alone has too many unknowns. Remove the prop, find the deflection there, then find the upward force that cancels it.', steps: [`Deflection at x = ${x} m from w alone: wx²(6L² − 4Lx + x²)/(24EI) = ${sig(w * x * x * (6 * L * L - 4 * L * x + x * x) / 24)}/EI`, `Upward deflection there from the prop force R: Rx³/(3EI) = ${sig(x ** 3 / 3)}R/EI`, `Compatibility: they must cancel, so EI drops out`, `R = <b>${sig(R)} kN</b>${x === L ? ' (the classic 3wL/8)' : ''}`] }; } },
  { id: 'adv-glide', adv: 1, topic: 'wings', name: 'Best-glide speed', g(p) {
    const W = p(4, 20, 1), S = p(12, 30, 2), AR = p(7, 20, 1), c0 = p(.014, .03, .002), h = p(0, 3000, 1000), r = [1.225, 1.112, 1.007, .909][h / 1000], C = Math.sqrt(Math.PI * .85 * AR * c0), V = Math.sqrt(2 * W * 1e3 / (r * S * C));
    return { q: `An aircraft weighs ${W} kN, with S = ${S} m², aspect ratio ${AR}, e = 0.85, and C<sub>D0</sub> = ${c0}. The engine quits at ${h.toLocaleString('en-US')} m, where ρ = ${r} kg/m³. What speed gives the longest glide in still air?`, unit: 'm/s', ans: V,
      hint: 'The longest glide is at maximum L/D, where induced drag equals parasite drag. Treat the glide as nearly level, so L ≈ W.', steps: [`Best L/D: C<sub>L</sub> = √(πeAR·C<sub>D0</sub>) = ${sig(C)}`, `There, L/D = C<sub>L</sub>/(2C<sub>D0</sub>) = ${sig(C / 2 / c0)}`, `V = √(2W/(ρSC<sub>L</sub>)) = <b>${sig(V)} m/s</b>`] }; } },
  { id: 'adv-mission', adv: 1, topic: 'orbits', name: 'Propellant for a whole transfer', g(p) {
    const h1 = p(200, 600, 50), h2 = p(5000, 36000, 1000), I = p(300, 450, 10), m = p(1000, 5000, 500), mu = 398600, r1 = 6378 + h1, r2 = 6378 + h2, a = (r1 + r2) / 2;
    const d1 = Math.sqrt(mu * (2 / r1 - 1 / a)) - Math.sqrt(mu / r1), d2 = Math.sqrt(mu / r2) - Math.sqrt(mu * (2 / r2 - 1 / a)), d = d1 + d2, mp = m * (Math.exp(d * 1e3 / (I * 9.81)) - 1);
    return { q: `A spacecraft must arrive with a mass of ${m.toLocaleString('en-US')} kg after a Hohmann transfer from a ${h1} km to a ${h2.toLocaleString('en-US')} km circular orbit. Its engine has I<sub>sp</sub> = ${I} s. How much propellant do both burns use? Use μ = 398,600 km³/s², R<sub>E</sub> = 6,378 km and g₀ = 9.81 m/s².`, unit: 'kg', ans: mp,
      hint: 'Find both burns with vis-viva, add them, then use the rocket equation once.', steps: [`a = (r₁ + r₂)/2 = ${sig(a, 6)} km`, `Δv₁ = ${sig(d1)} km/s at perigee, Δv₂ = ${sig(d2)} km/s at apogee`, `Total Δv = ${sig(d)} km/s`, `m₀/m<sub>f</sub> = e^(Δv/I<sub>sp</sub>g₀) = ${sig(mp / m + 1)}`, `Propellant = <b>${sig(mp)} kg</b>`] }; } },
  { id: 'adv-brayton', adv: 1, topic: 'cycles', name: 'Brayton cycle with real components', g(p) {
    const r = p(8, 20, 1), H = p(1300, 1700, 50), nc = p(.8, .9, .02), nt = p(.84, .92, .02), t = r ** (1 / 3.5), T2 = 300 + 300 * (t - 1) / nc, T4 = H - nt * H * (1 - 1 / t), e = 100 * (1 - (T4 - 300) / (H - T2));
    return { q: `A gas turbine takes in air at 300 K with a pressure ratio of ${r} and a turbine inlet temperature of ${H} K. The compressor is ${sig(nc * 100, 3)}% efficient and the turbine ${sig(nt * 100, 3)}% (both isentropic). What is the cycle’s thermal efficiency? Use k = 1.4 and constant c<sub>p</sub>.`, unit: '%', ans: e,
      hint: 'Find the real T₂ and T₄ from the ideal temperature changes. Compressor losses divide by η; turbine losses multiply.', steps: [`Ideal temperature ratio: ${r}^(0.4/1.4) = ${sig(t)}`, `T₂ = 300 + 300(${sig(t)} − 1)/${nc} = ${sig(T2)} K`, `T₄ = ${H} − ${nt}·${H}(1 − 1/${sig(t)}) = ${sig(T4)} K`, `η = 1 − (T₄ − T₁)/(T₃ − T₂) = <b>${sig(e)}%</b>`] }; } },
  { id: 'adv-gains', adv: 1, topic: 'control', name: 'Design gains, then find the limit', g(p) {
    const m = p(1, 5, .5), c = p(1, 4, .5), k = p(5, 30, 5), wn = p(5, 10, .5), z = p(.5, .9, .1), Kp = m * wn * wn - k, Kd = 2 * z * wn * m - c, Ki = 2 * z * wn ** 3 * m;
    return { q: `A mass-spring-damper has m = ${m} kg, c = ${c} N·s/m, and k = ${k} N/m. Choose K<sub>p</sub> and K<sub>d</sub> to give ω<sub>n</sub> = ${wn} rad/s and ζ = ${z} with no integral action. Then add integral action. What K<sub>i</sub> puts the loop on the edge of instability?`, unit: 'N/(m·s)', ans: Ki,
      hint: 'K<sub>p</sub> adds to the spring and K<sub>d</sub> adds to the damper. Then use (c + K<sub>d</sub>)(k + K<sub>p</sub>) = mK<sub>i</sub>.', steps: [`k + K<sub>p</sub> = mω<sub>n</sub>² = ${sig(k + Kp)}, so K<sub>p</sub> = ${sig(Kp)} N/m`, `c + K<sub>d</sub> = 2ζω<sub>n</sub>m = ${sig(c + Kd)}, so K<sub>d</sub> = ${sig(Kd)} N·s/m`, `K<sub>i</sub> = ${sig(c + Kd)}·${sig(k + Kp)}/${m} = <b>${sig(Ki)} N/(m·s)</b>`] }; } },
  { id: 'adv-paris', adv: 1, topic: 'materials', name: 'Fatigue crack life', g(p) {
    const a0 = p(.5, 2, .5), ds = p(80, 200, 10), K = p(40, 90, 5), ac = (K / (1.12 * ds)) ** 2 / Math.PI, C = 1e-11, N = 2 / (C * (1.12 * ds * Math.sqrt(Math.PI)) ** 3) * (1 / Math.sqrt(a0 / 1e3) - 1 / Math.sqrt(ac));
    return { q: `An inspection could miss an edge crack up to ${a0} mm long. The stress cycles between 0 and ${ds} MPa, and K<sub>Ic</sub> = ${K} MPa·√m. Crack growth follows da/dN = 10⁻¹¹(ΔK)³, in m/cycle with ΔK in MPa·√m. How many cycles until fracture? Use ΔK = 1.12Δσ√(πa).`, unit: 'cycles', ans: N,
      hint: 'Find the critical crack length first. Then separate variables and integrate a^(−3/2) from the initial to the critical length, in meters.', steps: [`Critical length: a<sub>c</sub> = (1/π)(K<sub>Ic</sub>/(1.12Δσ))² = ${sig(ac * 1e3)} mm`, `Integrate: N = 2/[C(1.12Δσ√π)³] · (1/√a₀ − 1/√a<sub>c</sub>)`, `1/√a₀ = ${sig(1 / Math.sqrt(a0 / 1e3))} and 1/√a<sub>c</sub> = ${sig(1 / Math.sqrt(ac))}, in m<sup>−½</sup>`, `N = <b>${sig(N)} cycles</b>. Inspect well before then.`] }; } },
  { id: 'adv-cells', adv: 1, topic: 'thinwall', name: 'Two-cell wing box', g(p) {
    const h = p(100, 200, 20), a = p(150, 300, 50), b = a + p(50, 250, 50), t = p(1, 2.5, .5), T = p(3, 12, 1), A1 = a * h, A2 = b * h, s1 = 2 * (a + h), s2 = 2 * (b + h), r = (s1 / A1 + h / A2) / (s2 / A2 + h / A1), q1 = T * 1e6 / (2 * (A1 + A2 * r)), q2 = r * q1;
    return { q: `A wing box has two closed cells side by side, sharing one vertical web. Both are ${h} mm tall. One is ${a} mm wide and the other is ${b} mm wide. Every wall is ${t} mm thick. The box carries ${T} kN·m of torque. What is the shear stress in the outer walls of the wider cell?`, unit: 'MPa', ans: q2 / t,
      hint: 'There are two unknown shear flows. One equation is T = 2A₁q₁ + 2A₂q₂. The other is that both cells twist at the same rate, and the shared web carries the difference.', steps: [
        `A₁ = ${sig(A1)} mm², A₂ = ${sig(A2)} mm²`, `Equal twist: (${s1}q₁ − ${h}q₂)/A₁ = (${s2}q₂ − ${h}q₁)/A₂`, `So q₂ = ${sig(r)}·q₁`, `Torque: ${T}×10⁶ = 2A₁q₁ + 2A₂q₂, so q₂ = ${sig(q2)} N/mm`, `τ = q₂/t = <b>${sig(q2 / t)} MPa</b>`] }; } },
  { id: 'adv-link', adv: 1, topic: 'satellite', name: 'Closing a radio link', g(p) {
    const P = p(1, 10, 1), Gt = p(3, 15, 1), Gr = p(30, 45, 1), f = p(2, 8, .5), d = p(800, 2500, 100), Ls = p(2, 5, 1), Ts = p(120, 300, 20), E = p(6, 12, 1), l = .2998 / f, Lp = 20 * Math.log10(4 * Math.PI * d * 1e3 / l), C = 10 * Math.log10(P) + Gt + Gr - Lp - Ls, N = 10 * Math.log10(1.380649e-23 * Ts), R = 10 ** ((C - N - E) / 10) / 1e6;
    return { q: `A satellite transmits ${P} W at ${f} GHz through a ${Gt} dBi antenna. The ground station is ${d.toLocaleString('en-US')} km away with a ${Gr} dBi dish and a system noise temperature of ${Ts} K. Other losses are ${Ls} dB. The receiver needs an E<sub>b</sub>/N₀ of ${E} dB, margin included. What is the highest data rate?`, unit: 'Mbit/s', ans: R,
      hint: 'Add the link up in decibels to get C/N₀, subtract E<sub>b</sub>/N₀, then convert back. k = 1.381×10⁻²³ J/K. Keep extra digits: 0.1 dB changes the answer by 2%.', steps: [
        `Path loss = 20·log₁₀(4πd/λ) = ${Lp.toFixed(2)} dB, with λ = ${sig(l * 1e3)} mm`, `Received power = ${(10 * Math.log10(P)).toFixed(2)} + ${Gt} + ${Gr} − ${Lp.toFixed(2)} − ${Ls} = ${C.toFixed(2).replace('-', '−')} dBW`, `Noise density = 10·log₁₀(kT) = ${N.toFixed(2).replace('-', '−')} dBW/Hz`, `C/N₀ = ${(C - N).toFixed(2)} dB·Hz, less ${E} dB leaves ${(C - N - E).toFixed(2)}`, `R = 10^(${((C - N - E) / 10).toFixed(3)}) = <b>${sig(R)} Mbit/s</b>`] }; } },
  { id: 'adv-rod', adv: 1, topic: 'rotation', name: 'Bullet into a hanging rod', g(p) {
    const M = p(4, 10, .5), L = p(.8, 1.6, .2), m = p(6, 12, 1), v = p(250, 400, 25), mk = m / 1e3, I = M * L * L / 3 + mk * L * L, w = mk * v * L / I, c = 1 - I * w * w / 2 / (9.81 * L * (M / 2 + mk)), a = Math.acos(c) * 180 / Math.PI;
    return { q: `A uniform ${M} kg rod, ${L} m long, hangs from a pivot at its top. A ${m} g bullet moving horizontally at ${v} m/s hits the bottom end and sticks there. How far does the rod swing, measured from vertical? Use g = 9.81 m/s².`, unit: '°', ans: a,
      hint: 'Energy is lost in the impact, but angular momentum about the pivot isn’t. Use energy only after the hit.', steps: [`About the pivot: I = ML²/3 + mL² = ${sig(I)} kg·m²`, `Impact: mvL = Iω, so ω = ${sig(w)} rad/s`, `Swing: ½Iω² = (M/2 + m)gL(1 − cos θ), so cos θ = ${sig(c)}`, `θ = <b>${sig(a)}°</b>`] }; } },
  { id: 'adv-shaft', adv: 1, topic: 'columns', name: 'Shaft in bending and torsion', g(p) {
    const P = p(5, 40, 5), N = p(400, 1500, 100), D = p(100, 250, 25), L = p(200, 500, 50), sy = p(300, 700, 50), n = p(2, 3, .5), T = P * 1e3 / (N * Math.PI / 30), F = T / (D / 2e3), M = F * L / 4e3, d = Math.cbrt(32 * n * Math.sqrt(M * M + .75 * T * T) * 1e3 / (Math.PI * sy));
    return { q: `A solid shaft takes ${P} kW at ${N.toLocaleString('en-US')} rpm from a ${D} mm gear, mounted midway between two bearings ${L} mm apart. Count only the tangential gear force and treat the bearings as simple supports. The steel yields at ${sy} MPa. What diameter gives a static safety factor of ${n} by von Mises?`, unit: 'mm', ans: d,
      hint: 'Find the torque, then the gear force, then the bending moment FL/4. Combine with σ<sub>vm</sub> = √(σ² + 3τ²).', steps: [`T = P/ω = ${sig(T)} N·m, and F = T/(D/2) = ${sig(F)} N`, `M = FL/4 = ${sig(M)} N·m`, `σ = 32M/πd³ and τ = 16T/πd³, so σ<sub>vm</sub> = 32√(M² + ¾T²)/πd³`, `Set σ<sub>vm</sub> = ${sy}/${n} MPa: d = <b>${sig(d)} mm</b>. Fatigue would call for more.`] }; } },
  { id: 'adv-pump', adv: 1, topic: 'fluids', name: 'Find a pump’s operating point', g(p) {
    const H0 = p(35, 60, 5), z = p(5, 20, 5), a = p(.05, .15, .01), D = p(70, 100, 10), L = p(100, 400, 50), f = p(.018, .026, .002), K = p(2, 6, 1), n = p(.6, .8, .05), A = Math.PI * (D / 1e3) ** 2 / 4, k = (f * L / (D / 1e3) + K) / (19.62 * A * A) / 1e6, Q = Math.sqrt((H0 - z) / (a + k)), H = z + k * Q * Q, P = 998 * 9.81 * Q / 1e3 * H / n / 1e3;
    return { q: `A pump delivers H = ${H0} − ${a}Q² (H in m, Q in L/s). It lifts water ${z} m through ${L} m of ${D} mm pipe with f = ${f} and minor losses ΣK = ${K}. The pump is ${Math.round(n * 100)}% efficient. What shaft power does it draw? Use ρ = 998 kg/m³ and g = 9.81 m/s².`, unit: 'kW', ans: P,
      hint: 'Write the system curve as H = z + kQ², with Q in L/s. The pump runs where the two curves cross.', steps: [`k = (fL/D + ΣK)/(2gA²)·10⁻⁶ = ${sig(k)} m/(L/s)²`, `${H0} − ${a}Q² = ${z} + ${sig(k)}Q², so Q = ${sig(Q)} L/s`, `H = ${z} + ${sig(k)}·${sig(Q)}² = ${sig(H)} m`, `P = ρgQH/η = <b>${sig(P)} kW</b>`] }; } },
  { id: 'adv-hx', adv: 1, topic: 'heat', name: 'Size a counterflow heat exchanger', g(p) {
    const mh = p(.5, 2, .25), mc = +(mh * p(.8, 1.6, .2)).toFixed(2), Th = p(120, 160, 10), To = p(60, 90, 10), Tc = p(15, 30, 5), U = p(200, 500, 50), q = mh * 2.1 * (Th - To), Tx = Tc + q / (mc * 4.18), a = Th - Tx, b = To - Tc, lm = Math.abs(a - b) < 1e-6 ? a : (a - b) / Math.log(a / b), A = q * 1e3 / (U * lm);
    return { q: `Oil (c = 2.1 kJ/kg·K) flows at ${mh} kg/s and must cool from ${Th} to ${To} °C. Water (c = 4.18 kJ/kg·K) enters at ${Tc} °C at ${+mc.toFixed(2)} kg/s, in counterflow. U = ${U} W/m²·K. What area does the heat exchanger need?`, unit: 'm²', ans: A,
      hint: 'Get the heat from the oil, then the water’s exit temperature. In counterflow, pair the hot inlet with the cold outlet for the log-mean difference.', steps: [`q = ${mh}·2.1·${Th - To} = ${sig(q)} kW`, `Water leaves at ${Tc} + ${sig(q)}/(${+mc.toFixed(2)}·4.18) = ${sig(Tx)} °C`, `ΔT<sub>lm</sub> = (${sig(a)} − ${sig(b)})/ln(${sig(a)}/${sig(b)}) = ${sig(lm)} °C`, `A = q/(UΔT<sub>lm</sub>) = <b>${sig(A)} m²</b>`] }; } },
  { id: 'adv-maxq', adv: 1, topic: 'launch', name: 'Acceleration limit from max Q', g(p) {
    const Q = p(20, 40, 1), H = p(7, 8.5, .5), g = 9.81, a = Q * 1e3 * Math.E / (1.225 * H * 1e3), n = a / g + 1;
    return { q: `A rocket climbs straight up with constant net acceleration through air with ρ = 1.225·e^(−h/H) kg/m³ and H = ${H} km. Its structure can take ${Q} kPa of dynamic pressure. What is the largest thrust-to-weight ratio it can hold? Use g = 9.81 m/s² and ignore drag.`, unit: '', ans: n,
      hint: 'Write q in terms of h using v² = 2ah, and find its peak. Then turn net acceleration into thrust-to-weight.', steps: [`q = ρ₀ah·e^(−h/H), which peaks at h = H`, `q<sub>max</sub> = ρ₀aH/e, so a = ${Q},000·e/(1.225·${H * 1e3}) = ${sig(a)} m/s²`, `T/W = 1 + a/g = <b>${sig(n)}</b>`] }; } },
  { id: 'st-weld', topic: 'stress', name: 'Stress on an angled weld', g(p) {
    const s = p(40, 200, 10), th = p(20, 70, 5), v = s * Math.cos(th * RAD) ** 2;
    return { q: `A bar is pulled with a stress of ${s} MPa along its length. A weld crosses it, and the direction square to the weld is ${th}° from the pull. How much stress pulls the weld open?`, unit: 'MPa', ans: v,
      hint: 'With only one stress, σ<sub>n</sub> = σ<sub>x</sub>cos²θ.', steps: [`cos²${th}° = ${sig(Math.cos(th * RAD) ** 2)}`, `σ<sub>n</sub> = ${s}·${sig(Math.cos(th * RAD) ** 2)} = <b>${sig(v)} MPa</b>`, 'The rest shows up as shear along the weld.'] }; } },
  { id: 'st-principal', topic: 'stress', name: 'Largest stress at a point', g(p) {
    const x = p(40, 160, 10), y = p(0, 60, 10), t = p(20, 90, 5), a = (x + y) / 2, R = Math.hypot((x - y) / 2, t);
    return { q: `A point feels σ<sub>x</sub> = ${x} MPa, σ<sub>y</sub> = ${y} MPa, and τ<sub>xy</sub> = ${t} MPa. What is the largest tension on any cut through it?`, unit: 'MPa', ans: a + R,
      hint: 'Find the center of Mohr’s circle, σ<sub>avg</sub>, and its radius R. The largest stress is at the right-hand end.', steps: [`σ<sub>avg</sub> = (${x} + ${y})/2 = ${sig(a)} MPa`, `R = √((${x} − ${y})²/4 + ${t}²) = ${sig(R)} MPa`, `σ₁ = σ<sub>avg</sub> + R = <b>${sig(a + R)} MPa</b>`] }; } },
  { id: 'st-vm', topic: 'stress', name: 'Safety against yielding', g(p) {
    const x = p(60, 200, 10), t = p(20, 100, 5), Y = p(250, 600, 50), v = Math.sqrt(x * x + 3 * t * t);
    return { q: `A shaft’s surface feels a bending stress of ${x} MPa and a twisting shear stress of ${t} MPa. The steel yields at ${Y} MPa. What is the safety factor by the von Mises rule?`, unit: '', ans: Y / v,
      hint: 'With one pull and one shear, σ<sub>vm</sub> = √(σ<sub>x</sub>² + 3τ<sub>xy</sub>²).', steps: [`σ<sub>vm</sub> = √(${x}² + 3·${t}²) = ${sig(v)} MPa`, `n = ${Y}/${sig(v)} = <b>${sig(Y / v)}</b>`] }; } },
  { id: 'st-hole', topic: 'stress', name: 'Stress beside a hole', g(p) {
    const F = p(5, 40, 1), w = p(80, 200, 10), t = p(3, 10, 1), d = p(6, 16, 2), nom = F * 1e3 / (w * t);
    return { q: `A wide plate ${w} mm across and ${t} mm thick is pulled with ${F} kN. It has a small ${d} mm hole in the middle. Using the stress far from the hole and K<sub>t</sub> = 3, what is the stress at the edge of the hole?`, unit: 'MPa', ans: 3 * nom,
      hint: 'A small round hole triples the stress beside it, however small the hole is.', steps: [`Far away: ${F},000/(${w}·${t}) = ${sig(nom)} MPa`, `At the hole: K<sub>t</sub>·${sig(nom)} = <b>${sig(3 * nom)} MPa</b>`] }; } },
  { id: 'st-thermal', topic: 'stress', name: 'Heating a trapped bar', g(p) {
    const [n, E, a] = [['steel', 200, 12], ['aluminum', 70, 23], ['copper', 120, 17]][p(0, 2, 1)], dT = p(15, 60, 5), v = E * a * dT / 1e3;
    return { q: `A ${n} bar fits exactly between two rigid walls. It warms up by ${dT} °C. With E = ${E} GPa and α = ${a} × 10⁻⁶ per °C, how large is the compressive stress?`, unit: 'MPa', ans: v,
      hint: 'The walls squeeze out exactly the stretch the heat would have caused: σ = EαΔT.', steps: [`Blocked stretch: αΔT = ${sig(a * dT)} × 10⁻⁶`, `σ = EαΔT = <b>${sig(v)} MPa</b>`, 'The bar’s length and thickness don’t matter, unless it buckles.'] }; } },
  { id: 'adv-rosette', adv: 1, topic: 'stress', name: 'Reading a strain rosette', g(p) {
    const a = p(300, 900, 50), c = p(-200, 200, 50), b = p(100, 700, 50), g = 2 * b - a - c, m = (a + c) / 2, R = Math.hypot((a - c) / 2, g / 2), e1 = m + R, e2 = m - R, v = 200e3 / (1 - .09) * (e1 + .3 * e2) * 1e-6;
    return { q: `Three strain gauges on a steel part point at 0°, 45°, and 90°. They read ${a}, ${b} an,d ${String(c).replace('-', '−')} microstrain (millionths). With E = 200 GPa and ν = 0.3, what is the largest principal stress?`, unit: 'MPa', ans: v,
      hint: 'The shear strain is γ<sub>xy</sub> = 2ε₄₅ − ε₀ − ε₉₀. Use Mohr’s circle for strain, where half of γ<sub>xy</sub> goes on the vertical axis. Then σ₁ = E(ε₁ + νε₂)/(1 − ν²).',
      steps: [`γ<sub>xy</sub> = 2ε₄₅ − ε₀ − ε₉₀ = ${sig(g).replace('-', '−')} microstrain`, `Center ${sig(m).replace('-', '−')}, radius √((ε₀ − ε₉₀)²/4 + (γ<sub>xy</sub>/2)²) = ${sig(R)}`, `ε₁ = ${sig(e1)}, ε₂ = ${sig(e2).replace('-', '−')} microstrain`, `σ₁ = E(ε₁ + νε₂)/(1 − ν²) = <b>${sig(v)} MPa</b>`] }; } },
  { id: 'mi-lever', topic: 'micro', name: 'How much of each phase', g(p) {
    const a = p(5, 25, 1), b = p(60, 90, 1), c = p(a + 10, b - 10, 1), v = (b - c) / (b - a) * 100;
    return { q: `An alloy with ${c}% nickel has separated into two phases. One holds ${a}% nickel and the other ${b}%. What percentage of the alloy is the low-nickel phase?`, unit: '%', ans: v,
      hint: 'Lever rule: the share of one phase is the distance to the other phase, divided by the whole distance.', steps: [`W = (C₂ − C₀)/(C₂ − C₁) = (${b} − ${c})/(${b} − ${a})`, `= <b>${sig(v)}%</b>`] }; } },
  { id: 'mi-pearl', topic: 'micro', name: 'Pearlite in a steel', g(p) {
    const c = p(.1, .7, .05), v = (c - .022) / (.76 - .022) * 100;
    return { q: `A steel with ${sig(c)}% carbon cools slowly to just below 727 °C. How much of it is pearlite? Use 0.022% for ferrite and 0.76% for pearlite.`, unit: '%', ans: v,
      hint: 'All the austenite left at 727 °C turns into pearlite. Use the lever rule just above that temperature.', steps: [`W<sub>p</sub> = (${sig(c)} − 0.022)/(0.76 − 0.022)`, `= <b>${sig(v)}%</b>`] }; } },
  { id: 'mi-grain', topic: 'micro', name: 'Strength from smaller grains', g(p) {
    const s0 = p(50, 120, 10), k = p(.3, .8, .05), d = p(4, 80, 4), v = s0 + k / Math.sqrt(d * 1e-6);
    return { q: `A metal has σ₀ = ${s0} MPa and k<sub>y</sub> = ${sig(k)} MPa·√m. What is its yield strength with grains ${d} µm across?`, unit: 'MPa', ans: v,
      hint: 'Hall–Petch: σ<sub>y</sub> = σ₀ + k<sub>y</sub>/√d, with d in meters.', steps: [`√d = √(${d} × 10⁻⁶) = ${sig(Math.sqrt(d * 1e-6))}`, `σ<sub>y</sub> = ${s0} + ${sig(k / Math.sqrt(d * 1e-6))} = <b>${sig(v)} MPa</b>`] }; } },
  { id: 'mi-density', topic: 'micro', name: 'Density from the crystal', g(p) {
    const [n, M, a, k, w] = [['Aluminum', 26.98, .4049, 4, 'face-centered'], ['Copper', 63.55, .3615, 4, 'face-centered'], ['Iron', 55.85, .2866, 2, 'body-centered'], ['Nickel', 58.69, .3524, 4, 'face-centered'], ['Tungsten', 183.84, .3165, 2, 'body-centered'], ['Gold', 196.97, .4078, 4, 'face-centered']][p(0, 5, 1)], T = p(0, 400, 50), L = a * (1 + T * 1.5e-5), v = k * M / (6.022e23 * (L * 1e-7) ** 3);
    return { q: `${n} forms ${w} cubic crystals, with ${k} atoms in each cube. At a certain temperature the cube is ${L.toFixed(5)} nm wide. The atoms weigh ${M} g/mol. What is the density?`, unit: 'g/cm³', ans: v,
      hint: 'Divide the mass of the atoms in one cube by its volume. One mole is 6.022 × 10²³ atoms, and 1 nm = 10⁻⁷ cm.', steps: [`Mass in one cube: ${k}·${M}/(6.022 × 10²³) = ${sig(k * M / .6022, 4)} × 10⁻²⁴ g`, `Volume: (${L.toFixed(5)} × 10⁻⁷)³ = ${sig((L * 10) ** 3, 4)} × 10⁻²⁴ cm³`, `Density = <b>${sig(v)} g/cm³</b>`] }; } },
  { id: 'mi-diffuse', topic: 'micro', name: 'Hotter means faster atoms', g(p) {
    const Q = p(80, 200, 10), a = p(700, 900, 20), b = a + p(40, 200, 20), v = Math.exp(Q * 1e3 / 8.314 * (1 / (a + 273.15) - 1 / (b + 273.15)));
    return { q: `Atoms diffuse through a metal with an activation energy of ${Q} kJ/mol. How many times faster do they spread at ${b} °C than at ${a} °C?`, unit: '×', ans: v,
      hint: 'D = D₀ exp(−Q/RT), with T in kelvin and R = 8.314 J/mol·K. D₀ cancels in the ratio.', steps: [`T₁ = ${(a + 273.15).toFixed(2)} K, T₂ = ${(b + 273.15).toFixed(2)} K`, `Ratio = exp[(Q/R)(1/T₁ − 1/T₂)] = <b>${sig(v)}</b>`] }; } },
  { id: 'adv-case', adv: 1, topic: 'micro', name: 'How long to harden a gear', g(p) {
    const T = p(900, 1000, 10), x = p(.5, 1.5, .1), [z, e] = [[.4769, .5], [.5951, .6], [.7329, .7], [.9062, .8]][p(0, 3, 1)], C0 = p(.1, .25, .05), Cs = 1.1, C = Cs - (Cs - C0) * e, D = 2.3e-5 * Math.exp(-148e3 / 8.314 / (T + 273.15)), t = (x / 1e3 / 2 / z) ** 2 / D / 3600;
    return { q: `A gear of ${sig(C0)}% carbon steel sits in a furnace at ${T} °C that holds its surface at ${Cs}% carbon. How long until the carbon reaches ${sig(C)}% at a depth of ${sig(x)} mm? Use D₀ = 2.3 × 10⁻⁵ m²/s, Q = 148 kJ/mol, and erf(${z}) = ${e}.`, unit: 'h', ans: t,
      hint: '(C<sub>s</sub> − C)/(C<sub>s</sub> − C₀) = erf(x/2√(Dt)). Find D at this temperature, find the bracket, then solve for t.', steps: [`D = D₀ exp(−Q/RT) = ${sig(D * 1e12)} × 10⁻¹² m²/s`, `(${Cs} − ${sig(C)})/(${Cs} − ${sig(C0)}) = ${e}, so x/2√(Dt) = ${z}`, `t = x²/(4·${z}²·D) = <b>${sig(t)} h</b>`] }; } },
  { id: 'sa-volume', topic: 'stability', name: 'Size of the tail', g(p) {
    const S = p(10, 30, 1), c = p(1, 2, .1), l = p(3, 7, .5), V = p(.4, .8, .05), v = V * S * c / l;
    return { q: `A wing has an area of ${S} m² and a chord of ${sig(c)} m. The tail sits ${sig(l)} m behind it. How big must the tail be for a tail volume ratio V<sub>H</sub> of ${sig(V)}?`, unit: 'm²', ans: v,
      hint: 'V<sub>H</sub> = S<sub>t</sub>l<sub>t</sub>/(Sc). A longer arm lets you use a smaller tail.', steps: [`S<sub>t</sub> = V<sub>H</sub>Sc/l<sub>t</sub> = ${sig(V)}·${S}·${sig(c)}/${sig(l)}`, `= <b>${sig(v)} m²</b>`] }; } },
  { id: 'sa-neutral', topic: 'stability', name: 'Finding the neutral point', g(p) {
    const V = p(.4, .8, .05), at = p(3.2, 4.4, .2), a = p(4.8, 5.8, .2), e = p(.3, .5, .05), v = (.25 + V * at / a * (1 - e)) * 100;
    return { q: `A plane has V<sub>H</sub> = ${sig(V)}, a tail lift slope a<sub>t</sub> = ${sig(at)} per radian, and a whole-plane lift slope a = ${sig(a)} per radian. The wing’s downwash takes away e = ${sig(e)} of the tail’s change in angle. The wing’s lift acts at 25% of the chord. Where is the neutral point?`, unit: '% chord', ans: v,
      hint: 'h<sub>n</sub> = h<sub>ac</sub> + V<sub>H</sub>(a<sub>t</sub>/a)(1 − e).', steps: [`V<sub>H</sub>(a<sub>t</sub>/a)(1 − e) = ${sig(V * at / a * (1 - e))}`, `h<sub>n</sub> = 0.25 + ${sig(V * at / a * (1 - e))} = <b>${sig(v)}% of the chord</b>`] }; } },
  { id: 'sa-load', topic: 'stability', name: 'Loading the back seat', g(p) {
    const m = p(900, 1300, 50), h = p(20, 30, 1), b = p(60, 120, 5), d = p(.8, 1.4, .1), c = 1.5, hn = p(42, 52, 1), nh = h + b * d / (m + b) / c * 100;
    return { q: `A ${m.toLocaleString('en-US')} kg plane balances at ${h}% of its 1.5 m chord. A ${b} kg passenger sits down ${sig(d)} m behind that point. The neutral point is at ${hn}%. What static margin is left?`, unit: '% chord', ans: hn - nh,
      hint: 'The balance point moves back by passenger mass × distance ÷ new total mass.', steps: [`Shift: ${b}·${sig(d)}/${m + b} = ${sig(b * d / (m + b) * 1e3)} mm, or ${sig(nh - h)}% of the chord`, `New balance point: ${sig(nh)}%`, `Margin = ${hn} − ${sig(nh)} = <b>${sig(hn - nh)}%</b>`] }; } },
  { id: 'sa-tail', topic: 'stability', name: 'Which way the tail pushes', g(p) {
    const W = p(8, 15, .5), x = p(.05, .25, .05), l = p(3.5, 6, .5), M = p(.4, 1.5, .1), v = (W * x + M) / l;
    return { q: `A plane weighs ${sig(W)} kN and balances ${sig(x)} m ahead of its wing’s lift. The curved wing also makes a nose-down moment of ${sig(M)} kN·m. The tail is ${sig(l)} m behind the wing’s lift. How hard must the tail push down?`, unit: 'kN', ans: v,
      hint: 'Take moments about the point where the wing’s lift acts, so that lift drops out.', steps: [`Weight ahead of the wing: ${sig(W)}·${sig(x)} = ${sig(W * x)} kN·m nose down`, `Tail push = (${sig(W * x)} + ${sig(M)})/${sig(l)} = <b>${sig(v)} kN</b>`, 'The wing must lift this much extra.'] }; } },
  { id: 'sa-phugoid', topic: 'stability', name: 'The slow swoop', g(p) {
    const V = p(30, 250, 5), v = Math.SQRT2 * Math.PI * V / 9.81;
    return { q: `A plane cruising at ${V} m/s gets nudged and starts slowly trading height for speed and back. About how long does each swoop take?`, unit: 's', ans: v,
      hint: 'Lanchester’s result for the phugoid is T<sub>ph</sub> = √2·πV/g. The plane itself doesn’t matter.', steps: [`T<sub>ph</sub> = √2·π·${V}/9.81 = <b>${sig(v)} s</b>`] }; } },
  { id: 'adv-short', adv: 1, topic: 'stability', name: 'The quick wobble', g(p) {
    const Z = p(1, 2.4, .1), Mq = p(1.5, 4, .1), Md = p(.4, 1.2, .1), Ma = p(6, 24, 1), w = Math.sqrt(Ma + Z * Mq), z = (Z + Mq + Md) / 2 / w;
    return { q: `Near level flight, a plane obeys α̇ = −${sig(Z)}α + q and q̇ = −${Ma}α − ${sig(Mq)}q − ${sig(Md)}α̇, where q is the pitch rate. Time is in seconds. What is the damping ratio of its short, quick wobble?`, unit: '', ans: z,
      hint: 'Eliminate q to get a single equation, α̈ + 2ζω<sub>n</sub>α̇ + ω<sub>n</sub>²α = 0, then match the terms.', steps: [`ω<sub>n</sub>² = ${Ma} + ${sig(Z)}·${sig(Mq)} = ${sig(w * w)}, so ω<sub>n</sub> = ${sig(w)} rad/s`, `2ζω<sub>n</sub> = ${sig(Z)} + ${sig(Mq)} + ${sig(Md)} = ${sig(Z + Mq + Md)}`, `ζ = <b>${sig(z)}</b>`] }; } },
  { id: 'sh-cone', topic: 'shock', name: 'When the boom arrives', g(p) {
    const M = p(1.2, 3, .1), h = p(8, 20, 1), v = h * Math.sqrt(M * M - 1);
    return { q: `A jet flies level at Mach ${sig(M)}, ${h} km up. Treat the speed of sound as the same at every height. How far past you is it when you hear the boom?`, unit: 'km', ans: v,
      hint: 'The boom trails behind on a cone whose half-angle μ satisfies sinμ = 1/M.', steps: [`μ = asin(1/${sig(M)}) = ${sig(Math.asin(1 / M) / RAD)}°`, `Distance = ${h}/tanμ = <b>${sig(v)} km</b>`] }; } },
  { id: 'sh-normal', topic: 'shock', name: 'Pressure jump across a slanted shock', g(p) {
    const M = p(1.8, 4, .1), b = p(38, 60, 2), n = M * Math.sin(b * RAD), v = 1 + 7 / 6 * (n * n - 1);
    return { q: `Air at Mach ${sig(M)} meets a shock slanted at ${b}° to the flow. How many times does the pressure rise? Use γ = 1.4.`, unit: '×', ans: v,
      hint: 'Only the part of the speed square to the shock counts: M<sub>n1</sub> = M₁sinβ. Then p₂/p₁ = 1 + 2γ(M<sub>n1</sub>² − 1)/(γ + 1).', steps: [`M<sub>n1</sub> = ${sig(M)}·sin${b}° = ${sig(n)}`, `p₂/p₁ = 1 + 1.1667·(${sig(n)}² − 1) = <b>${sig(v)}</b>`] }; } },
  { id: 'sh-heat', topic: 'shock', name: 'Why fast planes get hot', g(p) {
    const M = p(1.5, 6, .1), T = p(215, 290, 5), v = T * (1 + .2 * M * M) - 273.15;
    return { q: `Air at ${T} K meets the nose of a plane at Mach ${sig(M)} and comes to a stop. How hot does it get? Use γ = 1.4.`, unit: '°C', ans: v,
      hint: 'All the motion becomes heat: T₀ = T(1 + (γ − 1)M²/2). Then subtract 273.15.', steps: [`T₀ = ${T}·(1 + 0.2·${sig(M)}²) = ${sig(v + 273.15)} K`, `= <b>${sig(v)} °C</b>`] }; } },
  { id: 'sh-fan', topic: 'shock', name: 'Pressure after turning away', g(p) {
    const a = p(1.5, 3, .1), b = a + p(.3, 1.2, .1), v = ((1 + .2 * a * a) / (1 + .2 * b * b)) ** 3.5;
    return { q: `Air at Mach ${sig(a)} and 100 kPa turns smoothly around a corner and speeds up to Mach ${sig(b)}. What is its pressure now? Use γ = 1.4.`, unit: 'kPa', ans: 100 * v,
      hint: 'A smooth expansion loses nothing, so p₀ stays the same: p = p₀/(1 + 0.2M²)<sup>3.5</sup> on both sides.', steps: [`Ratio = [(1 + 0.2·${sig(a)}²)/(1 + 0.2·${sig(b)}²)]<sup>3.5</sup> = ${sig(v)}`, `p₂ = <b>${sig(100 * v)} kPa</b>`] }; } },
  { id: 'sh-angle', topic: 'shock', name: 'How far a shock turns the air', g(p) {
    const M = p(2, 5, .2), b = p(34, 56, 2), v = turnFor(M, b * RAD) / RAD;
    return { q: `A photo of a wind tunnel at Mach ${sig(M)} shows a shock slanted at ${b}° coming off a wedge. What is the wedge angle? Use γ = 1.4.`, unit: '°', ans: v,
      hint: 'tanθ = 2cotβ(M₁²sin²β − 1)/[M₁²(γ + cos2β) + 2].', steps: [`M₁²sin²β − 1 = ${sig(M * M * Math.sin(b * RAD) ** 2 - 1)}`, `M₁²(γ + cos2β) + 2 = ${sig(M * M * (1.4 + Math.cos(2 * b * RAD)) + 2)}`, `tanθ = ${sig(Math.tan(v * RAD))}, so θ = <b>${sig(v)}°</b>`] }; } },
  { id: 'adv-ackeret', adv: 1, topic: 'shock', name: 'Lift against drag above Mach 1', g(p) {
    const M = p(1.4, 3, .1), a = p(2, 6, .5), t = p(3, 8, .5) / 100, cf = p(.004, .008, .001), k = Math.sqrt(M * M - 1), al = a * RAD, cl = 4 * al / k, cd = 4 * al * al / k + 4 * t * t / k + cf;
    return { q: `A thin diamond-shaped wing, ${sig(t * 100)}% as thick as it is long, flies at Mach ${sig(M)} tilted ${sig(a)}°. Skin friction adds a drag coefficient of ${sig(cf)}. What is its lift-to-drag ratio by thin-wing theory?`, unit: '', ans: cl / cd,
      hint: 'With k = √(M² − 1) and α in radians, c<sub>l</sub> = 4α/k. Wave drag is 4α²/k from the tilt plus 4(t/c)²/k from the thickness.', steps: [`k = √(${sig(M)}² − 1) = ${sig(k)}, &ensp;α = ${sig(al)} rad`, `c<sub>l</sub> = 4α/k = ${sig(cl)}`, `c<sub>d</sub> = ${sig(4 * al * al / k)} + ${sig(4 * t * t / k)} + ${sig(cf)} = ${sig(cd)}`, `c<sub>l</sub>/c<sub>d</sub> = <b>${sig(cl / cd)}</b>`] }; } },
  { id: 'vb-sag', topic: 'vibration', name: 'Bounce rate from the sag', g(p) {
    const d = p(5, 200, 5), v = Math.sqrt(9.81 / (d / 1e3)) / 2 / Math.PI;
    return { q: `You set a machine on springs and they squash by ${d} mm. How many times a second does it bounce if you tap it?`, unit: 'Hz', ans: v,
      hint: 'The sag gives m/k directly, because kδ = mg. So ω<sub>n</sub> = √(g/δ).', steps: [`ω<sub>n</sub> = √(9.81/${sig(d / 1e3)}) = ${sig(v * 2 * Math.PI)} rad/s`, `f<sub>n</sub> = ω<sub>n</sub>/2π = <b>${sig(v)} Hz</b>`] }; } },
  { id: 'vb-amp', topic: 'vibration', name: 'Size of a steady shake', g(p) {
    const F = p(20, 200, 10), k = p(5, 50, 5), z = p(.02, .2, .02), r = p(.6, 1.8, .1), v = F / k / Math.hypot(1 - r * r, 2 * z * r);
    return { q: `A ${F} N force shakes a machine on springs of stiffness ${k} kN/m. It pushes at ${sig(r)} times the natural frequency, and the damping ratio is ${sig(z)}. How far does the machine swing each way?`, unit: 'mm', ans: v,
      hint: 'X = (F/k)/√((1 − r²)² + (2ζr)²).', steps: [`F/k = ${sig(F / k)} mm`, `√((1 − r²)² + (2ζr)²) = ${sig(Math.hypot(1 - r * r, 2 * z * r))}`, `X = <b>${sig(v)} mm</b>`] }; } },
  { id: 'vb-pass', topic: 'vibration', name: 'Keeping the floor quiet', g(p) {
    const m = p(20, 200, 10), f = p(15, 60, 5), T = p(.05, .25, .05), w = 2 * Math.PI * f, v = m * w * w / (1 + 1 / T) / 1e3;
    return { q: `A ${m} kg motor shakes at ${f} Hz. Only ${sig(T * 100)}% of the shaking force may reach the floor. Ignoring damping, how stiff can its mounts be in total?`, unit: 'kN/m', ans: v,
      hint: 'Without damping, T<sub>r</sub> = 1/(r² − 1) once r is above √2. Find r², then k = mω²/r².', steps: [`r² = 1 + 1/${sig(T)} = ${sig(1 + 1 / T)}`, `ω = 2π·${f} = ${sig(w)} rad/s`, `k = mω²/r² = <b>${sig(v)} kN/m</b>`] }; } },
  { id: 'vb-decay', topic: 'vibration', name: 'Damping from a ringing trace', g(p) {
    const n = p(3, 10, 1), a = p(10, 30, 1), b = p(2, 8, .5), d = Math.log(a / b) / n, v = d / Math.sqrt(4 * Math.PI ** 2 + d * d);
    return { q: `You tap a beam and record it. The swing drops from ${a} mm to ${sig(b)} mm over ${n} full cycles. What is the damping ratio?`, unit: '', ans: v,
      hint: 'The logarithmic decrement is δ<sub>l</sub> = (1/n)ln(x₀/x<sub>n</sub>). Then ζ = δ<sub>l</sub>/√(4π² + δ<sub>l</sub>²).', steps: [`δ<sub>l</sub> = ln(${a}/${sig(b)})/${n} = ${sig(d)}`, `ζ = <b>${sig(v)}</b>`] }; } },
  { id: 'vb-decibel', topic: 'vibration', name: 'Reading a Bode plot', g(p) {
    const A = p(-40, 30, 2), x = p(2, 40, 2), v = x * 10 ** (A / 20);
    return { q: `A Bode plot shows ${String(A).replace('-', '−')} dB at some frequency. You feed in a sine wave ${x} units tall at that frequency. How tall is what comes out?`, unit: 'units', ans: v,
      hint: 'Decibels are 20 log₁₀ of the size ratio, so divide by 20 and raise 10 to that power.', steps: [`Ratio = 10<sup>${String(A).replace('-', '−')}/20</sup> = ${sig(10 ** (A / 20))}`, `Out = <b>${sig(v)}</b>`] }; } },
  { id: 'adv-unbalance', adv: 1, topic: 'vibration', name: 'An unbalanced fan', g(p) {
    const M = p(40, 150, 10), me = p(.02, .1, .01), N = p(900, 3000, 100), fn = p(4, 12, 1), z = p(.05, .2, .05), w = N * Math.PI / 30, r = w / (2 * Math.PI * fn), v = me / M * r * r / Math.hypot(1 - r * r, 2 * z * r) * 1e3;
    return { q: `A ${M} kg fan sits on springs that give it a natural frequency of ${fn} Hz and a damping ratio of ${sig(z)}. Its rotor has an unbalance (mass × offset) of ${sig(me)} kg·m and turns at ${N.toLocaleString('en-US')} rpm. How far does the fan shake each way?`, unit: 'mm', ans: v,
      hint: 'The unbalance pushes with a force equal to mass × offset × ω². Put that into X = (F/k)/√((1 − r²)² + (2ζr)²), using k = Mω<sub>n</sub>².', steps: [`ω = ${sig(w)} rad/s, &ensp;r = ω/ω<sub>n</sub> = ${sig(r)}`, `F/k = (${sig(me)}/${M})·r² = ${sig(me / M * r * r * 1e3)} mm`, `Divide by √((1 − r²)² + (2ζr)²) = ${sig(Math.hypot(1 - r * r, 2 * z * r))}`, `X = <b>${sig(v)} mm</b>`] }; } },
  { id: 'hp-carnot', topic: 'heatpump', name: 'The best possible heat pump', g(p) {
    const i = p(18, 24, 1), o = p(-20, 10, 1), v = (i + 273.15) / (i - o);
    return { q: `A heat pump keeps a house at ${i} °C when it is ${String(o).replace('-', '−')} °C outside. What is the highest COP that physics allows?`, unit: '', ans: v,
      hint: 'COP<sub>max</sub> = T<sub>H</sub>/(T<sub>H</sub> − T<sub>C</sub>), with temperatures in kelvin.', steps: [`T<sub>H</sub> = ${(i + 273.15).toFixed(2)} K, and the difference is ${i - o} K`, `COP<sub>max</sub> = <b>${sig(v)}</b>`, 'Real ones manage about half of this or less.'] }; } },
  { id: 'hp-power', topic: 'heatpump', name: 'Electricity to heat a house', g(p) {
    const U = p(100, 400, 20), d = p(10, 40, 2), c = p(2, 5, .2), v = U * d / c / 1e3;
    return { q: `A house leaks ${U} W for every degree between inside and outside. It is ${d} °C colder outside, and the heat pump’s COP is ${sig(c)}. How much electric power does it use?`, unit: 'kW', ans: v,
      hint: 'The heat pump must replace exactly what leaks out. COP = heat delivered ÷ work.', steps: [`Q<sub>H</sub> = ${U}·${d} = ${sig(U * d / 1e3)} kW`, `W = Q<sub>H</sub>/COP = <b>${sig(v)} kW</b>`] }; } },
  { id: 'hp-cycle', topic: 'heatpump', name: 'COP from the cycle', g(p) {
    const h1 = p(385, 405, 1), h2 = h1 + p(20, 50, 1), h3 = p(230, 275, 1), v = (h1 - h3) / (h2 - h1);
    return { q: `In a refrigerator, the fluid enters the compressor at h₁ = ${h1} kJ/kg, leaves it at h₂ = ${h2} kJ/kg, and leaves the condenser at h₃ = ${h3} kJ/kg. What is its COP for cooling?`, unit: '', ans: v,
      hint: 'The valve does no work, so h₄ = h₃. Cooling is h₁ − h₄, and work is h₂ − h₁.', steps: [`q<sub>C</sub> = h₁ − h₄ = ${h1 - h3} kJ/kg`, `w = h₂ − h₁ = ${h2 - h1} kJ/kg`, `COP = <b>${sig(v)}</b>`] }; } },
  { id: 'hp-flash', topic: 'heatpump', name: 'What the valve does', g(p) {
    const hf = p(170, 200, 1), hfg = p(195, 215, 1), h3 = p(235, 275, 1), v = (h3 - hf) / hfg * 100;
    return { q: `Liquid refrigerant with h₃ = ${h3} kJ/kg squirts through a valve into low pressure. There, boiling liquid has ${hf} kJ/kg, and it takes another ${hfg} kJ/kg to boil completely. What percentage of it flashes to vapor?`, unit: '%', ans: v,
      hint: 'Enthalpy doesn’t change through the valve. Whatever is above the liquid value has gone into boiling.', steps: [`x = (${h3} − ${hf})/${hfg}`, `= <b>${sig(v)}%</b>`, 'That boiling is what makes it cold.'] }; } },
  { id: 'hp-flow', topic: 'heatpump', name: 'Refrigerant flow', g(p) {
    const Q = p(2, 14, .5), q = p(130, 180, 5), v = Q / q * 1e3;
    return { q: `An air conditioner removes ${sig(Q)} kW from a house. Each kilogram of refrigerant soaks up ${q} kJ as it boils. How much refrigerant must flow each second?`, unit: 'g/s', ans: v,
      hint: 'Heat per second = flow × heat per kilogram.', steps: [`ṁ = ${sig(Q)}/${q} = ${sig(v / 1e3)} kg/s = <b>${sig(v)} g/s</b>`] }; } },
  { id: 'adv-hp', adv: 1, topic: 'heatpump', name: 'A heat pump with a real compressor', g(p) {
    const h1 = p(385, 400, 1), ds = p(25, 45, 1), h3 = p(245, 275, 1), n = p(60, 85, 5), Q = p(5, 14, 1), w = ds / (n / 100), h2 = h1 + w, v = Q * w / (h2 - h3);
    return { q: `A heat pump delivers ${Q} kW. Refrigerant enters the compressor at h₁ = ${h1} kJ/kg. A perfect compressor would raise it by ${ds} kJ/kg, but this one is ${n}% efficient. It leaves the condenser at h₃ = ${h3} kJ/kg. How much power does the compressor need?`, unit: 'kW', ans: v,
      hint: 'A real compressor needs more work: w = ideal work ÷ efficiency. That extra work ends up as heat in the house, so h₂ rises too.', steps: [`w = ${ds}/${n / 100} = ${sig(w)} kJ/kg, so h₂ = ${sig(h2)} kJ/kg`, `q<sub>H</sub> = h₂ − h₃ = ${sig(h2 - h3)} kJ/kg`, `ṁ = ${Q}/${sig(h2 - h3)} = ${sig(Q / (h2 - h3) * 1e3)} g/s`, `W = ṁw = <b>${sig(v)} kW</b>`] }; } },
  { id: 'od-first', topic: 'ode', name: 'A quantity that fades away', g(p) {
    const T0 = p(60, 100, 5), Ta = p(15, 25, 1), tau = p(5, 40, 5), t = p(5, 60, 5), v = Ta + (T0 - Ta) * Math.exp(-t / tau);
    return { q: `Coffee at ${T0} °C sits in a ${Ta} °C room. It cools at a rate equal to its temperature difference divided by ${tau} minutes. How warm is it after ${t} minutes?`, unit: '°C', ans: v,
      hint: 'When something shrinks in proportion to itself, it follows x = x₀ exp(λt). Here x is the temperature difference and λ is −1 over the time constant.', steps: [`Starting difference: ${T0 - Ta} °C`, `exp(−${t}/${tau}) = ${sig(Math.exp(-t / tau))}`, `T = ${Ta} + ${sig((T0 - Ta) * Math.exp(-t / tau))} = <b>${sig(v)} °C</b>`] }; } },
  { id: 'od-eigen', topic: 'ode', name: 'Eigenvalues of a system', g(p) {
    const a = p(1, 6, 1), d = p(1, 6, 1), b = p(1, 4, 1), c = p(1, 4, 1), v = (a + d) / 2 + Math.sqrt((a - d) ** 2 / 4 + b * c);
    return { q: `Two linked quantities follow ẋ = ${a}·x + ${b}·y and ẏ = ${c}·x + ${d}·y. What is the larger eigenvalue, which sets how fast they grow?`, unit: '', ans: v,
      hint: 'Solve λ² − (sum of the diagonal)λ + (determinant) = 0.', steps: [`λ² − ${a + d}λ + (${a * d} − ${b * c}) = 0`, `λ = ${sig((a + d) / 2)} ± √${sig((a - d) ** 2 / 4 + b * c)}`, `The larger is <b>${sig(v)}</b>`] }; } },
  { id: 'od-second', topic: 'ode', name: 'Decay of a second-order system', g(p) {
    const r1 = p(1, 5, 1), r2 = r1 + p(1, 6, 1), f = t => (r2 * Math.exp(-r1 * t) - r1 * Math.exp(-r2 * t)) / (r2 - r1);
    return { q: `A system obeys ẍ + ${r1 + r2}ẋ + ${r1 * r2}x = 0. It starts at x = 1, at rest. What is x after ${sig(1 / r1)} seconds?`, unit: '', ans: f(+sig(1 / r1)),
      hint: 'Try x = exp(λt). That gives λ² + (…)λ + (…) = 0 and two rates. Mix the two solutions to match the start.', steps: [`λ² + ${r1 + r2}λ + ${r1 * r2} = 0, so λ = −${r1} and −${r2}`, `x = [${r2}·exp(−${r1}t) − ${r1}·exp(−${r2}t)]/${r2 - r1}`, `At t = ${sig(1 / r1)} s, x = <b>${sig(f(+sig(1 / r1)))}</b>`] }; } },
  { id: 'od-mode', topic: 'ode', name: 'How fast a wave of heat fades', g(p) {
    const L = p(50, 400, 10), [n, a] = [['steel', 12], ['aluminum', 97], ['glass', .5], ['copper', 117]][p(0, 3, 1)], v = Math.log(2) * (L / Math.PI) ** 2 / a;
    return { q: `A ${n} bar ${L} mm long has both ends held cold. Its diffusivity is ${a} mm²/s. How long does the slowest sine wave (n = 1) take to fade to half its height?`, unit: 's', ans: v,
      hint: 'Wave n fades as exp(−αn²π²t/L²). Set that to one half.', steps: [`απ²/L² = ${sig(a * (Math.PI / L) ** 2)} per second`, `t = ln2 ÷ that = <b>${sig(v)} s</b>`] }; } },
  { id: 'od-step', topic: 'ode', name: 'Largest safe time step', g(p) {
    const a = p(5, 120, 5), n = p(20, 100, 10), L = p(100, 500, 50), dx = L / n, v = dx * dx / 2 / a;
    return { q: `You simulate heat in a ${L} mm bar by splitting it into ${n} equal slices. The diffusivity is ${a} mm²/s. What is the largest time step before the simple forward method blows up?`, unit: 's', ans: v,
      hint: 'The forward method is stable only if Δt ≤ Δx²/(2α).', steps: [`Δx = ${L}/${n} = ${sig(dx)} mm`, `Δt = ${sig(dx)}²/(2·${a}) = <b>${sig(v)} s</b>`, 'Halving the slices means four times as many steps.'] }; } },
  { id: 'adv-fourier', adv: 1, topic: 'ode', name: 'Center of a cooling bar', g(p) {
    const L = p(100, 300, 10), a = p(5, 100, 5), F = p(.06, .25, .01), t = Math.max(1, Math.round(F * L * L / a)), T0 = p(100, 400, 20), v = 4 * T0 / Math.PI * Math.exp(-a * Math.PI ** 2 * t / L / L);
    return { q: `A ${L} mm bar starts at ${T0} °C all along its length. At t = 0 both ends are plunged into ice water and held at 0 °C. The diffusivity is ${a} mm²/s. Keeping only the first sine wave, how hot is the middle after ${t.toLocaleString('en-US')} s?`, unit: '°C', ans: v,
      hint: 'For a uniform start, b₁ = 4T₀/π. It fades as exp(−απ²t/L²), and sin(π/2) = 1 in the middle.', steps: [`b₁ = 4·${T0}/π = ${sig(4 * T0 / Math.PI)} °C`, `exp(−απ²t/L²) = ${sig(v / (4 * T0 / Math.PI))}`, `T = <b>${sig(v)} °C</b>`, 'The next wave (n = 3) fades nine times faster, so it hardly matters by now.'] }; } },
  { id: 'fluid-scale', topic: 'fluids', name: 'Testing a scale model', g(p) {
    const n = p(2, 10, 1), V = p(5, 40, 1), k = p(2, 12, 2), v = V * n / k;
    return { q: `You test a 1:${n} scale model of a car in a pressurized wind tunnel, where the air is ${k} times denser than outside. The real car drives at ${V} m/s. How fast must the tunnel air move to match the Reynolds number? Viscosity is the same.`, unit: 'm/s', ans: v,
      hint: 'Keep ρVD/μ the same. A smaller model needs more speed, and denser air needs less.', steps: [`ρVD must match, so V rises ${n} times for size and falls ${k} times for density`, `V = ${V}·${n}/${k} = <b>${sig(v)} m/s</b>`] }; } },
  { id: 'fluid-jet', topic: 'fluids', name: 'Force of a water jet', g(p) {
    const d = p(10, 60, 5), V = p(10, 50, 2), A = Math.PI * d * d / 4e6, v = 1000 * A * V * V;
    return { q: `A water jet ${d} mm across hits a flat wall square on at ${V} m/s and splashes sideways. How hard does it push? Water’s density is 1,000 kg/m³.`, unit: 'N', ans: v,
      hint: 'Force is the momentum destroyed each second: F = ρAV².', steps: [`A = π·${d}²/4 = ${sig(A * 1e6)} mm²`, `F = ρAV² = <b>${sig(v)} N</b>`] }; } },
  { id: 'cycle-thrust', topic: 'cycles', name: 'Thrust of a jet engine', g(p) {
    const m = p(50, 600, 25), V = p(150, 260, 10), d = p(50, 400, 25), v = m * d / 1e3;
    return { q: `A jet engine on a plane flying at ${V} m/s swallows ${m} kg of air each second and throws it back at ${V + d} m/s. Ignoring the fuel’s mass, how much thrust does it make?`, unit: 'kN', ans: v,
      hint: 'Thrust is the air swallowed each second, times the speed it gains.', steps: [`Speed gained: ${V + d} − ${V} = ${d} m/s`, `Thrust = ${m}·${d} = <b>${sig(v)} kN</b>`, `Its propulsive efficiency is 2/(1 + ${V + d}/${V}) = ${sig(200 / (1 + (V + d) / V), 3)}%. Moving more air more gently wastes less.`] }; } },
  { id: 'control-gm', topic: 'control', name: 'Gain margin', g(p) {
    const a = p(1, 6, 1), b = p(2, 12, 1), K = +(a * b * (a + b) * p(.1, .6, .05)).toFixed(1), v = 20 * Math.log10(a * b * (a + b) / K);
    return { q: `The gain around a loop, with feedback, is ${K.toLocaleString('en-US')} ÷ [s(s + ${a})(s + ${b})]. How many decibels could you raise the gain before it goes unstable?`, unit: 'dB', ans: v,
      hint: 'Find the frequency where the loop lags by 180°: ω² is the product of the two numbers in brackets. Then see how far below 1 the loop’s size is there.', steps: [`Lag reaches 180° at ω = √(${a}·${b}) = ${sig(Math.sqrt(a * b))} rad/s`, `It goes unstable at a gain of ${a}·${b}·(${a} + ${b}) = ${sig(a * b * (a + b))}`, `Margin = 20 log₁₀(${sig(a * b * (a + b))}/${sig(K)}) = <b>${sig(v)} dB</b>`] }; } },
  { id: 'control-pm', topic: 'control', name: 'Phase margin', g(p) {
    const a = p(1, 10, 1), w = p(1, 12, 1), K = w * Math.hypot(w, a), v = 90 - Math.atan(w / a) / RAD;
    return { q: `The gain around a loop, with feedback, is ${sig(K)} ÷ [s(s + ${a})]. Its size drops to 1 at ω = ${w} rad/s. What is the phase margin?`, unit: '°', ans: v,
      hint: 'The 1/s part always lags by 90°. The other part lags by the angle whose tangent is ω divided by the number in the bracket. The margin is what is left before 180°.', steps: [`Lag = 90° + atan(${w}/${a}) = ${sig(180 - v)}°`, `Margin = 180° − ${sig(180 - v)}° = <b>${sig(v)}°</b>`] }; } },
  { id: 'wing-circ', topic: 'wings', name: 'Lift from a spinning cylinder', g(p) {
    const R = p(.1, .5, .05), w = p(20, 120, 10), V = p(5, 30, 1), G = 2 * Math.PI * R * R * w, v = 1.225 * V * G;
    return { q: `A long cylinder of radius ${sig(R)} m spins at ${w} rad/s in a ${V} m/s wind and drags air around with it. In ideal flow, how much lift does each meter make? Use ρ = 1.225 kg/m³.`, unit: 'N/m', ans: v,
      hint: 'The circulation is Γ = 2πR²ω. Then L′ = ρVΓ, the same law that lifts a wing.', steps: [`Γ = 2π·${sig(R)}²·${w} = ${sig(G)} m²/s`, `L′ = ρVΓ = <b>${sig(v)} N/m</b>`, 'Real spinning cylinders get only part of this.'] }; } },
  { id: 'rot-coriolis', topic: 'rotation', name: 'Walking on a turntable', g(p) {
    const w = p(.5, 3, .1), v = p(1, 5, .5), m = p(50, 90, 5), F = 2 * m * w * v;
    return { q: `A ${m} kg person walks straight outward at ${sig(v)} m/s along a painted line on a platform turning at ${sig(w)} rad/s. How much sideways push do their feet need?`, unit: 'N', ans: F,
      hint: 'Seen from the turning platform, there is a Coriolis acceleration of 2ωv across the path.', steps: [`2ωv = 2·${sig(w)}·${sig(v)} = ${sig(2 * w * v)} m/s²`, `F = ${m}·${sig(2 * w * v)} = <b>${sig(F)} N</b>`] }; } },
  { id: 'beam-truss', topic: 'beams', name: 'Force in a truss', g(p) {
    const P = p(10, 80, 5), th = p(30, 60, 5), v = P / 2 / Math.sin(th * RAD);
    return { q: `A triangular truss holds ${P} kN at its peak. Its two sloping bars each rise at ${th}° from the supports. How hard is each sloping bar squeezed?`, unit: 'kN', ans: v,
      hint: 'Look at the joint at the top. The upward parts of the two bar forces must hold up the load.', steps: [`2·F·sin${th}° = ${P}`, `F = <b>${sig(v)} kN</b>`, 'Truss bars only pull or push along their length. They don’t bend.'] }; } },
];
function makeQuestion(id, seed) {
  const r = rng(seed), pick = (lo, hi, st) => +(lo + st * Math.floor(r() * (Math.round((hi - lo) / st) + 1))).toFixed(4);
  return SKILLS.find(s => s.id === id).g(pick);
}

// Spaced review. Boxes give the wait in days after a correct answer.
const WAIT = [0, 1, 3, 7, 16, 35], DAY = 864e5;
function grade(rec, clean, now) { // clean = right on the first try, without the solution
  const r = rec || { box: 0, due: 0, right: 0, seen: 0 };
  const out = { ...r, seen: r.seen + 1, right: r.right + (clean ? 1 : 0), t: now };
  if (!clean) { out.box = 0; out.due = now; }
  else if (r.due <= now) { out.box = Math.min(5, r.box + 1); out.due = now + WAIT[out.box] * DAY; }
  return out; // right but not yet due: extra practice, schedule unchanged
}
if (typeof module !== 'undefined') module.exports = { stress, erf, STEEL, micro, PLANE, stability, turnFor, pmAngle, wedge, vibration, FRIDGE, hLiq, hVap, sLiq, sVap, pBoil, heatpump, SHAPES, heatbar, nozzle, NGAS, pRatio, areaMach, machArea, shock, prandtl, airPressure, machine, BOLTS, BGRADE, lewis, wingbox, satellite, BOXMAT, FINISH, SAT, STRINGER, race, tumble, turnBy, column, METALS, ENDS, MODES, RACERS, pipe, heat, friction, profile, maxFins, FLUIDS, PUMP, SINKS, SINK, ALLOYS, GOALS, merit, stressAt, breakStrain, toughness, crack, strength, cycle, loop, roots3, beam, wing, hohmann, kepler, makeQuestion, SKILLS, grade, isaRho, vCirc, period, MATERIALS, DAY };
