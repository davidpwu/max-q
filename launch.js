// Launch page: loads the 3D scene when first opened, runs the flight, and explains it.
const Launch = (() => {
  const $ = id => document.getElementById(id), KEY = 'maxq-launch', LIB = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  let sc = null, s, ctrl, warp = 1, raf = 0, last = 0, shown = false, loading = false, paused = false, said = '', sayT = 0, hold = 0, opt = { mode: 'assist', payload: 12, forces: true, sound: false }, audio = null, doneAt = 0, hud = 0;
  try { opt = { ...opt, ...JSON.parse(localStorage.getItem(KEY) || '{}'), sound: false }; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ mode: opt.mode, payload: opt.payload, forces: opt.forces })); } catch {} };
  const km = (m, d = 0) => (m / 1e3).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }), clock = t => `T+ ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const tell = (t, bad, secs = 7) => { said = t; sayT = secs; const m = $('l-msg'); if (m.textContent !== t) m.textContent = t; m.className = bad ? 'bad' : ''; m.hidden = !t; };

  const STORY = {
    go: () => ['Engines lit. The hold-downs let go.'],
    lift: e => [`Liftoff. Thrust is only ${e.tw.toFixed(1)} times the weight, so it climbs slowly at first.`],
    mach: () => ['Faster than sound. Air can no longer move out of the way in time, so drag jumps.'],
    maxq: e => [`That was max Q: ${km(e.q)} kPa at ${km(e.h, 1)} km. From here the air thins faster than you speed up.${opt.mode === 'auto' ? '' : ' Throttle back up.'}`],
    meco: () => opt.mode === 'auto' ? null : ['Stage 1 is empty and now it’s dead weight. Press Drop stage.', 1, 60],
    sep: () => ['Stage 1 is gone, and with it over 25 tonnes. That is why rockets have stages.'],
    ses: () => ['Stage 2 is lit. With no air pressing on it, the exhaust fans out wide.'],
    space: () => ['You’re in space, at 100 km. But you’d fall straight back: orbit takes sideways speed.', 0, 9],
    fair: () => ['The nose cone has done its job. The air is too thin to hurt the satellite now.'],
    dry: () => ['Out of fuel, and too slow to stay up. You’re coming back.', 1, 60],
    orbit: () => ['Orbit! You’re falling around Earth and missing it.', 0, 12],
  };
  function fresh() {
    s = newFlight(opt.payload * 1e3); ctrl = { mode: opt.mode, throttle: 1, pitch: 0, nudge: 0 }; warp = 1; hold = 0; paused = false; doneAt = 0; seen = {}; if (sc) { sc.reset(); sc.paused = false; }
    $('l-thr').value = 100; $('l-debrief').hidden = true; $('l-end').hidden = true; tell(''); mode(); draw();
  }
  let seen = {};
  function mode() {
    const pre = s.status === 'pad', fly = s.status === 'fly', man = opt.mode === 'manual', auto = opt.mode === 'auto';
    $('l-pre').hidden = !pre; $('l-fly').hidden = pre; $('l-thrbox').hidden = auto || !fly; $('l-steer').hidden = !man || !fly; $('l-stage').hidden = auto || !fly || s.stage > 1; $('l-warp').hidden = !(fly || s.status === 'orbit'); $('l-reset').textContent = fly ? 'Start over' : 'Fly again';
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === opt.mode)); document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', sc ? b.dataset.view === sc.view : b.dataset.view === 'director')); document.querySelectorAll('[data-warp]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.warp === warp));
    $('l-about').textContent = { auto: 'The computer flies. Watch it ease off the engines before max Q.', assist: 'The computer steers. You control the engines: watch the load bar, ease off before it fills, and drop the empty stage.', manual: 'You do everything. Nudge the nose over just after liftoff, then let the airflow turn it. In space, tilt nearly level to build speed.' }[opt.mode];
    $('l-pay').value = opt.payload; $('l-paytxt').textContent = opt.payload + ' t'; const dv = idealDv(opt.payload * 1e3) / 1e3; $('l-dv').textContent = `With this payload the rocket can produce ${dv.toFixed(1)} km/s of Δv. Reaching this orbit takes about 9.1 km/s, including losses.`;
    $('l-apart').hidden = !pre; $('l-xray').setAttribute('aria-pressed', !!(sc && sc.xrayTo)); $('l-apart').setAttribute('aria-pressed', !!(sc && sc.apartTo)); $('l-arrows').setAttribute('aria-pressed', opt.forces); $('l-sound').setAttribute('aria-pressed', opt.sound);
  }
  function launch() { if (s.status !== 'pad' || !sc) return; if (sc.apartTo) sc.xrayTo = 0; sc.assemble(); sc.user = false; ctrl.mode = opt.mode; step(s, ctrl, .001); mode(); $('l-view').scrollIntoView({ block: innerWidth < 700 ? 'start' : 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  function advance(dt) { let left = dt; while (left > 1e-6) { const h = Math.min(.05, left); step(s, ctrl, h); left -= h; if (s.status === 'broken' || s.status === 'down') break; } }

  function tick(now) {
    if (!shown) return; raf = requestAnimationFrame(tick); const dt = Math.min(.05, Math.max(.001, (now - last) / 1e3)); last = now; run(dt);
  }
  function run(dt) {
    const was = s.status, flying = s.status === 'fly' || s.status === 'orbit', sdt = flying && !paused ? dt * warp : 0;
    if (flying && sdt) { ctrl.nudge = hold; advance(sdt); }
    for (const e of s.events) if (!seen[e.id]) { seen[e.id] = 1; const m = STORY[e.id] && STORY[e.id](e); if (m) tell(...m); if (e.id === 'sep' || e.id === 'ses') mode(); }
    if (s.status === 'fly' && opt.mode !== 'auto' && !paused) { if (s.load > .8 && s.throttle > .6 && s.stage === 1) tell(s.q / LV.qMax > .6 ? 'Ease off the throttle! The air is close to breaking the rocket.' : 'Straighten up! The rocket is flying sideways into the wind.', 1, .6); else if (opt.mode === 'manual' && s.stage === 2 && sayT <= 0 && s.lit) tell(s.apo < 17e4 ? 'Keep the nose up until your highest point reaches 200 km.' : s.vr < -20 ? 'You’re sinking. Nose up a little.' : 'High enough. Tilt level and build sideways speed.', 0, 3); }
    if ((sayT -= dt) <= 0 && said) tell('');
    if (was !== s.status && s.status !== 'fly') { warp = 1; mode(); if (s.status === 'broken') tell(s.why === 'pressure' ? 'The air crushed it. Too fast, too low.' : 'It snapped. Turning side-on to the wind bends the rocket like a beam.', 1, 60); if (s.status === 'down' && s.why === 'ground') tell('You hit the ground.', 1, 60); doneAt = s.status === 'orbit' ? 7 : 4; debrief(); }
    if (doneAt > 0 && (doneAt -= dt) <= 0) { tell(''); $('l-end').hidden = false; }
    if (s.status === 'fly' && s.events.some(e => e.id === 'dry') && s.vr < 0 && !$('l-debrief').dataset.dry) { $('l-debrief').dataset.dry = 1; debrief(); }
    if (sc) sc.frame(s, dt, sdt, opt); sound(); if ((hud += dt) > .08) { hud = 0; draw(); } tags();
  }
  function draw() {
    $('l-time').textContent = s.status === 'pad' ? 'On the pad' : clock(s.t); $('l-alt').textContent = km(Math.max(0, s.h), s.h < 1e5 ? 1 : 0) + ' km'; $('l-spd').textContent = Math.round(s.speed * 3.6).toLocaleString('en-US') + ' km/h';
    const ld = s.status === 'broken' ? 1 : Math.min(1, s.load), b = $('l-bar'); b.style.width = ld * 100 + '%'; b.className = ld > .8 ? 'hot' : ''; $('l-load').textContent = Math.round(ld * 100) + '%';
    const live = s.status === 'fly' || s.status === 'pad', N = v => Math.round(v / 1e3).toLocaleString('en-US') + ' kN', o = [['Thrust', N(s.T)], ['Weight', N(s.W)], ['Drag', N(s.D)], ['Thrust ÷ weight', live && s.T ? (s.T / s.W).toFixed(2) : '–'], ['You’d feel', s.gee.toFixed(1) + ' g'], ['Air pressure on it (q)', (s.q / 1e3).toFixed(1) + ' kPa'], ['Speed of sound ×', s.h < 85e3 ? s.mach.toFixed(2) : '–'], ['Nose from vertical', Math.round(s.pitch * 57.3) + '°'], ['Nose heating', s.heat < 100 ? 'Low' : (s.heat / 1e3).toFixed(1) + ' kW/m²'], ['Fuel, stage 1', s.stage === 1 ? Math.round(s.prop1 / LV.s1.prop * 100) + '%' : 'Dropped'], ['Fuel, stage 2', Math.round(s.prop2 / LV.s2.prop * 100) + '%'], ['Lowest point of orbit', s.peri > 0 ? km(s.peri) + ' km' : 'Hits Earth']];
    const box = $('l-out'); if (!box.children.length) box.innerHTML = o.map(r => `<div><span>${r[0]}</span><b></b></div>`).join(''); o.forEach((r, i) => { const e = box.children[i].lastChild; if (e.textContent !== r[1]) e.textContent = r[1]; }); map();
  }
  function map() { // orbit map, heights stretched 5x
    const c = $('l-map'), w = c.clientWidth, h = c.clientHeight, k = Math.min(devicePixelRatio || 1, 2); if (!w) return; if (c.width !== w * k) { c.width = w * k; c.height = h * k; } const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h);
    const R = h * .33, cx = w / 2, cy = h / 2 + 2, P = (px, py) => { const r = Math.hypot(px, py), q = R * (1 + 5 * (r / LV.R - 1)), l = q / r; return [cx + px * l, cy - py * l]; };
    x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = '#2f62d9'; x.fill(); x.setLineDash([3, 4]); x.strokeStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.arc(cx, cy, R * (1 + 5 * LV.target / LV.R), 0, 7); x.stroke(); x.setLineDash([]);
    if (s.status !== 'pad' && s.a > 0 && s.apo < 5e7) { const r = Math.hypot(s.x, s.y), v2 = s.vx ** 2 + s.vy ** 2, rv = s.x * s.vx + s.y * s.vy, ex = ((v2 - LV.mu / r) * s.x - rv * s.vx) / LV.mu, ey = ((v2 - LV.mu / r) * s.y - rv * s.vy) / LV.mu, w0 = Math.atan2(ey, ex), p = s.a * (1 - s.e ** 2); x.beginPath(); let pen = false; for (let i = 0; i <= 240; i++) { const a = i / 240 * 2 * Math.PI, q = p / (1 + s.e * Math.cos(a)); if (q < LV.R) { pen = false; continue; } const [X, Y] = P(q * Math.cos(a + w0), q * Math.sin(a + w0)); pen ? x.lineTo(X, Y) : x.moveTo(X, Y); pen = true; } x.strokeStyle = '#ffffff'; x.lineWidth = 1.6; x.stroke(); }
    const [X, Y] = P(s.x, s.y); x.beginPath(); x.arc(X, Y, 4.5, 0, 7); x.fillStyle = '#ff6a4d'; x.fill();
  }
  function tags() {
    const box = $('l-tags'); if (!sc) return; const V = (x, y, z) => new THREE.Vector3(x, y, z); let L = [];
    if (s.status === 'pad' && sc.apart > .5) L = [[sc.part(sc.gE, 0, 2.6), '9 engines: 7,600 kN at sea level'], [sc.part(sc.g1, 20, 2.6), 'Stage 1: 396 t of propellant in a 26 t shell'], [sc.part(sc.g2, 53, 2.6), 'Stage 2: 1 engine, 107 t of propellant'], [sc.part(sc.gP, 61, 6), `Your satellite: ${opt.payload} t`], [sc.part(sc.half[0], 68, 4), 'Nose cone: only needed in air']];
    else if (sc.xray > .5 && s.status !== 'broken' && !(s.status === 'orbit')) { const q = s.stage === 1 ? [[sc.g1, 9, 'Kerosene'], [sc.g1, 29, 'Liquid oxygen']] : [[sc.g2, 49.5, 'Kerosene'], [sc.g2, 54.5, 'Liquid oxygen']]; L = q.map(([g, y, t]) => [sc.part(g, y, 2.4), t]); }
    else if (opt.forces && s.status === 'fly') for (const [k, n, f] of [['thrust', 'Thrust', s.T], ['weight', 'Weight', s.W], ['drag', 'Drag, 5× larger', s.D]]) { const a = sc.arrows[k]; if (a.visible) L.push([a.end, `${n} ${Math.round(f / 1e3).toLocaleString('en-US')} kN`]); }
    while (box.children.length < L.length) box.append(document.createElement('span')); [...box.children].forEach((e, i) => { const p = L[i] && sc.screen(L[i][0]), W = box.clientWidth, H = box.clientHeight; e.hidden = !p || p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H; if (!e.hidden) { if (e.textContent !== L[i][1]) e.textContent = L[i][1]; e.style.transform = `translate(${Math.min(p[0] + 10, W - e.offsetWidth - 8)}px,${Math.min(H - 60, Math.max(4, p[1] - 12))}px)`; } });
  }
  function sound() {
    if (!audio) return; const on = opt.sound && shown && !paused && s.status === 'fly' && s.lit && s.T > 0, air = Math.max(.05, Math.min(1, s.pAir / 101325)), t = audio.c.currentTime; audio.g.gain.setTargetAtTime(on ? .5 * Math.sqrt(air) * (.4 + .6 * s.throttle) : 0, t, .15); audio.f.frequency.setTargetAtTime(90 + 420 * air * s.throttle, t, .2);
  }
  function startAudio() { if (audio) return audio.c.resume(); try { const c = new (window.AudioContext || webkitAudioContext)(), b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); let z = 0; for (let i = 0; i < d.length; i++) { z = z * .97 + (Math.random() * 2 - 1) * .12; d[i] = z * 2.4; } const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = b; n.loop = true; f.type = 'lowpass'; g.gain.value = 0; n.connect(f); f.connect(g); g.connect(c.destination); n.start(); audio = { c, f, g }; } catch { opt.sound = false; } }

  function debrief() {
    const won = s.status === 'orbit', L = s.loss, m = s.maxq, k = v => (v / 1e3).toFixed(2) + ' km/s', tot = L.ideal || 1, speed = Math.max(0, L.ideal - L.gravity - L.drag - L.steer - L.back);
    const head = won ? `Orbit: ${km(s.peri)} × ${km(s.apo)} km` : s.status === 'broken' ? `Broke up at ${clock(s.t).slice(3)}, ${km(s.h, 1)} km up` : s.why === 'ground' ? 'Back on the ground, the hard way' : 'Not enough speed for orbit';
    const why = won ? `You put ${opt.payload} tonnes into orbit in ${Math.floor(s.t / 60)} min ${Math.floor(s.t % 60)} s with ${Math.round(s.prop2 / LV.s2.prop * 100)}% of the second stage’s propellant left. Going up was the easy part: most of the work went into ${(s.vin / 1e3).toFixed(1)} km/s of sideways speed.`
      : s.status === 'broken' ? (s.why === 'pressure' ? `The air was pressing with ${(s.q / 1e3).toFixed(0)} kPa, and this rocket fails at about ${LV.qMax / 1e3}. That pressure grows with speed squared, so easing the throttle as the load bar nears 80% fixes it. Go back to full power once it falls.` : `At ${(s.q / 1e3).toFixed(0)} kPa, pointing ${Math.abs(s.alpha * 57.3).toFixed(0)}° away from the airflow bent the rocket until it snapped. A rocket is a long, thin beam. Turn gently while the air is thick.`)
      : `You reached ${(s.vin / 1e3).toFixed(1)} km/s, and staying up takes about 7.8. ${opt.payload > 23 ? 'This payload is too heavy for this rocket. Each extra tonne costs speed; try 22 t or less.' : 'Fly level sooner, or carry less, so more of the fuel goes into sideways speed.'}`;
    $('l-endh').textContent = won ? 'You’re in orbit' : head; $('l-endp').textContent = won ? head : s.why === 'pressure' ? 'Ease off as the load bar nears 80%.' : s.why === 'angle' ? 'Turn more gently in thick air.' : 'See what went wrong below.';
    const bars = [['Became speed', speed, 'var(--main)'], ['Lost to gravity', L.gravity, 'var(--red)'], ['Lost to drag', L.drag, 'var(--red)'], ['Lost to steering', L.steer, 'var(--red)'], ['Lost to air at the nozzle', L.back, 'var(--red)']];
    const pts = s.log.filter(p => p[2] < 9e4), tm = Math.max(60, pts.length ? pts.at(-1)[0] : 60), W = 560, H = 230, X = t => 44 + (W - 60) * t / tm, Y = q => 190 - 160 * q / (LV.qMax * 1.12);
    $('l-debrief').innerHTML = `<h2>${head}</h2><p>${why}</p><div class="two" style="margin-top:18px"><div><h3>Where the engines’ ${k(L.ideal)} of Δv went</h3>${bars.map(([n, v, c]) => `<div class="dv"><span>${n}</span><i><u style="width:${Math.max(.5, Math.min(100, v / tot * 100))}%;background:${c}"></u></i><b>${k(v)}</b></div>`).join('')}<small>Earth’s spin gave you another 0.41 km/s for free, which is why rockets launch eastward.</small></div><div><h3>Air pressure (q) during your flight</h3><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dynamic pressure against time, with the breaking limit"><path d="M44 ${Y(LV.qMax)}H${W - 16}" stroke="var(--red)" stroke-width="2" stroke-dasharray="6 5"/><text x="${W - 16}" y="${Y(LV.qMax) - 6}" text-anchor="end">Breaks here, flying straight</text><path d="M44 20V190H${W - 16}" fill="none" stroke="var(--ink)"/><path d="M${pts.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L') || '44 190'}" fill="none" stroke="var(--main)" stroke-width="3"/>${m.t ? `<circle cx="${X(m.t)}" cy="${Y(m.q)}" r="6" fill="var(--red)"/><text class="b" x="${Math.min(W - 170, Math.max(170, X(m.t)))}" y="210" text-anchor="middle">Max Q ${(m.q / 1e3).toFixed(1)} kPa at ${km(m.h, 1)} km</text>` : ''}<text x="44" y="210">0 s</text><text x="${W - 16}" y="210" text-anchor="end">${Math.round(tm)} s</text></svg></div></div>`;
    $('l-debrief').hidden = false; if (won && opt.mode !== 'auto' && opt.payload >= 22) { $('t-launch').textContent = 'Solved.'; $('t-launch').className = 'say ok'; }
  }

  function load() {
    if (sc || loading) return; loading = true; $('l-load3d').hidden = false; const fail = t => { loading = false; $('l-load3d').textContent = t; };
    const go = () => { try { sc = new LaunchScene($('l-gl')); $('l-gl').addEventListener('webglcontextlost', e => { e.preventDefault(); $('l-load3d').hidden = false; $('l-load3d').textContent = 'The 3D view stopped. Reload the page to fly again.'; paused = true; }); $('l-load3d').hidden = true; $('l-go').disabled = false; fresh(); } catch (e) { console.error(e); sc = null; fail('This browser can’t show 3D graphics. Try a recent version of Chrome, Edge, Firefox, or Safari.'); } };
    if (window.THREE) return go(); const e = document.createElement('script'); e.src = LIB; e.onload = () => (document.fonts ? document.fonts.load('700 40px B612').catch(() => {}) : Promise.resolve()).then(go); e.onerror = () => fail('The 3D library didn’t load. Check your connection and reload.'); document.head.append(e);
  }
  function show() { if (shown) return; shown = true; load(); last = performance.now(); raf = requestAnimationFrame(tick); }
  function hide() { shown = false; cancelAnimationFrame(raf); hold = 0; sound(); }
  function init() {
    s = newFlight(opt.payload * 1e3); ctrl = { mode: opt.mode, throttle: 1, pitch: 0, nudge: 0 }; mode(); draw();
    $('v-launch').addEventListener('click', e => { const b = e.target.closest('button'), d = b && b.dataset; if (!b) return;
      if (d.mode) { opt.mode = d.mode; save(); mode(); } if (d.view && sc) { sc.view = d.view; sc.user = false; mode(); } if (d.warp) { warp = +d.warp; mode(); }
      if (b.id === 'l-go') launch(); if (b.id === 'l-stage') { if (stageNow(s)) mode(); } if (b.id === 'l-reset' || b.id === 'l-again') fresh(); if (b.id === 'l-xray' && sc) { sc.xrayTo = sc.xrayTo ? 0 : 1; mode(); } if (b.id === 'l-apart' && sc) { sc.apartTo = sc.apartTo ? 0 : 1; sc.user = false; if (sc.apartTo) sc.xrayTo = 1; else sc.xrayTo = 0; mode(); }
      if (b.id === 'l-arrows') { opt.forces = !opt.forces; save(); mode(); } if (b.id === 'l-sound') { opt.sound = !opt.sound; if (opt.sound) startAudio(); mode(); } if (b.id === 'l-pause') { paused = !paused; if (sc) sc.paused = paused; b.textContent = paused ? 'Resume' : 'Pause'; } if (b.id === 'l-in' && sc) { sc.user = true; sc.dist = Math.max(14, sc.dist * .75); } if (b.id === 'l-outz' && sc) { sc.user = true; sc.dist = Math.min(4000, sc.dist * 1.33); } });
    $('l-pay').oninput = e => { opt.payload = +e.target.value; s = newFlight(opt.payload * 1e3); save(); mode(); draw(); }; $('l-thr').oninput = e => { ctrl.throttle = e.target.value / 100; $('l-thrtxt').textContent = e.target.value + '%'; };
    for (const [id, v] of [['l-left', -1], ['l-right', 1]]) { const b = $(id); b.onpointerdown = e => { hold = v; b.setPointerCapture(e.pointerId); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => hold = 0; }
    const thr = d => { const e = $('l-thr'); e.value = Math.min(100, Math.max(40, +e.value + d)); e.oninput({ target: e }); };
    addEventListener('keydown', e => { if (!shown || s.status !== 'fly' || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.id !== 'l-thr' || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; if (k === 'ArrowUp' || k === 'ArrowDown') { if (opt.mode === 'auto') return; thr(k === 'ArrowUp' ? 5 : -5); } else if ((k === 'ArrowLeft' || k === 'ArrowRight') && opt.mode === 'manual') hold = k === 'ArrowLeft' ? -1 : 1; else if (k === ' ' && opt.mode !== 'auto' && e.target.tagName !== 'BUTTON') { if (stageNow(s)) mode(); } else return; e.preventDefault(); });
    addEventListener('keyup', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') hold = 0; }); addEventListener('blur', () => hold = 0);
    const gl = $('l-gl'), pts = new Map(); let pinch = 0; gl.onpointerdown = e => { pts.set(e.pointerId, [e.clientX, e.clientY]); gl.setPointerCapture(e.pointerId); }; gl.onpointerup = gl.onpointercancel = e => { pts.delete(e.pointerId); pinch = 0; };
    gl.onpointermove = e => { const p = pts.get(e.pointerId); if (!p || !sc) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); sc.user = true; if (sc.view === 'ground' || sc.view === 'onboard') { sc.view = 'director'; mode(); } if (pts.size > 1) { const [a, b] = [...pts.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) sc.dist = Math.min(4000, Math.max(14, sc.dist * pinch / q)); pinch = q; } else { sc.az -= dx * .006; sc.el = Math.min(1.45, Math.max(-1.2, sc.el + dy * .005)); } };
    gl.addEventListener('wheel', e => { if (!sc || !(e.ctrlKey || e.metaKey)) return; e.preventDefault(); sc.user = true; sc.dist = Math.min(4000, Math.max(14, sc.dist * Math.exp(e.deltaY * .01))); }, { passive: false });
  }
  return { init, show, hide, _: { get s() { return s; }, get sc() { return sc; }, run, set warp(v) { warp = v; }, ctrl: () => ctrl } };
})();
