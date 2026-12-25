// Engine cycles and the PID loop.
const m=require('../math.js');const near=(n,a,b,t=.01)=>{const ok=Math.abs(a-b)<=Math.abs(b)*t;console.log(ok?'ok  ':'FAIL',n,a,b);if(!ok)process.exitCode=1};
const B={cyc:'brayton',ratio:8,T3:1300,T1:300,eta:100};
near('ideal brayton eff',m.cycle(B).eff,1-8**(-.4/1.4),1e-9);
const O=m.cycle({cyc:'otto',ratio:8,T3:2000,T1:300,eta:100});near('otto eff',O.eff,1-8**-.4,1e-9);
for(const c of [m.cycle({...B,eta:85}),O]){let a=0,q=0;for(let i=0;i<4;i++)for(let j=0;j<4000;j++){const x=c.path(i,j/4000),y=c.path(i,(j+1)/4000);a+=(x.p+y.p)/2*(y.v-x.v);q+=(x.T+y.T)/2*(y.s-x.s)}console.log('area pv, Tds, wnet',a,q,c.w)}
let b=[0];for(let r=2;r<=40;r+=.1){const w=m.cycle({...B,T3:1400,ratio:r}).w;if(w>b[0])b=[w,r]}near('best ratio',b[1],(1400/300)**1.75);
const P={m:1,c:1,k:10,Kp:40,Ki:0,Kd:3},l=m.loop(P);near('overshoot',l.over,Math.exp(-Math.PI*l.zeta/Math.sqrt(1-l.zeta**2)),.002);
// analytic step for PD case
let e=0;const wd=l.wn*Math.sqrt(1-l.zeta**2),s=l.zeta*l.wn;l.xs.forEach((x,i)=>{const t=i*l.dt;e=Math.max(e,Math.abs(x-l.final*(1-Math.exp(-s*t)*(Math.cos(wd*t)+s/wd*Math.sin(wd*t)))))});console.log('max sim error',e);
let bad=0;for(let i=0;i<3000;i++){const R=(a,b)=>a+(b-a)*Math.random(),q={m:R(.5,5),c:R(0,10),k:R(1,50),Kp:R(0,100),Ki:R(1,200),Kd:R(0,30)},z=m.loop(q,.01);const res=z.poles.some(([x,y])=>{const c=(p,r)=>[p[0]*r[0]-p[1]*r[1],p[0]*r[1]+p[1]*r[0]];let f=[q.m,0];for(const k of [q.c+q.Kd,q.k+q.Kp,q.Ki]){f=c(f,[x,y]);f[0]+=k}return Math.hypot(...f)>1e-5});if(res||(z.poles.every(p=>p[0]<0))!==z.stable)bad++}near('pole/routh mismatches+1',bad+1,1);
let sol=[];for(let Kp=20;Kp<=60;Kp+=5)for(let Ki=5;Ki<=200;Ki+=5)for(let Kd=2;Kd<=20;Kd+=1){const r=m.loop({...P,Kp,Ki,Kd},5);if(r.stable&&r.over<=.05&&r.settle<=1.5)sol.push([Kp,Ki,Kd])}console.log('tuning solutions',sol.length,sol[sol.length>>1]);
for(const s of m.SKILLS.slice(12)){let lo=1/0,hi=0;for(let i=0;i<3000;i++){const q=m.makeQuestion(s.id,i*7919);if(!(q.ans>0)||/NaN|undefined|–|\d\.\d{9}/.test(q.q+q.steps))throw q;lo=Math.min(lo,q.ans);hi=Math.max(hi,q.ans)}console.log(s.id,lo.toFixed(3),hi.toFixed(3))}
