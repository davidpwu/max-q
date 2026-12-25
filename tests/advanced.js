// Advanced problems, solved a second way.
const m=require('../math.js');const near=(n,a,b,t=1e-3)=>{const ok=Math.abs(a-b)<=Math.abs(b)*t;if(!ok){console.log('FAIL',n,a,b);process.exitCode=1}return ok};
const num=(q,re)=>+q.match(re)[1].replace(/,/g,'');let c=0;
for(let i=0;i<400;i++){let q,s;
 // propped beam: force method using separate numerical integration of moment curvature
 q=m.makeQuestion('adv-propped',i);{const L=num(q.q,/cantilever ([\d.]+) m/),w=num(q.q,/carries ([\d.]+) kN/),x=num(q.q,/it ([\d.]+) m from/);let v=0,N=4000,d=x/N;for(let j=0;j<N;j++){const s=(j+.5)*d;v+=(w*(L-s)**2/2-q.ans*(x-s))*(x-s)*d}c+=near('prop',v+1,1,1e-3*w*L**4)}
 q=m.makeQuestion('adv-glide',i);{const W=num(q.q,/weighs ([\d.]+)/)*1e3,S=num(q.q,/S = ([\d.]+)/),A=num(q.q,/ratio ([\d.]+)/),c0=num(q.q,/<\/sub> = ([\d.]+\d)\./),r=num(q.q,/ρ = ([\d.]+)/);let best=[1e9];for(let V=10;V<120;V+=.01){const Q=r*V*V/2,C=W/Q/S,D=Q*S*(c0+C*C/(Math.PI*.85*A));if(D<best[0])best=[D,V]}c+=near('glide',q.ans,best[1],2e-3)}
 q=m.makeQuestion('adv-mission',i);{const h=m.hohmann({h1:num(q.q,/from a ([\d,]+) km/),h2:num(q.q,/to a ([\d,]+) km/),inc:0,isp:num(q.q,/= (\d+) s\./)}),M=num(q.q,/mass of ([\d,]+)/);c+=near('mission',q.ans,M*h.prop/(1-h.prop),3e-3)}
 q=m.makeQuestion('adv-brayton',i);{const n=[...q.q.matchAll(/([\d.]+)%/g)].map(x=>+x[1]);if(n[0]===n[1])c+=near('brayton',q.ans,100*m.cycle({cyc:'brayton',ratio:num(q.q,/ratio of ([\d.]+)/),T3:num(q.q,/temperature of ([\d,]+)/),T1:300,eta:n[0]}).eff)}
 q=m.makeQuestion('adv-gains',i);{const M=num(q.q,/m = ([\d.]+)/),k=num(q.q,/k = ([\d.]+)/),cc=num(q.q,/c = ([\d.]+)/),w=num(q.q,/= ([\d.]+) rad/),z=num(q.q,/ζ = ([\d.]+)/);const P={m:M,c:cc,k,Kp:M*w*w-k,Kd:2*z*w*M-cc};if(P.Kp<=0||P.Kd<=0)throw 'neg gain';const R=K=>Math.max(...m.roots3(M,P.c+P.Kd,P.k+P.Kp,K).map(r=>r[0]));if(!(R(q.ans*.99)<0&&R(q.ans*1.01)>0)){console.log('FAIL gains');process.exitCode=1}c++}
 q=m.makeQuestion('adv-paris',i);{let a=num(q.q,/to ([\d.]+) mm/)/1e3;const s=num(q.q,/and ([\d.]+) MPa/),K=num(q.q,/<\/sub> = ([\d.]+)/);let N=0;const ac=(K/1.12/s)**2/Math.PI,n=20000,l=Math.log(ac/a)/n;if(ac<=a)throw 'ac';for(let j=0;j<n;j++){const am=a*Math.exp((j+.5)*l);N+=am*l/(1e-11*(1.12*s*Math.sqrt(Math.PI*am))**3)}c+=near('paris',q.ans,N)}
}
console.log('independent checks passed',c);
for(const s of m.SKILLS.filter(s=>s.adv)){let lo=1/0,hi=0;for(let i=0;i<3000;i++){const q=m.makeQuestion(s.id,i*7919);if(!(q.ans>0)||/NaN|undefined|–|\d\.\d{9}/.test(q.q+q.steps))throw q;lo=Math.min(lo,q.ans);hi=Math.max(hi,q.ans)}console.log(s.id,lo.toFixed(2),hi.toFixed(2))}
