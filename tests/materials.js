// Stress-strain curves, fracture and material ranking.
const m=require('../math.js');
for(const [k,a] of Object.entries(m.ALLOYS)){if(a.chart)continue;const c=m.crack(a,2,400);let prev=0,jump=0;const b=m.breakStrain(a);for(let i=0;i<=5000;i++){const s=m.stressAt(a,b*i/5000);jump=Math.max(jump,Math.abs(s-prev));prev=s}console.log(k,'fail@2mm',c.fail.toFixed(0),c.fast?'fracture':'yield',c.fail>400?'SURVIVES':'',a.rho,'tough',m.toughness(a).toFixed(2),'jump',jump.toFixed(1),'crit',c.crit.toFixed(2));
 const chk=1.12*c.fail*Math.sqrt(Math.PI*2e-3);if(c.fast&&Math.abs(chk-a.K)>1e-6)throw k}
for(const g in m.GOALS)console.log(g,Object.entries(m.ALLOYS).map(([k,a])=>[k,m.merit(a,g)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]+' '+x[1].toExponential(2)).join(', '));
for(const s of m.SKILLS.slice(20)){let lo=1/0,hi=0;for(let i=0;i<3000;i++){const q=m.makeQuestion(s.id,i*7919);if(!(q.ans>0)||/NaN|undefined|–|\d\.\d{9}/.test(q.q+q.steps))throw q;lo=Math.min(lo,q.ans);hi=Math.max(hi,q.ans)}console.log(s.id,lo.toFixed(3),hi.toFixed(3))}
