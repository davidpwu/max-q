// Nozzles and machine parts: problems, lesson numbers, challenge solutions, extreme inputs.
const m=require(require('path').join(__dirname, '..')+'/math.js'),d=require('path').join(__dirname, '..');const p=(a,b,s)=>+(a+s*Math.floor(Math.random()*(Math.round((b-a)/s)+1))).toFixed(6);
const N=t=>(t.replace(/<[^>]*>/g,'').replace(/(\d),(\d{3})/g,'$1$2').match(/\d+(\.\d+)?/g)||[]).map(Number);
// independent: isentropic flow by integrating dp=-rho V dV numerically, shocks by solving the conservation laws
const expand=(g,M)=>{let V=0,T=1,p=1,A=null;const R=1,cp=g/(g-1),n=20000;let a;const Vt=Math.sqrt(2*cp*(1-1/(1+(g-1)/2*M*M)));const f=(V,lnp)=>-V/(1-V*V/2/cp);let L=0,h=Vt/n;for(let i=0;i<n;i++){const v=i*h;L+=h/6*(f(v)+4*f(v+h/2)+f(v+h))}T=1-Vt*Vt/2/cp;p=Math.exp(L);return{T,p,flux:p/T*Vt}};
const ns=(g,M)=>{const T=1,pr=1,a=Math.sqrt(g),V=M*a,rho=1,mm=rho*V,mom=pr+rho*V*V,h=g/(g-1)*T+V*V/2;let lo=V*1e-3,hi=V*.999;const F=v=>{const rh=mm/v,P=mom-mm*v,t=P/rh;return g/(g-1)*t+v*v/2-h};let s=Math.sign(F(hi));for(let i=0;i<80;i++){const c=(lo+hi)/2;Math.sign(F(c))===s?hi=c:lo=c}const v=(lo+hi)/2;return mom-mm*v};
const F={'nz-mach':q=>{const[V,T]=N(q);return V/Math.sqrt(1.4*287*T)},
'nz-throat':q=>{const[g,P]=N(q);return P*expand(g,1).p},
'nz-flow':q=>{const[P,T,dd]=N(q);const e=expand(1.4,1);return e.flux*P*1e3*Math.PI*(dd/2e3)**2/Math.sqrt(287*T)},
'nz-area':q=>{const[g,M]=N(q);return expand(g,1).flux/expand(g,M).flux},
'nz-thrust':q=>{const[md,v,pe,D,pa]=N(q);return (md*v+(pe-pa)*1e3*Math.PI/4*D*D)/1e3},
'adv-shock':q=>{const[M,P]=N(q);return P*expand(1.4,M).p*ns(1.4,M)},
'mp-wrench':q=>{const dd=+q.match(/M(\d+)/)[1],A=+q.match(/area of ([\d.]+)/)[1],S=+q.match(/strength of (\d+)/)[1];return .2*.75*S*A*dd/1e3},
'mp-share':q=>{const[Fi,C,P]=N(q);let kb=C,km=100-C,x=0,Fb=Fi,Fm=Fi;/* step the pull up in small increments */for(let i=0;i<1000;i++){const dx=P/1000/(kb+km);Fb+=kb*dx;Fm-=km*dx}if(Fm<0)return NaN;return Fb},
'mp-gear':q=>{const[T,a,b]=N(q);const w=100;return T*w/(w*a/b)},
'mp-tooth':q=>{const[z,mm,b,T,Y]=N(q);return T*1e3/(mm*z/2)/(b*mm*Y)},
'mp-life':q=>{const n=N(q);const[C]=n,P=+q.match(/carries ([\d.]+) kN/)[1],r=+q.replace(/,/g,'').match(/at (\d+) rpm/)[1];return 1e6*Math.pow(C/P,3)/(r*60)},
'adv-bolt':q=>{const A=+q.match(/area ([\d.]+)/)[1],f=+q.match(/to (\d+)% of/)[1],r=+q.match(/are ([\d.]+) times/)[1],P=+q.match(/0 and (\d+) kN/)[1];const Fi=f*6*A,sh=P*1e3/(1+r);if(P*1e3*(r/(1+r))>=Fi)return NaN;const smin=Fi/A;/* grow the swing until Goodman is touched */let lo=0,hi=100;for(let i=0;i<60;i++){const n=(lo+hi)/2,sa=n*sh/2/A,sm=smin+sa;sa/129+sm/830<1?lo=n:hi=n}return lo}};
let n=0,bad=0;for(const s of m.SKILLS.filter(s=>['nozzle','machine'].includes(s.topic))){let lo=1e99,hi=-1e99;const k=/nz-(throat|flow|area)|adv-shock/.test(s.id)?250:800;for(let i=0;i<k;i++){const q=s.g(p),t=q.q+q.steps+q.hint,r=F[s.id](q.q);n++;if(/NaN|undefined|Infinity|–\s*(k|M|N)/.test(t)){console.log('TEXT',s.id,t);bad++}lo=Math.min(lo,q.ans);hi=Math.max(hi,q.ans);if(!(Math.abs(r-q.ans)<=1e-3*Math.abs(q.ans)+1e-9)){if(bad++<5)console.log('MISMATCH',s.id,r,q.ans,q.q)}}const e=s.g(p);console.log(s.id,+lo.toPrecision(3),+hi.toPrecision(3),e.unit)}console.log(n,'mismatches',bad);
const fs=require('fs'),src=fs.readFileSync(d+'/app.js','utf8'),START=eval('('+src.match(/START = (\{[\s\S]*?\n\})/)[1]+')'),{LESSONS:L}=require(d+'/lessons.js');
for(const t of ['nozzle','machine'])for(const q of L[t]){const f=['from','to'].map(k=>{const r=m[t]({...START[t],...q[k]});return t==='nozzle'?`ve ${r.ve.toFixed(0)} F ${(r.F/1e3).toFixed(1)} isp ${r.isp.toFixed(1)}`:`swing ${(r.Fmax-r.Fi).toFixed(2)} nf ${r.nf.toFixed(2)} T ${r.outT} n ${r.outN} life ${r.life.toFixed(0)}`});console.log(f.join(' -> '),'|',q.opts[q.ok])}
let c=[];for(let a=1;a<=200;a+=.5){const r=m.nozzle({...START.nozzle,areaR:a});if(r.vac.isp>=330&&!r.torn)c.push(a)}console.log('booster window',c[0],c[c.length-1]);
let g=[];for(let z=12;z<=30;z++)for(let mm=1;mm<=8;mm+=.25)for(const ti of [50,60,65,70,75,80]){const r=m.machine({...START.machine,mtq:30,mz1:z,mz2:4*z,mmod:mm,mtight:ti});if(r.nt>=3&&r.life>=20000&&r.center<=100&&r.nf>=2&&r.np>=1.15)g.push([z,mm,ti].join('/'))}console.log('gearbox',g.join(' '));
// extremes
const ex=(id,ks,fn)=>{let b=0;for(let i=0;i<20000;i++){const s={...START[id]};for(const[k,lo,hi]of ks)s[k]=Math.random()<.3?(Math.random()<.5?lo:hi):lo+(hi-lo)*Math.random();if(id==='nozzle')s.ngas=['kero','hydro','air'][i%3];else{s.mbolt=Object.keys(m.BOLTS)[i%6];s.mgrade=Object.keys(m.BGRADE)[i%3]}const r=m[id](s);for(const k in r)if(typeof r[k]==='number'&&isNaN(r[k])){if(b++<3)console.log('NaN',id,k,s)}}console.log(id,'extremes NaN',b)};
ex('nozzle',[['climb',0,100],['areaR',1,200],['chamb',1.02,250],['nT0',250,3800]]);ex('machine',[['mturn',0,100],['mtight',0,100],['mpull',0,100],['mtq',0,200],['mrpm',100,6000],['mz1',12,40],['mz2',12,120],['mmod',1,8],['mbrg',3,60]]);
