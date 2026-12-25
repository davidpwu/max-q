{
const $ = id => document.getElementById(id), TOPICS = ['beams', 'columns', 'thinwall', 'rotation', 'wings', 'orbits', 'satellite', 'cycles', 'fluids', 'heat', 'control', 'materials', 'nozzle', 'machine', 'stress', 'micro', 'stability', 'shock', 'vibration', 'heatpump', 'ode'], KEY = 'eng-refresher-v1';
const START = {
  stress: { strx: 100, stry: 20, shr: 30, cutA: 0, sigy: 250 },
  micro: { carb: .4, mtemp: 700, grainD: 50, soakH: 4 },
  stability: { bump: 5, cgPos: 30, tailA: 3, tailL: 4.5, flyV: 50, gust: 3 },
  shock: { shM: 2.5, wedgeA: 15, turnO: 15 },
  vibration: { vibT: 30, drvF: 1, vibM: 50, vibK: 2, vibZ: .05, vibF: 20 },
  heatpump: { job: 'warm', outT: 0, inT: 21, gapT: 8, compE: 70, leakUA: 200 },
  ode: { shape: 'block', warmT: 5, terms: 25, diffA: 12, barL: .2 },
  beams: { type: 'simple', mat: 'steel', L: 4, P: 10, a: 2, w: 2, b: 50, h: 120 },
  wings: { alpha: 3.2, camber: 2, V: 50, alt: 1000, AR: 7.5 },
  orbits: { h1: 300, h2: 35786, inc: 0, isp: 320, pos: 35 },
  cycles: { cyc: 'brayton', ratio: 8, T3: 1400, T1: 300, eta: 88 },
  nozzle: { ngas: 'kero', climb: 0, areaR: 16, chamb: 100, nT0: 3500 },
  machine: { mbolt: 'M10', mgrade: 'g8', mturn: 25, mtight: 75, mpull: 20, mtq: 20, mrpm: 1500, mz1: 20, mz2: 80, mmod: 2, mbrg: 10 },
  thinwall: { sect: 'closed', gload: 100, tipLift: 10, offs: 100, boxL: 3, boxW: 600, boxH: 200, skin: 1.5, nstr: 7 },
  satellite: { finish: 'alpaint', orbitT: 27, satAlt: 500, panelA: 2, battery: 600, payload: 200, radioW: 5, satDish: .1 },
  rotation: { axis: 'mid', clock: 30, slope: 10, grip: .6, boxA: 150, boxB: 75, boxC: 10, spin: 1, nudge: 1 },
  columns: { metal: 'steel', ends: 'pinned', ramp: 100, load: 20, torque: 200, len: 2, dia: 40, wall: 20 },
  fluids: { fluid: 'water', dye: 60, pipeD: 80, pipeL: 200, lift: 20, speed: 100, rough: .05 },
  heat: { sink: 'alu', warm: 100, watts: 100, air: 3, fins: 16, finH: 30, finT: 1, amb: 25 },
  control: { time: 12, m: 1, c: 1, k: 10, Kp: 40, Ki: 0, Kd: 3 },
  materials: { alloy: 'al2024', goal: 'beamE', pull: 45, crackLen: 5, service: 200 },
};
// key, label, min, max, step, unit, log scale
const CONTROLS = {
  stress: [['cutA', 'Angle of the cut', -90, 90, .5, '°'], ['strx', 'Pull sideways', -200, 200, 1, 'MPa'], ['stry', 'Pull up and down', -200, 200, 1, 'MPa'], ['shr', 'Shear', -150, 150, 1, 'MPa'], ['sigy', 'Yield stress of the metal', 50, 1000, 10, 'MPa']],
  micro: [['mtemp', 'Temperature', 500, 1100, 5, '°C'], ['carb', 'Carbon', .03, 1.5, .01, '%'], ['grainD', 'Grain size', 2, 200, .5, 'µm', 1], ['soakH', 'Time in the furnace', .5, 50, .5, 'hours', 1]],
  stability: [['bump', 'Time', 0, 100, .5, '% of 1 min'], ['cgPos', 'Balance point', 0, 70, .5, '% chord'], ['tailA', 'Tail area', .5, 6, .1, 'm²'], ['tailL', 'Tail distance', 2.5, 7, .1, 'm'], ['flyV', 'Airspeed', 35, 90, 1, 'm/s'], ['gust', 'Gust tilt', 0, 6, .5, '°']],
  shock: [['shM', 'Mach number', 1.1, 6, .05, ''], ['wedgeA', 'Wedge angle', 0, 45, .5, '°'], ['turnO', 'Turn away at the corner', 0, 40, .5, '°']],
  vibration: [['vibT', 'Time', 0, 100, .5, '% of 10 s'], ['drvF', 'Shaking speed', .1, 20, .05, 'Hz', 1], ['vibK', 'Spring stiffness', .5, 200, .1, 'kN/m', 1], ['vibZ', 'Damping ratio', .01, .95, .01, ''], ['vibM', 'Mass', 5, 200, 1, 'kg'], ['vibF', 'Shaking force', 1, 500, 1, 'N']],
  heatpump: [['outT', 'Outside temperature', -25, 45, 1, '°C'], ['inT', 'Inside temperature', 15, 30, .5, '°C'], ['gapT', 'Temperature gap at the radiators', 2, 20, .5, '°C'], ['compE', 'Compressor efficiency', 40, 100, 1, '%'], ['leakUA', 'Heat leak of the house', 50, 500, 10, 'W/°C']],
  ode: [['warmT', 'Time', 0, 100, .1, '% of 10 min'], ['terms', 'Sine waves added', 1, 60, 1, ''], ['barL', 'Bar length', .05, 1, .005, 'm', 1], ['diffA', 'Diffusivity', .1, 170, .1, 'mm²/s', 1]],
  beams: [['P', 'Point load', 0, 50, .5, 'kN'], ['a', 'Load position', 0, 10, .05, 'm'], ['w', 'Distributed load', 0, 20, .5, 'kN/m'], ['L', 'Length', 1, 10, .25, 'm'], ['b', 'Section width', 10, 150, 1, 'mm'], ['h', 'Section depth', 40, 300, 1, 'mm']],
  wings: [['alpha', 'Angle of attack', -4, 24, .1, '°'], ['V', 'Airspeed', 15, 100, .5, 'm/s'], ['camber', 'Camber', 0, 6, .1, '% chord'], ['AR', 'Aspect ratio', 4, 16, .1, ''], ['alt', 'Altitude', 0, 6000, 50, 'm']],
  orbits: [['pos', 'Progress along the path', 0, 100, 1, '%'], ['h1', 'Start altitude', 200, 40000, 10, 'km', 1], ['h2', 'Target altitude', 200, 400000, 10, 'km', 1], ['inc', 'Plane change', 0, 60, .5, '°'], ['isp', 'Engine Isp', 200, 460, 5, 's']],
  cycles: [['ratio', 'Pressure ratio', 2, 40, .1, ''], ['T3', 'Peak temperature', 1000, 2600, 10, 'K'], ['T1', 'Inlet temperature', 220, 320, 1, 'K'], ['eta', 'Component efficiency', 70, 100, 1, '%']],
  nozzle: [['climb', 'Altitude', 0, 100, .5, 'km'], ['areaR', 'Exit area ÷ throat area', 1, 200, .1, '×', 1], ['chamb', 'Chamber pressure', 1.02, 250, .01, 'bar', 1], ['nT0', 'Gas temperature', 250, 3800, 10, 'K']],
  machine: [['mturn', 'Time', 0, 100, .5, '% of 2 turns'], ['mtight', 'Bolt tightness', 0, 100, 1, '% of proof'], ['mpull', 'Pull on the joint', 0, 100, .5, 'kN'], ['mtq', 'Motor torque', 0, 200, 1, 'N·m'], ['mrpm', 'Motor speed', 100, 6000, 50, 'rpm'], ['mz1', 'Small gear teeth', 12, 40, 1, ''], ['mz2', 'Large gear teeth', 12, 120, 1, ''], ['mmod', 'Tooth size (module)', 1, 8, .25, 'mm'], ['mbrg', 'Bearing rating', 3, 60, .5, 'kN']],
  thinwall: [['gload', 'Load applied', 0, 100, 1, '%'], ['tipLift', 'Lift at the tip', 0, 40, .1, 'kN'], ['offs', 'Lift ahead of center', 0, 400, 5, 'mm'], ['boxL', 'Length', 1, 8, .1, 'm'], ['boxW', 'Box width', 300, 1200, 10, 'mm'], ['boxH', 'Box height', 80, 400, 5, 'mm'], ['skin', 'Wall thickness', .5, 5, .1, 'mm'], ['nstr', 'Stringers on each skin', 0, 15, 1, '']],
  satellite: [['orbitT', 'Time', 0, 100, .5, '% of 3 orbits'], ['satAlt', 'Altitude', 300, 36000, 10, 'km', 1], ['panelA', 'Solar panel area', .2, 8, .1, 'm²'], ['battery', 'Battery', 50, 3000, 10, 'Wh'], ['payload', 'Payload power', 0, 1000, 10, 'W'], ['radioW', 'Radio transmit power', .5, 40, .5, 'W'], ['satDish', 'Dish width', .05, 1, .01, 'm']],
  rotation: [['clock', 'Time', 0, 100, .5, '% of 10 s'], ['slope', 'Ramp angle', 2, 50, 1, '°'], ['grip', 'Grip (friction coefficient)', 0, 1, .01, ''], ['spin', 'Box spin rate', .2, 2, .1, 'turns/s'], ['nudge', 'Starting wobble', 0, 10, .1, '%'], ['boxA', 'Box length', 10, 200, 5, 'mm'], ['boxB', 'Box width', 10, 200, 5, 'mm'], ['boxC', 'Box thickness', 5, 200, 5, 'mm']],
  columns: [['ramp', 'Load applied', 0, 100, 1, '%'], ['load', 'Push', 0, 200, 1, 'kN'], ['torque', 'Twist', 0, 2000, 10, 'N·m'], ['len', 'Length', .3, 6, .1, 'm'], ['dia', 'Outer diameter', 10, 150, 1, 'mm'], ['wall', 'Wall thickness', 1, 75, .5, 'mm']],
  fluids: [['dye', 'Dye travel', 0, 100, 1, '%'], ['pipeD', 'Pipe diameter', 20, 150, 1, 'mm', 1], ['speed', 'Pump speed', 50, 120, 1, '%'], ['lift', 'Height to lift', 0, 40, .5, 'm'], ['pipeL', 'Pipe length', 10, 1000, 10, 'm', 1], ['rough', 'Wall roughness', .001, 3, .001, 'mm', 1]],
  heat: [['warm', 'Time', 0, 100, .5, '% of 10 min'], ['watts', 'Chip power', 5, 250, 5, 'W'], ['air', 'Air speed', .5, 15, .1, 'm/s'], ['fins', 'Number of fins', 4, 60, 1, ''], ['finH', 'Fin height', 5, 60, 1, 'mm'], ['finT', 'Fin thickness', .3, 3, .1, 'mm'], ['amb', 'Room temperature', 0, 50, 1, '°C']],
  control: [['time', 'Time', 0, 100, .5, '% of 10 s'], ['Kp', 'Proportional gain', 0, 100, 1, 'N/m'], ['Ki', 'Integral gain', 0, 200, 1, 'N/m·s'], ['Kd', 'Derivative gain', 0, 30, .5, 'N·s/m'], ['m', 'Mass', .5, 5, .1, 'kg'], ['c', 'Damping', 0, 10, .1, 'N·s/m'], ['k', 'Spring stiffness', 1, 50, 1, 'N/m']],
  materials: [['pull', 'Stretch', 0, 100, .5, '% to fracture'], ['service', 'Service stress', 10, 1500, 10, 'MPa'], ['crackLen', 'Edge crack length', .05, 50, .05, 'mm', 1]],
};
const PRESETS = {
  stress: [['Mixed loads', START.stress], ['Twisted shaft', { ...START.stress, strx: 0, stry: 0, shr: 80, cutA: 45 }], ['Pressure vessel', { ...START.stress, strx: 60, stry: 120, shr: 0, cutA: 45 }]],
  micro: [['Slow-cooled steel', START.micro], ['Red hot', { ...START.micro, mtemp: 900 }], ['Railway track', { ...START.micro, carb: .76, grainD: 30 }]],
  stability: [['Well balanced', START.stability], ['Tail heavy', { ...START.stability, cgPos: 58 }], ['Nose heavy', { ...START.stability, cgPos: 8 }]],
  shock: [['Supersonic jet', START.shock], ['Blunt nose', { ...START.shock, wedgeA: 40 }], ['Barely supersonic', { shM: 1.2, wedgeA: 2, turnO: 2 }]],
  vibration: [['Resonance', START.vibration], ['Washing machine', { vibT: 30, drvF: 10, vibM: 50, vibK: 40, vibZ: .05, vibF: 200 }], ['Car on a bumpy road', { vibT: 30, drvF: 4, vibM: 200, vibK: 11, vibZ: .3, vibF: 500 }]],
  heatpump: [['Winter', START.heatpump], ['Arctic cold', { ...START.heatpump, outT: -20 }], ['Hot summer', { ...START.heatpump, job: 'cool', outT: 35, inT: 24 }]],
  ode: [['Hot middle', START.ode], ['One wave', { ...START.ode, warmT: 0, terms: 1 }], ['Copper bar', { ...START.ode, shape: 'full', diffA: 117 }]],
  beams: [['Floor joist', START.beams], ['Diving board', { type: 'cant', mat: 'alum', L: 3, P: 1, a: 3, w: 0, b: 150, h: 45 }]],
  wings: [['Cruise', START.wings], ['Slow flight', { alpha: 11.6, camber: 2, V: 31, alt: 500, AR: 7.5 }], ['Stalled', { alpha: 22, camber: 2, V: 31, alt: 500, AR: 7.5 }]],
  orbits: [['To geostationary', START.orbits], ['From Florida to geostationary', { h1: 300, h2: 35786, inc: 28.5, isp: 320, pos: 60 }], ['To GPS', { h1: 300, h2: 20180, inc: 0, isp: 320, pos: 35 }]],
  cycles: [['Gas turbine', START.cycles], ['Car engine', { cyc: 'otto', ratio: 10, T3: 2200, T1: 300, eta: 100 }]],
  nozzle: [['Booster engine', START.nozzle], ['Upper stage', { ...START.nozzle, areaR: 100, climb: 100 }], ['Shock in the bell', { ngas: 'air', climb: 0, areaR: 3, chamb: 2, nT0: 300 }]],
  machine: [['Properly tightened', START.machine], ['Finger-tight', { ...START.machine, mtight: 5 }], ['Tiny teeth', { ...START.machine, mmod: 1 }]],
  thinwall: [['Light aircraft', START.thinwall], ['No stringers', { ...START.thinwall, nstr: 0 }], ['Slit open', { ...START.thinwall, tipLift: .1, sect: 'slit' }]],
  satellite: [['Small satellite', START.satellite], ['Starved of power', { ...START.satellite, panelA: 1, payload: 300, orbitT: 100 }], ['Geostationary', { ...START.satellite, satAlt: 35790, panelA: 3, battery: 1500, payload: 300, radioW: 20, satDish: .8 }]],
  rotation: [['Phone', START.rotation], ['Book, spun on its long side', { ...START.rotation, axis: 'long', boxA: 200, boxB: 140, boxC: 30 }], ['Steep and slick', { ...START.rotation, slope: 35, grip: .15 }]],
  columns: [['Solid rod', START.columns], ['Same steel, as a tube', { ...START.columns, dia: 80, wall: 5.36 }], ['Flagpole', { metal: 'alu', ends: 'flag', ramp: 100, load: 1, torque: 50, len: 6, dia: 80, wall: 3 }]],
  fluids: [['Water main', START.fluids], ['Cold oil line', { fluid: 'oil', dye: 60, pipeD: 80, pipeL: 200, lift: 20, speed: 100, rough: .05 }], ['Garden hose', { fluid: 'water', dye: 60, pipeD: 25, pipeL: 50, lift: 2, speed: 80, rough: .01 }]],
  heat: [['Computer chip', START.heat], ['Quiet fan', { ...START.heat, air: 1 }], ['Steel fins', { ...START.heat, sink: 'steel', finH: 50 }]],
  control: [['P only', { time: 12, m: 1, c: 1, k: 10, Kp: 40, Ki: 0, Kd: 0 }], ['PD', START.control], ['PID', { time: 12, m: 1, c: 1, k: 10, Kp: 40, Ki: 40, Kd: 8 }], ['Unstable', { time: 12, m: 1, c: 1, k: 10, Kp: 20, Ki: 45, Kd: 0 }]],
  materials: [['Aircraft skin', START.materials], ['Landing gear', { alloy: 'hss', goal: 'tieS', pull: 30, crackLen: 1, service: 900 }], ['Ceramic', { alloy: 'alumina', goal: 'tieE', pull: 60, crackLen: .1, service: 100 }]],
};
// topic: [key to animate, button label, ms per percent]
const PLAY = { stability: ['bump', 'Hit it with a gust', 120], vibration: ['vibT', 'Run it', 100], ode: ['warmT', 'Let it cool', 80], nozzle: ['climb', 'Fly to space', 80], machine: ['mturn', 'Run it', 60], thinwall: ['gload', 'Apply the load', 40], satellite: ['orbitT', 'Fly 3 orbits', 120], rotation: ['clock', 'Play', 100], columns: ['ramp', 'Apply the load', 40], orbits: ['pos', 'Play transfer', 60], control: ['time', 'Play response', 100], fluids: ['dye', 'Release dye', 30], heat: ['warm', 'Switch it on', 60] };
// Drop-down menus of the newer topics: slider key -> [label, choices]
const MENUS = { heatpump: { job: ['Job', { warm: 'Heat the house', cool: 'Cool the house' }] }, ode: { shape: ['Starting heat', SHAPES] } };
let S = structuredClone(START), G = {}, tween = 0, Q = {}, prog = {}, cloud = null, playing = 0;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ S, prog, G })); } catch {} };
const T = (x, y, s, o = '') => `<text x="${x}" y="${y}" ${o}>${s}</text>`;
const P = (d, o) => `<path d="${d}" ${o}/>`;
const line = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
const arrow = (x1, y1, x2, y2, c, w = 2.5) => { const a = Math.atan2(y2 - y1, x2 - x1), k = 5 + w * 1.6, q = s => `${x2 - k * Math.cos(a + s)} ${y2 - k * Math.sin(a + s)}`; return P(`M${x1} ${y1}L${x2 - k * .7 * Math.cos(a)} ${y2 - k * .7 * Math.sin(a)}`, `stroke="${c}" stroke-width="${w}"`) + P(`M${x2} ${y2}L${q(.45)}L${q(-.45)}Z`, `fill="${c}"`); };
const outs = (id, rows) => $('o-' + id).innerHTML = rows.map(([l, v, bad]) => `<div class="${bad ? 'bad' : ''}"><span>${l}</span><b>${v}</b></div>`).join('');
const task = (id, ok) => { $('t-' + id).textContent = ok ? 'Solved.' : ''; $('t-' + id).className = 'say ok'; };
// board lays panels out in two columns, or one on a phone. plot draws a titled chart with ticks and returns its scales.
const board = (svg, W, h, panels) => { const wide = W > 560, w = wide ? W / 2 : W, H = h * (wide ? Math.ceil(panels.length / 2) : panels.length); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = panels.map((p, i) => `<g transform="translate(${wide ? i % 2 * w : 0} ${h * (wide ? Math.floor(i / 2) : i)})">${p(w)}</g>`).join(''); };
const nice = (lo, hi) => { const d = (hi - lo) / 5, e = 10 ** Math.floor(Math.log10(d)), st = [1, 2, 5, 10].map(k => k * e).find(v => v >= d), o = []; for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) o.push(+v.toPrecision(8)); return o; };
const plot = (w, h, title, x0, x1, xt, y0, y1, yt, note = '') => { const l = 50, R = w - 18, t = 42, b = h - 48, X = v => l + (R - l) * (v - x0) / (x1 - x0), Y = v => b - (b - t) * (v - y0) / (y1 - y0), at = v => Array.isArray(v) ? v : [v, String(v).replace('-', '−')]; let g = T(14, 24, title, 'class="b"');
  for (const v of yt.map(at)) g += P(`M${l} ${Y(v[0])}H${R}`, 'stroke="var(--line)"') + T(l - 7, Y(v[0]) + 4, v[1], 'text-anchor="end"'); for (const v of xt.map(at)) g += T(X(v[0]), b + 18, v[1], `text-anchor="${X(v[0]) > R - 6 ? 'end' : 'middle'}"`);
  return { g: g + P(`M${l} ${t}V${b}H${R}`, `fill="none" stroke="var(--ink)"`) + T(l, b + 38, note), X, Y, l, R, t, b }; };
const RED = 'var(--red)', GR = 'var(--main)', INK = 'var(--ink)';

const beamSI = () => { const s = S.beams; return beam({ ...s, P: s.P * 1e3, w: s.w * 1e3, b: s.b / 1e3, h: s.h / 1e3 }); };
let flew = ['', null]; // the gust flight is slow to compute, so keep the last one while time plays
const flown = (s, r) => { const k = [s.cgPos, s.tailA, s.tailL, s.flyV, s.gust].join(); if (flew[0] !== k) flew = [k, r.fly()]; return flew[1]; };
const DRAW = {
  stress(svg, W) {
    const s = S.stress, r = stress(s), MP = v => sig(v, 3).replace('-', '−') + ' MPa', lim = Math.max(60, r.R * 1.15 + Math.abs(r.avg), 1);
    board(svg, W, 300, [w => { // the little square, turned to the cut
      const cx = w / 2, cy = 160, a = s.cutA * Math.PI / 180, d = 46, ux = Math.cos(a), uy = -Math.sin(a), k = 62 / lim, face = deg => { const q = r.at(s.cutA + deg), b = a + deg * Math.PI / 180, N = [Math.cos(b), -Math.sin(b)], V = [Math.cos(b + Math.PI / 2), -Math.sin(b + Math.PI / 2)], n = Math.abs(q.n) * k, z = q.t * k / 2, at = (o, v = 0) => [cx + N[0] * o + V[0] * v, cy + N[1] * o + V[1] * v]; return (n > 3 ? (q.n > 0 ? arrow(...at(d + 6), ...at(d + 12 + n), GR) : arrow(...at(d + 12 + n), ...at(d + 6), GR)) : '') + (Math.abs(z) > 2 ? arrow(...at(d - 8, -z), ...at(d - 8, z), RED) : ''); };
      const vx = Math.cos(a + Math.PI / 2), vy = -Math.sin(a + Math.PI / 2), c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [cx + d * (i * ux + j * vx), cy + d * (i * uy + j * vy)]);
      return T(14, 24, `The same point, cut at ${sig(s.cutA, 3).replace('-', '−')}°`, 'class="b"') + P(line(c) + 'Z', `fill="var(--fill)" stroke="${INK}" stroke-width="2"`) + face(0) + face(90) + face(180) + face(270) + T(14, 286, 'Blue: pull or push. Red: shear'); },
    w => { // Mohr's circle
      const c = { l: 18, R: w - 18, y: 164 }, k = Math.min((w - 60) / 2, 104) / lim, X = v => w / 2 + v * k, Y = v => c.y + v * k, q = r.cut, o = r.at(s.cutA + 90); let g = T(14, 24, 'Mohr’s circle: every cut at once', 'class="b"') + P(`M${c.l} ${c.y}H${c.R}M${X(0)} 52V276`, 'stroke="var(--soft)"') + T(c.R, c.y - 8, 'Pull →', 'text-anchor="end"') + T(X(0) + 6, 62, 'Shear');
      g += `<circle cx="${X(r.avg)}" cy="${c.y}" r="${Math.max(1, r.R * k)}" fill="var(--fill)" fill-opacity=".6" stroke="${GR}" stroke-width="3"/>` + P(`M${X(q.n)} ${Y(q.t)}L${X(o.n)} ${Y(o.t)}`, `stroke="${INK}" stroke-width="1.5" stroke-dasharray="5 4"`) + `<circle cx="${X(q.n)}" cy="${Y(q.t)}" r="7" fill="${RED}"/><circle cx="${X(r.s1)}" cy="${c.y}" r="4" fill="${INK}"/><circle cx="${X(r.s2)}" cy="${c.y}" r="4" fill="${INK}"/>`; return g + T(14, 286, 'Red dot: the cut you chose'); },
    w => { // stress against cut angle
      const p = plot(w, 300, 'Stress on the cut (MPa), by angle', -90, 90, [-90, -45, 0, 45, 90], -lim, lim, nice(-lim, lim), 'Cut angle (°). Blue: pull. Red: shear'), xs = Array.from({ length: 91 }, (_, i) => -90 + 2 * i); return p.g + P(line(xs.map(x => [p.X(x), p.Y(r.at(x).n)])), `fill="none" stroke="${GR}" stroke-width="3"`) + P(line(xs.map(x => [p.X(x), p.Y(r.at(x).t)])), `fill="none" stroke="${RED}" stroke-width="2.5"`) + `<circle cx="${p.X(s.cutA)}" cy="${p.Y(r.cut.n)}" r="6" fill="${GR}"/><circle cx="${p.X(s.cutA)}" cy="${p.Y(r.cut.t)}" r="6" fill="${RED}"/>`; },
    w => { // yield boundary
      const m = Math.max(s.sigy * 1.3, Math.abs(r.s1), Math.abs(r.s2)) * 1.05, k = Math.min((w - 40) / 2, 112) / m, X = v => w / 2 + v * k, Y = v => 162 - v * k, y = s.sigy, e = Array.from({ length: 73 }, (_, i) => { const t = i * Math.PI / 36, a = Math.cos(t), b = Math.sin(t), z = y / Math.sqrt(a * a - a * b + b * b); return [X(z * a), Y(z * b)]; });
      return T(14, 24, 'Will it yield?', 'class="b"') + P(`M16 162H${w - 16}M${w / 2} 44V272`, 'stroke="var(--soft)"') + P(line(e) + 'Z', `fill="var(--fill)" fill-opacity=".7" stroke="${GR}" stroke-width="3"`) + P(line([[y, y], [y, 0], [0, -y], [-y, -y], [-y, 0], [0, y]].map(q => [X(q[0]), Y(q[1])])) + 'Z', `fill="none" stroke="${INK}" stroke-dasharray="6 5"`) + `<circle cx="${X(r.s1)}" cy="${Y(r.s2)}" r="7" fill="${RED}"/>` + T(14, 286, 'Safe inside. Dashed: the stricter Tresca rule'); }]);
    outs('stress', [['Pull on this cut', MP(r.cut.n)], ['Shear on this cut', MP(Math.abs(r.cut.t) < .05 ? 0 : r.cut.t)], ['Largest pull', MP(r.s1)], ['Smallest pull', MP(r.s2)], ['Largest shear in this plane', MP(r.R)], ['Von Mises stress', MP(r.vm), r.nf < 1], ['Safety factor', r.nf > 99 ? 'Over 99' : sig(r.nf, 3), r.nf < 1]]);
    task('stress', s.strx === 120 && s.stry === 0 && s.sigy === 250 && s.shr >= 66 && r.nf >= 1.5 && Math.abs(r.cut.t) < 1.6);
  },
  micro(svg, W) {
    const s = S.micro, r = micro(s), Z = STEEL, name = { aust: 'All austenite', 'fer+aust': 'Ferrite and austenite', 'aust+cem': 'Austenite and iron carbide', 'fer+cem': 'Ferrite and iron carbide' }[r.phases], cold = r.phases === 'fer+cem';
    board(svg, W, 300, [w => { // grains
      const view = s.grainD < 8 ? 25 * s.grainD : 200, x0 = 14, y0 = 40, ww = w - 28, hh = 206, cell = Math.max(ww / 26, ww * s.grainD / view), nx = Math.ceil(ww / cell) + 1, ny = Math.ceil(hh / cell) + 1, rnd = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, V = (i, j) => [x0 + (i - .5 + (rnd(i, j, 1) - .5) * .62 + (j % 2) * .3) * cell, y0 + (j - .5 + (rnd(i, j, 2) - .5) * .62) * cell], share = cold ? r.pearl : r.phases === 'fer+aust' ? 1 - r.w1 : r.phases === 'aust' ? 1 : r.w1; let g = `<clipPath id="mg"><rect x="${x0}" y="${y0}" width="${ww}" height="${hh}"/></clipPath><pattern id="mp" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="7" height="7" fill="var(--fill)"/><path d="M0 1.5H7" stroke="${GR}" stroke-width="3"/></pattern>` + T(14, 24, cold ? 'Under the microscope' : name, 'class="b"') + '<g clip-path="url(#mg)">';
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g += P(line([V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)]) + 'Z', `fill="${rnd(i, j, 3) < share ? (cold ? 'url(#mp)' : '#f0a35a') : 'var(--sheet)'}" stroke="${INK}" stroke-width="1.2"`);
      return g + '</g>' + P(`M${x0} ${y0}h${ww}v${hh}h${-ww}Z`, `fill="none" stroke="${INK}"`) + T(14, 268, cold ? 'Striped: pearlite. Plain: ' + (s.carb <= Z.eut ? 'ferrite' : 'iron carbide') : 'Orange: austenite. Plain: ' + (s.carb <= Z.eut ? 'ferrite' : 'iron carbide')) + T(14, 288, `Picture is about ${sig(view, 2)} µm wide`); },
    w => { // phase map
      const p = plot(w, 300, 'Phase map: temperature (°C) by carbon', 0, 1.6, [0, .4, .8, 1.2, 1.6], 500, 1150, [500, 727, 900, 1100], '% carbon'), acm = c => Z.Te + (Z.Ttop - Z.Te) * (c - Z.eut) / (Z.top - Z.eut), h = 'style="paint-order:stroke;stroke:var(--sheet);stroke-width:4px"'; let g = p.g + P(line([[0, Z.Ta], [Z.eut, Z.Te], [1.6, acm(1.6)]].map(q => [p.X(q[0]), p.Y(q[1])])), `fill="none" stroke="${GR}" stroke-width="3"`) + P(line([[Z.fer, Z.Te], [1.6, Z.Te]].map(q => [p.X(q[0]), p.Y(q[1])])), `fill="none" stroke="${GR}" stroke-width="3"`);
      if (r.w1 < 1 && r.w1 > 0) g += P(`M${p.X(r.c1)} ${p.Y(s.mtemp)}H${p.X(Math.min(1.6, r.c2))}`, `stroke="${RED}" stroke-width="2" stroke-dasharray="5 4"`); return g + T(p.X(.75), p.Y(1000), 'Austenite', `text-anchor="middle" ${h}`) + T(p.X(.8), p.Y(600), 'Ferrite + iron carbide', `text-anchor="middle" ${h}`) + `<circle cx="${p.X(Math.min(1.6, s.carb))}" cy="${p.Y(s.mtemp)}" r="7" fill="${RED}"/>`; },
    w => { // Hall-Petch
      const p = plot(w, 300, 'Yield strength of iron (MPa) by grain size', Math.log(2), Math.log(200), [2, 10, 50, 200].map(v => [Math.log(v), v]), 0, 650, [0, 200, 400, 600], 'Grain size (µm)'); return p.g + P(line(Array.from({ length: 50 }, (_, i) => { const l = Math.log(2) + i / 49 * Math.log(100); return [p.X(l), p.Y(Z.s0 + Z.ky / Math.sqrt(Math.exp(l) * 1e-6))]; })), `fill="none" stroke="${GR}" stroke-width="3.5"`) + `<circle cx="${p.X(Math.log(s.grainD))}" cy="${p.Y(r.yield)}" r="7" fill="${RED}"/>`; },
    w => { // carbon soaking in
      const p = plot(w, 300, 'Carbon soaking in from the surface (%)', 0, 3, [0, 1, 2, 3], 0, 1.6, [0, .4, .8, 1.2, 1.6], 'Depth (mm)'); if (!r.hot || s.carb >= Z.surf) return p.g + T(p.X(1.5), p.Y(.8), r.hot ? 'It already holds more than 1.1%' : 'Heat it until it’s all austenite first', 'text-anchor="middle"');
      return p.g + P(`M${p.X(0)} ${p.Y(s.carb)}H${p.X(3)}`, 'stroke="var(--soft)" stroke-dasharray="5 4"') + P(line(Array.from({ length: 61 }, (_, i) => [p.X(i / 20), p.Y(r.conc(i / 20))])), `fill="none" stroke="${GR}" stroke-width="3.5"`) + `<circle cx="${p.X(1)}" cy="${p.Y(r.conc(1))}" r="6" fill="${RED}"/>` + T(p.X(1) + 10, p.Y(r.conc(1)) - 8, sig(r.conc(1), 3) + '% at 1 mm'); }]);
    outs('micro', [['Inside right now', name.replace('Ferrite and iron carbide', 'Two phases').replace('Austenite and iron carbide', 'Two phases')], [r.phases === 'aust' ? 'Austenite' : r.phases === 'aust+cem' ? 'Austenite' : 'Ferrite', sig(r.w1 * 100, 3) + '%'], ['Pearlite once cooled', sig(r.pearl * 100, 3) + '%'], ['Iron’s yield strength', sig(r.yield, 3) + ' MPa'], ['How far carbon soaks', r.hot ? sig(r.reach, 2) + ' mm' : 'Too cool'], ['Carbon 1 mm down', r.hot && s.carb < Z.surf ? sig(r.conc(1), 3) + '%' : sig(s.carb, 3) + '%']]);
    task('micro', s.carb === .2 && s.mtemp <= 950 && s.soakH <= 10 && r.hot && r.conc(1) >= .4);
  },
  stability(svg, W) {
    const s = S.stability, r = stability(s), fl = flown(s, r), now = s.bump * .6, i = Math.min(fl.out.length - 1, Math.round(now / .02)), st = fl.out[i], deg = 180 / Math.PI, up = v => sig(v, 3).replace('-', '−');
    board(svg, W, 300, [w => { // the plane, balanced
      const k = Math.min(46, (w - 110) / 7.6), x0 = 52, cy = 150, c = 1.5 * k, X = h => x0 + h * c, tx = X(.25) + s.tailL * k, tl = Math.sqrt(s.tailA / 3.5) * k; let g = T(14, 24, r.stable ? 'Balanced ahead of its neutral point' : 'Balanced behind its neutral point', `class="b" ${r.stable ? '' : `style="fill:${RED}"`}`);
      g += P(`M${x0 - 34} ${cy + 6}Q${x0 - 30} ${cy - 16} ${x0 + 10} ${cy - 20}L${tx} ${cy - 6}V${cy + 4}L${x0 + 40} ${cy + 22}Q${x0 - 26} ${cy + 24} ${x0 - 34} ${cy + 6}Z`, `fill="var(--fill)" stroke="${INK}" stroke-width="1.5"`) + P(`M${x0} ${cy}Q${x0 + c * .2} ${cy - c * .17} ${x0 + c} ${cy + 3}Q${x0 + c * .4} ${cy + 5} ${x0} ${cy}Z`, `fill="${INK}"`) + P(`M${tx - tl * .25} ${cy - 5}Q${tx} ${cy - 9} ${tx + tl * .75} ${cy - 4}Q${tx} ${cy} ${tx - tl * .25} ${cy - 5}Z`, `fill="${INK}"`) + P(`M${tx - 4} ${cy - 6}L${tx + 16} ${cy - 40}H${tx + 30}L${tx + 22} ${cy - 5}Z`, `fill="var(--fill)" stroke="${INK}"`);
      const len = v => Math.sign(v) * Math.min(70, 8 + Math.abs(v) / 12000 * 80); g += arrow(X(.25), cy - 14, X(.25), cy - 14 - len(r.Lw), GR, 3.5) + arrow(X(r.h), cy + 8, X(r.h), cy + 8 + len(r.W), RED, 3.5); if (Math.abs(r.Lt) > 60) g += r.Lt > 0 ? arrow(tx, cy - 10, tx, cy - 10 - len(r.Lt), GR, 3) : arrow(tx, cy + 2, tx, cy + 2 - len(r.Lt), GR, 3);
      return g + `<circle cx="${X(r.hn)}" cy="${cy}" r="6" fill="var(--sheet)" stroke="${GR}" stroke-width="3"/><circle cx="${X(r.h)}" cy="${cy}" r="6" fill="${RED}"/>` + T(14, 268, 'Red: weight, at the balance point') + T(14, 288, 'Ring: neutral point. Blue arrows: lift'); },
    w => { // moment curve
      const m = .5, p = plot(w, 300, 'Nose-up push after tilting (coefficient)', -10, 10, [-10, -5, 0, 5, 10], -m, m, [-.4, -.2, 0, .2, .4], 'Extra tilt into the air (°)'), y = a => r.cma * a / deg; return p.g + P(`M${p.X(-10)} ${p.Y(0)}H${p.X(10)}M${p.X(0)} ${p.t}V${p.b}`, 'stroke="var(--soft)"') + `<clipPath id="sc"><rect x="${p.l}" y="${p.t}" width="${p.R - p.l}" height="${p.b - p.t}"/></clipPath>` + P(line([-10, 10].map(a => [p.X(a), p.Y(y(a))])), `clip-path="url(#sc)" fill="none" stroke="${r.stable ? GR : RED}" stroke-width="3.5"`) + T(p.l + 8, p.b - 10, r.stable ? 'Slopes down: it corrects itself' : 'Slopes up: it tips away'); },
    w => { // quick wobble
      const pts = fl.out.filter(q => q[0] <= 5), m = Math.max(2, ...pts.map(q => Math.abs(q[1] * deg))) * 1.15, p = plot(w, 300, 'First 5 seconds: extra tilt (°)', 0, 5, [0, 1, 2, 3, 4, 5], -m, m, nice(-m, m), 'Seconds after the gust'), q = pts[Math.min(pts.length - 1, i)]; return p.g + P(line(pts.map(q => [p.X(q[0]), p.Y(q[1] * deg)])), `fill="none" stroke="${GR}" stroke-width="3"`) + `<circle cx="${p.X(q[0])}" cy="${p.Y(q[1] * deg)}" r="6" fill="${RED}"/>`; },
    w => { // slow swoop
      const o = fl.out.filter((_, i) => i % 10 === 0), m = Math.max(4, ...o.map(q => Math.abs(q[2]))) * 1.15, p = plot(w, 300, 'Next minute: height gained (m)', 0, 60, [0, 20, 40, 60], -m, m, nice(-m, m), 'Seconds after the gust'); return p.g + P(line(o.map(q => [p.X(q[0]), p.Y(q[2])])), `fill="none" stroke="${GR}" stroke-width="3"`) + `<circle cx="${p.X(st[0])}" cy="${p.Y(st[2])}" r="6" fill="${RED}"/>` + (fl.end === 'lost' ? T(p.X(8), p.t + 18, 'Tipped past the stall: control lost', `style="fill:${RED}"`) : ''); }]);
    outs('stability', [['Neutral point, along the chord', sig(r.hn * 100, 3) + '%'], ['Static margin', up(r.SM * 100) + '%', !r.stable], ['After a gust', r.stable ? 'Settles' : 'Tips away', !r.stable], ['Tail force', up(r.Lt) + ' N'], ['Elevator needed', up(r.elev) + '°', Math.abs(r.elev) > 25], ['Quick wobble', r.wsp ? sig(2 * Math.PI / r.wsp, 2) + ' s' : '–'], ['Slow swoop, roughly', sig(r.Tph, 2) + ' s']]);
    task('stability', s.cgPos === 40 && s.tailA <= 2 && s.tailL <= 6.5 && r.SM >= .1);
  },
  shock(svg, W) {
    const s = S.shock, r = wedge(s), R = Math.PI / 180;
    board(svg, W, 300, [w => { // the wedge in the flow
      const x0 = w * .3, cy = 236, th = s.wedgeA * R, xs = x0 + Math.min(w * .3, 130 / Math.max(.2, Math.tan(th))), up = (xs - x0) * Math.tan(th), ys = cy - up, back = Math.max(0, s.turnO - 0) * R, out = th - back, b = r.beta * R, end = w - 6, top = 40, yEnd = Math.min(cy, ys - (end - xs) * Math.tan(out)); let g = T(14, 24, r.detached ? 'Too blunt: the shock stands off in front' : `Mach ${sig(s.shM, 3)} air hitting a wedge`, 'class="b"') + `<clipPath id="sk"><rect x="6" y="${top - 6}" width="${w - 12}" height="${cy - top + 6}"/></clipPath><g clip-path="url(#sk)">`;
      const X = []; for (let i = 0; i < 6; i++) { const y = cy - 14 - i * 32; if (r.detached) { const xb = x0 - 26 + (cy - y) ** 2 / 420; X.push([[6, y], [Math.max(8, xb), y], [Math.max(xb + 30, x0 + 10), y - 12 - (6 - i) * 7], [end, y - up * .9 - 12]]); continue; } const xh = x0 + (cy - y) / Math.tan(b), pts = [[6, y], [Math.min(end, xh), y]]; if (xh < end) { const mu2 = r.M3 ? Math.asin(1 / r.M2) : Math.PI / 2, dirF = r.M3 ? th + mu2 : Math.PI / 2, m = Math.tan(th), tF = Math.tan(dirF), xf = Math.abs(tF) > 1e3 ? xs : ((y + xh * m) - ys - xs * tF) / (m - tF), xe = xf > xh ? xf : end; if (s.turnO > 0 && xe < end) { pts.push([xe, y - (xe - xh) * m]); pts.push([end, y - (xe - xh) * m - (end - xe) * Math.tan(out)]); } else pts.push([end, y - (end - xh) * m]); } X.push(pts); }
      for (const p of X) g += P(line(p), 'fill="none" stroke="var(--main)" stroke-opacity=".6" stroke-width="1.6"'); if (r.detached) g += P(`M${x0 - 26} ${cy}Q${x0 - 20} ${cy - 70} ${x0 + 70} ${top - 6}`, `fill="none" stroke="${RED}" stroke-width="4"`); else g += P(`M${x0} ${cy}L${x0 + 400 * Math.cos(b)} ${cy - 400 * Math.sin(b)}`, `stroke="${RED}" stroke-width="${s.wedgeA > .2 ? 4 : 1.5}"`);
      if (!r.detached && r.M3 && s.turnO > 0) { const a1 = th + Math.asin(1 / r.M2), a2 = out + Math.asin(1 / r.M3); for (let i = 0; i <= 5; i++) { const a = a1 + (a2 - a1) * i / 5; g += P(`M${xs} ${ys}L${xs + 420 * Math.cos(a)} ${ys - 420 * Math.sin(a)}`, `stroke="${INK}" stroke-opacity=".45" stroke-width="1.2"`); } }
      g += P(`M${x0} ${cy}L${xs} ${ys}L${end} ${yEnd}V${cy}Z`, `fill="${INK}"`) + '</g>'; return g + P(`M6 ${cy}H${end}`, 'stroke="var(--soft)"') + T(14, 262, r.detached ? 'Red: bow shock (a sketch)' : 'Red: shock wave') + T(14, 282, s.turnO > 0 && r.M3 && !r.detached ? 'Gray fan: air spreading out and speeding up' : 'Blue: paths of the air'); },
    w => { // theta-beta-M
      const p = plot(w, 300, 'Shock angle (°) for each wedge', 0, 45, [0, 15, 30, 45], 0, 90, [0, 30, 60, 90], 'Wedge angle (°)'), c = M => { const mu = Math.asin(1 / M), o = []; for (let i = 0; i <= 80; i++) { const b = mu + (Math.PI / 2 - mu) * i / 80; o.push([p.X(Math.max(0, turnFor(M, b) / R)), p.Y(b / R)]); } return line(o); }; let g = p.g; for (const M of [1.5, 2, 3, 6]) g += P(c(M), 'fill="none" stroke="var(--soft)" stroke-opacity=".6"'); g += P(c(s.shM), `fill="none" stroke="${GR}" stroke-width="3.5"`); return g + (r.detached ? P(`M${p.X(s.wedgeA)} ${p.t}V${p.b}`, `stroke="${RED}" stroke-dasharray="5 4" stroke-width="2"`) + T(p.X(s.wedgeA) + (s.wedgeA > 30 ? -8 : 8), p.t + 16, 'No solution', `text-anchor="${s.wedgeA > 30 ? 'end' : 'start'}"`) : `<circle cx="${p.X(s.wedgeA)}" cy="${p.Y(r.beta)}" r="7" fill="${RED}"/>`); },
    w => { // pressure along the surface
      const v = [1, r.p, ...(r.M3 && !r.detached && s.turnO > 0 ? [r.p31] : [r.p])], hi = Math.max(2, ...v) * 1.15, p = plot(w, 300, 'Pressure along the surface (× outside)', 0, 3, [[.5, 'Ahead'], [1.5, 'On the wedge'], [2.5, 'Past the corner']], 0, hi, nice(0, hi)); return p.g + P(line([[0, 1], [1, 1], [1, v[1]], [2, v[1]], [2, v[2]], [3, v[2]]].map(q => [p.X(q[0]), p.Y(q[1])])), `fill="none" stroke="${GR}" stroke-width="3.5"`); },
    w => { // recovery
      const ms = Array.from({ length: 40 }, (_, i) => i * r.thMax / 39), p = plot(w, 300, 'Pressure kept after the shock (%)', 0, 45, [0, 15, 30, 45], 0, 100, [0, 25, 50, 75, 100], 'Wedge angle (°)'), n = 100 * wedge({ shM: s.shM, wedgeA: 89, turnO: 0 }).p0; return p.g + P(line(ms.map(a => [p.X(a), p.Y(100 * wedge({ shM: s.shM, wedgeA: a * .999, turnO: 0 }).p0)])), `fill="none" stroke="${GR}" stroke-width="3.5"`) + P(`M${p.l} ${p.Y(n)}H${p.R}`, `stroke="${INK}" stroke-dasharray="6 5"`) + T(p.R, p.Y(n) + (n > 15 ? 18 : -8), 'Head-on shock', 'text-anchor="end"') + `<circle cx="${p.X(s.wedgeA)}" cy="${p.Y(100 * r.p0)}" r="7" fill="${RED}"/>`; }]);
    outs('shock', [['Shock angle', r.detached ? 'Stands off' : sig(r.beta, 3) + '°', r.detached], ['Mach after the shock', sig(r.M2, 3)], ['Pressure rise', sig(r.p, 3) + '×'], ['Temperature rise', sig(r.T, 3) + '×'], ['Pressure kept', sig(r.p0 * 100, 3) + '%'], ['Mach past the corner', r.M3 && !r.detached ? sig(r.M3, 3) : '–'], ['Steepest wedge it can follow', sig(r.thMax, 3) + '°']]);
    task('shock', s.shM === 3 && !r.detached && r.M2 <= 2.15 && r.p0 >= .82);
  },
  vibration(svg, W) {
    const s = S.vibration, r = vibration(s), t = s.vibT / 10, mm = v => sig(v * 1e3, 3) + ' mm', xs = Array.from({ length: 601 }, (_, i) => i / 60), xv = xs.map(r.x), m = Math.max(1e-6, ...xv.map(Math.abs)), dB = v => 20 * Math.log10(v);
    board(svg, W, 300, [w => { // the machine
      const cx = w / 2, fl = 250, y = 92 - r.x(t) / m * 26, z = (x) => { let d = `M${x} ${fl}`; const n = 9, a = fl - (y + 70); for (let i = 1; i < n; i++) d += `L${x + (i % 2 ? 9 : -9)} ${fl - a * i / n}`; return P(d + `L${x} ${y + 70}`, `fill="none" stroke="${GR}" stroke-width="2.5"`); }, F = Math.sin(r.w * t); let g = T(14, 24, 'A machine on springs', 'class="b"') + z(cx - 46) + z(cx + 46) + P(`M${cx} ${fl}V${fl - 46}M${cx - 11} ${fl - 74}V${fl - 46}H${cx + 11}V${fl - 74}M${cx} ${y + 70}V${fl - 58}M${cx - 8} ${fl - 58}H${cx + 8}`, `fill="none" stroke="${INK}" stroke-width="2.5"`);
      g += `<rect x="${cx - 70}" y="${y}" width="140" height="70" rx="4" fill="var(--fill)" stroke="${INK}" stroke-width="2"/><circle cx="${cx}" cy="${y + 35}" r="22" fill="var(--sheet)" stroke="${INK}" stroke-width="2"/>` + P(`M${cx} ${y + 35}L${cx + 16 * Math.cos(r.w * t)} ${y + 35 - 16 * Math.sin(r.w * t)}`, `stroke="${RED}" stroke-width="5" stroke-linecap="round"`); if (Math.abs(F) > .15) g += arrow(cx + 92, y + 35, cx + 92, y + 35 - 44 * F, RED, 3); return g + P(`M20 ${fl}H${w - 20}`, `stroke="${INK}" stroke-width="5"`) + T(14, 286, 'Movement is exaggerated. Red: the shaking force'); },
    w => { const h = m * 1e3 * 1.15, p = plot(w, 300, 'Position (mm) over time', 0, 10, [0, 2, 4, 6, 8, 10], -h, h, nice(-h, h), 'Seconds'), n = Math.min(4000, Math.max(600, Math.ceil(s.drvF * 160))), ps = Array.from({ length: n + 1 }, (_, i) => i / n * 10); return p.g + P(line(ps.map(x => [p.X(x), p.Y(r.x(x) * 1e3)])), `fill="none" stroke="${GR}" stroke-width="${s.drvF > 5 ? 1 : 2.2}"`) + `<circle cx="${p.X(t)}" cy="${p.Y(r.x(t) * 1e3)}" r="6" fill="${RED}"/>`; },
    w => { // Bode size
      const p = plot(w, 300, 'How much it shakes (decibels)', -1, 1, [[-1, '0.1×'], [-.5, '0.32×'], [0, '1×'], [.5, '3.2×'], [1, '10×']], -50, 45, [-40, -20, 0, 20, 40], 'Shaking speed ÷ natural frequency'), f = Array.from({ length: 201 }, (_, i) => -1 + i / 100), cl = v => Math.max(-50, Math.min(45, v)), q = Math.max(-1, Math.min(1, Math.log10(r.r))), h = 'text-anchor="end" style="paint-order:stroke;stroke:var(--sheet);stroke-width:4px"'; return p.g + P(line(f.map(v => [p.X(v), p.Y(cl(dB(r.pass(10 ** v))))])), `fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="6 5"`) + P(line(f.map(v => [p.X(v), p.Y(cl(dB(r.mag(10 ** v))))])), `fill="none" stroke="${GR}" stroke-width="3.5"`) + `<circle cx="${p.X(q)}" cy="${p.Y(cl(dB(r.mag(r.r))))}" r="7" fill="${RED}"/>` + T(p.R, p.t + 14, 'Solid: movement', h) + T(p.R, p.t + 32, 'Dashed: force on the floor', h); },
    w => { const p = plot(w, 300, 'How far it lags behind the push (°)', -1, 1, [[-1, '0.1×'], [-.5, '0.32×'], [0, '1×'], [.5, '3.2×'], [1, '10×']], 0, 180, [0, 45, 90, 135, 180], 'Shaking speed ÷ natural frequency'), f = Array.from({ length: 201 }, (_, i) => -1 + i / 100), q = Math.max(-1, Math.min(1, Math.log10(r.r))); return p.g + P(line(f.map(v => [p.X(v), p.Y(r.lag(10 ** v) * 180 / Math.PI)])), `fill="none" stroke="${GR}" stroke-width="3.5"`) + `<circle cx="${p.X(q)}" cy="${p.Y(r.phase)}" r="7" fill="${RED}"/>`; }]);
    outs('vibration', [['Natural frequency', sig(r.fn, 3) + ' Hz'], ['Steady shake', mm(r.X)], ['Against a slow push', sig(r.mag(r.r), 3) + '×', r.mag(r.r) > 3], ['Force reaching the floor', sig(r.T * 100, 3) + '%', r.T > 1], ['Worst case, at resonance', sig(r.peak, 3) + '×'], ['Lag', sig(r.phase, 3) + '°'], ['Sag under its weight', mm(r.sag)]]);
    task('vibration', s.vibM === 50 && s.drvF === 10 && r.T <= .1 && r.peak <= 3 && r.sag <= .06);
  },
  heatpump(svg, W) {
    const s = S.heatpump, r = heatpump(s), warm = s.job === 'warm', C = v => sig(v, 3).replace('-', '−') + ' °C', off = r.need <= 0;
    board(svg, W, 300, [w => { // the house
      const hx = w * .52, hw = w * .4, m = Math.max(.1, r.QH), a = v => 4 + 14 * v / m; let g = T(14, 24, off ? 'Nothing to do at these temperatures' : warm ? 'Heating the house' : 'Cooling the house', 'class="b"') + P(`M${hx - 12} 118L${hx + hw / 2} 58L${hx + hw + 12} 118Z`, `fill="${INK}"`) + `<rect x="${hx}" y="118" width="${hw}" height="116" fill="var(--fill)" stroke="${INK}" stroke-width="2"/>` + T(hx + hw / 2, 146, C(s.inT), 'text-anchor="middle" class="b"') + T(w * .14, 146, C(s.outT), 'text-anchor="middle" class="b"') + T(w * .14, 128, 'Outside', 'text-anchor="middle"');
      const y = 186, bx = hx - 34; g += `<rect x="${bx - 26}" y="${y - 22}" width="52" height="44" rx="4" fill="var(--sheet)" stroke="${INK}" stroke-width="2"/>`; if (!off) { const L = warm ? r.QL : r.QH, Q = warm ? r.QH : r.QL; g += warm ? arrow(18, y, bx - 30, y, GR, a(L)) + arrow(bx + 30, y, hx + hw - 14, y, RED, a(Q)) : arrow(bx - 30, y, 18, y, RED, a(L)) + arrow(hx + hw - 14, y, bx + 30, y, GR, a(Q)); g += arrow(bx, 262, bx, y + 26, INK, a(r.W)) + T(w * .14, y + 40, sig(L, 3) + ' kW', 'text-anchor="middle"') + T(hx + hw / 2 + 12, y + 38, sig(Q, 3) + ' kW', 'text-anchor="middle"') + T(bx, 282, sig(r.W, 3) + ' kW of electricity', 'text-anchor="middle"'); } return g; },
    w => { // pressure-enthalpy
      const p = plot(w, 300, 'Around the loop: pressure (bar)', -60, 320, [0, 100, 200, 300], Math.log(.5), Math.log(45), [1, 3, 10, 30].map(v => [Math.log(v), v]), 'Energy in each kilogram (kJ/kg)'), L = t => p.Y(Math.log(pBoil(t) / 100)), ts = Array.from({ length: 31 }, (_, i) => -40 + i * 4), q = [[r.h1, r.te], [r.h2, r.tc], [r.h3, r.tc], [r.h3, r.te]].map(([h, t]) => [p.X(Math.min(320, h)), L(t)]);
      return p.g + P(line(ts.map(t => [p.X(hLiq(t)), L(t)])), 'fill="none" stroke="var(--soft)" stroke-width="2"') + P(line(ts.map(t => [p.X(hVap(t)), L(t)])), 'fill="none" stroke="var(--soft)" stroke-width="2"') + P(line(q) + 'Z', `fill="var(--fill)" fill-opacity=".6" stroke="${GR}" stroke-width="3.5"`) + q.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${INK}"/>` + T(x + (i === 0 || i === 1 ? 9 : -9), y + (i === 0 || i === 3 ? 16 : -8), i + 1, `class="b" text-anchor="${i < 2 ? 'start' : 'end'}"`)).join(''); },
    w => { // COP against outside temperature
      const xs = Array.from({ length: 71 }, (_, i) => -25 + i), p = plot(w, 300, 'Heat moved ÷ electricity used', -25, 45, [-20, 0, 20, 40], 0, 16, [0, 4, 8, 12, 16], 'Outside temperature (°C)'), ok = t => warm ? t < s.inT : t > s.inT, c = f => line(xs.filter(ok).map(t => [p.X(t), p.Y(Math.min(16, f(heatpump({ ...s, outT: t }))))])); return p.g + (xs.some(ok) ? P(c(q => q.carnot), `fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="6 5"`) + P(c(q => q.cop), `fill="none" stroke="${GR}" stroke-width="3.5"`) : '') + P(`M${p.l} ${p.Y(1)}H${p.R}`, `stroke="${RED}" stroke-width="1.5"`) + T(p.R, p.Y(1) - 6, 'Plain electric heater', 'text-anchor="end" style="paint-order:stroke;stroke:var(--sheet);stroke-width:4px"') + (off ? '' : `<circle cx="${p.X(s.outT)}" cy="${p.Y(Math.min(16, r.cop))}" r="7" fill="${RED}"/>`); },
    w => { // where the heat comes from
      const hi = Math.max(.5, r.need, r.QH), k = (w - 40) / hi, bar = (y, n, parts) => { let x = 16, g = T(16, y - 8, n); for (const [v, c] of parts) { g += `<rect x="${x}" y="${y}" width="${Math.max(0, v * k)}" height="34" fill="${c}"/>`; x += v * k; } return g; }; return T(14, 24, warm ? 'Same warmth, two ways' : 'What goes out must include the electricity', 'class="b"') + (warm ? bar(70, `Plain heater: ${sig(r.need, 3)} kW of electricity`, [[r.need, RED]]) + bar(142, `Heat pump: ${sig(r.W, 3)} kW of electricity`, [[r.W, RED], [r.QL, GR]]) : bar(70, `Taken from the house: ${sig(r.QL, 3)} kW`, [[r.QL, GR]]) + bar(142, `Dumped outside: ${sig(r.QH, 3)} kW`, [[r.QL, GR], [r.W, RED]])) + T(16, 214, 'Red: electricity you pay for') + T(16, 234, warm ? 'Blue: heat taken from the cold air' : 'Blue: heat taken from the rooms'); }]);
    outs('heatpump', [['COP', off ? '–' : sig(r.cop, 3)], ['Best physics allows', off ? '–' : sig(r.carnot, 3)], [warm ? 'Heat needed' : 'Cooling needed', sig(r.need, 3) + ' kW'], ['Electricity', off ? '0 kW' : sig(r.W, 3) + ' kW'], ['Boils at', C(r.te)], ['Condenses at', C(r.tc)], ['Leaves compressor at', C(r.t2), r.t2 > 110]]);
    task('heatpump', warm && s.outT === -10 && s.inT === 21 && s.leakUA === 200 && s.compE <= 70 && s.gapT >= 5 && !off && r.W <= 1.4);
  },
  ode(svg, W) {
    const s = S.ode, r = heatbar(s), n = 120, fs = Array.from({ length: n + 1 }, (_, i) => i / n), Ts = fs.map(f => r.T(f)), hot = v => { const k = Math.max(0, Math.min(1, v / 100)), a = k < .5 ? [[63, 111, 224], [244, 214, 150], k * 2] : [[244, 214, 150], [210, 48, 26], k * 2 - 1]; return `rgb(${a[0].map((c, i) => Math.round(c + (a[1][i] - c) * a[2]))})`; };
    board(svg, W, 300, [w => { let g = T(14, 24, 'The bar, with icy ends', 'class="b"'); const x = 40, ww = w - 80; for (let i = 0; i < n; i++) g += `<rect x="${x + ww * i / n}" y="104" width="${ww / n + .8}" height="54" fill="${hot(Ts[i])}"/>`; return g + `<rect x="${x - 24}" y="90" width="24" height="82" fill="var(--fill)" stroke="${GR}" stroke-width="2"/><rect x="${x + ww}" y="90" width="24" height="82" fill="var(--fill)" stroke="${GR}" stroke-width="2"/>` + P(`M${x} 104H${x + ww}V158H${x}Z`, `fill="none" stroke="${INK}" stroke-width="2"`) + T(x - 24, 196, '0 °C') + T(x + ww + 24, 196, '0 °C', 'text-anchor="end"') + T(w / 2, 196, `${sig(s.barL * 100, 3)} cm long`, 'text-anchor="middle"') + T(w / 2, 72, r.t < 60 ? `${sig(r.t, 3)} seconds` : `${sig(r.t / 60, 3)} minutes`, 'text-anchor="middle" class="b"') + T(14, 286, `Drawn by adding ${r.N} sine wave${r.N > 1 ? 's' : ''}`); },
    w => { const p = plot(w, 300, 'Temperature along the bar (°C)', 0, 1, [[0, 'Left'], [.5, 'Middle'], [1, 'Right']], -20, 125, [0, 50, 100]); return p.g + P(line(fs.map(f => [p.X(f), p.Y(r.start(f))])), 'fill="none" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="5 4"') + P(line(fs.map((f, i) => [p.X(f), p.Y(Math.max(-20, Math.min(125, Ts[i])))])), `fill="none" stroke="${GR}" stroke-width="3.5"`) + `<circle cx="${p.X(.5)}" cy="${p.Y(Math.max(-20, Math.min(125, r.mid)))}" r="6" fill="${RED}"/>` + T(p.R, p.b - 8, 'Dashed: how it started', 'text-anchor="end"'); },
    w => { const p = plot(w, 300, 'Height of each sine wave (°C)', 0, 21, [1, 5, 10, 15, 20], -70, 130, [-50, 0, 50, 100], 'Wave number: higher is more wiggly'), bw = (p.R - p.l) / 21 * .3; let g = p.g + P(`M${p.l} ${p.Y(0)}H${p.R}`, `stroke="${INK}"`); for (let i = 1; i <= Math.min(20, r.N); i++) { const a = p.Y(r.b(i)), b = p.Y(r.amp(i)), z = p.Y(0); g += `<rect x="${p.X(i) - bw}" y="${Math.min(a, z)}" width="${2 * bw}" height="${Math.abs(a - z)}" fill="none" stroke="var(--soft)"/><rect x="${p.X(i) - bw}" y="${Math.min(b, z)}" width="${2 * bw}" height="${Math.abs(b - z)}" fill="${GR}"/>`; } return g + T(p.R, p.t + 14, 'Outline: at the start. Solid: now', 'text-anchor="end"'); },
    w => { const p = plot(w, 300, 'Middle of the bar over time (°C)', 0, 10, [0, 2, 4, 6, 8, 10], 0, 125, [0, 25, 50, 75, 100], 'Minutes'); return p.g + P(line(Array.from({ length: 121 }, (_, i) => [p.X(i / 12), p.Y(Math.max(0, Math.min(125, r.T(.5, i * 5))))])), `fill="none" stroke="${GR}" stroke-width="3.5"`) + `<circle cx="${p.X(r.t / 60)}" cy="${p.Y(Math.max(0, Math.min(125, r.mid)))}" r="7" fill="${RED}"/>`; }]);
    const tm = v => v < 100 ? sig(v, 3) + ' s' : v < 6000 ? sig(v / 60, 3) + ' min' : sig(v / 3600, 3) + ' h';
    outs('ode', [['Middle of the bar', sig(Math.abs(r.mid) < .05 ? 0 : r.mid, 3).replace('-', '−') + ' °C'], ['Biggest wave shrinks to 37% in', tm(r.tau)], ['Third wave does it in', tm(r.tau / 9)], ['Waves still above 1 °C', Array.from({ length: r.N }, (_, i) => Math.abs(r.amp(i + 1))).filter(v => v > 1).length]]);
    task('ode', s.shape === 'full' && s.diffA === 12 && s.warmT === 100 && s.barL >= .16 && r.N >= 1 && r.mid < 10);
  },
  beams(svg, W) {
    const s = S.beams, r = beamSI(), H = 470, l = 46, R = W - 46, X = x => l + (R - l) * x / s.L, y0 = 104, xs = Array.from({ length: 161 }, (_, i) => s.L * i / 160);
    const ex = r.ymax ? 26 / r.ymax : 0, t = 8 + s.h / 25, Y = x => y0 + r.y(x) * ex; let o = '';
    const mid = xs.map(x => [X(x), Y(x)]);
    o += P(line(mid.map(p => [p[0], p[1] - t / 2])) + 'L' + mid.reverse().map(p => p[0].toFixed(1) + ' ' + (p[1] + t / 2).toFixed(1)).join('L') + 'Z', `fill="var(--fill)" stroke="${INK}" stroke-width="1.5"`);
    if (s.type === 'cant') { o += `<rect x="${l - 16}" y="${y0 - 40}" width="16" height="80" fill="${INK}"/>`; }
    else for (const x of [l, R]) o += P(`M${x} ${y0 + t / 2}l-11 19h22z`, `fill="${INK}"`);
    if (s.w > 0) { const n = Math.max(4, Math.round((R - l) / 44)); o += P(`M${l} 62H${R}`, `stroke="${GR}" stroke-width="2"`); for (let i = 0; i <= n; i++) { const x = s.L * i / n; o += arrow(X(x), 62, X(x), Y(x) - t / 2 - 1, GR, 1.4); } o += T(R, 54, s.w + ' kN/m', 'text-anchor="end"'); }
    if (s.P > 0) { const x = X(r.a); o += arrow(x, 28, x, Y(r.a) - t / 2 - 1, RED, 4) + T(x + (x > W / 2 ? -10 : 10), 36, s.P + ' kN', `class="b" text-anchor="${x > W / 2 ? 'end' : 'start'}"`); }
    o += T(l, 168, r.ymax ? `Deflection drawn ${ex * r.ymax && sig(ex / ((R - l) / s.L), 2)}× true scale` : 'No load applied', 'style="fill:var(--soft)"');
    const plot = (f, top, h, name, unit) => {
      const v = xs.map(f), hi = Math.max(0, ...v), lo = Math.min(0, ...v), k = h / (hi - lo || 1), z = top + hi * k, pts = [];
      xs.forEach((x, i) => { pts.push([X(x), z - v[i] * k]); if (name === 'Shear' && x <= r.a && xs[i + 1] > r.a) { pts.push([X(r.a), z - f(r.a) * k], [X(r.a), z - f(r.a + 1e-9) * k]); } if (name === 'Moment' && x < r.a && xs[i + 1] > r.a) pts.push([X(r.a), z - f(r.a) * k]); });
      const big = v.reduce((p, q) => Math.abs(q) > Math.abs(p) ? q : p, 0), m = name === 'Moment' ? r.Mmax : big;
      return P(`M${X(0)} ${z}L` + line(pts).slice(1) + `L${X(s.L)} ${z}Z`, 'fill="var(--fill)"') + P(line(pts), `fill="none" stroke="${GR}" stroke-width="2.5"`) + P(`M${l} ${z}H${R}`, `stroke="${INK}"`) + T(l, top - 10, name, 'class="b"') + T(R, top - 10, `peak ${sig(m / 1e3, 3)} ${unit}`, 'text-anchor="end"');
    };
    o += plot(r.V, 212, 90, 'Shear', 'kN') + plot(r.M, 350, 100, 'Moment', 'kN·m');
    const lo = Math.min(0, r.Mmax), hi = Math.max(0, r.Mmax);
    if (r.Mmax) o += `<circle cx="${X(r.xM)}" cy="${r.Mmax > 0 ? 350 : 450}" r="5" fill="${RED}"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o;
    const lim = s.L * 1e3 / 360;
    outs('beams', [['Peak stress', sig(r.stress / 1e6, 3) + ' MPa', r.sf < 1], ['Safety factor on yield', r.sf > 999 ? '–' : sig(r.sf, 3), r.sf < 1], ['Deflection', sig(r.ymax * 1e3, 3) + ' mm', r.ymax * 1e3 > lim], ['L/360 limit', sig(lim, 3) + ' mm'], ['Beam mass', sig(r.mass, 3) + ' kg']]);
    task('beams', s.type === 'simple' && s.L === 4 && s.P === 10 && s.a === 2 && s.w === 2 && r.sf >= 2 && r.ymax * 1e3 <= lim && r.mass <= 60);
  },
  wings(svg, W) {
    const s = S.wings, r = wing(s), H = 520, al = s.alpha * Math.PI / 180, fh = 290;
    // Joukowski map z = ζ + 1/ζ of a circle through ζ = 1; 12% thickness.
    const mx = -.12 / 1.3, my = 2 * s.camber / 100, Rc = Math.hypot(1 - mx, my), be = Math.asin(my / Rc), k = Math.min(W / 7.6, 100), cx = W * .47, cy = 150;
    const G = 2 * Rc * Math.sin(al + be), ca = Math.cos(al), sa = Math.sin(al);
    const map = (x, y) => { const d = x * x + y * y, zx = x + x / d, zy = y - y / d; return [cx + k * (zx * ca + zy * sa), cy - k * (-zx * sa + zy * ca)]; };
    const vel = (x, y) => { // conj(dw/dζ), w = e^{-iα}ζ' + R²e^{iα}/ζ' + iΓ' ln ζ'
      const X = x - mx, Y = y - my, d = X * X + Y * Y, ix = X / d, iy = -Y / d, i2x = ix * ix - iy * iy, i2y = 2 * ix * iy, q = Rc * Rc;
      const u = ca - q * (ca * i2x - sa * i2y) - G * iy, v = -sa - q * (ca * i2y + sa * i2x) + G * ix; return [u, -v]; };
    let o = `<clipPath id="cp"><rect width="${W}" height="${fh}"/></clipPath><g clip-path="url(#cp)">`;
    const span = W / k / 2 + 1;
    for (let n = -9; n <= 9; n++) {
      const off = n * .3 + .02; let x = -span * ca - off * sa, y = -span * sa + off * ca; const pts = [];
      for (let i = 0; i < 520; i++) {
        pts.push(map(x, y)); let [u, v] = vel(x, y), m = Math.hypot(u, v) || 1; const h = .03;
        const [u2, v2] = vel(x + h / 2 * u / m, y + h / 2 * v / m), m2 = Math.hypot(u2, v2) || 1; x += h * u2 / m2; y += h * v2 / m2;
        const dx = x - mx, dy = y - my, d = Math.hypot(dx, dy); if (d < Rc * 1.002) { x = mx + dx * Rc * 1.002 / d; y = my + dy * Rc * 1.002 / d; }
        if (pts.at(-1)[0] > W + 20) break;
      }
      o += P(line(pts), `fill="none" stroke="${GR}" stroke-width="1.4" opacity=".75"`);
    }
    const foil = Array.from({ length: 161 }, (_, i) => { const t = i / 160 * 2 * Math.PI - be; return map(mx + Rc * Math.cos(t), my + Rc * Math.sin(t)); });
    o += P(line(foil) + 'Z', `fill="${INK}"`);
    const zq = [cx - k * ca, cy - k * sa], ls = Math.max(-100, Math.min(118, r.L / WING.W * 78)), ds = Math.max(8, Math.min(150, r.D / WING.W * 78 * 5));
    o += '</g>' + arrow(zq[0], zq[1], zq[0], zq[1] - ls, RED, 4) + arrow(zq[0], zq[1], zq[0] + ds, zq[1], RED, 4);
    const tag = (x, y, t) => T(x, y, t, `class="b" style="paint-order:stroke;stroke:var(--sheet);stroke-width:5px"`);
    o += tag(zq[0] + 10, zq[1] - ls + (ls > 0 ? 12 : -4), 'Lift ' + sig(r.L / 1e3, 3) + ' kN') + tag(zq[0] + ds + 8, zq[1] + 20, `Drag ${sig(r.D / 1e3, 3)} kN`);
    o += tag(12, fh - 10, r.stalled ? 'Stalled: real flow would separate from the top surface' : 'Drag arrow drawn 5× larger than lift');
    const l = 46, Rr = W - 20, top = 330, bot = 480, X = a => l + (Rr - l) * (a + 4) / 28, Y = c => bot - (bot - top) * (c + .4) / 2.2, c = [];
    for (let a = -4; a <= 24; a += .25) c.push([X(a), Y(r.CLof(a))]);
    for (const v of [0, .5, 1, 1.5]) o += P(`M${l} ${Y(v)}H${Rr}`, `stroke="var(--line)"`) + T(l - 8, Y(v) + 4, v, 'text-anchor="end"');
    for (const a of [0, 5, 10, 15, 20]) o += T(X(a), bot + 20, a + '°', 'text-anchor="middle"');
    o += T(l, top - 12, 'Lift coefficient against angle of attack', 'class="b"') + P(line(c), `fill="none" stroke="${GR}" stroke-width="3"`);
    if (r.aStall < 24) o += P(`M${X(r.aStall)} ${Y(r.CLmax)}V${bot}`, `stroke="${INK}" stroke-dasharray="4 4"`) + T(X(r.aStall) - 6, bot - 8, 'Stall ' + r.aStall.toFixed(1) + '°', 'text-anchor="end"');
    o += `<circle cx="${X(s.alpha)}" cy="${Y(r.CL)}" r="7" fill="${RED}"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o;
    outs('wings', [['Lift coefficient', sig(r.CL, 3)], ['Drag coefficient', sig(r.CD, 3)], ['Lift-to-drag ratio', sig(r.LD, 3)], ['Stall speed at 10 kN', sig(r.Vs, 3) + ' m/s', s.V < r.Vs], ['Mach number', r.mach.toFixed(2), r.mach > .3]]);
    task('wings', !r.stalled && Math.abs(r.L / WING.W - 1) <= .02 && r.LD >= 15);
  },
  orbits(svg, W) {
    const s = S.orbits, r = hohmann(s), H = Math.min(520, Math.max(340, W * .72)), up = r.r2 >= r.r1, big = Math.max(r.r1, r.r2), k = (H / 2 - 34) / big, cx = W / 2, cy = H / 2;
    // Burn 1 at the right; the transfer runs counter-clockwise to burn 2 at the left.
    const M = Math.PI * s.pos / 100, sg = up ? 1 : -1, E = up ? kepler(M, r.e) : kepler(Math.PI + M, r.e) - Math.PI, b = r.at * Math.sqrt(1 - r.e ** 2), c = r.at - r.r1;
    const at = e => [cx + k * (r.at * Math.cos(e) - c), cy - k * b * Math.sin(e)], p = at(E), rad = Math.hypot(p[0] - cx, p[1] - cy) / k, v = Math.sqrt(MU * (2 / rad - 1 / r.at));
    const arc = (n, m) => line(Array.from({ length: 121 }, (_, i) => at(n + (m - n) * i / 120)));
    let o = `<circle cx="${cx}" cy="${cy}" r="${Math.max(2, RE * k)}" fill="var(--fill)" stroke="${GR}" stroke-width="1.5"/>`;
    if (RE * k > 24) o += T(cx, cy + 5, 'Earth', 'text-anchor="middle"');
    for (const q of [r.r1, r.r2]) o += `<circle cx="${cx}" cy="${cy}" r="${q * k}" fill="none" stroke="${GR}" stroke-width="2"/>`;
    o += P(arc(0, Math.PI), `fill="none" stroke="${RED}" stroke-width="2" stroke-dasharray="6 5"`) + P(arc(0, E), `fill="none" stroke="${RED}" stroke-width="4"`);
    const x1 = cx + r.r1 * k, x2 = cx - r.r2 * k, tg = (x, y, t, a = 'start') => T(x, y, t, `class="b" text-anchor="${a}" style="paint-order:stroke;stroke:var(--sheet);stroke-width:5px"`);
    o += `<circle cx="${x1}" cy="${cy}" r="5" fill="${INK}"/><circle cx="${x2}" cy="${cy}" r="5" fill="${INK}"/>` + tg(Math.min(x1 + 10, W - 62), cy + 24, 'Burn 1') + tg(Math.max(x2 - 10, 62), cy + 24, 'Burn 2', 'end');
    o += `<circle cx="${p[0]}" cy="${p[1]}" r="8" fill="${RED}" stroke="var(--sheet)" stroke-width="2"/>` + tg(12, 24, `Coasting at ${sig(v, 3)} km/s`) + tg(12, 44, `Altitude ${sig(Math.max(0, rad - RE), 4)} km`) + tg(W - 12, H - 12, 'Drawn to scale', 'end');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o;
    const h = r.tof / 3600;
    outs('orbits', [['Start orbit speed', sig(r.v1, 3) + ' km/s'], ['Target orbit speed', sig(r.v2, 3) + ' km/s'], ['Burn 1', sig(r.dv1, 3) + ' km/s'], ['Burn 2', sig(r.dv2, 3) + ' km/s'], ['Total Δv', r.dv.toFixed(3) + ' km/s'], ['Coast time', h > 48 ? sig(h / 24, 3) + ' days' : sig(h, 3) + ' h'], ['Propellant share of start mass', sig(r.prop * 100, 3) + '%']]);
    task('orbits', s.h1 === 300 && s.inc === 0 && r.r2 / r.r1 > 14 && r.r2 / r.r1 < 17.5);
  },
  cycles(svg, W) {
    const s = S.cycles, r = cycle(s), wide = W > 560, H = wide ? 370 : 620; let o = '';
    if (!r.ok) o = T(W / 2, H / 2 - 10, 'Compression alone passes the peak temperature,', 'class="b" text-anchor="middle"') + T(W / 2, H / 2 + 12, 'so no heat can be added. Lower the pressure ratio.', 'text-anchor="middle"');
    else {
      const chart = (x0, y0, w, h, fx, fy, tx, ty, zero) => {
        const seg = [0, 1, 2, 3].map(i => Array.from({ length: 41 }, (_, j) => r.path(i, j / 40))), all = seg.flat(), X1 = Math.max(...all.map(fx)), Y1 = Math.max(...all.map(fy)), X0 = Math.min(...all.map(fx)), Y0 = zero ? 0 : Math.min(...all.map(fy)) * .6;
        const l = x0 + 14, R = x0 + w - 24, t = y0 + 40, b = y0 + h - 30, pd = (X1 - X0) * .07, X = q => l + (R - l) * (fx(q) - X0 + pd) / (X1 - X0 + 2 * pd), Y = q => b - (b - t) * (fy(q) - Y0) / (Y1 - Y0), L = g => line(g.map(q => [X(q), Y(q)]));
        let g = T(l, y0 + 18, ty, 'class="b"') + T(R, b + 20, tx, 'text-anchor="end"') + P(`M${l} ${t - 8}V${b}H${R}`, `fill="none" stroke="${INK}"`) + P(L(all) + 'Z', 'fill="var(--fill)"');
        seg.forEach((q, i) => g += P(L(q), `fill="none" stroke="${i === 1 ? RED : GR}" stroke-width="${i === 1 ? 4 : 2.5}" ${i === 3 ? 'stroke-dasharray="6 5"' : ''}`));
        const cx = r.st.reduce((a, q) => a + X(q), 0) / 4, cy = r.st.reduce((a, q) => a + Y(q), 0) / 4;
        r.st.forEach((q, i) => { const dx = X(q) - cx, dy = Y(q) - cy, n = Math.hypot(dx, dy) || 1, near = i % 3 === 0 && Math.hypot(X(r.st[0]) - X(r.st[3]), Y(r.st[0]) - Y(r.st[3])) < 18; g += `<circle cx="${X(q)}" cy="${Y(q)}" r="4.5" fill="${INK}"/>` + T(X(q) + (near ? (i ? 0 : 15) : 15 * dx / n), Y(q) + (near ? (i ? -10 : 5) : 15 * dy / n + 5), i + 1, 'class="b" text-anchor="middle"'); });
        return g;
      };
      const w = wide ? W / 2 : W, h = wide ? H : H / 2;
      o = chart(0, 0, w, h, q => q.v, q => q.p, 'Volume', `Pressure, peak ${sig(r.st[2].p / 1e3, 3)} MPa`, true) + chart(wide ? w : 0, wide ? 0 : h, w, h, q => q.s, q => q.T, 'Entropy', `Temperature, ${sig(r.st[1].T, 3)} K after compression`);
    }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o;
    const v = (x, u) => r.ok ? sig(x, 3) + u : '–';
    outs('cycles', [['Thermal efficiency', v(r.eff * 100, '%'), r.w < 0], ['Carnot limit', sig(r.carnot * 100, 3) + '%'], ['Net work', v(r.w, ' kJ/kg'), r.w < 0], ['Heat in', v(r.qin, ' kJ/kg')], ['Work spent on compression', v(r.bwr * 100, '%')], ['Exhaust temperature', v(r.st[3].T, ' K')]]);
    task('cycles', s.cyc === 'brayton' && s.eta === 100 && s.T1 === 300 && s.T3 === 1400 && s.ratio >= 13.5 && s.ratio <= 16.2);
  },
  nozzle(svg, W) {
    const s = S.nozzle, r = nozzle(s), wide = W > 560, w = wide ? W / 2 : W, h1 = 300, h2 = 270, H = wide ? h1 + h2 : 2 * (h1 + h2), at = (x, y, g) => `<g transform="translate(${x} ${y})">${g}</g>`, halo = 'style="paint-order:stroke;stroke:var(--sheet);stroke-width:4px"', kPa = v => v >= 1e6 ? sig(v / 1e6, 3) + ' MPa' : v >= 100 ? sig(v / 1e3, 3) + ' kPa' : v >= 1 ? sig(v, 2) + ' Pa' : 'almost 0'; let o = '';
    const rt = Math.sqrt(s.areaR), area = x => x < 0 ? 1 + 3 * x * x : (1 + (rt - 1) * Math.sin(x * Math.PI / 2) ** .9) ** 2; // x: -1 chamber, 0 throat, 1 exit
    const col = f => { const c = [[63, 111, 224], [244, 214, 150], [210, 48, 26]], u = Math.max(0, Math.min(.9999, f)) * 2, i = Math.floor(u), k = u - i; return `rgb(${c[i].map((v, j) => Math.round(v + (c[i + 1][j] - v) * k))})`; }, warm = M => 1 / (1 + (r.g - 1) / 2 * M * M), tint = M => col((warm(M) - .3) / .7);
    { // the nozzle and its exhaust
      const cy = 136, k = Math.min(17, 58 / rt), xt = w * .2, Lc = w * .14, Lb = w * (.12 + .2 * Math.min(1, rt / 8)), X = x => x < 0 ? xt + x * Lc : xt + x * Lb, Y = x => k * Math.sqrt(area(x)), n = 60; let g = T(16, 22, r.state === 'none' ? 'No flow: the pressures are equal' : 'Gas speeds up from left to right', 'class="b"');
      for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n, M = r.mach(area((a + b) / 2), (a + b) / 2 > 0); g += P(`M${X(a)} ${cy - Y(a)}L${X(b) + .6} ${cy - Y(b)}V${cy + Y(b)}L${X(a)} ${cy + Y(a)}Z`, `fill="${tint(M)}"`); }
      const xe = X(1), Re = Y(1), end = w - 8, span = end - xe;
      if (r.state !== 'none') { // jet: straight, pinched or flaring
        const edge = u => { const d = u * span; if (r.state === 'under') { const room = 112 - Re; return Re + room * (1 - Math.exp(-Math.tan(Math.min(62, r.turn) * Math.PI / 180) * d / room)); } if (r.state === 'over') { const q = Math.min(.45, .5 * (1 - r.pe / r.pb)); return Re * (1 - q * Math.sin(Math.min(1, d / (Re * 2.6 + 12)) * Math.PI / 2)); } return Re * (1 + (r.Me < 1 ? .5 * u : .06 * u)); }, up = [], dn = []; for (let i = 0; i <= 24; i++) { up.push([xe + span * i / 24, cy - edge(i / 24)]); dn.unshift([xe + span * i / 24, cy + edge(i / 24)]); }
        g += `<defs><linearGradient id="nj" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${tint(r.Me)}" stop-opacity=".85"/><stop offset="1" stop-color="${tint(r.Me)}" stop-opacity="0"/></linearGradient></defs>` + P(line(up.concat(dn)) + 'Z', 'fill="url(#nj)"');
        if (r.state === 'over') { const D = Re * 2.6 + 12, q = edge(D / span) * .9; for (let i = 0; i < 3 && xe + D * (i + .5) < end - 10; i++) g += P(`M${xe + D * i} ${cy - (i ? q : Re)}L${Math.min(end, xe + D * (i + 1))} ${cy + q}M${xe + D * i} ${cy + (i ? q : Re)}L${Math.min(end, xe + D * (i + 1))} ${cy - q}`, `stroke="${RED}" stroke-width="1.6" stroke-opacity="${.9 - i * .28}"`); }
      }
      const wl = sgn => line(Array.from({ length: 61 }, (_, i) => { const x = -1 + i / 30; return [X(x), cy + sgn * (Y(x) + 3)]; })); g += P(wl(-1), `fill="none" stroke="${INK}" stroke-width="6"`) + P(wl(1), `fill="none" stroke="${INK}" stroke-width="6"`);
      if (r.state === 'shock') { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; area(c) < r.as ? a = c : b = c; } g += P(`M${X(a)} ${cy - Y(a)}V${cy + Y(a)}`, `stroke="${RED}" stroke-width="4"`) + T(X(a), cy - Y(a) - 12, 'Shock wave', `text-anchor="middle" class="b" style="fill:${RED}"`); }
      g += P(`M${xt} ${cy + k + 8}V${cy + 92}`, `stroke="var(--soft)" stroke-dasharray="3 3"`) + T(xt, cy + 108, 'Throat', 'text-anchor="middle"') + T(xe, cy + 108, 'Exit', 'text-anchor="middle"');
      const say = { none: 'Raise the chamber pressure to start the flow', sub: 'Slower than sound all the way through', shock: 'Goes supersonic, then slams back below the speed of sound', over: r.tears ? 'Outside air wins: real flow would tear off the walls' : 'Outside air squeezes the exhaust inward', match: 'Exit pressure matches the outside air: ideal', under: 'Pressure left over: the exhaust bursts outward' }[r.state];
      g += T(16, 272, say, r.tears ? `style="fill:${RED}"` : ''); o += at(0, 0, g); }
    { // speed and pressure along the nozzle
      const l = 40, R = w - 42, t = 40, b = 236, top = Math.max(2, Math.ceil(Math.max(r.Me, r.M1 || 0, 1) + .2)), X = x => l + (R - l) * (x + 1) / 2, Y = v => b - (b - t) * v / top, N = 160, xs = Array.from({ length: N + 1 }, (_, i) => -1 + 2 * i / N); let g = T(l, 20, 'Along the nozzle', 'class="b"') + P(`M${X(0)} ${t}V${b}`, 'stroke="var(--soft)" stroke-dasharray="3 3"') + P(`M${l} ${Y(1)}H${R}`, 'stroke="var(--line)" stroke-width="2"');
      for (let v = 0; v <= top; v++) g += T(l - 7, Y(v) + 4, v, 'text-anchor="end"'); g += P(`M${l} ${t}V${b}H${R}V${t}`, `fill="none" stroke="${INK}"`) + T(R + 5, t + 10, '100%') + T(R + 5, b + 2, '0%');
      if (r.state !== 'none') g += P(line(xs.map(x => [X(x), b - (b - t) * Math.min(1, r.pres(area(x), x > 0))])), `fill="none" stroke="${INK}" stroke-width="2.5" stroke-dasharray="7 5"`) + P(line(xs.map(x => [X(x), Y(r.mach(area(x), x > 0))])), `fill="none" stroke="${GR}" stroke-width="3.5"`) + `<circle cx="${X(1)}" cy="${Y(r.Me)}" r="6" fill="${RED}"/>`;
      g += T(X(0), b + 18, 'Throat', 'text-anchor="middle"') + T(l, b + 38, 'Solid: speed in Mach. Dashed: pressure'); o += at(wide ? w : 0, wide ? 0 : h1, g); }
    const y3 = wide ? h1 : 2 * h1;
    { // Isp against altitude
      const l = 46, R = w - 20, t = 40, b = h2 - 44, hs = Array.from({ length: 61 }, (_, i) => i), me = hs.map(h => r.at(airPressure(h)).isp), id = hs.map(h => { const q = airPressure(h); return q < r.p0 * .52 ? r.best(q) : 0; }), hi = Math.max(50, r.vac.isp, id[60]) * 1.08, X = h => l + (R - l) * h / 60, Y = v => b - (b - t) * Math.max(0, v) / hi, st = hi > 260 ? 100 : hi > 110 ? 50 : 20; let g = T(l, 20, 'Isp (s) against altitude (km)', 'class="b"');
      for (let v = 0; v < hi; v += st) g += P(`M${l} ${Y(v)}H${R}`, 'stroke="var(--line)"') + T(l - 7, Y(v) + 4, v, 'text-anchor="end"'); for (const h of [0, 20, 40, 60]) g += T(X(h), b + 20, h, `text-anchor="${h === 60 ? 'end' : 'middle'}"`);
      g += P(line(id.map((v, i) => [X(i), Y(v)])), `fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="7 5"`) + P(line(me.map((v, i) => [X(i), Y(v)])), `fill="none" stroke="${GR}" stroke-width="3.5"`) + `<circle cx="${X(Math.min(60, s.climb))}" cy="${Y(r.isp)}" r="7" fill="${RED}"/>`; g += T(R, b - 28, 'Solid: this nozzle', `text-anchor="end" ${halo}`) + T(R, b - 9, 'Dashed: perfect at every height', `text-anchor="end" ${halo}`); o += at(0, y3, g); }
    { // area ratio against Mach number
      const l = 46, R = w - 20, t = 40, b = h2 - 44, X = M => l + (R - l) * M / 6, Y = a => b - (b - t) * Math.log(a) / Math.log(300), pts = Array.from({ length: 200 }, (_, i) => .02 + i * .03).map(M => [M, areaMach(M, r.g)]).filter(p => p[1] < 300); let g = T(l, 20, 'Area ÷ throat area, against Mach number', 'class="b"');
      for (const a of [1, 3, 10, 30, 100]) g += P(`M${l} ${Y(a)}H${R}`, 'stroke="var(--line)"') + T(l - 7, Y(a) + 4, a, 'text-anchor="end"'); for (let M = 0; M <= 6; M++) g += T(X(M), b + 20, M, `text-anchor="${M === 6 ? 'end' : 'middle'}"`);
      g += P(line(pts.map(([M, a]) => [X(M), Y(a)])), `fill="none" stroke="${GR}" stroke-width="3.5"`) + P(`M${l} ${Y(s.areaR)}H${R}`, `stroke="${RED}" stroke-width="1.5" stroke-dasharray="5 4"`); if (r.state !== 'none') g += `<circle cx="${X(Math.min(6, r.Me))}" cy="${Y(s.areaR)}" r="7" fill="${RED}"/>`; g += T(X(1.25), Y(150), 'Slower than sound: left side', halo) + T(R, Y(1.7), 'Faster: right side', `text-anchor="end" ${halo}`); o += at(wide ? w : 0, wide ? y3 : y3 + h2, g); }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o;
    outs('nozzle', [['Thrust', r.F >= 1e3 ? sig(r.F / 1e3, 3) + ' kN' : Math.round(r.F) + ' N'], ['Exhaust speed', Math.round(r.ve).toLocaleString('en-US') + ' m/s'], ['Exit Mach number', sig(r.Me, 3)], ['Exit pressure', kPa(r.pe)], ['Outside pressure', kPa(r.pb)], ['Isp here', sig(r.isp, 3) + ' s'], ['Isp in vacuum', sig(r.vac.isp, 3) + ' s'], ['Exit width', sig(THROAT * rt, 3) + ' m'], ['Tears off at sea level', r.torn ? 'Yes' : 'No', r.torn]]);
    task('nozzle', s.ngas === 'kero' && s.chamb === 100 && s.nT0 === 3500 && r.vac.isp >= 330 && !r.torn);
  },
  machine(svg, W) {
    const s = S.machine, r = machine(s), wide = W > 560, w = wide ? W / 2 : W, h1 = 300, h2 = 270, H = wide ? h1 + h2 : 2 * (h1 + h2), at = (x, y, g) => `<g transform="translate(${x} ${y})">${g}</g>`, halo = 'style="paint-order:stroke;stroke:var(--sheet);stroke-width:4px"', kN = v => sig(v, 3) + ' kN'; let o = '';
    { // the joint, cut in half
      const cx = w / 2, cy = 148, pw = Math.min(150, w / 2 - 50), ph = 40, d = 12 + r.d * 1.1, gap = r.gap ? Math.min(16, 5 + (r.now - r.sep) * .5) : 0, hd = d * 1.7, y1 = cy - gap / 2, y2 = cy + gap / 2, sq = Math.min(1, r.clamp / Math.max(1, r.proof)); let g = T(16, 22, r.gap ? 'The joint has opened' : 'A bolt clamping two plates', `class="b" ${r.gap ? `style="fill:${RED}"` : ''}`);
      for (const [y, k] of [[y1 - ph, 0], [y2, 1]]) { g += `<rect x="${cx - pw}" y="${y}" width="${2 * pw}" height="${ph}" fill="var(--fill)" stroke="${INK}" stroke-width="1.5"/>`; if (sq > .01) g += P(`M${cx - d / 2 - 2} ${k ? y : y + ph}h${-34}L${cx - hd / 2} ${k ? y + ph : y}H${cx + hd / 2}L${cx + d / 2 + 36} ${k ? y : y + ph}Z`, `fill="${GR}" fill-opacity="${(.1 + .5 * sq).toFixed(2)}"`); }
      g += `<rect x="${cx - d / 2}" y="${y1 - ph - 2}" width="${d}" height="${2 * ph + gap + 18}" fill="var(--sheet)" stroke="${INK}" stroke-width="1.5"/>`; for (let y = y1 - ph + 8; y < y2 + ph + 14; y += 6) g += P(`M${cx - d / 2} ${y}l${d} 3`, `stroke="${INK}" stroke-width="1"`); g += `<rect x="${cx - hd / 2}" y="${y1 - ph - 16}" width="${hd}" height="16" fill="${INK}"/><rect x="${cx - hd / 2}" y="${y2 + ph}" width="${hd}" height="13" fill="${INK}"/>`;
      const L = r.now / 100 * 90 + (r.now > 0 ? 10 : 0); if (r.now > .05) for (const q of [-1, 1]) { const x = cx + q * pw * .78; g += arrow(x, y1 - ph, x, Math.max(34, y1 - ph - L), RED, 3.5) + arrow(x, y2 + ph, x, Math.min(238, y2 + ph + L), RED, 3.5); }
      g += T(16, 258, `Pulling apart with ${kN(r.now)}`) + T(16, 280, `Bolt carries ${kN(r.Fb)}. Plates squeezed at ${kN(r.clamp)}`, 'class="b"'); o += at(0, 0, g); }
    { // bolt force against pull
      const l = 46, R = w - 20, t = 40, b = 236, hi = Math.max(r.proof * 1.15, s.mpull * 1.1, r.Fmax * 1.05), px = Math.max(10, s.mpull * 1.25, Math.min(r.sep * 1.15, r.proof * 1.1)), X = v => l + (R - l) * v / px, Y = v => b - (b - t) * v / hi, step = v => { const q = 10 ** Math.floor(Math.log10(v / 3)); return [1, 2, 5, 10].map(k => k * q).find(k => v / k <= 5); }, sy = step(hi), sx = step(px); let g = T(l, 20, 'Force in the bolt (kN) against pull (kN)', 'class="b"');
      for (let v = 0; v <= hi; v += sy) g += P(`M${l} ${Y(v)}H${R}`, 'stroke="var(--line)"') + T(l - 7, Y(v) + 4, sig(v, 3), 'text-anchor="end"'); for (let v = 0; v <= px * .97; v += sx) g += T(X(v), b + 20, sig(v, 3), 'text-anchor="middle"');
      g += `<clipPath id="mc"><rect x="${l}" y="${t - 6}" width="${R - l}" height="${b - t + 6}"/></clipPath><g clip-path="url(#mc)">` + P(`M${X(0)} ${Y(0)}L${X(hi)} ${Y(hi)}`, `stroke="${INK}" stroke-width="2" stroke-dasharray="7 5"`) + P(line([0, Math.min(px, r.sep), px].map(v => [X(v), Y(r.feel(v))])), `fill="none" stroke="${GR}" stroke-width="3.5"`) + P(`M${l} ${Y(r.proof)}H${R}`, `stroke="${RED}" stroke-width="2"`) + '</g>';
      if (r.Fmax > r.Fi) g += P(`M${X(0) + 5} ${Y(r.Fi)}V${Y(r.Fmax)}`, `stroke="${RED}" stroke-width="7" stroke-opacity=".45"`); g += `<circle cx="${X(r.now)}" cy="${Y(r.Fb)}" r="7" fill="${RED}"/>` + T(R, Y(r.proof) - 7, 'Bolt’s limit', `text-anchor="end" ${halo}`) + T(l, b + 42, 'Dashed: a bolt with no tightening at all'); o += at(wide ? w : 0, wide ? 0 : h1, g); }
    const y3 = wide ? h1 : 2 * h1;
    { // gears
      const k = Math.min((w - 40) / (r.d1 + r.d2 + 2 * s.mmod), 176 / (Math.max(r.d1, r.d2) + 2 * s.mmod)), m = s.mmod * k, R1 = r.d1 * k / 2, R2 = r.d2 * k / 2, x1 = (w - 2 * (R1 + R2)) / 2 + R1, x2 = x1 + R1 + R2, cy = 126, a = s.mturn / 100 * 4 * Math.PI, gear = (cx, R, z, ph) => { const p = 2 * Math.PI / z, q = [], pt = (rr, an) => q.push([cx + rr * Math.cos(an), cy + rr * Math.sin(an)]); for (let i = 0; i < z; i++) { const c = ph + i * p; pt(R - 1.2 * m, c - p * .32); pt(R, c - p * .24); pt(R + m, c - p * .12); pt(R + m, c + p * .12); pt(R, c + p * .24); pt(R - 1.2 * m, c + p * .32); } return P(line(q) + 'Z', `fill="${GR}" fill-opacity=".75" stroke="${INK}" stroke-width="1" stroke-linejoin="round"`) + `<circle cx="${cx}" cy="${cy}" r="${Math.min(7, R * .3)}" fill="var(--sheet)" stroke="${INK}"/>` + P(`M${cx + R * .35 * Math.cos(ph)} ${cy + R * .35 * Math.sin(ph)}L${cx + R * .78 * Math.cos(ph)} ${cy + R * .78 * Math.sin(ph)}`, 'stroke="var(--sheet)" stroke-width="3"'); };
      let g = T(16, 22, `${r.z1} teeth driving ${r.z2}`, 'class="b"') + gear(x1, R1, r.z1, a) + gear(x2, R2, r.z2, Math.PI + Math.PI / r.z2 - a * r.z1 / r.z2); if (r.Ft > 0) g += arrow(x1 + R1, cy - 22, x1 + R1, cy + 26, RED, 3.5);
      g += T(16, 236, `In: ${sig(s.mtq, 3)} N·m at ${s.mrpm.toLocaleString('en-US')} rpm`) + T(16, 256, `Out: ${sig(r.outT, 3)} N·m at ${sig(r.outN, 3)} rpm`); o += at(0, y3, g); }
    { // bearing life
      const l = 62, R = w - 20, t = 40, b = h2 - 44, X = v => l + (R - l) * Math.log(v / .05) / Math.log(600), Y = v => b - (b - t) * Math.log(v / 10) / Math.log(1e6), life = v => (s.mbrg / v) ** 3 * 1e6 / 60 / s.mrpm; let g = T(l - 46, 20, 'Bearing life (hours) against load (kN)', 'class="b"');
      for (const [v, n] of [[10, '10'], [1e3, '1,000'], [1e5, '100,000'], [1e7, '10⁷']]) g += P(`M${l} ${Y(v)}H${R}`, 'stroke="var(--line)"') + T(l - 5, Y(v) + 4, n, 'text-anchor="end" style="font-size:11.5px"'); for (const v of [.1, 1, 10]) g += T(X(v), b + 20, v, 'text-anchor="middle"'); g += P(`M${l} ${Y(8766)}H${R}`, `stroke="${INK}" stroke-dasharray="4 4"`) + T(R, Y(8766) - 6, 'One year nonstop', `text-anchor="end" ${halo}`);
      g += `<clipPath id="mb"><rect x="${l}" y="${t}" width="${R - l}" height="${b - t}"/></clipPath><g clip-path="url(#mb)">` + P(`M${X(.05)} ${Y(life(.05))}L${X(30)} ${Y(life(30))}`, `stroke="${GR}" stroke-width="3.5"`) + '</g>'; if (r.Pb > 0) g += `<circle cx="${X(Math.min(30, Math.max(.05, r.Pb)))}" cy="${Math.min(b, Math.max(t, Y(r.life)))}" r="7" fill="${RED}"/>`; o += at(wide ? w : 0, wide ? y3 : y3 + h2, g); }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o; const sf = v => v > 99 ? 'Over 99' : sig(v, 3), hrs = r.life > 1e6 ? 'Over a million h' : Math.round(+r.life.toPrecision(3)).toLocaleString('en-US') + ' h';
    outs('machine', [['Wrench torque', sig(r.wrench, 3) + ' N·m'], ['Bolt force swing', kN(Math.max(0, r.Fmax - r.Fi))], ['Bolt safety, fatigue', sf(r.nf), r.nf < 1], ['Bolt safety, overload', sf(r.np), r.np < 1], ['Joint opens at', kN(r.sep), r.sep < s.mpull], ['Tooth safety', r.Ft ? sf(r.nt) : '–', r.nt < 1], ['Shaft spacing', sig(r.center, 3) + ' mm'], ['Load per bearing', kN(r.Pb)], ['Bearing life', hrs, r.life < 1e3]]);
    task('machine', s.mbolt === 'M10' && s.mgrade === 'g8' && s.mpull === 20 && s.mtq === 30 && s.mrpm === 1500 && s.mbrg === 10 && r.nf >= 2 && r.np >= 1.15 && r.ratio === 4 && r.nt >= 3 && r.center <= 100 && r.life >= 20000);
  },
  thinwall(svg, W) {
    const s = S.thinwall, r = wingbox(s), wide = W > 560, w = wide ? W / 2 : W, h1 = 300, h2 = 270, H = wide ? h1 + h2 : 2 * (h1 + h2), at = (x, y, g) => `<g transform="translate(${x} ${y})">${g}</g>`, k = 120 / Math.max(s.boxW, s.boxH * 1.5), tw = r.twist * r.f; let o = '';
    { // the box, seen from its tip
      const ph = (r.open ? Math.min(75, tw) : Math.min(40, tw * 20)) * Math.PI / 180, bw = s.boxW * k, bh = s.boxH * k, Lp = Math.min(200, w - 190) * (.55 + .45 * s.boxL / 8), up = Math.min(26, 2.2e-3 * r.sig0 * r.f * 100), ox = w / 2 - Lp * .48 - 10, oy = 134, N = 16, c4 = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
      const pt = (f, y, z) => { const a = ph * f, Y = y * Math.cos(a) - z * Math.sin(a), Z = y * Math.sin(a) + z * Math.cos(a); return [ox + f * Lp * .9 + Y * .62, oy + f * Lp * .3 - Y * .34 - Z - up * f * f]; };
      const face = (q, c, op) => { let A = 0; q.forEach(([x, y], i) => { const [u, v] = q[(i + 1) % 4]; A += x * v - u * y; }); return A > 0 ? P(line(q) + 'Z', `fill="${GR}" fill-opacity="${op}" stroke="var(--sheet)" stroke-width=".7"`) : ''; };
      let g = T(16, 22, 'Wing box held at the root', 'class="b"'); const wl = pt(0, 0, 0); g += P(`M${wl[0] - 50} ${wl[1] - 38}L${wl[0] + 50} ${wl[1] - 93}V${wl[1] + 38}L${wl[0] - 50} ${wl[1] + 93}Z`, 'fill="var(--fill)" stroke="var(--line)"');
      for (let n = 0; n < N; n++) for (let c = 0; c < 4; c++) { const [a, b] = [c4[c], c4[(c + 1) % 4]], f = n / N, e = (n + 1) / N, q = [pt(f, a[0] * bw / 2, a[1] * bh / 2), pt(e, a[0] * bw / 2, a[1] * bh / 2), pt(e, b[0] * bw / 2, b[1] * bh / 2), pt(f, b[0] * bw / 2, b[1] * bh / 2)]; g += face(q, c, [.6, 1, .8, .85][c]); }
      const ring = r.open ? [[.03, -1], [1, -1], [1, 1], [-1, 1], [-1, -1], [-.03, -1]] : c4, rp = ring.map(([a, b]) => pt(1, a * bw / 2, b * bh / 2)); g += P(line(c4.map(([a, b]) => pt(1, a * bw / 2, b * bh / 2))) + 'Z', 'fill="var(--sheet)"') + P(line(rp) + (r.open ? '' : 'Z'), `fill="none" stroke="${INK}" stroke-width="3"`);
      for (let i = 1; i <= r.n; i++) for (const z of [1, -1]) { const q = pt(1, bw * (i / (r.n + 1) - .5), z * (bh / 2 - 4)); g += `<circle cx="${q[0]}" cy="${q[1]}" r="2" fill="${INK}"/>`; }
      if (s.tipLift * r.f > 0) { const q = pt(1, s.offs * k, 0); g += P(`M${pt(1, 0, 0)}L${q}`, `stroke="${RED}" stroke-width="2" stroke-dasharray="3 3"`) + arrow(q[0], q[1], q[0], q[1] - 62, RED, 4) + T(q[0] + 8, q[1] - 52, sig(s.tipLift * r.f, 3) + ' kN'); }
      g += T(16, 286, tw > 90 ? 'Twists far past any use' : `Twists ${sig(tw, 3)}°${r.open ? (tw > 75 ? ', drawn at 75°' : '') : ', drawn 20× larger'}`); o += at(0, 0, g); }
    { // shear flow
      const kk = Math.min((w - 120) / s.boxW, 120 / s.boxH), bw = s.boxW * kk, bh = s.boxH * kk, cx = w / 2, cy = 150, x0 = cx - bw / 2, y0 = cy - bh / 2, V = r.qc * r.f, qT = r.qT * r.f, mx = Math.max(Math.abs(r.qm) + Math.abs(r.qT), 1e-9), len = Math.min(46, bh * .6 + 8), ar = (x, y, dx, dy, q) => { const l = len * q / mx; return Math.abs(l) < 3 ? '' : arrow(x - dx * l / 2, y - dy * l / 2, x + dx * l / 2, y + dy * l / 2, RED, 2.5); };
      let g = T(16, 22, 'Shear flow around the walls', 'class="b"') + P(r.open ? `M${cx + 4} ${y0 + bh}H${x0 + bw}V${y0}H${x0}V${y0 + bh}H${cx - 4}` : `M${x0} ${y0}h${bw}v${bh}h${-bw}Z`, `fill="${r.open ? 'none' : 'var(--fill)'}" stroke="${INK}" stroke-width="${2 + s.skin * .8}"`);
      for (let i = 1; i <= r.n; i++) for (const y of [y0 + 7, y0 + bh - 7]) g += P(`M${x0 + bw * i / (r.n + 1)} ${y - 4}v8`, `stroke="${INK}" stroke-width="3"`);
      const m = r.qm * r.f; g += ar(x0 + bw + 14, cy, 0, -1, m + qT) + ar(x0 - 14, cy, 0, -1, m - qT);
      for (const u of [-.75, -.25, .25, .75]) { const x = cx + u * bw / 2; g += ar(x, y0 - 14, -1, 0, V * u + qT) + ar(x, y0 + bh + 14, 1, 0, V * u + qT); }
      g += T(16, 248, `Front side ${sig(Math.abs(m + qT), 3)} N/mm, back side ${sig(Math.abs(m - qT), 3)} N/mm`) + T(16, 270, r.open ? 'The slit stops torque flowing around' : `Torque adds ${sig(Math.abs(qT), 3)} N/mm all the way around`); o += at(wide ? w : 0, wide ? 0 : h1, g); }
    const y3 = wide ? h1 : 2 * h1;
    { // top skin
      const x0 = 16, bw = w - 36, y0 = 40, ph = 170, n = r.n + 1, b = bw / n, hot = r.sig0 * r.f / r.cr, bad = hot >= 1, m = Math.max(1, Math.min(14, Math.round(ph / b))), a = ph / m; let g = T(16, 22, 'Top skin, from above', 'class="b"') + `<rect x="${x0}" y="${y0}" width="${bw}" height="${ph}" fill="${GR}" fill-opacity=".35" stroke="${INK}"/>`;
      if (bad) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) g += `<ellipse cx="${x0 + b * (i + .5)}" cy="${y0 + a * (j + .5)}" rx="${b * .42}" ry="${a * .42}" fill="${(i + j) % 2 ? INK : 'var(--sheet)'}" fill-opacity="${Math.min(.75, .35 + .2 * (hot - 1))}"/>`;
      for (let i = 1; i < n; i++) g += P(`M${x0 + b * i} ${y0}v${ph}`, `stroke="${INK}" stroke-width="4"`);
      g += T(16, 236, bad ? 'Wrinkled' : 'Smooth', `class="b" ${bad ? `style="fill:${RED}"` : ''}`) + T(16, 256, `Squeezed at ${sig(r.sig0 * r.f, 3)} MPa, wrinkles at ${sig(r.cr, 3)} MPa`); o += at(0, y3, g); }
    { // how close to each limit
      const l = 16, k = (w - 40) / 1.5; let g = T(l, 22, 'How close to each limit', 'class="b"');
      [['Top skin wrinkling', r.f / r.sfS], ['Side walls wrinkling', r.f / r.sfW], ['Metal yielding', r.f / r.sfY]].forEach(([n, v], i) => { const y = 58 + i * 60; g += T(l, y, n) + T(w - 20, y, v > 9.99 ? 'Over 999%' : Math.round(v * 100) + '%', `text-anchor="end" class="b" ${v >= 1 ? `style="fill:${RED}"` : ''}`) + `<rect x="${l}" y="${y + 8}" width="${1.5 * k}" height="16" fill="var(--fill)"/><rect x="${l}" y="${y + 8}" width="${Math.min(1.5, v) * k}" height="16" fill="${v >= 1 ? RED : GR}"/>`; });
      g += P(`M${l + k} 60V212`, `stroke="${INK}" stroke-width="2" stroke-dasharray="4 4"`) + T(l + k, 232, 'Limit', 'text-anchor="middle"'); o += at(wide ? w : 0, wide ? y3 : y3 + h2, g); }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o; const sf = v => v > 99 ? 'Over 99' : sig(v, 3);
    outs('thinwall', [['Safety factor, top skin', sf(r.sfS), r.sfS < 1], ['Safety factor, sides', sf(r.sfW), r.sfW < 1], ['Safety factor, yielding', sf(r.sfY), r.sfY < 1], ['Twist at full load', r.twist > 360 ? 'Over 360°' : sig(r.twist, 3) + '°', r.twist > 90], ['Mass', sig(r.mass, 3) + ' kg']]);
    task('thinwall', !r.open && s.boxL === 3 && s.tipLift === 15 && s.offs === 150 && r.sfS >= 1.5 && r.sfW >= 1.5 && r.sfY >= 1.5 && r.mass <= 27);
  },
  satellite(svg, W) {
    const s = S.satellite, r = satellite(s), wide = W > 560, w = wide ? W / 2 : W, h1 = 310, h2 = 250, H = wide ? h1 + h2 : h1 + 3 * h2, at = (x, y, g) => `<g transform="translate(${x} ${y})">${g}</g>`, N = 3 * r.n, i = Math.round(s.orbitT / 100 * N), u = r.u0 + i / r.n, dead = r.off >= 0 && i >= r.off, lit = r.sun[Math.min(i, N)]; let o = '';
    { // orbit, to scale, sun on the left
      const ro = Math.min(112, w / 2 - 48), re = ro * r.R / r.a, cx = w / 2 + 6, cy = 166, a = u * 2 * Math.PI, x = cx - ro * Math.cos(a), y = cy - ro * Math.sin(a); let g = T(16, 22, 'Orbit, to scale', 'class="b"');
      g += `<rect x="${cx}" y="${cy - re}" width="${w - cx - 8}" height="${2 * re}" fill="${INK}" opacity=".16"/><circle cx="${cx}" cy="${cy}" r="${ro}" fill="none" stroke="${GR}" stroke-width="1.5" stroke-dasharray="4 4"/><circle cx="${cx}" cy="${cy}" r="${re}" fill="${GR}"/>` + P(`M${cx} ${cy - re}A${re} ${re} 0 0 1 ${cx} ${cy + re}Z`, 'fill="#000" opacity=".45"');
      for (const q of [-60, 0, 60]) g += arrow(12, cy + q, 36, cy + q, INK, 2);
      g += `<g transform="translate(${x} ${y})"><rect x="-3" y="-19" width="6" height="38" fill="${lit ? GR : INK}" stroke="var(--sheet)"/><rect x="-7" y="-7" width="14" height="14" fill="${RED}" stroke="var(--sheet)" stroke-width="1.5"/></g>`;
      g += T(16, 300, dead ? 'Battery empty: satellite lost' : lit ? 'In sunlight' : 'In shadow, on battery', `class="b" ${dead ? `style="fill:${RED}"` : ''}`); if (lit && !dead && r.make < r.use) g = g.replace('In sunlight', 'In sunlight, but short of power'); o += at(0, 0, g); }
    const chart = (hh, title, data, lo, hi, ticks, fmt, extra = '') => { const l = 50, R = w - 18, t = 40, b = hh - 46, X = q => l + (R - l) * q / N, Y = v => b - (b - t) * (v - lo) / (hi - lo); let g = T(l, 20, title, 'class="b"');
      for (let q = 0; q <= N;) { if (r.sun[q]) { q++; continue; } let e = q; while (e <= N && !r.sun[e]) e++; g += `<rect x="${X(q)}" y="${t}" width="${X(Math.min(e, N)) - X(q)}" height="${b - t}" fill="${INK}" opacity=".12"/>`; q = e; }
      g += extra ? `<rect x="${l}" y="${Y(Math.min(hi, 40))}" width="${R - l}" height="${Math.max(0, Y(Math.max(lo, 0)) - Y(Math.min(hi, 40)))}" fill="${GR}" opacity=".18"/>` : '';
      for (const v of ticks) g += P(`M${l} ${Y(v)}H${R}`, 'stroke="var(--line)"') + T(l - 7, Y(v) + 4, fmt(v), 'text-anchor="end"');
      g += P(line(data.filter((_, q) => q % 9 === 0).map((v, q) => [X(q * 9), Y(v)])), `fill="none" stroke="${GR}" stroke-width="3" stroke-linejoin="round"`); for (const q of [0, 1, 2, 3]) g += T(X(q * r.n), b + 20, q === 3 ? '3 orbits' : q, `text-anchor="${q === 3 ? 'end' : 'middle'}"`);
      return g + `<circle cx="${X(i)}" cy="${Y(data[i])}" r="7" fill="${RED}"/>`; };
    o += at(wide ? w : 0, wide ? 0 : h1, chart(wide ? h1 : h2, 'Battery charge (%)', r.bat.map(v => v / s.battery * 100), 0, 104, [0, 25, 50, 75, 100], v => v));
    { const a = Math.min(0, r.cold), b = Math.max(40, r.hot), st = b - a > 160 ? 50 : b - a > 80 ? 25 : 10, lo = Math.floor(a / st) * st, hi = Math.ceil((b + 1) / st) * st, tk = []; for (let v = lo; v <= hi; v += st) tk.push(v); o += at(0, wide ? h1 : h1 + h2, chart(h2, 'Temperature (°C), safe band shaded', r.temp, lo, hi, tk, v => String(v).replace('-', '−'), 'band')); }
    { // data rate through a pass
      const l = 56, R = w - 18, t = 40, b = h2 - 46, pts = Array.from({ length: 41 }, (_, q) => [10 + 2 * q, r.rate(r.rangeAt(10 + 2 * q))]), mx = pts[40][1] || 1, p10 = 10 ** Math.floor(Math.log10(mx)), st = p10 * (mx / p10 > 5 ? 2 : mx / p10 > 2 ? 1 : .5), X = q => l + (R - l) * (q - 10) / 80, Y = v => b - (b - t) * v / (mx * 1.08); let g = T(l, 20, 'Data rate by height in the sky (Mbit/s)', 'class="b"');
      for (let v = 0; v <= mx * 1.05; v += st) g += P(`M${l} ${Y(v)}H${R}`, 'stroke="var(--line)"') + T(l - 7, Y(v) + 4, v >= 1e4 ? sig(v / 1e3, 3) + 'k' : v ? sig(v, 3) : 0, 'text-anchor="end"');
      g += P(line(pts.map(([q, v]) => [X(q), Y(v)])), `fill="none" stroke="${GR}" stroke-width="3"`) + `<circle cx="${X(10)}" cy="${Y(pts[0][1])}" r="7" fill="${RED}"/>` + T(X(10), b + 20, 'Low in the sky') + T(R, b + 20, 'Overhead', 'text-anchor="end"'); o += at(wide ? w : 0, wide ? h1 : h1 + 2 * h2, g); }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o; const loses = r.drift < -.5 || r.off >= 0, d = v => String(Math.round(v)).replace('-', '−');
    outs('satellite', [['Shadow per orbit', sig(r.T * r.dark / 60, 3) + ' min'], ['Power used', sig(r.use, 3) + ' W'], ['Panels make', sig(r.make, 3) + ' W'], ['Lowest battery', Math.round(r.low * 100) + '%', r.low < .3], ['Recharges each orbit', loses ? 'No' : 'Yes', loses], ['Temperature', `${d(r.cold)} to ${d(r.hot)} °C`, r.cold < 0 || r.hot > 40], ['Slowest data rate', sig(r.mbps, 3) + ' Mbit/s'], ['Panels, battery, dish', sig(r.kg, 3) + ' kg']]);
    task('satellite', s.satAlt === 500 && s.payload === 300 && r.low >= .7 && !loses && r.cold >= 0 && r.hot <= 40 && r.mbps >= 100 && r.kg <= 12.5);
  },
  rotation(svg, W) {
    const s = S.rotation, rs = race(s), tb = tumble(s), now = s.clock / 10, wide = W > 560, w = wide ? W / 2 : W, h1 = 290, h2 = wide ? 270 : 250, H = wide ? h1 + h2 : 2 * (h1 + h2), at = (x, y, g) => `<g transform="translate(${x} ${y})">${g}</g>`; let o = '';
    { // race
      const th = s.slope * Math.PI / 180, dx = 16, dy = 13, L = Math.min((w - 92) / Math.cos(th), 150 / Math.sin(th)), x0 = 26 + (w - 92 - L * Math.cos(th)) / 2, yb = 218, ux = Math.cos(th), uy = Math.sin(th), R = 13; let g = T(16, 22, `Race down a 10 m ramp at ${s.slope}°`, 'class="b"');
      rs.map((r, i) => i).reverse().forEach(i => { const r = rs[i], ox = x0 + dx * i, oy = yb - dy * i - L * uy, t = Math.min(now, r.t), d = L * Math.min(1, (t / r.t) ** 2), roll = L * r.w * t * t / 2 / RAMP / R, cx = ox + d * ux + R * uy, cy = oy + d * uy - R * ux;
        g += P(`M${ox - 8 * ux} ${oy - 8 * uy}L${ox + L * ux} ${oy + L * uy}h16`, `fill="none" stroke="${i ? 'var(--line)' : INK}" stroke-width="3"`);
        const m = (a, q) => [cx + q * Math.cos(a + roll), cy + q * Math.sin(a + roll)], p = m(0, R - 1), q = m(Math.PI, i === 0 ? 0 : R - 1), c1 = m(Math.PI / 2, R - 1), c2 = m(-Math.PI / 2, R - 1);
        g += `<circle cx="${cx}" cy="${cy}" r="${i === 2 ? R - 2 : R}" fill="${i === 2 ? 'none' : i ? GR : RED}" stroke="${i === 2 ? INK : 'var(--sheet)'}" stroke-width="${i === 2 ? 4 : 1}"/>` + (i === 2 ? `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${RED}"/>` : P(`M${p}L${q}` + (i ? `M${c1}L${c2}` : ''), 'stroke="var(--sheet)" stroke-width="2.5"')); });
      const cw = (w - 28) / 3; rs.forEach((r, i) => g += T(16 + cw * i, 250, r.name, 'class="b"') + T(16 + cw * i, 270, `${sig(r.t, 3)} s${r.rolls ? '' : ', slips'}`)); o += at(0, 0, g); }
    { // tumbling box: body axis i starts pointing up
      const n = Math.min(1000, Math.round(now * 100)), q = tb.q[n], { i, j, k, d } = tb, mx = Math.hypot(...d), sc = 170 / mx, yaw = .55, el = .38, cx = w / 2, cy = 158;
      const view = v => { const a = turnBy(q, v), x = a[k], y = a[i], z = a[j]; return cam(x, y, z); }, cam = (x, y, z) => { const X = x * Math.cos(yaw) + z * Math.sin(yaw), Z = z * Math.cos(yaw) - x * Math.sin(yaw); return [X, y * Math.cos(el) - Z * Math.sin(el), y * Math.sin(el) + Z * Math.cos(el)]; };
      let g = T(16, 22, `Box spinning about its ${AXES[s.axis].toLowerCase()}`, 'class="b"') + P(`M${cx} 262V54`, `stroke="${INK}" stroke-dasharray="4 5"`) + P(`M${cx} 42l-6 13h12z`, `fill="${INK}"`);
      for (let a = 0; a < 3; a++) for (const sg of [1, -1]) { const nv = [0, 0, 0]; nv[a] = sg; const nn = view(nv); if (nn[2] <= 0) continue; const u = (a + 1) % 3, v = (a + 2) % 3, c = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([m1, m2]) => { const b = [0, 0, 0]; b[a] = sg * d[a] / 2; b[u] = m1 * d[u] / 2; b[v] = m2 * d[v] / 2; const e = view(b); return [cx + e[0] * sc, cy - e[1] * sc]; });
        g += P(line(c) + 'Z', `fill="${a === i ? (sg > 0 ? RED : INK) : GR}" stroke="var(--sheet)" stroke-width="1.5" stroke-linejoin="round"`) + (a === i ? '' : P(line(c) + 'Z', `fill="#fff" opacity="${(.1 + .35 * nn[2]).toFixed(2)}"`)); }
      g += T(cx + 12, 54, 'Angular momentum') + T(16, 278, tb.flips ? `Flips ${tb.flips} time${tb.flips > 1 ? 's' : ''} in 10 s` : tb.stable ? 'Steady: this axis is stable' : 'Balanced, until something nudges it', 'class="b"'); o += at(wide ? w : 0, wide ? 0 : h1, g); }
    const y3 = wide ? h1 : 2 * h1;
    { // energy split
      const l = 16, Rr = w - 20; let g = T(l, 22, 'Where the energy goes', 'class="b"');
      rs.forEach((r, i) => { const y = 50 + i * 50, k = Rr - l; g += T(l, y, r.name) + T(Rr, y, `${sig(r.v, 3)} m/s at the bottom`, 'text-anchor="end"'); let x = l; for (const [v, c] of [[r.fwd, GR], [r.turn, RED], [r.heat, INK]]) { if (v > .002) g += `<rect x="${x}" y="${y + 8}" width="${v * k}" height="16" fill="${c}"/>`; x += v * k; } });
      let x = l; for (const [n, c, dw] of [['Moving forward', GR, 128], ['Spinning', RED, 88], ['Rubbing', INK, 0]]) { g += `<rect x="${x}" y="206" width="12" height="12" fill="${c}"/>` + T(x + 17, 217, n); x += dw + 14; } o += at(0, y3, g); }
    { // spin about each body axis
      const l = 46, Rr = w - 20, t = 40, b = h2 - 44, top = Math.max(...tb.w.flat().map(Math.abs)) * 1.06, X = q => l + (Rr - l) * q / 10, Y = v => (t + b) / 2 - (b - t) / 2 * v / top, n = Math.min(1000, Math.round(now * 100)); let g = T(l, 20, 'Spin around each side (rad/s)', 'class="b"') + P(`M${l} ${Y(0)}H${Rr}`, `stroke="${INK}"`) + T(l - 7, Y(0) + 4, '0', 'text-anchor="end"');
      const u = Math.floor(top); for (const v of [u, -u]) g += P(`M${l} ${Y(v)}H${Rr}`, 'stroke="var(--line)"') + T(l - 7, Y(v) + 4, String(v).replace('-', '−'), 'text-anchor="end"');
      for (const [a, c, e] of [[tb.j, GR, ''], [tb.k, INK, 'stroke-dasharray="5 4"'], [tb.i, RED, '']]) g += P(line(tb.w.filter((_, m) => m % 5 === 0).map((v, m) => [X(m * .05), Y(v[a])])), `fill="none" stroke="${c}" stroke-width="${a === tb.i ? 3 : 2}" ${e}`);
      for (const q of [0, 2, 4, 6, 8, 10]) g += T(X(q), b + 20, q === 10 ? '10 s' : q, `text-anchor="${q === 10 ? 'end' : 'middle'}"`); g += `<circle cx="${X(n / 100)}" cy="${Y(tb.w[n][tb.i])}" r="7" fill="${RED}"/>`; o += at(wide ? w : 0, wide ? y3 : y3 + h2, g); }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o;
    outs('rotation', [['Time', now.toFixed(1) + ' s'], ['Ball needs grip of', sig(rs[0].need, 3), !rs[0].rolls], ['Cylinder needs', sig(rs[1].need, 3), !rs[1].rolls], ['Hoop needs', sig(rs[2].need, 3), !rs[2].rolls], ['Wobble growth rate', tb.rate ? sig(tb.rate, 3) + ' per s' : 'None', tb.rate > 0]]);
    task('rotation', s.slope === 30 && rs[0].rolls && rs[1].rolls && !rs[2].rolls);
  },
  columns(svg, W) {
    const s = S.columns, r = column(s), M = METALS[s.metal], wide = W > 560, w = wide ? W / 2 : W, h1 = 310, h2 = 280, hs = 230, H = wide ? h1 + h2 : h1 + hs + h2 + hs, at = (x, y, g) => `<g transform="translate(${x} ${y})">${g}</g>`, bad = r.now >= 1, halo = 'style="paint-order:stroke;stroke:var(--sheet);stroke-width:5px"'; let o = '';
    { // column under load
      const L = 70 + 130 * (s.len - .3) / 5.7, yb = 280, cx = w / 2 - 20, amp = bad ? 46 : Math.min(46, 2.5 * r.now / (1 - r.now)), f = MODES[s.ends], pts = Array.from({ length: 61 }, (_, i) => [cx + amp * f(i / 60), yb - L * i / 60]), tw = 4 + s.dia / 9, tp = pts[60];
      let g = T(16, 22, bad ? 'Buckled' : `Pushed down with ${sig(s.load * r.f, 3)} kN`, `class="b" ${bad ? `style="fill:${RED}"` : ''}`); g += P(`M${cx} ${yb}V${yb - L}`, `stroke="${INK}" stroke-dasharray="4 5" opacity=".6"`) + P(line(pts), `fill="none" stroke="${INK}" stroke-width="${tw + 3}"`) + P(line(pts), `fill="none" stroke="${GR}" stroke-width="${tw}"`);
      if (!r.solid) g += P(line(pts), `fill="none" stroke="var(--fill)" stroke-width="${Math.max(1, tw * (1 - 2 * s.wall / s.dia))}"`);
      const pin = (x, y, up) => P(`M${x} ${y}l-9 ${up ? -14 : 14}h18z`, `fill="${INK}"`), blk = (y) => `<rect x="${cx - 30}" y="${y}" width="60" height="9" fill="${INK}"/>`; g += s.ends === 'pinned' ? pin(cx, yb, 0) : blk(yb); if (s.ends === 'fixed') g += blk(yb - L - 9);
      const ay = tp[1] - (s.ends === 'fixed' ? 11 : 2); if (s.load * r.f > 0) g += arrow(tp[0], ay - 34, tp[0], ay, RED, 4); g += T(w - 16, 150, 'Can hold', 'text-anchor="end"') + T(w - 16, 170, sig(r.Pcr / 1e3, 3) + ' kN', 'class="b" text-anchor="end"'); if (s.ends === 'pinned' || s.ends === 'fixpin') g += T(tp[0] + 14, ay - 2, 'pinned'); o += at(0, 0, g); }
    { // twisted shaft
      const x0 = 44, x1 = w - 44, R = 14 + s.dia * .3, cy = wide ? 160 : 122, th = r.twist * r.f * 5 * Math.PI / 180, n = 12; let g = T(16, 22, `Twisted by ${sig(s.torque * r.f, 3)} N·m`, 'class="b"') + `<rect x="${x0}" y="${cy - R}" width="${x1 - x0}" height="${2 * R}" fill="var(--fill)" stroke="${INK}" stroke-width="2"/>`;
      for (let m = 0; m < n; m++) { let d = '', pen = false; for (let i = 0; i <= 80; i++) { const a = 2 * Math.PI * m / n + .01 + th * i / 80; if (Math.cos(a) < 0) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${(x0 + (x1 - x0) * i / 80).toFixed(1)} ${(cy - R * Math.sin(a)).toFixed(1)}`; pen = true; } if (d) g += P(d, `fill="none" stroke="${m ? GR : RED}" stroke-width="${m ? 1.6 : 4}"`); }
      g += `<rect x="${x0 - 12}" y="${cy - R - 16}" width="12" height="${2 * R + 32}" fill="${INK}"/>` + `<ellipse cx="${x1}" cy="${cy}" rx="${R * .28}" ry="${R}" fill="var(--sheet)" stroke="${INK}" stroke-width="2"/>`; if (!r.solid) { const q = 1 - 2 * s.wall / s.dia; g += `<ellipse cx="${x1}" cy="${cy}" rx="${R * .28 * q}" ry="${R * q}" fill="${INK}"/>`; }
      g += T(16, wide ? 270 : 206, `End turns ${sig(r.twist * r.f, 3)}°, drawn 5× larger`); o += at(wide ? w : 0, wide ? 0 : h1, g); }
    const y3 = wide ? h1 : h1 + hs;
    { // critical stress against slenderness
      const l = 50, Rr = w - 20, t = 40, b = h2 - 44, mxL = Math.max(250, Math.ceil(r.lam * 1.15 / 50) * 50), mxS = M.sy * 1.12, X = q => l + (Rr - l) * q / mxL, Y = v => b - (b - t) * Math.min(v, mxS * 1.02) / mxS, pts = Array.from({ length: 101 }, (_, i) => [X(mxL * i / 100), Y(r.crit(Math.max(.01, mxL * i / 100)) / 1e6)]), st = M.sy > 500 ? 200 : 100;
      let g = T(l, 20, 'Safe stress (MPa) against slenderness', 'class="b"') + P(line(pts) + `L${Rr} ${b}L${l} ${b}Z`, 'fill="var(--fill)"') + P(line(pts), `fill="none" stroke="${GR}" stroke-width="3"`) + P(`M${l} ${t}V${b}H${Rr}`, `fill="none" stroke="${INK}"`) + P(`M${X(r.lamC)} ${Y(r.crit(r.lamC) / 1e6)}V${b}`, `stroke="${INK}" stroke-dasharray="4 4"`);
      for (let v = 0; v <= mxS; v += st) g += T(l - 7, Y(v) + 4, v, 'text-anchor="end"'); const sx = mxL > 500 ? 200 : mxL > 300 ? 100 : 50; for (let v = 0; v <= mxL; v += sx) g += T(X(v), b + 20, v, `text-anchor="${v === mxL ? 'end' : 'middle'}"`);
      g += T(X(r.lamC) - 6, b - 8, 'Stocky', 'text-anchor="end"') + T(X(r.lamC) + 8, b - 8, 'Slender') + `<circle cx="${X(r.lam)}" cy="${Y(r.sig0 * r.f / 1e6)}" r="7" fill="${RED}"/>`; o += at(0, y3, g); }
    { // cross-section
      const R = 22 + s.dia * .36, ri = r.solid ? 0 : R * (1 - 2 * s.wall / s.dia), cx = Math.min(w * .32, 130), cy = wide ? 146 : 124; let g = T(16, 20, 'Cross-section and shear stress', 'class="b"') + `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${GR}" fill-opacity=".35" stroke="${INK}" stroke-width="2"/>`; if (ri > 0) g += `<circle cx="${cx}" cy="${cy}" r="${ri}" fill="var(--sheet)" stroke="${INK}" stroke-width="2"/>`;
      if (s.torque * r.f > 0) for (let i = 1; i <= 5; i++) { const q = ri + (R - ri) * i / 5, ln = 54 * q / R; g += arrow(cx, cy - q, cx + ln, cy - q, RED, 2); } g += P(`M${cx} ${cy}V${cy - R}`, `stroke="${INK}"`);
      const tx = cx + R + 22; g += T(tx, cy + 6, `${sig(r.tau * r.f / 1e6, 3)} MPa`, 'class="b"') + T(tx, cy + 25, 'at the surface') + T(tx, cy + 52, r.solid ? 'None at the center' : `${sig(r.tau * r.f / 1e6 * ri / R, 3)} MPa inside`); o += at(wide ? w : 0, wide ? y3 : y3 + h2, g); }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o; const sf = v => v > 99 ? 'Over 99' : sig(v, 3);
    outs('columns', [['Safety factor, buckling', sf(r.sfB), r.sfB < 1], ['Safety factor, yielding', sf(r.sfY), r.sfY < 1], ['Slenderness', sig(r.lam, 3)], ['Twist at full torque', sig(r.twist, 3) + '°'], ['Shear stress', sig(r.tau / 1e6, 3) + ' MPa'], ['Mass', sig(r.mass, 3) + ' kg']]);
    task('columns', s.ends === 'pinned' && s.len === 3 && s.load === 40 && s.torque === 400 && s.dia <= 80 && r.sfB >= 2 && r.sfY >= 2 && r.twist <= 2 && r.mass <= 14);
  },
  fluids(svg, W) {
    const s = S.fluids, r = pipe(s), F = FLUIDS[s.fluid], wide = W > 560, w = wide ? W / 2 : W, halo = 'style="paint-order:stroke;stroke:var(--sheet);stroke-width:5px"', h1 = 250, h2 = 300, H = wide ? h1 + h2 : 2 * (h1 - 20) + 2 * h2; let o = '';
    const at = (x, y, g) => `<g transform="translate(${x} ${y})">${g}</g>`, d = 4 + s.pipeD / 12;
    { // the system
      const b = 214, yt = 150 - s.lift * 2.1, x2 = w - 78, xp = 124; let g = T(16, 22, `Lifting ${s.lift} m through ${s.pipeL} m of pipe`, 'class="b"');
      g += P(`M56 ${b - 14}H${x2 + 10}V${yt + 22}`, `fill="none" stroke="${INK}" stroke-width="${d + 5}" stroke-linejoin="round"`) + P(`M54 ${b - 14}H${x2 + 10}V${yt + 20}`, `fill="none" stroke="${GR}" stroke-width="${d}" stroke-linejoin="round"`);
      for (const [x, y] of [[16, b - 48], [x2 - 14, yt - 8]]) g += `<rect x="${x}" y="${y + 12}" width="52" height="${x < 20 ? 36 : 30}" fill="var(--fill)"/><rect x="${x}" y="${y + 12}" width="52" height="${x < 20 ? 36 : 30}" fill="${GR}" opacity=".55"/>` + P(`M${x} ${y}v${x < 20 ? 48 : 42}h52v-${x < 20 ? 48 : 42}`, `fill="none" stroke="${INK}" stroke-width="2.5"`);
      g += `<circle cx="${xp}" cy="${b - 14}" r="20" fill="${INK}"/>` + P(`M${xp - 7} ${b - 24}l17 10l-17 10z`, 'fill="var(--sheet)"') + T(xp, b - 42, r.runs ? sig(r.power / 1e3, 3) + ' kW' : 'Pump', 'class="b" text-anchor="middle"');
      g += r.runs ? T(x2 - 22, Math.max(yt + 12, 46), sig(r.Q * 1e3, 3) + ' L/s', 'class="b" text-anchor="end"') : T(w / 2 + 10, 110, 'Too weak to reach the top tank', `class="b" text-anchor="middle" style="fill:${RED}"`);
      o += at(0, 0, g); }
    { // dye released across the pipe
      const top = 62, bot = 176, mid = (top + bot) / 2, R = (bot - top) / 2, x0 = 34, go = (w - x0 - 60) / 2 * s.dye / 100, n = 40, pts = []; for (let i = -n; i <= n; i++) { const q = i / n; pts.push([x0 + (r.runs ? go * profile(q, r.Re, r.f) : 0), mid + q * R]); }
      let g = T(16, 22, r.runs ? (r.lam ? 'Dye in the pipe: laminar flow' : r.turb ? 'Dye in the pipe: turbulent flow' : 'Dye in the pipe: between the two') : 'Dye in the pipe: no flow', 'class="b"') + `<rect x="0" y="${top}" width="${w - 12}" height="${bot - top}" fill="var(--fill)"/>`;
      g += P(line(pts) + `L${x0} ${bot}V${top}Z`, `fill="${RED}" opacity=".16"`) + P(`M${x0} ${top}V${bot}`, `stroke="${RED}" stroke-width="1.5" stroke-dasharray="4 4"`) + P(line(pts), `fill="none" stroke="${RED}" stroke-width="4"`);
      if (go > 30 && r.runs) for (const q of [-.8, -.4, 0, .4, .8]) g += arrow(x0 + 4, mid + q * R, x0 + go * profile(q, r.Re, r.f) - 5, mid + q * R, GR, 1.4);
      g += P(`M0 ${top - 4}H${w - 12}M0 ${bot + 4}H${w - 12}`, `stroke="${INK}" stroke-width="8"`) + T(16, bot + 30, r.runs ? `Average ${sig(r.V, 3)} m/s. The center moves ${sig(profile(0, r.Re, r.f), 3)}× that` : 'Speed the pump up or lower the lift') + (s.dye < 3 ? T(x0 + 14, mid + 5, 'Press “Release dye”', halo) : '');
      o += at(wide ? w : 0, wide ? 0 : h1 - 20, g); }
    const y3 = wide ? h1 : 2 * (h1 - 20);
    { // pump and system curves
      const l = 46, Rr = w - 20, t = 40, b = h2 - 44, Hm = 75, X = q => l + (Rr - l) * q / .025, Y = v => b - (b - t) * v / Hm, qs = Array.from({ length: 81 }, (_, i) => .025 * i / 80); let g = `<clipPath id="cf"><rect x="${l}" y="${t}" width="${Rr - l}" height="${b - t}"/></clipPath>` + T(l, 20, 'Head (m) against flow (L/s)', 'class="b"');
      for (const v of [0, 20, 40, 60]) g += P(`M${l} ${Y(v)}H${Rr}`, 'stroke="var(--line)"') + T(l - 7, Y(v) + 4, v, 'text-anchor="end"'); for (const q of [0, 5, 10, 15, 20, 25]) g += T(X(q / 1e3), b + 20, q, `text-anchor="${q === 25 ? 'end' : 'middle'}"`);
      g += `<g clip-path="url(#cf)">` + P(line(qs.filter(q => r.pump(q) > -8).map(q => [X(q), Y(r.pump(q))])), `fill="none" stroke="${GR}" stroke-width="3"`) + P(line(qs.map(q => [X(q), Math.max(-200, Y(r.sys(q)))])), `fill="none" stroke="${INK}" stroke-width="2.5" stroke-dasharray="7 5"`) + '</g>';
      g += T(l + 8, Y(r.pump(0)) - 8, 'Pump gives', halo) + T(l + 8, Math.min(b - 8, Y(s.lift) + (s.lift > 6 ? 18 : -10)), 'Pipe needs', halo); if (r.runs) g += `<circle cx="${X(r.Q)}" cy="${Y(r.H)}" r="7" fill="${RED}"/>`; o += at(0, y3, g); }
    { // friction factor chart
      const l = 46, Rr = w - 20, t = 40, b = h2 - 44, X = R => l + (Rr - l) * Math.log10(R / 100) / 5, Y = f => b - (b - t) * Math.log(f / .008) / Math.log(80), rel = s.rough / s.pipeD, cur = (e, lo = 4000) => Array.from({ length: 50 }, (_, i) => { const R = lo * (1e7 / lo) ** (i / 49); return [X(R), Y(friction(R, e))]; });
      let g = T(l, 20, 'Friction factor against Reynolds number', 'class="b"') + `<rect x="${X(2300)}" y="${t}" width="${X(4000) - X(2300)}" height="${b - t}" fill="var(--fill)"/>` + P(`M${l} ${t}V${b}H${Rr}`, `fill="none" stroke="${INK}"`);
      for (const v of [.01, .03, .1, .3]) g += T(l - 7, Y(v) + 4, String(v).slice(1), 'text-anchor="end"'); for (const [v, n] of [[1e3, '10³'], [1e4, '10⁴'], [1e5, '10⁵'], [1e6, '10⁶']]) g += T(X(v), b + 20, n, 'text-anchor="middle"');
      for (const e of [0, .001, .01, .05]) g += P(line(cur(e)), 'fill="none" stroke="var(--line)" stroke-width="2"'); g += P(line([100, 2300].map(R => [X(R), Y(64 / R)])), `fill="none" stroke="${GR}" stroke-width="3"`) + P(line([2300, 2700, 3200, 3600].map(R => [X(R), Y(friction(R, rel))]).concat(cur(rel))), `fill="none" stroke="${GR}" stroke-width="3"`);
      g += T(X(300), Y(64 / 300) - 10, 'Laminar') + T(Rr, Y(friction(1e7, .05)) - 8, 'Very rough', 'text-anchor="end"') + T(Rr, Y(friction(1e7, 0)) + 14 > b - 4 ? b - 6 : Y(friction(1e7, 0)) + 14, 'Smooth', 'text-anchor="end"'); if (r.runs) g += `<circle cx="${X(Math.max(100, r.Re))}" cy="${Y(Math.min(.64, r.f))}" r="7" fill="${RED}"/>`; o += at(wide ? w : 0, wide ? y3 : y3 + h2, g); }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o;
    outs('fluids', [['Flow', r.runs ? sig(r.Q * 1e3, 3) + ' L/s' : 'None', !r.runs], ['Shaft power', r.runs ? sig(r.power / 1e3, 3) + ' kW' : '–'], ['Pump efficiency', r.runs ? sig(r.eta * 100, 3) + '%' : '–', r.runs && r.eta < .5], ['Lost to pipe friction', sig(r.hf, 3) + ' m'], ['Reynolds number', r.runs ? (r.Re > 1e4 ? Math.round(r.Re / 1e3) * 1e3 : Math.round(r.Re)).toLocaleString('en-US') : '–'], ['Friction factor', r.runs ? sig(r.f, 3) : '–']]);
    task('fluids', s.fluid === 'water' && s.lift === 20 && s.pipeL === 200 && s.rough === .05 && s.pipeD <= 90 && r.Q >= .01 && r.power <= 3600);
  },
  heat(svg, W) {
    const s = S.heat, r = heat(s), wide = W > 560, w = wide ? W / 2 : W, h1 = 300, h2 = 270, H = wide ? h1 + h2 : 2 * h1 + 2 * h2 - 90, at = (x, y, g) => `<g transform="translate(${x} ${y})">${g}</g>`; let o = '';
    const mixc = f => { const c = [[63, 111, 224], [244, 214, 150], [210, 48, 26]], u = Math.max(0, Math.min(.9999, f)) * 2, i = Math.floor(u), k = u - i; return `rgb(${c[i].map((v, j) => Math.round(v + (c[i + 1][j] - v) * k))})`; }, hot = Tm => mixc((Tm - s.amb) / 80);
    { // heat sink seen from the front
      const sc = Math.min((w - 50) / 80, 2.75), x0 = (w - 80 * sc) / 2, yb = 218, hs = Math.min(sc, 160 / 60), stops = [0, .25, .5, .75, 1].map(q => `<stop offset="${q}" stop-color="${hot(s.amb + (r.now.base - s.amb) * r.fin(1 - q))}"/>`).join('');
      let g = `<defs><linearGradient id="fg" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${yb - s.finH * hs}" y2="${yb}">${stops}</linearGradient></defs>` + T(16, 22, `${r.N} fins, air blowing through at ${s.air} m/s`, 'class="b"'), pitch = (80 - s.finT) / (r.N - 1), d = '';
      for (let i = 0; i < r.N; i++) d += `M${(x0 + i * pitch * sc).toFixed(2)} ${yb}v${(-s.finH * hs).toFixed(1)}h${(s.finT * sc).toFixed(2)}v${(s.finH * hs).toFixed(1)}z`;
      g += P(d, 'fill="url(#fg)"') + `<rect x="${x0}" y="${yb}" width="${80 * sc}" height="${5 * sc}" fill="${hot(r.now.base)}"/>`;
      const yc = yb + 5 * sc + 2; g += `<rect x="${w / 2 - 20 * sc}" y="${yc}" width="${40 * sc}" height="13" fill="${hot(r.now.chip)}" stroke="${INK}" stroke-width="1.5"/>` + T(w / 2, yc + 34, `Chip ${sig(r.now.chip, 3)} °C`, 'class="b" text-anchor="middle"');
      const lw = Math.min(110, w * .24); g += Array.from({ length: 20 }, (_, i) => `<rect x="${16 + lw * i / 20}" y="${yc + 24}" width="${lw / 20 + .6}" height="9" fill="${mixc(i / 19)}"/>`).join('') + T(16, yc + 18, s.amb + '°') + T(16 + lw, yc + 18, s.amb + 80 + '°+', 'text-anchor="end"');
      o += at(0, 0, g); }
    { // where the temperature rise comes from
      const parts = [['Air layer on the fins', r.Rair], ['Paste', SINK.paste], ['Spreading through the base', r.Rbase]], l = 16, Rr = w - 20, k = (Rr - l) / r.R; let g = T(l, 22, `What makes up the ${sig(s.watts * r.R, 3)} °C rise`, 'class="b"');
      parts.forEach(([n, v], i) => { const y = 48 + i * 52; g += T(l, y + 6, n) + T(Rr, y + 6, sig(s.watts * v, 2) + ' °C', 'class="b" text-anchor="end"') + `<rect x="${l}" y="${y + 14}" width="${Rr - l}" height="14" fill="var(--fill)"/><rect x="${l}" y="${y + 14}" width="${Math.max(1.5, v * k)}" height="14" fill="${i ? GR : RED}"/>`; });
      if (wide) g += T(l, 226, 'Fix the longest bar first.', 'style="fill:var(--soft)"') + T(l, 246, 'Improving the others barely helps.', 'style="fill:var(--soft)"');
      o += at(wide ? w : 0, wide ? 0 : h1, g); }
    const y3 = wide ? h1 : 2 * h1 - 90, chart = (ttl, x0, y0, X1, xl, f, dot, Ymax, ymin, n, from) => { const l = 46, Rr = w - 20, t = 40, b = h2 - 44, X = q => l + (Rr - l) * (q - from) / (X1 - from), Y = v => b - (b - t) * (v - ymin) / (Ymax - ymin), pts = Array.from({ length: n + 1 }, (_, i) => from + (X1 - from) * i / n).map(q => [X(q), Math.max(-300, Y(f(q)))]).filter(q => !isNaN(q[1])), st = [10, 20, 50, 100, 200].find(v => (Ymax - ymin) / v <= 5) || 500, id = 'ch' + x0 + y0;
      let g = `<clipPath id="${id}"><rect x="${l}" y="${t - 6}" width="${Rr - l + 6}" height="${b - t + 12}"/></clipPath>` + T(l, 20, ttl, 'class="b"'); for (let v = Math.ceil(ymin / st) * st; v <= Ymax; v += st) g += P(`M${l} ${Y(v)}H${Rr}`, 'stroke="var(--line)"') + T(l - 7, Y(v) + 4, v, 'text-anchor="end"');
      xl.forEach((q, i) => g += T(X(q[0]), b + 20, q[1], `text-anchor="${i === xl.length - 1 ? 'end' : 'middle'}"`)); return at(x0, y0, g + P(line(pts), `fill="none" stroke="${GR}" stroke-width="3" clip-path="url(#${id})"`) + `<circle cx="${X(dot[0])}" cy="${Math.max(t - 6, Y(dot[1]))}" r="7" fill="${RED}"/>`); };
    const N1 = Math.min(60, maxFins(s.finT)), F = n => heat({ ...s, fins: n }).chip, best = Array.from({ length: N1 - 3 }, (_, i) => F(i + 4)), low = Math.min(...best), top = Math.max(r.chip * 1.08, s.amb + (low - s.amb) * 2.6);
    o += chart('Settled chip temperature (°C) by fins', 0, y3, 60, [[4, '4'], [20, '20'], [40, '40'], [60, '60 fins']], n => Math.round(n) > N1 ? NaN : F(Math.round(n)), [r.N, r.chip], top, s.amb, 56, 4);
    o += chart('Chip temperature (°C) after switching on', wide ? w : 0, wide ? y3 : y3 + h2, 10, [[0, '0'], [2, '2'], [4, '4'], [6, '6'], [8, '8'], [10, '10 min']], q => r.at(q * 60).chip, [s.warm / 10, r.now.chip], Math.max(r.chip * 1.08, s.amb + 20), s.amb, 80, 0);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o;
    outs('heat', [['Chip settles at', sig(r.chip, 3) + ' °C', r.chip > 90], ['Total resistance', sig(r.R, 3) + ' K/W'], ['Heat transfer coefficient', sig(r.h, 2) + ' W/m²K'], ['Fin efficiency', sig(r.eta * 100, 3) + '%'], ['Gap between fins', sig(r.b * 1e3, 3) + ' mm'], ['Heat sink mass', sig(r.mass * 1e3, 3) + ' g']]);
    task('heat', s.watts === 100 && s.air <= 2 && s.amb === 35 && r.chip <= 75 && r.mass <= .2);
  },
  control(svg, W) {
    const s = S.control, r = loop(s), H = 560, l = 46, R = W - 20, n = Math.round(s.time / 100 * (r.xs.length - 1)), x = r.xs[n]; let o = '';
    const lim = v => Math.max(-.6, Math.min(2.1, v)), px = v => l + 60 + (R - l - 130) * (lim(v) + .6) / 2.7, m = px(x), y = 78, bw = 30 + s.m * 5, coils = 9;
    o += `<rect x="${l - 16}" y="30" width="12" height="82" fill="${INK}"/>` + P(`M${l - 16} 112H${R}`, `stroke="${INK}" stroke-width="2"`) + P(`M${px(1) + bw / 2} 26V112`, `stroke="${RED}" stroke-width="2" stroke-dasharray="5 4"`) + T(px(1) + bw / 2 + 6, 36, 'Target');
    const a = l - 4, zz = [[a, y], [a + 8, y]]; for (let i = 0; i < coils * 2; i++) zz.push([a + 8 + (m - a - 16) * (i + .5) / (coils * 2), y + (i % 2 ? 9 : -9)]); zz.push([m - 8, y], [m, y]);
    o += P(line(zz), `fill="none" stroke="${GR}" stroke-width="2"`) + `<rect x="${m}" y="${111 - bw}" width="${bw}" height="${bw}" fill="${RED}"/>`;
    const hi = Math.min(3, Math.max(1.3, ...r.xs.map(v => Math.min(v, 3)))) * 1.05, lo = Math.max(-2, Math.min(0, ...r.xs)), t = 165, b = 325, X = q => l + (R - l) * q / 10, Y = v => b - (b - t) * (v - lo) / (hi - lo);
    o += `<clipPath id="cc"><rect x="${l}" y="${t - 4}" width="${R - l}" height="${b - t + 8}"/></clipPath>` + T(l, t - 14, 'Position (m) over time', 'class="b"');
    for (const v of [0, .5, 1, 1.5, 2, 2.5]) if (v < hi) o += P(`M${l} ${Y(v)}H${R}`, `stroke="${v === 1 ? RED : 'var(--line)'}" ${v === 1 ? 'stroke-dasharray="5 4"' : ''}`) + T(l - 8, Y(v) + 4, v, 'text-anchor="end"');
    for (let q = 0; q <= 10; q += 2) o += T(X(q), b + 20, q + ' s', `text-anchor="${q === 10 ? 'end' : 'middle'}"`);
    o += P(line(r.xs.filter((_, i) => i % 10 === 0).map((v, i) => [X(i * 10 * r.dt), Y(Math.max(-50, Math.min(50, v)))])), `fill="none" stroke="${GR}" stroke-width="2.5" clip-path="url(#cc)"`) + `<circle cx="${X(s.time / 10)}" cy="${Y(Math.max(lo, Math.min(hi, x)))}" r="7" fill="${RED}"/>`;
    // Poles in the s-plane
    const pt = 392, pb = 540, pc = (pt + pb) / 2, big = Math.max(4, ...r.poles.map(q => Math.max(Math.abs(q[1]) * (R - l) / (pb - pt) * 1.5, -q[0], Math.abs(q[0]) * .8))) * 1.12, sc = (R - l) * .72 / big, ox = l + (R - l) * .75;
    o += T(l, pt - 12, 'Closed-loop poles', 'class="b"') + `<rect x="${ox}" y="${pt}" width="${R - ox}" height="${pb - pt}" fill="var(--fill)"/>` + P(`M${l} ${pc}H${R}M${ox} ${pt}V${pb}`, `stroke="${INK}"`) + T(ox - 8, pt - 12, 'Stable', 'text-anchor="end"') + T(ox + 8, pt - 12, 'Unstable');
    for (const q of r.poles) { const u = ox + q[0] * sc, w = pc - q[1] * sc; o += P(`M${u - 6} ${w - 6}l12 12m0 -12l-12 12`, `stroke="${RED}" stroke-width="3"`); }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o;
    outs('control', [['Overshoot', r.stable ? sig(r.over * 100, 3) + '%' : 'Unstable', !r.stable], ['Settling time (2%)', !r.stable ? 'Never' : isFinite(r.settle) ? sig(r.settle, 3) + ' s' : 'Over 9.8 s', !r.stable], ['Steady-state error', r.stable ? sig(r.err * 100, 3) + '%' : '–'], ['Natural frequency', sig(r.wn, 3) + ' rad/s'], ['Damping ratio', sig(r.zeta, 3)]]);
    task('control', s.m === 1 && s.c === 1 && s.k === 10 && s.Kp <= 60 && s.Ki > 0 && r.stable && r.over <= .05 && r.settle <= 1.5);
  },
  materials(svg, W) {
    const s = S.materials, m = ALLOYS[s.alloy], ef = breakStrain(m), e = ef * s.pull / 100, sg = stressAt(m, e), perm = Math.max(0, e - sg / m.E / 1e3), c = crack(m, s.crackLen, s.service);
    const wide = W > 560, w = wide ? W / 2 : W, h = 290, top2 = wide ? 0 : h, top3 = wide ? h : 2 * h, H = top3 + 350, halo = 'style="paint-order:stroke;stroke:var(--sheet);stroke-width:5px"'; let o = '';
    // Tensile curve
    { const l = 50, R = w - 18, t = 44, b = h - 40, mx = m.su * 1.12, X = q => l + (R - l) * q / (ef * 1.06), Y = q => b - (b - t) * q / mx, ey = m.sy ? m.sy / m.E / 1e3 : ef;
      const pts = (hi, n = 160) => { const a = []; for (let i = 0; i <= n; i++) a.push(hi * i / n); if (ey < hi) a.push(ey); return a.sort((p, q) => p - q).map(q => [X(q), Y(stressAt(m, q))]); };
      o += T(l, 20, 'Tensile test: stress (MPa) against strain', 'class="b"') + P(line(pts(e)) + `L${X(e)} ${b}L${l} ${b}Z`, 'fill="var(--fill)"');
      const st = [500, 250, 200, 100, 50].find(q => mx / q >= 3) || 20; for (let v = 0; v < mx; v += st) o += P(`M${l} ${Y(v)}H${R}`, 'stroke="var(--line)"') + T(l - 7, Y(v) + 4, v, 'text-anchor="end"');
      o += P(line(pts(ef)), `fill="none" stroke="${GR}" stroke-width="3"`) + T(R, b + 20, `breaks at ${sig(ef * 100, 2)}%`, 'text-anchor="end"') + T(l, b + 20, '0');
      if (perm > 0) o += P(`M${X(e)} ${Y(sg)}L${X(perm)} ${b}`, `stroke="${RED}" stroke-width="2" stroke-dasharray="5 4"`) + T(X(perm) + 6 > R - 60 ? X(perm) - 8 : X(perm) + 10, b - 8, 'unload', `text-anchor="${X(perm) + 6 > R - 60 ? 'end' : 'start'}"`);
      o += `<circle cx="${X(e)}" cy="${Y(sg)}" r="7" fill="${RED}"/>`; if (s.pull >= 100) o += T(X(ef) - 10, Y(sg) + 24, 'Broken', 'class="b" text-anchor="end"'); }
    // Failure stress against crack length
    { const l = 50, R = w - 18, t = 44, b = h - 40, cap = strength(m), mx = Math.max(cap, s.service) * 1.15, lg = q => Math.log(q / .05) / Math.log(1000), X = q => l + (R - l) * lg(q), Y = q => b - (b - t) * q / mx, pt = [];
      for (let i = 0; i <= 120; i++) { const a = .05 * 1000 ** (i / 120); pt.push([X(a), Y(crack(m, a, 1).fail)]); }
      let g = T(l, 20, 'Failure stress (MPa) against crack length', 'class="b"') + P(line(pt) + `L${R} ${b}L${l} ${b}Z`, 'fill="var(--fill)"') + P(line(pt), `fill="none" stroke="${GR}" stroke-width="3"`) + P(`M${l} ${t - 6}V${b}H${R}`, `fill="none" stroke="${INK}"`);
      for (const q of [.1, 1, 10]) g += T(X(q), b + 20, q + ' mm', 'text-anchor="middle"');
      const bad = s.service >= c.fail; g += T(l - 7, Y(cap) + 4, sig(cap, 3).replace(',', ''), 'text-anchor="end"') + T(l + 10, b - 12, 'Safe', 'class="b"') + P(`M${X(s.crackLen)} ${b}V${Y(c.fail)}`, `stroke="${INK}" stroke-dasharray="4 4"`);
      g += `<circle cx="${X(s.crackLen)}" cy="${Y(s.service)}" r="7" fill="${RED}"/>` + T(X(s.crackLen) + (lg(s.crackLen) > .55 ? -12 : 12), Y(s.service) + 5, bad ? (c.fast ? 'Snaps' : m.sy ? 'Yields' : 'Breaks') : 'Holds', `class="b" text-anchor="${lg(s.crackLen) > .55 ? 'end' : 'start'}" ${halo}`);
      o += `<g transform="translate(${wide ? w : 0} ${top2})">${g}</g>`; }
    // Selection chart, log-log, with the line of equal merit through the chosen material
    const goal = GOALS[s.goal], isE = goal.prop === 'E', all = Object.entries(ALLOYS);
    { const l = 50, R = W - 18, t = 44, b = 304, yl = isE ? [1, 1000] : [30, 3000], lx = Math.log(12000 / 300), X = q => l + (R - l) * Math.log(q / 300) / lx, Y = q => b - (b - t) * Math.log(q / yl[0]) / Math.log(yl[1] / yl[0]);
      const M = merit(m, s.goal), at = r => (M * r) ** (1 / goal.p), y1 = Y(at(300)), y2 = Y(at(12000));
      let g = `<clipPath id="cm"><rect x="${l}" y="${t}" width="${R - l}" height="${b - t}"/></clipPath>` + T(l, 20, isE ? 'Stiffness E (GPa) against density' : 'Strength (MPa) against density', 'class="b"') + `<g clip-path="url(#cm)">` + P(`M${l} ${y1}L${R} ${y2}L${R} ${Math.min(y2, t) - 9999}L${l} ${Math.min(y1, t) - 9999}Z`, 'fill="var(--fill)"') + P(`M${l} ${y1}L${R} ${y2}`, `stroke="${RED}" stroke-width="2" stroke-dasharray="6 5"`) + '</g>';
      g += P(`M${l} ${t}V${b}H${R}`, `fill="none" stroke="${INK}"`);
      for (const v of isE ? [1, 10, 100, 1000] : [100, 1000]) g += T(l - 7, Y(v) + 4, v, 'text-anchor="end"');
      for (const v of [500, 1000, 3000, 10000]) g += T(X(v), b + 20, v.toLocaleString('en-US'), 'text-anchor="middle"');
      g += T(R, b + 38, 'Density (kg/m³)', 'text-anchor="end"') + T(l + 8, t + 16, 'Lighter for this job', halo);
      const seen = {};
      for (const [k, a] of all) { const on = k === s.alloy || (isE && a.g && a.g === m.g), x = X(a.rho), y = Y(propOf(a, s.goal)), nm = isE && a.g ? a.g : a.short || a.name; g += `<circle cx="${x}" cy="${y}" r="${on ? 8 : 5.5}" fill="${on ? RED : INK}"/>`;
        if (!seen[nm]) { seen[nm] = 1; const lf = a.left || a.rho > 7000 || (!isE && k === 'al2024'), al = !isE && k === 'alumina', under = al || (!isE && k === 'mild'); g += T(x + (al ? 14 : under ? 0 : lf ? -12 : 12), y + (under ? 22 : 5), nm, `${on ? 'class="b"' : ''} text-anchor="${al ? 'end' : under ? 'middle' : lf ? 'end' : 'start'}" ${halo}`); } }
      o += `<g transform="translate(0 ${top3})">${g}</g>`; }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = o;
    const rel = merit(m, s.goal) / merit(ALLOYS.mild, s.goal), better = all.filter(([, a]) => merit(a, s.goal) > merit(m, s.goal) * 1.0001).length;
    outs('materials', [['Stress at this stretch', sig(sg, 3) + ' MPa'], ['Permanent strain', perm > 0 ? sig(perm * 100, 3) + '%' : 'None'], ['Energy to break', sig(toughness(m), 3) + ' MJ/m³'], ['Failure stress with this crack', sig(c.fail, 3) + ' MPa', s.service >= c.fail], ['Critical crack in service', s.service >= strength(m) ? 'Overstressed' : sig(c.crit, 3) + ' mm', s.crackLen >= c.crit || s.service >= strength(m)], ['Mass against 1040 steel', sig(100 / rel, 3) + '%'], ['Rank for this job', `${better + 1} of ${all.length}`]]);
    task('materials', s.service === 400 && s.crackLen === 2 && s.alloy === 'ti64');
  },
};
const draw = id => { const svg = $('f-' + id), W = svg.parentElement.clientWidth; if (W) { DRAW[id](svg, W); live(id); } };

// Letters and live numbers beside every equation. The words come from symbols.js.
const ALL = ['launch', 'catch', 'arm', ...TOPICS], FLY = { launch: () => Launch._.s, catch: () => Catch._.s, arm: () => Arm._.s };
const sliderName = (id, k) => k && CONTROLS[id] && CONTROLS[id].find(c => c[0] === k)?.[1];
const letters = (id, keys, dict, signs = []) => keys.length + signs.length ? `<dl class="sy">${keys.map(k => { const [what, unit, ctl] = dict[k], n = sliderName(id, ctl); return `<div><dt>${symHtml(k)}</dt><dd>${what} <small>${unit === 'none' ? '(no unit)' : `(${unit})`}${n ? ` Slider: ${n}` : ''}</small></dd></div>`; }).join('')}${signs.map(n => `<div><dt>${n[1]}</dt><dd>${n[2]}</dd></div>`).join('')}</dl>` : '';
function keys(id) {
  const D = symDict(id), seen = new Set(), fresh = (html, dict) => findNotation(html, dict).filter(n => !seen.has(n[1]) && seen.add(n[1]));
  document.querySelectorAll(`#v-${id} .eq li`).forEach((li, i) => { const b = li.querySelector('b'), q = SYMBOLS[id].eq[i]; b.insertAdjacentHTML('afterend', `<p>${q.words}</p>${letters(id, equationSymbols(id, b.innerHTML), D, fresh(b.innerHTML, D))}<p class="now"><small>${q.eg ? 'Example' : FLY[id] ? 'Right now' : 'With your settings'}</small><span id="e-${id}-${i}">${cap(q.eg || '')}</span></p>`); });
  const E = symDict(id, 'deep'), old = new Set(); seen.clear();
  $('d-' + id).querySelector('ol').insertAdjacentHTML('beforebegin', `<p class="need">Math you’ll need: ${SYMBOLS[id].math}. Each step explains its new letters.</p>`);
  $('d-' + id).querySelectorAll('li').forEach(li => { const b = li.querySelector('b'); b.insertAdjacentHTML('afterend', letters(id, equationSymbols(id, b.innerHTML, 'deep').filter(k => !old.has(k) && old.add(k)), E, fresh(b.innerHTML, E))); });
  const done = new Set(); for (const [k, v] of Object.entries(D)) if (v[2] && v[2] !== 'ratio' && !done.has(v[2]) && done.add(v[2])) document.querySelector(`label[for=n-${v[2]}]`)?.insertAdjacentHTML('beforeend', ` <var>${symHtml(k)}</var>`);
}
const cap = t => t.replace(/^(?:[a-z]{2,}(?=[ :,])|a(?= [a-z0-9]))/, w => w[0].toUpperCase() + w.slice(1));
const liveAt = {}, liveWait = {};
function live(id) { // at most eight times a second
  const wait = 120 - (performance.now() - (liveAt[id] || -1e3)); if (wait > 0) { liveWait[id] ||= setTimeout(() => { liveWait[id] = 0; live(id); }, wait); return; }
  if ($('v-' + id).hidden || !$(`e-${id}-0`)) return; liveAt[id] = performance.now();
  const s = FLY[id] ? FLY[id]() : S[id], r = LIVE[id](s, id === 'arm' && Arm._.c); SYMBOLS[id].eq.forEach((q, i) => { if (!q.now) return; const t = cap(q.now(s, r)[0]), e = $(`e-${id}-${i}`); if (e.dataset.t !== t) { e.dataset.t = t; e.innerHTML = t; } });
}
setInterval(() => { for (const id in FLY) if (!$('v-' + id).hidden) live(id); }, 400);

const toR = (c, v) => c[6] ? 1000 * Math.log(v / c[2]) / Math.log(c[3] / c[2]) : v;
const fromR = (c, v) => c[6] ? +(Math.round(c[2] * (c[3] / c[2]) ** (v / 1000) / c[4]) * c[4]).toFixed(3) : +v;
function fit(id) { // keep the point load on the beam
  if (id === 'beams' && S.beams.a > S.beams.L) S.beams.a = S.beams.L;
  if (id === 'columns') S.columns.wall = Math.min(S.columns.wall, S.columns.dia / 2);
  if (id === 'heat') S.heat.fins = Math.min(S.heat.fins, maxFins(S.heat.finT));
  if (id === 'cycles' && S.cycles.cyc === 'otto' && S.cycles.ratio > 14) S.cycles.ratio = 14;
}
function show(id, skip) {
  fit(id);
  for (const c of CONTROLS[id]) { const v = S[id][c[0]]; if (skip !== 'r-' + c[0]) $('r-' + c[0]).value = toR(c, v); if (skip !== 'n-' + c[0]) $('n-' + c[0]).value = v; }
  for (const k in MENUS[id]) $(k).value = S[id][k];
  if (id === 'beams') { $('type').value = S.beams.type; $('mat').value = S.beams.mat; $('r-a').max = S.beams.L; }
  if (id === 'nozzle') $('ngas').value = S.nozzle.ngas;
  if (id === 'machine') { $('mbolt').value = S.machine.mbolt; $('mgrade').value = S.machine.mgrade; for (const k of ['mz1', 'mz2']) $('n-' + k).value = Math.round(S.machine[k]); }
  if (id === 'thinwall') $('sect').value = S.thinwall.sect;
  if (id === 'satellite') $('finish').value = S.satellite.finish;
  if (id === 'rotation') $('axis').value = S.rotation.axis;
  if (id === 'columns') { $('metal').value = S.columns.metal; $('ends').value = S.columns.ends; $('r-wall').max = S.columns.dia / 2; $('r-wall').value = S.columns.wall; }
  if (id === 'fluids') $('fluid').value = S.fluids.fluid;
  if (id === 'heat') { $('sink').value = S.heat.sink; $('n-fins').value = Math.round(S.heat.fins); }
  if (id === 'materials') { $('alloy').value = S.materials.alloy; $('goal').value = S.materials.goal; }
  if (id === 'cycles') { const ot = S.cycles.cyc === 'otto'; $('cyc').value = S.cycles.cyc; $('r-ratio').max = ot ? 14 : 40; $('r-ratio').value = S.cycles.ratio; document.querySelector('label[for=n-ratio]').textContent = ot ? 'Compression ratio' : 'Pressure ratio'; $('n-eta').closest('.ctl').hidden = ot; }
  draw(id);
}
function controls(id) {
  const box = $('c-' + id);
  box.innerHTML = `<div class="row">${PRESETS[id].map((p, i) => `<button data-p="${i}">${p[0]}</button>`).join('')}${PLAY[id] ? `<button class="go" id="play-${id}">${PLAY[id][1]}</button>` : ''}</div>`
    + Object.entries(MENUS[id] || {}).map(([k, [n, o]]) => `<label for="${k}">${n}</label><select id="${k}">${Object.entries(o).map(([v, m]) => `<option value="${v}">${m}</option>`).join('')}</select>`).join('')
    + (id === 'cycles' ? '<label for="cyc">Cycle</label><select id="cyc"><option value="brayton">Brayton (gas turbine)</option><option value="otto">Otto (spark ignition)</option></select>' : '')
    + (id === 'rotation' ? `<label for="axis">Spin the box about its</label><select id="axis">${Object.entries(AXES).map(([k, m]) => `<option value="${k}">${m}</option>`).join('')}</select>` : '')
    + (id === 'columns' ? `<label for="metal">Material</label><select id="metal">${Object.entries(METALS).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('')}</select>` : '')
    + (id === 'columns' ? `<label for="ends">Ends</label><select id="ends">${Object.entries(ENDS).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('')}</select>` : '')
    + (id === 'nozzle' ? `<label for="ngas">Gas</label><select id="ngas">${Object.entries(NGAS).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('')}</select>` : '')
    + (id === 'machine' ? `<label for="mbolt">Bolt size</label><select id="mbolt">${Object.keys(BOLTS).map(k => `<option value="${k}">${k}</option>`).join('')}</select><label for="mgrade">Bolt strength class</label><select id="mgrade">${Object.entries(BGRADE).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('')}</select>` : '')
    + (id === 'thinwall' ? `<label for="sect">Cross-section</label><select id="sect">${[['closed', 'Closed box'], ['slit', 'Slit along the bottom']].map(([k, m]) => `<option value="${k}">${m}</option>`).join('')}</select>` : '')
    + (id === 'satellite' ? `<label for="finish">Surface finish</label><select id="finish">${Object.entries(FINISH).map(([k, m]) => [k, m.name]).map(([k, m]) => `<option value="${k}">${m}</option>`).join('')}</select>` : '')
    + (id === 'fluids' ? `<label for="fluid">Fluid</label><select id="fluid">${Object.entries(FLUIDS).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('')}</select>` : '')
    + (id === 'heat' ? `<label for="sink">Heat sink material</label><select id="sink">${Object.entries(SINKS).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('')}</select>` : '')
    + (id === 'materials' ? `<label for="alloy">Material</label><select id="alloy">${Object.entries(ALLOYS).filter(e => !e[1].chart).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('')}</select><label for="goal">Choose the lightest…</label><select id="goal">${Object.entries(GOALS).map(([k, g]) => `<option value="${k}">${g.name}</option>`).join('')}</select>` : '')
    + (id === 'beams' ? `<label for="type">Support</label><select id="type"><option value="simple">Simply supported</option><option value="cant">Cantilever</option></select><label for="mat">Material</label><select id="mat">${Object.entries(MATERIALS).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('')}</select>` : '')
    + CONTROLS[id].map(c => `<div class="ctl"><label for="n-${c[0]}">${c[1]}</label><span><input type="number" id="n-${c[0]}" min="${c[2]}" max="${c[3]}" step="any"> ${c[5]}</span><input type="range" id="r-${c[0]}" aria-label="${c[1]}" ${c[6] ? 'min="0" max="1000" step="1"' : `min="${c[2]}" max="${c[3]}" step="${c[4]}"`}></div>`).join('');
  box.addEventListener('input', e => {
    const t = e.target; clearInterval(tween);
    if (t.tagName === 'SELECT') S[id][t.id] = t.value;
    else { const c = CONTROLS[id].find(c => c[0] === t.id.slice(2)); let v = t.type === 'range' ? fromR(c, t.value) : parseFloat(t.value); if (!isFinite(v)) return; S[id][c[0]] = Math.min(c[3], Math.max(c[2], v)); if (PLAY[id]?.[0] === c[0]) stop(); }
    show(id, t.id); save();
  });
  box.addEventListener('change', e => { if (e.target.type === 'number') show(id); });
  box.addEventListener('click', e => { const p = e.target.dataset.p; if (p) { stop(); clearInterval(tween); S[id] = { ...PRESETS[id][p][1] }; show(id); save(); } });
}
function stop() { cancelAnimationFrame(playing); playing = 0; for (const id in PLAY) $('play-' + id).textContent = PLAY[id][1]; }
function play(id) {
  clearInterval(tween);
  if (playing) return stop();
  const [key, , ms] = PLAY[id], st = S[id];
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { st[key] = st[key] >= 100 ? 0 : Math.min(100, st[key] + 10); return show(id); }
  if (st[key] >= 100) st[key] = 0;
  const from = st[key], t0 = performance.now(); $('play-' + id).textContent = 'Pause';
  const f = t => { S[id][key] = Math.min(100, Math.round((from + Math.max(0, t - t0) / ms) * 10) / 10); show(id); if (S[id][key] < 100) playing = requestAnimationFrame(f); else { stop(); save(); } };
  playing = requestAnimationFrame(f);
}

// Guided lessons. G[id] = { i: step (-1 before starting), pick: chosen option }
function glide(id, to) { // move the model smoothly to a new state
  clearInterval(tween); const from = S[id], t0 = performance.now(), end = () => { clearInterval(tween); S[id] = { ...to }; show(id); save(); };
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return end();
  tween = setInterval(() => { const f = (performance.now() - t0) / 900; if (f >= 1) return end(); const e = f * f * (3 - 2 * f);
    S[id] = Object.fromEntries(Object.entries(to).map(([k, v]) => [k, typeof v === 'number' && typeof from[k] === 'number' ? Math.round((from[k] + (v - from[k]) * e) * 100) / 100 : v])); show(id); }, 33);
}
function guide(id) {
  const move = (to, jump) => id === 'arm' ? Arm.pose(L[g.i][jump ? 'from' : 'to'], jump) : glide(id, to), g = G[id] ||= { i: -1 }, L = LESSONS[id], st = L[g.i], box = $('g-' + id), done = g.pick != null;
  if (!st) box.innerHTML = `<p class="q">${g.i < 0 ? 'New to this? Make four quick guesses and see what really happens.' : 'That’s the core of it. Now try the challenge under the model, or change anything you like.'}</p><div class="row"><button class="go" data-g="start">${g.i < 0 ? 'Start the lesson' : 'Do it again'}</button></div>`;
  else box.innerHTML = `<p class="q">${st.q}</p><div class="row">${st.opts.map((o, i) => `<button data-o="${i}" ${done ? 'disabled' : ''} class="${done ? (i === st.ok ? 'hit' : i === g.pick ? 'miss' : 'dim') : ''}">${o}</button>`).join('')}</div>`
    + `<div role="status">${done ? `<p style="margin-top:12px"><b>${g.pick === st.ok ? 'Good guess.' : 'Not quite.'}</b> ${st.why}</p>` : ''}</div><div class="row" ${done ? '' : 'style="margin-top:10px"'}>${done ? `<button class="go" data-g="next">${g.i + 1 < L.length ? 'Next question' : 'Finish'}</button>` : ''}<small>Question ${g.i + 1} of ${L.length}</small></div>`;
  box.onclick = e => {
    const d = e.target.dataset, set = k => ({ ...START[id], ...L[g.i][k] });
    if (d.g) { stop(); g.i = d.g === 'start' ? 0 : g.i + 1; g.pick = null; guide(id); if (L[g.i]) move(set('from'), 1); save(); box.querySelector('button')?.focus({ preventScroll: true }); }
    if (d.o) { stop(); g.pick = +d.o; guide(id); move(set('to')); save(); box.querySelector('[data-g]').focus({ preventScroll: true }); }
  };
}

// Practice. Q[view] = { id, seed, text, tries, hint, done, clean, msg }
const isDue = (s, now = Date.now()) => !prog[s.id] || prog[s.id].due <= now;
function nextSkill(view, last) {
  const pool = SKILLS.filter(s => (view === 'review' || s.topic === view) && (!s.adv || prog[s.id] || SKILLS.every(b => b.topic !== s.topic || b.adv || prog[b.id]))), due = pool.filter(s => isDue(s)), from = (due.length ? due : pool), rest = from.filter(s => s.id !== last);
  const list = rest.length ? rest : from;
  return list.sort((a, b) => (prog[a.id]?.due ?? 1) - (prog[b.id]?.due ?? 1) || (prog[a.id]?.t ?? 0) - (prog[b.id]?.t ?? 0))[0].id;
}
const ask = (view, id) => { Q[view] = { id: id || nextSkill(view, Q[view]?.id), seed: Math.random() * 2 ** 31 | 0, text: '', tries: 0 }; quiz(view); };
function quiz(view) {
  const st = Q[view], q = makeQuestion(st.id, st.seed), sk = SKILLS.find(s => s.id === st.id), box = document.querySelector(`[data-q=${view}]`), text = [q.q, ...(st.hint || st.done ? [q.hint] : []), ...(st.done ? q.steps : [])].join(' ; '), known = letters('', problemSymbols(sk.id, sk.topic, text), symDict(sk.topic, 0, sk.id));
  box.innerHTML = `${sk.adv ? '<p class="tag">Advanced</p>' : ''}<h2>${sk.name}</h2><p>${q.q}</p>${known ? `<div class="lk"><small>What the letters mean</small>${known}</div>` : ''}<form class="row"><input id="a-${view}" inputmode="text" autocomplete="off" aria-label="Your answer" placeholder="Answer" ${st.done ? 'disabled' : ''}><span>${q.unit}</span><button class="go" ${st.done ? 'hidden' : ''}>Check</button></form>
   <p class="say ${st.ok ? 'ok' : 'no'}" role="status">${st.msg || ''}</p>${st.hint && !st.done ? `<p>Hint: ${q.hint}</p>` : ''}${st.done ? `<ol>${q.steps.map(x => `<li>${x}</li>`).join('')}</ol>` : ''}
   <div class="row">${st.done ? '<button class="go" data-do="next">Next problem</button>' : `${st.hint ? '' : '<button data-do="hint">Hint</button>'}<button data-do="solve">Show solution</button>`}</div><small>Answers within 2% count. Using a hint is fine.</small>`;
  const inp = $('a-' + view); inp.value = st.text; inp.oninput = () => st.text = inp.value;
  const finish = clean => { st.done = true; const r = grade(prog[st.id], clean, Date.now()); prog[st.id] = r; save(); push(st.id); quiz(view); skills(); box.querySelector('[data-do=next]').focus(); };
  box.querySelector('form').onsubmit = e => {
    e.preventDefault(); if (st.done) return;
    const v = Number(inp.value.replace(/[,\s]/g, '').replace('−', '-'));
    if (!inp.value.trim() || !isFinite(v)) { st.msg = 'Enter a number, such as 12.5 or 1.25e1.'; quiz(view); return $('a-' + view).focus(); }
    if (Math.abs(v - q.ans) <= Math.abs(q.ans) * .02) { st.ok = true; st.msg = st.tries ? 'Correct. You’ll see this one again soon.' : 'Correct.'; return finish(!st.tries); }
    st.tries++; const f = Math.abs(v / q.ans), l = Math.log10(f), p = Math.round(l);
    st.msg = v * q.ans < 0 ? 'Check the sign.' : p !== 0 && Math.abs(l - p) < .009 ? 'Right digits, wrong power of ten. Check your units.' : f > 1 ? 'Too high. Try again.' : 'Too low. Try again.';
    quiz(view); $('a-' + view).focus();
  };
  box.onclick = e => { const d = e.target.dataset.do; if (d === 'next') { ask(view); $('a-' + view).focus(); } if (d === 'hint') { st.hint = true; quiz(view); $('a-' + view).focus(); } if (d === 'solve') { st.msg = 'Here is the working. This one will come back.'; finish(false); } };
}
function skills() {
  const now = Date.now(), n = SKILLS.filter(s => prog[s.id] && isDue(s, now)).length; $('due').textContent = n ? `(${n} due)` : '';
  const row = s => { const r = prog[s.id], d = r && Math.ceil((r.due - now) / DAY), b = r?.box || 0;
    return `<div class="skill"><span>${s.name}${s.adv ? ' <small>(advanced)</small>' : ''}</span><div class="bar" role="img" aria-label="Level ${b} of 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= b ? 'on' : ''}"></i>`).join('')}</div><small class="when">${!r ? 'Not tried yet' : d <= 0 ? 'Due now' : d === 1 ? 'Due in 1 day' : `Due in ${d} days`}</small><button data-s="${s.id}" aria-label="Practice ${s.name}">Practice</button></div>`; };
  const open = new Set([...document.querySelectorAll('#skills details[open]')].map(d => d.dataset.t)); // one fold per topic, in menu order
  $('skills').innerHTML = '<h2>Your skills</h2>' + [...document.querySelectorAll('#topics a')].map(a => { const t = a.hash.slice(1), l = SKILLS.filter(s => s.topic === t), done = l.filter(s => prog[s.id]).length, due = l.filter(s => prog[s.id] && isDue(s, now)).length;
    return `<details class="group" data-t="${t}" ${open.has(t) ? 'open' : ''}><summary>${a.textContent}<small>${done} of ${l.length} tried${due ? `, ${due} due` : ''}</small></summary>${l.map(row).join('')}</details>`; }).join('');
}

// Progress follows the signed-in viewer through db; this browser's copy is the fallback.
async function push(id) { if (!cloud) return; try { await cloud.doc(id).set(prog[id]); $('sync').textContent = 'Progress is saved to your account.'; } catch { $('sync').textContent = 'The last result was saved in this browser only.'; } }
async function connect() {
  $('sync').textContent = 'Progress is saved in this browser.';
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db || !user) return;
    const me = await user.id(); if (!me) return;
    const col = db.collection('data/users/' + me), snap = await col.get(); if (snap.metadata?.fromCache) return;
    for (const d of snap.docs) { const r = d.data(); if (SKILLS.some(s => s.id === d.id) && Number.isFinite(r.t) && Number.isFinite(r.due) && r.t > (prog[d.id]?.t || 0)) prog[d.id] = { box: Math.min(5, Math.max(0, r.box | 0)), due: r.due, right: r.right | 0, seen: r.seen | 0, t: r.t }; }
    const have = Object.fromEntries(snap.docs.map(d => [d.id, d.data().t]));
    cloud = { doc: id => db.doc(`data/users/${me}/${id}`) };
    for (const id in prog) if (!(have[id] >= prog[id].t)) await push(id);
    save(); skills(); if (snap.docs.length) $('sync').textContent = 'Progress is saved to your account.';
  } catch {}
}

const menu = open => { $('topics').hidden = !open; $('menu').setAttribute('aria-expanded', open); $('menu').textContent = open ? 'Close' : 'Topics'; };
function route() {
  const h = location.hash.slice(1), v = ['launch', 'catch', 'arm', ...TOPICS, 'review', 'about'].includes(h) ? h : 'home';
  for (const id of ['home', 'launch', 'catch', 'arm', ...TOPICS, 'review', 'about']) $('v-' + id).hidden = id !== v;
  document.querySelectorAll('header a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  menu(false);
  stop(); v === 'launch' ? Launch.show() : Launch.hide(); v === 'catch' ? Catch.show() : Catch.hide(); v === 'arm' ? Arm.show() : Arm.hide(); if (TOPICS.includes(v)) draw(v); else skills(); scrollTo(0, 0);
}
function start(d) {
  let old = {}; try { old = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  prog = old.prog || {}; for (const id of TOPICS) S[id] = { ...START[id], ...old.S?.[id], ...d?.S?.[id] };
  G = d?.G || old.G || {}; Launch.init(); Catch.init(); Arm.init();
  for (const id of ['launch', 'catch', 'arm', ...TOPICS]) document.querySelector(`#v-${id} .task`).insertAdjacentHTML('afterend', `<details class="deep" id="d-${id}"><summary>${DEEP[id].title}</summary><ol>${DEEP[id].steps.map(([t, e]) => `<li><span>${t}</span><b>${e}</b></li>`).join('')}</ol></details>`);
  TOPICS.forEach(controls); ALL.forEach(keys); TOPICS.forEach(id => { show(id); guide(id); }); guide('arm');
  for (const id in PLAY) $('play-' + id).onclick = () => play(id);
  for (const v of ['launch', 'catch', 'arm', ...TOPICS, 'review']) { if (d?.Q?.[v] && SKILLS.some(s => s.id === d.Q[v].id)) { Q[v] = d.Q[v]; quiz(v); } else ask(v); }
  skills(); $('skills').onclick = e => { const s = e.target.dataset.s; if (s) { ask('review', s); document.querySelector('[data-q=review]').scrollIntoView({ block: 'nearest' }); $('a-review').focus({ preventScroll: true }); } };
  const svg = $('f-beams'); let drag = false; const move = e => { clearInterval(tween); const b = svg.getBoundingClientRect(), x = (e.clientX - b.left - 46) / (b.width - 92); S.beams.a = Math.round(Math.min(1, Math.max(0, x)) * S.beams.L * 20) / 20; show('beams'); };
  svg.onpointerdown = e => { if (e.offsetY < 160) { drag = true; svg.setPointerCapture(e.pointerId); move(e); } }; svg.onpointermove = e => drag && move(e); svg.onpointerup = svg.onpointercancel = () => { drag = false; save(); };
  const ro = new ResizeObserver(() => TOPICS.forEach(draw)); TOPICS.forEach(id => ro.observe($('f-' + id).parentElement));
  $('menu').onclick = () => menu($('topics').hidden); $('topics').onclick = e => { if (e.target.closest('a')) menu(false); }; addEventListener('keydown', e => { if (e.key === 'Escape' && !$('topics').hidden) { menu(false); $('menu').focus(); } });
  addEventListener('hashchange', route); route(); connect();
  window.claude?.hot?.snapshot?.(() => ({ S, Q, G }));
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
