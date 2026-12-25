// Tower-catch practice problems, recalculated from their wording.
// Recompute the catch problems from their wording alone, numerically where possible
const M=require(require('path').join(__dirname, '..')+'/math.js');const S=M.SKILLS.filter(s=>s.topic==='catch');const p=(a,b,s)=>+(a+s*Math.floor(Math.random()*(Math.round((b-a)/s)+1))).toFixed(6);
const g=9.81,N=t=>(t.replace(/<[^>]*>/g,'').replace(/(\d),(\d{3})/g,'$1$2').match(/\d+(\.\d+)?/g)||[]).map(Number);
const F={'catch-vt':q=>{const [m,r,,A,C]=[N(q)[0],N(q)[1],0,...N(q).slice(-3)];let v=0;const dt=.01;for(let i=0;i<40000;i++)v+=dt*(g-.5*r*v*v*C*A/(m*1e3));return v},
'catch-stop':q=>{let [m,v,T]=N(q),d=0;const v0=v,dt=1e-4;while(v>0){const a=T*1e3/m-g;d+=v*dt;v-=a*dt}return d},
'catch-lean':q=>{const [m,w,A,C]=N(q);const Fw=.5*1.2*w*w*C*A,W=m*1e3*g;let lo=0,hi=1.5;for(let i=0;i<60;i++){const t=(lo+hi)/2;W*Math.tan(t)<Fw?lo=t:hi=t}return lo*180/Math.PI},
'adv-flip':q=>{const n=N(q);const m=n[0],v=n[1],L=n[2],T=n[3],l=n[4],del=n[5];const Tb=+q.match(/brakes with ([\d.]+) MN/)[1];const I=m*1e3*L*L/12,al=T*1e6*l*Math.sin(del*Math.PI/180)/I;let th=0,om=0,t=0;const dt=1e-4;while(th<Math.PI/2-1e-7&&t<60){om+=(th<Math.PI/4?al:-al)*dt;if(om<=0)break;th+=om*dt;t+=dt}let d=v*t,u=v;while(u>0){d+=u*dt;u-=(Tb*1e3/m-g)*dt}return d}};
let n=0,bad=0;for(const s of S){if(!F[s.id]){console.log(s.id,'no check');continue}let lo=1e9,hi=-1e9;for(let i=0;i<(s.id==='catch-vt'?300:800);i++){const q=s.g(p),r=F[s.id](q.q);n++;if(/NaN|undefined|Infinity/.test(q.q+q.steps))throw q;lo=Math.min(lo,q.ans);hi=Math.max(hi,q.ans);if(!(Math.abs(r/q.ans-1)<.01)){if(bad++<4)console.log('MISMATCH',s.id,r,q.ans,q.q)}}console.log(s.id,lo.toFixed(1),hi.toFixed(1))}console.log(n,'mismatches',bad);
