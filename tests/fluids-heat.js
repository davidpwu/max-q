// Pipe flow and heat transfer: models, problems, lesson answers.
const m=require(require('path').join(__dirname, '..')+'/math.js');let bad=0;const ok=(n,a,b,t=.006)=>{if(!(Math.abs(a/b-1)<t)){bad++;console.log('MISMATCH',n,a,b)}};
const num=(q,re)=>+q.match(re)[1].replace(/,/g,'');
for(const s of m.SKILLS.filter(s=>['fluids','heat'].includes(s.topic))){let lo=1e99,hi=-1e99;for(let i=0;i<1500;i++){const q=m.makeQuestion(s.id,i*7919+3),t=q.q;if(!(q.ans>0)||/NaN|undefined|Infinity|\d\.\d{7}/.test(t+q.steps))throw [s.id,t,q.steps];lo=Math.min(lo,q.ans);hi=Math.max(hi,q.ans);
 // independent recomputation from the wording
 if(s.id==='fluid-laminar'){const mu=num(t,/μ = ([\d.]+)/),V=num(t,/at ([\d.]+) m\/s/),L=num(t,/through ([\d.]+) m/),D=num(t,/of ([\d.]+) mm/)/1e3,Q=V*Math.PI*D*D/4;if(890*V*D/mu>2300)throw 'turbulent '+t;ok(s.id,128*mu*L*Q/Math.PI/D**4/1e3,q.ans)}
 if(s.id==='fluid-bl'){const V=num(t,/at (\d+) m\/s/),x=num(t,/layer ([\d.]+) m/);if(V*x/1.5e-5>5e5)throw 'not laminar'}
 if(s.id==='heat-lumped'){const D=num(t,/A (\d+) mm/)/1e3,h=num(t,/h = (\d+)/),T0=num(t,/furnace at (\d+)/),T1=num(t,/reaches (\d+)/);if(h*D/6/45>.1)throw 'Bi';let T=T0,s2=0,dt=.02;const rate=h*6/(7850*475*D);if(i<60){while(T>T1){T-=rate*(T-25)*dt;s2+=dt}ok(s.id,s2/60,q.ans)}}
 if(s.id==='heat-fin'&&i<60){const H=num(t,/is (\d+) mm tall/)/1e3,th=num(t,/and ([\d.]+) mm thick/)/1e3,k=num(t,/k = (\d+)/),h=num(t,/h = (\d+)/);const n=4000,dx=H/n;let shoot=()=>{let a=1,b=0,sum=0;for(let j=0;j<n;j++){sum+=a*dx;b+=2*h/(k*th)*a*dx;a+=b*dx}return sum/(H*a)};ok(s.id,shoot()*100,q.ans,.01)}
 if(s.id==='adv-pump'){const H0=num(t,/H = (\d+)/),a=num(t,/− ([\d.]+)Q/),z=num(t,/water (\d+) m/),L=num(t,/through (\d+) m/),D=num(t,/of (\d+) mm/)/1e3,f=num(t,/f = ([\d.]+)/),K=num(t,/ΣK = (\d+)/),e=num(t,/is (\d+)% eff/)/100;let lo=0,hi=100;const sys=Q=>{const V=Q/1e3/(Math.PI*D*D/4);return z+(f*L/D+K)*V*V/2/9.81};for(let j=0;j<60;j++){const Q=(lo+hi)/2;H0-a*Q*Q>sys(Q)?lo=Q:hi=Q}ok(s.id,998*9.81*lo/1e3*sys(lo)/e/1e3,q.ans)}
 if(s.id==='adv-hx'&&i<150){const mh=num(t,/at ([\d.]+) kg/),Th=num(t,/from (\d+)/),To=num(t,/to (\d+) °C/),Tc=num(t,/enters at (\d+)/),mc=num(t,/°C at ([\d.]+) kg/),U=num(t,/U = (\d+)/);let H=Th,qh=mh*2100*(Th-To),C=Tc+qh/(mc*4180),A=0;if(C>=Th||C>99)throw ['bad hx',C,t];const dA=.001;while(H>To){const q1=U*(H-C)*dA;H-=q1/(mh*2100);C-=q1/(mc*4180);A+=dA}ok(s.id,A,q.ans,.01)}
}console.log(s.id,lo.toPrecision(3),hi.toPrecision(3))}
console.log('mismatches',bad);
// lessons vs models
const fs=require('fs');eval(fs.readFileSync(require('path').join(__dirname, '..')+'/lessons.js','utf8').replace('const LESSONS','global.LESSONS'));
const SF={fluid:'water',dye:60,pipeD:80,pipeL:200,lift:20,speed:100,rough:.05},SH={sink:'alu',warm:100,watts:100,air:3,fins:16,finH:30,finT:1,amb:25};
for(const l of LESSONS.fluids){const a=m.pipe({...SF,...l.from}),b=m.pipe({...SF,...l.to});console.log(l.opts[l.ok],'| Q',(a.Q*1e3).toFixed(1),(b.Q*1e3).toFixed(1),'P',(b.power/a.power).toFixed(2),'f',(b.f/a.f).toFixed(2),'peak',m.profile(0,b.Re,b.f).toFixed(2))}
for(const l of LESSONS.heat){const a=m.heat({...SH,...l.from}),b=m.heat({...SH,...l.to});console.log(l.opts[l.ok],'| chip',a.chip.toFixed(1),b.chip.toFixed(1),'gap',(b.b*1e3).toFixed(2),'mass x',(b.mass/a.mass).toFixed(2),'rise cut',(1-(b.chip-25)/(a.chip-25)).toFixed(2))}
// challenges reachable on slider steps
let c1=0,c2=0;for(let D=60;D<=90;D++)for(let s=50;s<=120;s++){const r=m.pipe({...SF,pipeD:D,speed:s});if(r.Q>=.01&&r.power<=3500)c1++}
for(let n=4;n<=60;n++)for(let H=5;H<=60;H++)for(let t=3;t<=30;t++){const r=m.heat({...SH,amb:35,air:2,fins:n,finH:H,finT:t/10});if(n<=m.maxFins(t/10)&&r.chip<=75&&r.mass<=.2)c2++}console.log('challenge solutions',c1,c2,'start solves?',m.heat({...SH,amb:35,air:2}).chip.toFixed(0));
// energy balance: 1-D conduction+convection march of the fin equals model
