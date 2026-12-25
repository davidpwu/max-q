// Beams, wings and orbits against textbook values; sanity limits on every practice problem.
const m=require('../math.js'),assert=require('assert');
const near=(n,a,b,t=.01)=>{const ok=Math.abs(a-b)<=Math.abs(b)*t;console.log(ok?'ok  ':'FAIL',n,a,b);if(!ok)process.exitCode=1};
// independent beam check: numerically integrate M/EI
for(const type of ['simple','cant'])for(const a of [1.3,2,3.1]){const s={type,L:4,P:1e4,a,w:2e3,b:.05,h:.12,mat:'steel'},r=m.beam(s),EI=200e9*r.I,N=40000,d=4/N;let th=0,y=0,Y=[0];
 for(let i=0;i<N;i++){const k=r.M((i+.5)*d)/EI;y+=th*d+k*d*d/2;th+=k*d;Y.push(y)}
 const cor=type==='simple'?Y[N]/4:0;let mx=0;Y.forEach((v,i)=>mx=Math.max(mx,Math.abs(v-cor*i*d)));near(type+' deflection a='+a,r.ymax,mx,.002);
 let brute=0;for(let i=0;i<=N;i++)brute=Math.max(brute,Math.abs(r.M(i*d)));near(' Mmax',Math.abs(r.Mmax),brute,1e-4);near(' end moment+1',r.M(4)+1,1,1e-6)}
near('ISA 5km',m.isaRho(5000),.7364,.002);
const g=m.hohmann({h1:300,h2:35786,inc:0,isp:320});near('LEO-GEO dv',g.dv,3.893,.003);near('tof h',g.tof/3600,5.27,.01);
near('28.5 deg',m.hohmann({h1:300,h2:35786,inc:28.5,isp:320}).dv,4.25,.01);
near('reversed same',m.hohmann({h2:300,h1:35786,inc:0,isp:320}).dv,g.dv,1e-9);
let b=[0];for(let h=1e3;h<4e5;h+=100){const d=m.hohmann({h1:300,h2:h,inc:0,isp:320}).dv;if(d>b[0])b=[d,(h+6378.137)/6678.137]}near('worst ratio',b[1],15.58,.01);
near('sidereal day',m.period(42164),86164,.001);
const w=m.wing({alpha:5,camber:2,V:50,alt:1000,AR:7.5});console.log('wing',w.CL,w.CD,w.L,w.LD,w.aStall,w.Vs);
let sol=0;for(let AR=4;AR<=16;AR+=.5)for(let a=0;a<14;a+=.1)for(let V=25;V<70;V++){const r=m.wing({alpha:a,camber:2,V,alt:1000,AR});if(Math.abs(r.L/1e4-1)<.02&&r.LD>=15)sol++}console.log('wing challenge solutions',sol);
const c=m.beam({type:'simple',L:4,P:1e4,a:2,w:2e3,b:.02,h:.25,mat:'alum'});console.log('beam challenge',c.sf,c.ymax*1e3,c.mass);
for(const s of m.SKILLS){let lo=1/0,hi=-1/0;for(let i=0;i<3000;i++){const q=m.makeQuestion(s.id,i*7919);assert(isFinite(q.ans)&&q.ans>0);const t=q.q+q.steps.join('');assert(!/NaN|undefined|–|\d\.\d{9}/.test(t),t);lo=Math.min(lo,q.ans);hi=Math.max(hi,q.ans)}console.log(s.id,lo.toFixed(3),hi.toFixed(3),m.makeQuestion(s.id,5).q)}
let r=m.grade(null,true,1e12);assert(r.box==1&&r.due==1e12+m.DAY);assert.equal(m.grade(r,true,1e12+5).box,1);assert.equal(m.grade(r,true,r.due).box,2);assert.equal(m.grade(r,false,1e12+5).due,1e12+5);console.log('schedule ok');
