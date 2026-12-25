// The 3D world for the launch: a real-scale Earth and atmosphere drawn in a shader, with the rocket, pad, plume and smoke in front.
// Near scene units are meters. Its origin is the point under the rocket's engines; +y is up, +x is downrange (east).
const SKY = `precision highp float;
varying vec2 vP; uniform mat3 uCam; uniform float uTan,uAsp,uH,uD,uTime; uniform vec3 uSun;
const float R=6378137.,HR=.001254,HM=.000188; const vec3 BR=vec3(37.,86.,211.); const float BM=32.;
float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);
 return mix(mix(mix(h1(i),h1(i+e.yxx),f.x),mix(h1(i+e.xyx),h1(i+e.yyx),f.x),f.y),mix(mix(h1(i+e.xxy),h1(i+e.yxy),f.x),mix(h1(i+e.xyy),h1(i+e.yyy),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+17.1;a*=.5;}return s;}
float fb3(vec3 p){return .5*n3(p)+.3*n3(p*2.1+5.)+.2*n3(p*4.3+9.);}
float am(float m){m=max(m,0.);return 1./(m+.025*exp(-11.*m));}
vec3 toGlobe(vec3 n){float a=uD/R,c=cos(a),s=sin(a);return vec3(n.x*c+n.y*s,n.y*c-n.x*s,n.z);}
void main(){
 vec3 d=normalize(uCam*vec3(vP.x*uTan*uAsp,vP.y*uTan,-1.));
 float h=uH/R,r=1.+h,b=d.y*r,c=h*(2.+h),disc=b*b-c; bool gr=b<0.&&disc>0.; float tg=gr?c/(-b+sqrt(disc)):1e9;
 vec3 L=vec3(0.),Tr=vec3(1.); float ha=1e5/R,ca=(h-ha)*(2.+h+ha),dA=b*b-ca,cs=dot(d,uSun);
 if(dA>0.){ float s=sqrt(dA),t0=max(0.,-b-s),t1=min(-b+s,tg);
  if(t1>t0){ float pw=mix(2.2,1.,smoothstep(0.,6e4/R,h)),oR=0.,oM=0.,pR=.0597*(1.+cs*cs),g=.76,pM=.0796*(1.-g*g)/pow(1.+g*g-2.*g*cs,1.5);
   for(int i=0;i<18;i++){ float u=(float(i)+.5)/18.,t=t0+(t1-t0)*pow(u,pw),dt=(t1-t0)*pw*pow(u,pw-1.)/18.,x=c+2.*b*t+t*t,hp=max(0.,x/(sqrt(1.+x)+1.)),mu=(r*uSun.y+t*cs)/(1.+hp);
    float eR=exp(-hp/HR),eM=exp(-hp/HM),dR=eR*dt,dM=eM*dt; oR+=dR*.5;oM+=dM*.5;
    vec3 tau=BR*(oR+HR*eR*am(mu))+BM*1.1*(oM+HM*eM*am(mu)); L+=exp(-tau)*smoothstep(-.06,.03,mu)*(dR*BR*(pR+.012)+dM*BM*(pM+.01)); oR+=dR*.5;oM+=dM*.5; }
   Tr=exp(-(BR*oR+BM*1.1*oM)); } }
 vec3 bg=vec3(0.),sunT=exp(-(BR*HR+BM*1.1*HM)*am(uSun.y));
 if(gr){ vec3 n=normalize(vec3(0.,r,0.)+d*tg),q=toGlobe(n); float X=uD+atan(n.x,n.y)*R,Z=n.z*R,dist=tg*R,df=max(dot(n,uSun),0.);
  float far=smoothstep(2.2e6,3.4e6,abs(X)+abs(Z)*.6),big=(fbm(vec3(Z/1.6e5,1.7,3.))-.47)*2.4e5*smoothstep(8e3,1.2e5,abs(Z)),co=900.+(fb3(vec3(Z/5e3,0.,3.))-.5)*1500.*smoothstep(300.,4e3,abs(Z))+big;
  float wd=20.+dist*.002,near=smoothstep(wd,-wd,X-co),lag=smoothstep(wd,-wd,abs(X+5200.-900.*fb3(vec3(Z/4e3,4.,1.)))-1300.); near*=1.-lag;
  float glob=smoothstep(.5,.53,fbm(q*2.3+4.)),land=mix(near,glob,far);
  float a1=fbm(vec3(X/2600.,Z/2600.,1.)),a2=fb3(vec3(X/110.,Z/110.,2.)),a3=fb3(vec3(X/9.,Z/9.,5.)),k2=exp(-dist/9e3),k3=exp(-dist/700.),wide=fbm(q*70.);
  vec3 soil=mix(vec3(.045,.085,.03),vec3(.17,.16,.085),smoothstep(.35,.65,mix(wide,a1,exp(-dist/9e4)))); soil*=1.+(a2-.5)*1.1*k2+(a3-.5)*.8*k3; soil=mix(soil,vec3(.42,.36,.25),smoothstep(260.,20.,abs(X-co))*(1.-far));
  vec3 wn=normalize(n+vec3(fb3(vec3(X/14.+uTime*.5,Z/14.,uTime*.4))-.5,0.,fb3(vec3(X/14.,Z/14.+uTime*.4,9.))-.5)*.22*exp(-dist/5e3)+vec3(n3(vec3(X/900.,Z/900.,2.))-.5,0.,n3(vec3(X/900.,Z/900.,7.))-.5)*.05*exp(-dist/8e4));
  vec3 rf=reflect(d,wn); float fr=.02+.98*pow(1.-max(dot(-d,wn),0.),5.),sp=pow(max(dot(rf,uSun),0.),mix(260.,70.,smoothstep(1e3,3e5,dist)));
  vec3 sea=vec3(.004,.022,.05)*df*2.+min(fr,.5)*vec3(.12,.24,.42)+sp*sunT*1.7;
  bg=mix(sea,soil*(df*sunT*3.2+vec3(.12,.17,.26)*smoothstep(-.1,.3,uSun.y)),land); }
 else { vec3 sd=d*150.,id=floor(sd); float st=h1(id+3.); if(st>.9965){float z=length(fract(sd)-.5);bg+=vec3(.9,.95,1.)*smoothstep(.28,0.,z)*(st-.9965)*170.;}
  bg+=vec3(1.,.95,.85)*(smoothstep(.99995,.999975,cs)*40.+pow(max(cs,0.),900.)*.7+pow(max(cs,0.),60.)*.05); }
 float hc=4200./R,cc=(h-hc)*(2.+h+hc),dc=b*b-cc,tc=-1.; if(cc>0.){if(b<0.&&dc>0.)tc=cc/(-b+sqrt(dc));}else if(!gr)tc=-b+sqrt(dc);
 if(tc>0.&&tc<tg){ vec3 n=normalize(vec3(0.,r,0.)+d*tc),q=toGlobe(n); float ds=tc*R,base=fbm(q*34.+2.),det=fbm(q*820.),site=smoothstep(3e3,3e4,length(vec2(uD+atan(n.x,n.y)*R,n.z*R)));
  float v=base*.62+det*.38,de=smoothstep(.5,.66,v-.05*(1.-site)); de*=exp(-(cc>0.?0.:ds/1.6e5)); float sh=clamp(.5+(v-(fbm((q+uSun*.0006)*820.)*.38+base*.62))*5.,0.,1.);
  float mu=max(dot(n,uSun),0.); vec3 cl=(mix(.42,1.,sh)*sunT*mu*1.9+vec3(.16,.2,.28)*smoothstep(-.1,.3,uSun.y)); bg=mix(bg,cl,de*.92*smoothstep(0.,1500.,ds)); }
 vec3 col=L*17.+bg*Tr; col=1.-exp(-col*1.25); col=pow(col,vec3(.4545)); col+=(h1(vec3(gl_FragCoord.xy,uTime))-.5)/200.; gl_FragColor=vec4(col,1.); }`;

// Quality levels: [rocket pixels, sky pixels] per CSS pixel, and how much smoke. The sky costs most, so it shrinks first.
const LEVELS = [[1.5, 1.5, 1], [2, .8, .6], [1.5, .6, .5], [1.2, .45, .4], [1, .35, .3]];
class LaunchScene {
  constructor(canvas) {
    const g = this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); g.autoClear = false; g.outputEncoding = THREE.sRGBEncoding; g.toneMapping = THREE.ACESFilmicToneMapping; g.toneMappingExposure = 1.05;
    this.level = matchMedia('(pointer:coarse)').matches ? 1 : 0; this.pace = { t: 0, n: 0, skip: 20, was: 0, lock: false }; this.time = 0; this.sun = new THREE.Vector3(.5, .4, .72).normalize();
    this.sky = new THREE.Scene(); this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.u = { uCam: { value: new THREE.Matrix3() }, uTan: { value: 1 }, uAsp: { value: 1 }, uH: { value: 10 }, uD: { value: 0 }, uTime: { value: 0 }, uSun: { value: this.sun } };
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: SKY })); quad.frustumCulled = false; this.sky.add(quad);
    this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.copy = new THREE.Scene(); const cp = new THREE.Mesh(quad.geometry, new THREE.ShaderMaterial({ uniforms: { t: { value: this.rt.texture } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 vU;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,vU).rgb,1.);}' })); cp.frustumCulled = false; this.copy.add(cp);
    this.sc = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(42, 1, .6, 9e4);
    this.key = new THREE.DirectionalLight(0xfff1dc, 2.6); this.key.position.copy(this.sun); this.amb = new THREE.HemisphereLight(0xa9c8ff, 0x6b6a5c, .85); this.fire = new THREE.PointLight(0xff9a45, 0, 260, 1.6); this.sc.add(this.key, this.amb, this.fire);
    this.drift = []; this.view = 'director'; this.az = -.55; this.el = .03; this.dist = 125; this.focus = 36; this.user = false; this.xray = 0; this.apart = 0; this.xrayTo = 0; this.apartTo = 0; this.shake = 0;
    this.textures(); this.buildPad(); this.buildSmoke(); this.reset();
  }
  textures() {
    const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
    this.tHull = cv(1024, 2048, (x, w, h) => { x.fillStyle = '#f3f4f6'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(40,50,80,.13)'; x.lineWidth = 2; for (let y = 90; y < h; y += 128) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
      x.fillStyle = '#1d3fb5'; x.fillRect(0, 60, w, 70); x.fillStyle = '#d2301a'; x.fillRect(0, 142, w, 14); x.fillStyle = '#12172e'; x.fillRect(0, h - 90, w, 90);
      x.font = '700 250px B612, Verdana, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center'; for (const u of [0, .5, 1]) { x.save(); x.translate(w * u, h * .46); x.scale(.34, 1); x.rotate(-Math.PI / 2); x.fillStyle = '#1d3fb5'; x.fillText('MAX Q', 0, 0); x.restore(); }
      const g = x.createLinearGradient(0, h, 0, h * .55); g.addColorStop(0, 'rgba(30,28,30,.55)'); g.addColorStop(1, 'rgba(30,28,30,0)'); x.fillStyle = g; x.fillRect(0, h * .55, w, h * .45); });
    this.tFair = cv(512, 512, (x, w, h) => { x.fillStyle = '#f7f8fa'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d3fb5'; x.fillRect(0, h - 60, w, 26); x.strokeStyle = 'rgba(40,50,80,.2)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h); });
    this.tPuff = cv(256, 256, x => { for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 74 * Math.sqrt(i / 46), X = 128 + r * Math.cos(a), Y = 128 + r * Math.sin(a), g = x.createRadialGradient(X, Y, 0, X, Y, 46); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } });
    this.tGlow = cv(256, 256, x => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,225,170,.75)'); g.addColorStop(.45, 'rgba(255,150,70,.2)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  }
  std(color, rough = .5, metal = 0, more) { return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...more }); }
  mesh(geo, mat, parent, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; }
  buildPad() {
    const p = this.pad = new THREE.Group(); this.sc.add(p); const con = this.std(0x9b9a94, .95), dark = this.std(0x2b2d33, .9), steel = this.std(0x59627a, .6, .4), red = this.std(0xa8382a, .7, .2), white = this.std(0xe6e8ec, .6);
    const box = (w, h, d, x, y, z, m, par = p) => this.mesh(new THREE.BoxGeometry(w, h, d), m, par, x, y, z);
    box(150, 1, 110, 0, -.1, 0, con); box(60, 1.2, 12, 30, 0, 0, dark); box(60, 1.2, 12, -30, 0, 0, dark); box(420, .5, 11, -270, .1, 34, dark);
    for (const [x, z] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) box(2, 5, 2, x, 2.6, z, steel); this.mesh(new THREE.TorusGeometry(4.6, .9, 10, 36), steel, p, 0, 5, 0).rotation.x = Math.PI / 2;
    const tw = this.tower = new THREE.Group(); p.add(tw); tw.position.set(-17, 0, -5); const bars = [], add = (a, b, t) => bars.push([a, b, t]), H = 78, W = 4;
    for (const [x, z] of [[-W, -W], [W, -W], [-W, W], [W, W]]) add([x, 0, z], [x, H, z], .7);
    for (let y = 0; y < H; y += 6) for (const [a, b] of [[[-W, -W], [W, -W]], [[W, -W], [W, W]], [[W, W], [-W, W]], [[-W, W], [-W, -W]]]) { add([a[0], y + 6, a[1]], [b[0], y + 6, b[1]], .4); add([a[0], y, a[1]], [b[0], y + 6, b[1]], .28); }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), red, bars.length), q = new THREE.Object3D(); bars.forEach(([a, b, t], i) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); q.position.copy(A).add(B).multiplyScalar(.5); q.scale.set(t, t, A.distanceTo(B)); q.up.set(.01, 1, .02); q.lookAt(B); q.updateMatrix(); im.setMatrixAt(i, q.matrix); }); im.frustumCulled = false; tw.add(im);
    this.arms = [30, 50, 62].map(y => { const a = new THREE.Group(); a.position.set(4, y, 3); tw.add(a); box(11.5, 1.3, 1.6, 5.7, 0, 1.5, steel, a); return a; }); box(1, 26, 1, 0, H + 13, 0, white, tw);
    for (const [x, z] of [[-62, -48], [62, -48], [-62, 50]]) { this.mesh(new THREE.CylinderGeometry(.5, 1.5, 105, 8), steel, p, x, 52, z); this.mesh(new THREE.CylinderGeometry(.6, .6, 16, 8), white, p, x, 112, z); }
    for (const [x, z, r] of [[95, -70, 10], [128, -78, 10], [-110, -76, 8]]) { this.mesh(new THREE.SphereGeometry(r, 28, 18), white, p, x, r + 3, z); this.mesh(new THREE.CylinderGeometry(r * .5, r * .6, r, 12), steel, p, x, 3, z); }
    box(70, 26, 44, -330, 13, -40, white); box(70, 4, 44.5, -330, 24, -40, this.std(0x1d3fb5, .7)); box(30, 9, 18, -240, 4.5, -60, white); this.mesh(new THREE.CylinderGeometry(9, 9, 12, 24), white, p, 70, 52, -95); this.mesh(new THREE.CylinderGeometry(2, 3, 46, 10), steel, p, 70, 23, -95);
  }
  buildRocket() {
    const v = this.veh = new THREE.Group(), P = this.P = 25; v.position.y = P + 5; this.sc.add(v); const G = () => { const g = new THREE.Group(); g.position.y = -P; v.add(g); return g; }; this.g1 = G(); this.gE = new THREE.Group(); this.g1.add(this.gE); this.g2 = G(); this.gP = G(); this.half = [G(), G()];
    const shell = (o) => { const m = this.std(0xffffff, .42, .05, o); this.shells.push(m); return m; }; this.shells = []; const cyl = (r1, r2, h, y, m, par, open = false, n = 48) => { const c = this.mesh(new THREE.CylinderGeometry(r1, r2, h, n, 1, open), m, par, 0, y, 0); c.rotation.y = Math.PI; return c; };
    const metal = this.std(0xb7bcc8, .35, .75), black = this.std(0x15171d, .7, .2), nozzle = this.std(0x4a4d58, .4, .8, { side: THREE.DoubleSide, emissive: 0xff5a1c, emissiveIntensity: 0 }); this.nozzle = nozzle;
    cyl(1.85, 1.85, 40, 22, shell({ map: this.tHull, side: THREE.DoubleSide }), this.g1, true); const inter = shell({ side: THREE.DoubleSide }); inter.color.set(0x1b2036); cyl(1.86, 1.86, 5.4, 44.7, inter, this.g1, true); cyl(1.8, 1.8, .3, 42, metal, this.g1);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, f = this.mesh(new THREE.BoxGeometry(1.7, 1.4, .22), black, this.g1, Math.sin(a) * 2.6, 45.6, Math.cos(a) * 2.6); f.rotation.y = a + Math.PI / 2; const l = this.mesh(new THREE.BoxGeometry(.95, 10, .5), black, this.g1, Math.sin(a) * 2, 7, Math.cos(a) * 2); l.rotation.y = a; }
    const bell = (r, h) => { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push(new THREE.Vector2(r * (.32 + .68 * Math.pow(t, .62)), -h * t)); } return new THREE.LatheGeometry(p, 24); };
    cyl(1.8, 1.7, 1.2, 1.6, black, this.gE); const b1 = bell(.5, 1.6); for (let i = 0; i < 9; i++) { const a = i * Math.PI / 4, r = i < 8 ? 1.22 : 0; this.mesh(b1, nozzle, this.gE, Math.sin(a) * r, 1.1, Math.cos(a) * r); }
    cyl(1.85, 1.85, 9.4, 52.3, shell({ side: THREE.DoubleSide }), this.g2, true); cyl(1.75, 1.5, .9, 47.4, black, this.g2); this.mesh(bell(1.25, 3.1), nozzle, this.g2, 0, 47, 0); cyl(1.9, 1.86, .5, 57, metal, this.g2);
    // Tanks: colored propellant that drains as you burn it
    const liq = (c) => this.std(c, .3, 0, { emissive: c, emissiveIntensity: .25 }), fuel = liq(0xd2301a), lox = liq(0x3f8cff), tank = (r, y, h, m, par) => { const t = cyl(r, r, 1, 0, m, par); t.userData = { y, h }; return t; };
    this.tanks = [[tank(1.6, 4, 13.5, fuel, this.g1), 1], [tank(1.6, 18.6, 22, lox, this.g1), 1], [tank(1.6, 48.3, 3.1, fuel, this.g2), 2], [tank(1.6, 51.9, 4.6, lox, this.g2), 2]];
    // Payload: a satellite with folding panels
    const gold = this.std(0xd9a441, .35, .7), blue = this.std(0x1b2f7a, .3, .4); this.mesh(new THREE.BoxGeometry(2, 3.4, 2), gold, this.gP, 0, 60.2, 0); this.mesh(new THREE.CylinderGeometry(.8, 1.2, 1, 20), metal, this.gP, 0, 58, 0); const dish = this.mesh(new THREE.SphereGeometry(.95, 24, 10, 0, 7, 0, 1.1), this.std(0xf2f3f6, .4, 0, { side: THREE.DoubleSide }), this.gP, 0, 63.1, 0); dish.rotation.x = Math.PI;
    this.wings = [-1, 1].map(k => { const w = new THREE.Group(); w.position.set(k * 1, 60.2, 0); this.gP.add(w); for (let i = 0; i < 4; i++) this.mesh(new THREE.BoxGeometry(1.9, 2.4, .08), blue, w, k * (1.3 + i * 2), 0, 0); w.scale.x = .06; return w; });
    const pr = [[1.9, 57.2], [2.6, 59], [2.6, 65.2], [2.5, 66.6], [2.15, 68.2], [1.55, 69.7], [.75, 70.9], [.01, 71.3]].map(q => new THREE.Vector2(...q)); this.fairMat = shell({ map: this.tFair, side: THREE.DoubleSide, emissive: 0xff4a12, emissiveIntensity: 0 }); this.half.forEach((g, i) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pr, 32, i ? Math.PI : 0, Math.PI), this.fairMat); g.add(m); });
    // Plumes, glow and the vapor cone
    const mk = n => this.plumeMesh(n, v);
    this.plume = [mk(3), mk(4)]; this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tGlow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); v.add(this.glow);
    this.vapor = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 11, 13, 48, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 } }, vertexShader: 'varying float vS;varying vec3 vN,vV;void main(){vS=uv.y;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'precision highp float;varying float vS;varying vec3 vN,vV;uniform float uA;void main(){float e=1.-abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(vec3(1.),uA*smoothstep(0.,.75,vS)*(.25+.75*e));}' })); this.vapor.position.y = 57 - P; v.add(this.vapor);
    // Force arrows
    this.arrows = {}; for (const [k, c] of [['thrust', 0x2f6bff], ['weight', 0xffffff], ['drag', 0xff4422]]) { const a = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false, depthTest: false, transparent: true }); a.shaft = this.mesh(new THREE.CylinderGeometry(.42, .42, 1, 12), m, a); a.tip = this.mesh(new THREE.ConeGeometry(1.25, 3, 18), m, a); a.renderOrder = 9; a.shaft.renderOrder = a.tip.renderOrder = 9; this.sc.add(a); a.visible = false; this.arrows[k] = a; }
  }
  plumeMesh(n, v) {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uL: { value: 40 }, uR: { value: 1.6 }, uS: { value: .5 }, uTp: { value: 1 }, uT: { value: 0 }, uA: { value: 0 }, uDi: { value: 1 }, uF: { value: 1.4 }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() } },
      vertexShader: 'varying float vS;varying vec3 vN,vV;uniform float uL,uR,uS,uTp,uT;void main(){float s=.5-position.y;vS=s;float w=1.+.05*sin(s*34.-uT*46.)*s;float r=uR*(1.+uS*pow(s,.62))*mix(1.,sqrt(max(0.,1.-s*s)),uTp)*w;vec4 m=modelViewMatrix*vec4(position.x*r,-s*uL,position.z*r,1.);vN=normalize(normalMatrix*vec3(position.x,0.,position.z));vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'precision highp float;varying float vS;varying vec3 vN,vV;uniform float uT,uA,uDi,uF;uniform vec3 uC1,uC2;float h(float x){return fract(sin(x*91.7)*437.5);}float n(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}void main(){float rim=pow(abs(dot(normalize(vN),normalize(vV))),1.7);float a=rim*pow(max(0.,1.-vS),uF)*(.72+.4*n(vS*17.-uT*38.));a*=1.+uDi*1.6*pow(.5+.5*cos(vS*62.),5.)*exp(-vS*5.);gl_FragColor=vec4(mix(uC1,uC2,smoothstep(0.,.55,vS))*a*uA,1.);}' });
      const c = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 40, true), m); c.frustumCulled = false; c.renderOrder = n; v.add(c); return c;
  }
  arrow(k, from, dir, len, on) { const a = this.arrows[k]; a.visible = on && len > .8; if (!a.visible) return; a.position.copy(from); a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); const s = Math.max(.5, len - 3); a.shaft.scale.y = s; a.shaft.position.y = s / 2; a.tip.position.y = s + 1.4; a.end = from.clone().addScaledVector(dir, s + 4); }
  buildSmoke() {
    const N = this.N = 1500, g = new THREE.BufferGeometry(); this.pt = []; this.head = 0; for (const [k, n] of [['position', 3], ['aS', 1], ['aA', 1], ['aH', 1], ['aR', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * n), n).setUsage(THREE.DynamicDrawUsage));
    this.smoke = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uM: { value: this.tPuff }, uK: { value: 1 }, uSun: { value: new THREE.Vector2(.5, .6) }, uB: { value: 1 } },
      vertexShader: 'attribute float aS,aA,aH,aR;varying float vA,vH,vR;uniform float uK;void main(){vA=aA;vH=aH;vR=aR;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;float s=aS*uK/max(1.,-m.z);gl_PointSize=min(s,900.);vA*=smoothstep(1500.,500.,s)*step(.001,aA);if(aA<=.001)gl_Position=vec4(2.,2.,2.,1.);}',
      fragmentShader: 'precision highp float;varying float vA,vH,vR;uniform sampler2D uM;uniform vec2 uSun;uniform float uB;void main(){vec2 p=gl_PointCoord-.5;float c=cos(vR),s=sin(vR);float a=texture2D(uM,mat2(c,s,-s,c)*p+.5).a;float l=clamp(.72+dot(p,vec2(uSun.x,-uSun.y))*.95,0.,1.2);vec3 col=mix(vec3(.42,.45,.52),vec3(1.,.97,.92),l)*uB;col=mix(col,mix(vec3(1.,.32,.06),vec3(1.,.86,.5),vH),clamp(vH*1.5,0.,1.));gl_FragColor=vec4(col,a*vA);}' })); this.smoke.frustumCulled = false; this.smoke.renderOrder = 2; this.sc.add(this.smoke);
  }
  smokeStep(dt, sdt, ox, oy) {
    const g = this.smoke.geometry.attributes, pos = g.position.array, st = Math.max(dt, Math.min(sdt, .2)) * (this.paused ? 0 : 1); let i = 0; for (let k = 0; k < this.N; k++) { const p = this.pt[k]; if (!p || p.l <= 0) { g.aA.array[k] = 0; continue; } p.l -= st; const dr = Math.exp(-st * .55); p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr + st * 1.1; p.x += p.vx * st; p.y += p.vy * st; p.z += p.vz * st; p.s += p.g * st * (.35 + .65 * p.l / p.L); if (p.y < p.s * .22) p.y = p.s * .22; p.h = Math.max(0, p.h - st * .32); pos[k * 3] = p.x - ox; pos[k * 3 + 1] = p.y - oy; pos[k * 3 + 2] = p.z; const f = p.l / p.L; g.aS.array[k] = p.s * 1.9; g.aA.array[k] = p.a * Math.min(1, f * 1.7) * Math.min(1, (1 - f) * 14 + .2); g.aH.array[k] = p.h; g.aR.array[k] = p.r; i++; }
    for (const k in g) g[k].needsUpdate = true; this.smoke.visible = i > 0;
  }
  puff(x, y, z, vx, vy, vz, size, grow, life, alpha, hot = 0) { this.pt[this.head] = { x, y, z, vx, vy, vz, s: size, g: grow, l: life, L: life, a: alpha, h: hot, r: Math.random() * 6.3 }; this.head = (this.head + 1) % this.N; }
  reset() {
    for (const o of this.drift) this.sc.remove(o.o); this.drift = []; if (this.veh) { this.sc.remove(this.veh); this.veh.traverse(o => { o.geometry && o.geometry.dispose(); }); for (const k in this.arrows) this.sc.remove(this.arrows[k]); }
    this.buildRocket(); this.pt = []; this.head = 0; this.seen = {}; this.last = null; this.boom = 0; this.orbitT = 0; this.user = false; this.focus = 36; this.az = -.55; this.el = .03; this.dist = 125; this.emit = 0; this.flash = 0;
  }
  assemble() { this.apart = this.apartTo = 0; this.gE.position.y = 0; for (const g of [this.g2, this.gP, ...this.half]) g.position.set(0, -this.P, 0); }
  loose(o, v, spin) { this.sc.attach(o); this.drift.push({ o, v, spin, t: 0 }); }
  event(id, s) {
    const ax = new THREE.Vector3(Math.sin(s.pitch), Math.cos(s.pitch), 0);
    if (id === 'sep') { this.loose(this.g1, ax.clone().multiplyScalar(-5), new THREE.Vector3(.02, 0, .035)); this.flash = .5; }
    if (id === 'fair') this.half.forEach((h, i) => this.loose(h, new THREE.Vector3(ax.y, -ax.x, 0).multiplyScalar(i ? -7 : 7).addScaledVector(ax, -1), new THREE.Vector3(.1, 0, i ? .35 : -.35)));
    if (id === 'broken') { this.flash = 1.6; const rnd = k => (Math.random() - .5) * k, d = new THREE.Vector3(Math.sin(s.flight), Math.cos(s.flight), 0);
      for (const o of [this.g1, this.g2, ...this.half, this.gP]) if (o.parent === this.veh) this.loose(o, new THREE.Vector3(rnd(26), rnd(26), rnd(26)).addScaledVector(d, -8), new THREE.Vector3(rnd(2.4), rnd(1), rnd(2.4)));
      const m = this.std(0xd9dce4, .5, .3, { side: THREE.DoubleSide }); for (let i = 0; i < 46; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.4 + Math.random() * 3, .1, .4 + Math.random() * 4), m); b.position.set(rnd(6), 10 + Math.random() * 50, rnd(6)); this.sc.add(b); this.drift.push({ o: b, v: new THREE.Vector3(rnd(80), rnd(80), rnd(80)), spin: new THREE.Vector3(rnd(9), rnd(9), rnd(9)), t: 0 }); }
      for (let i = 0; i < 260; i++) { const a = Math.random() * 6.28, z = rnd(2), q = Math.sqrt(Math.max(0, 1 - z * z)), sp = 12 + Math.random() * 46; this.puff(s.down + rnd(8) + ax.x * (Math.random() * 60), s.h + 8 + ax.y * (Math.random() * 60), rnd(8), Math.cos(a) * q * sp, z * sp, Math.sin(a) * q * sp, 9 + Math.random() * 14, 13, 3 + Math.random() * 7, .75, .75 + Math.random() * .4); } this.veh.visible = false; }
  }
  // Drop a level when frames run slow. If that doesn't help (a phone in low-power mode is capped at 30 fps), go back and stop trying.
  tune(dt) {
    const p = this.pace; if (p.lock) return; if (p.skip > 0) { p.skip--; return; } p.t += dt; if (++p.n < 40) return; const avg = p.t / p.n; p.t = p.n = 0;
    if (p.was) { if (avg > p.was * .9) { this.level--; p.lock = true; return; } p.was = 0; } if (avg > .022 && this.level < LEVELS.length - 1) { p.was = avg; this.level++; p.skip = 10; }
  }
  frame(s, dt, sdt, opt) {
    this.time += dt; const c = this.gl.domElement, W = c.clientWidth, H = c.clientHeight, dn = Math.PI / 180; if (!W || !H) return;
    const lv = this.fit(dt, W, H);
    for (const e of s.events) if (!this.seen[e.id]) { this.seen[e.id] = 1; this.event(e.id, s); } if (s.status === 'broken' && !this.seen.broken) { this.seen.broken = 1; this.event('broken', s); }
    const live = s.status === 'fly' && s.lit, thr = live && s.T > 0 ? s.throttle : 0, ax = new THREE.Vector3(Math.sin(s.pitch), Math.cos(s.pitch), 0), pad = s.status === 'pad';
    // Vehicle
    const ease = (k, to, r) => this[k] += (to - this[k]) * Math.min(1, dt * r); ease('xray', this.xrayTo, 5); ease('apart', pad ? this.apartTo : 0, 4); const A = this.apart;
    this.veh.rotation.z = -s.pitch; for (const m of this.shells) { const o = 1 - .84 * this.xray; m.opacity = o; const tr = o < .98; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; } }
    if (pad) { this.gE.position.y = -3 * A; this.g2.position.y = -this.P + 9 * A; this.gP.position.y = -this.P + 17 * A; this.half.forEach((h, i) => h.position.set((i ? -1 : 1) * 7 * A, -this.P + 17 * A, 0)); this.veh.position.y = this.P + 5 + 5 * A; this.tower.visible = A < .06; } else { this.veh.position.y = this.P + 5; this.tower.visible = true; }
    for (const [t, st] of this.tanks) { const f = st === 1 ? s.prop1 / LV.s1.prop : s.prop2 / LV.s2.prop, h = Math.max(.01, t.userData.h * f); t.scale.y = h; t.position.y = t.userData.y + h / 2; t.visible = this.xray > .03 && f > .002; }
    this.fairMat.emissiveIntensity = Math.min(.8, Math.max(0, s.heat - 9000) / 34000); this.nozzle.emissiveIntensity += ((thr ? .9 : 0) - this.nozzle.emissiveIntensity) * Math.min(1, dt * 2);
    this.arms.forEach(a => a.rotation.y += ((pad ? 0 : 1.45) - a.rotation.y) * Math.min(1, dt * 1.6));
    // Plume: a tight orange flame in thick air, a vast faint fan in vacuum
    const vac = 1 - Math.pow(Math.min(1, s.pAir / 101325), .32), two = s.stage === 2, y0 = (two ? 43.9 : -.5) - this.P, fl = .94 + .06 * Math.sin(this.time * 71) + Math.random() * .04; const [p1, p2] = this.plume, set = (p, L, R, S, tp, al, di, f, c1, c2) => { const u = p.material.uniforms; u.uL.value = L * fl; u.uR.value = R; u.uS.value = S; u.uTp.value = tp; u.uA.value = al * (thr ? .55 + .45 * thr : 0); u.uDi.value = di; u.uF.value = f; u.uC1.value.setRGB(...c1); u.uC2.value.setRGB(...c2); u.uT.value = this.time; p.position.y = y0; p.visible = thr > 0; };
    const mix = (a, b) => a + (b - a) * vac; if (two) { set(p1, 46, 1.15, 9, 0, .5, 0, 2.4, [.55, .7, 1], [.16, .22, .5]); set(p2, 15, 1, 1.6, 0, 1.1, .5, 2, [1, .92, .85], [.5, .45, .8]); }
    else { const n = .6 + .4 * thr; set(p1, mix(58, 120) * n, mix(1.9, 2.2), mix(.55, 11), 1 - vac, mix(1.15, .62), 0, mix(.9, 2), [1, mix(.5, .62), mix(.16, .42)], [mix(1, .5), mix(.24, .28), mix(.04, .3)]); set(p2, mix(36, 46) * n, 1.5, mix(.12, 3), 1 - vac, mix(1.7, 1), 1 - vac, 1.1, [1, .93, .74], [1, .6, .22]); }
    this.glow.position.set(0, y0 - 2, 0); this.flash = Math.max(0, this.flash - dt); const gs = (two ? 14 : 34) * (thr ? .7 + .3 * thr : 0) * fl; this.glow.scale.setScalar(Math.max(.001, gs)); this.glow.visible = gs > 0; this.glow.material.opacity = two ? .7 : .85 - .3 * vac;
    this.fire.intensity = thr ? (two ? 2 : 7) * fl : this.flash * 14; this.fire.position.copy(ax).multiplyScalar(two ? 34 : -12).add(new THREE.Vector3(0, 5, 0)); this.vapor.material.uniforms.uA.value = Math.exp(-(((s.mach - .985) / .055) ** 2)) * Math.min(1, s.q / 16000) * .75 * (.8 + .2 * Math.sin(this.time * 23)); this.vapor.visible = this.vapor.material.uniforms.uA.value > .01 && !two;
    // Smoke in pad coordinates
    if (thr && !two && sdt > 0) { const bx = s.down, by = s.h + 5; if (s.h < 260) { this.emit += sdt * 170 * lv[2] * (1 - s.h / 300); for (; this.emit > 1; this.emit--) { const side = Math.random() < .72 ? (Math.random() < .5 ? 1 : -1) : 0, a = Math.random() * 6.28, sp = 26 + Math.random() * 40; const vx = side ? side * sp * 1.25 : Math.cos(a) * sp * .8, vz = side ? (Math.random() - .5) * 24 : Math.sin(a) * sp * .8; this.puff(bx + Math.sign(vx) * 6, 3 + Math.random() * 3, vz * .15, vx, 3 + Math.random() * 7, vz, 9 + Math.random() * 6, 5.5, 9 + Math.random() * 9, .62, side ? .22 : .1); } }
      if (s.h > 60 && s.h < 26000) { const b = this.last || { x: bx, y: by }, n = Math.min(14, Math.max(1, Math.round(Math.hypot(bx - b.x, by - b.y) / 9))), th = Math.max(0, 1 - s.h / 26000); this.tr = (this.tr || 0) + Math.min(n, 1 + sdt * 70 * lv[2]); for (; this.tr > 1; this.tr--) { const f = Math.random(), L = 46 + Math.random() * 14; this.puff(b.x + (bx - b.x) * f - ax.x * L, b.y + (by - b.y) * f - ax.y * L, (Math.random() - .5) * 3, (Math.random() - .5) * 5 - ax.x * 12, (Math.random() - .5) * 5 - ax.y * 12, (Math.random() - .5) * 5, 6 + 5 * (1 - th), 5 + 10 * (1 - th), 9, .42 * th + .06, .12 * th); } } this.last = { x: bx, y: by }; }
    this.smokeStep(dt, sdt, s.down, s.h);
    // Detached parts
    const acc = live && two ? s.T / s.m : 0; for (const o of this.drift) { const t = this.paused ? 0 : (s.status === 'broken' ? dt * .55 : Math.min(sdt || dt * .3, .3)); o.t += t; if (s.status === 'broken') { o.v.y -= 9.8 * t * .5; o.v.multiplyScalar(Math.exp(-t * .25)); } else o.v.addScaledVector(ax, -acc * t); o.o.position.addScaledVector(o.v, t); o.o.rotation.x += o.spin.x * t; o.o.rotation.y += o.spin.y * t; o.o.rotation.z += o.spin.z * t; o.o.visible = o.o.position.length() < 9000; }
    if (s.status === 'orbit') { this.orbitT += dt; const w = Math.min(1, Math.max(0, (this.orbitT - 2.5) / 5)), e = w * w * (3 - 2 * w); this.wings.forEach(q => q.scale.x = .06 + .94 * e); this.gP.position.y = -this.P + 9 * Math.min(1, Math.max(0, (this.orbitT - 1) / 6)); }
    this.pad.position.set(-s.down, -s.h, 0); this.pad.visible = s.h < 45000 && Math.abs(s.down) < 80000;
    // Forces, drawn to one scale: 20 m of arrow per g
    const on = opt.forces && s.status === 'fly' && this.view !== 'onboard', k = 20 / (s.m * LV.g0), mid = two ? 52 : 30, at = y => ax.clone().multiplyScalar(y - this.P).add(new THREE.Vector3(0, this.P + 5, 0)), vd = new THREE.Vector3(-Math.sin(s.flight), -Math.cos(s.flight), 0);
    this.arrow('thrust', at(two ? 47 : 1).add(new THREE.Vector3(0, 0, 3.2)), ax, s.T * k, on); this.arrow('weight', at(mid).add(new THREE.Vector3(0, 0, 3.2)), new THREE.Vector3(0, -1, 0), s.W * k, on); this.arrow('drag', at(two ? 58 : 71), vd, s.D * k * 5, on && s.h < 9e4);
    // Light changes as the air thins
    const thin = Math.exp(-s.h / 16000); this.amb.intensity = .3 + .6 * thin; this.amb.color.setRGB(.55 + .1 * thin, .7 + .08 * thin, 1); this.amb.groundColor.setRGB(.28 + .14 * thin, .4, .62 - .26 * thin); this.key.intensity = 3.1 - .5 * thin; this.smoke.material.uniforms.uB.value = .98;
    // Camera
    const cam = this.cam; let fov = 42, v = this.view; const tgt = new THREE.Vector3(); if ((v === 'ground' && (s.h > 26000 || s.status === 'broken')) || (v === 'onboard' && s.status === 'broken')) v = 'director';
    const D = pad ? (this.apartTo ? [-.42, .1, 128, 42] : [-.55, .03, 118, 37]) : s.status === 'broken' ? [-.5, .12, 175, 30] : s.status === 'orbit' ? [-.55 + this.orbitT * .03, .24, 30, 61] : s.stage === 1 ? (s.t < 14 ? [-.62, -.02, 142, 22] : s.h < 14000 ? [-.95, .08, 135, 24] : [-1.2, .3, 150, 25]) : s.t < s.relight + 5 ? [-.7, .22, 105, 48] : [-1.0, .4, 62, 55];
    if (!this.user) { const r = pad ? 2.2 : .55; this.az += (D[0] - this.az) * Math.min(1, dt * r); this.el += (D[1] - this.el) * Math.min(1, dt * r); this.dist += (D[2] * (W < H ? (s.status === 'orbit' ? 1.8 : 1.35) : 1) * (v === 'wide' ? 4.5 : 1) - this.dist) * Math.min(1, dt * r); } this.focus += (D[3] - this.focus) * Math.min(1, dt * 1.2);
    tgt.copy(at(this.focus)); cam.up.set(0, 1, 0); this.shake += ((live && !two ? .12 + s.q / 60000 : 0) * (s.h < 5e4 ? 1 : .2) - this.shake) * Math.min(1, dt * 3); const sh = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : this.shake + this.flash * 1.5;
    if (v === 'ground') { cam.position.set(-s.down - 260, 4 - s.h, 520); fov = Math.min(42, Math.max(1.6, 2 * Math.atan(48 / cam.position.distanceTo(tgt)) / dn)); }
    else if (v === 'onboard') { const q = new THREE.Vector3(-2.6, (two ? 55 : 41) - this.P, 3.4).applyEuler(this.veh.rotation).add(this.veh.position); cam.position.copy(q); tgt.copy(new THREE.Vector3(1.5, (two ? 0 : -25) - this.P, -1).applyEuler(this.veh.rotation).add(this.veh.position)); cam.up.copy(new THREE.Vector3(-.6, 0, .8).applyEuler(this.veh.rotation)); fov = 72; }
    else cam.position.set(Math.sin(this.az) * Math.cos(this.el), Math.sin(this.el), Math.cos(this.az) * Math.cos(this.el)).multiplyScalar(this.dist).add(tgt);
    if (v !== 'onboard') cam.position.y = Math.max(cam.position.y, 2.2 - s.h); const js = sh * (v === 'ground' ? .1 : .35); tgt.x += (Math.random() - .5) * js; tgt.y += (Math.random() - .5) * js; cam.lookAt(tgt); cam.fov = fov; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.draw(W, H, fov, lv, s.down, s.h);
  }
  draw(W, H, fov, lv, ox, oy) {
    const cam = this.cam, dn = Math.PI / 180;
    this.smoke.material.uniforms.uK.value = H * this.ratio / Math.tan(fov * dn / 2) / 2; const sv = this.sun.clone().transformDirection(cam.matrixWorldInverse); this.smoke.material.uniforms.uSun.value.set(sv.x, sv.y);
    const u = this.u; u.uCam.value.setFromMatrix4(cam.matrixWorld); u.uTan.value = Math.tan(fov * dn / 2); u.uAsp.value = W / H; u.uH.value = Math.max(1.5, oy + cam.position.y); u.uD.value = ox + cam.position.x; u.uTime.value = this.time % 1000;
    if (lv[1] < this.ratio) { this.gl.setRenderTarget(this.rt); this.gl.render(this.sky, this.flat); this.gl.setRenderTarget(null); this.gl.clear(); this.gl.render(this.copy, this.flat); } else { this.gl.clear(); this.gl.render(this.sky, this.flat); } this.gl.clearDepth(); this.gl.render(this.sc, cam);
  }
  fit(dt, W, H) {
    this.tune(dt); const lv = LEVELS[this.level]; this.ratio = Math.min(devicePixelRatio || 1, lv[0]); const key = [W, H, this.level, this.ratio].join(); if (this.size !== key) { this.size = key; this.gl.setPixelRatio(this.ratio); this.gl.setSize(W, H, false); this.rt.setSize(Math.ceil(W * lv[1]), Math.ceil(H * lv[1])); } return lv;
  }
  screen(v) { const p = v.clone().project(this.cam), c = this.gl.domElement; return p.z > 1 ? null : [(p.x + 1) / 2 * c.clientWidth, (1 - p.y) / 2 * c.clientHeight]; }
  part(g, y, x = 0) { return g.localToWorld(new THREE.Vector3(x, y, 0)); }
}
