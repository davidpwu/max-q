// What the models say for each guided-lesson question (first six topics).
const d=require('path').join(__dirname, '..'),m=require(d+'/math.js'),{LESSONS:L}=require(d+'/lessons.js'),fs=require('fs');
const src=fs.readFileSync(d+'/app.js','utf8'),START=eval('('+src.match(/START = (\{[\s\S]*?\n\})/)[1]+')');
const run={beams:s=>{const r=m.beam({...s,P:s.P*1e3,w:s.w*1e3,b:s.b/1e3,h:s.h/1e3});return{M:r.Mmax/1e3,y:r.ymax*1e3,xM:r.xM}},wings:s=>{const r=m.wing(s);return{L:r.L/1e3,LD:r.LD,st:r.aStall}},orbits:s=>{const r=m.hohmann(s);return{v1:r.v1,v2:r.v2,vt1:r.vt1,vt2:r.vt2,dv:r.dv,prop:r.prop}},cycles:s=>{const r=m.cycle(s);return{eff:r.eff,w:r.w,bwr:r.bwr}},control:s=>{const r=m.loop(s);return{over:r.over,err:r.err,settle:r.settle,stable:r.stable}},materials:s=>{const a=m.ALLOYS[s.alloy],c=m.crack(a,s.crackLen,s.service);return{fail:c.fail,snap:c.fail<s.service,E:a.E}}};
const f=o=>Object.entries(o).map(([k,v])=>k+'='+(typeof v=='number'?+v.toFixed(3):v)).join(' ');
for(const t in L)if(run[t])L[t].forEach((q,i)=>console.log(t,i+1,'|',f(run[t]({...START[t],...q.from})),'->',f(run[t]({...START[t],...q.to})),'|',q.opts[q.ok]));
console.log('28.5deg turn in LEO',2*m.vCirc(6678.137)*Math.sin(28.5*Math.PI/360));
