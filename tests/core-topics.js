// The seven topics and eight extra problems added to match a full degree. Each problem is solved again from its wording, mostly by brute force.
const root=require('path').join(__dirname,'..'),fs=require('fs'),m=require(root+'/math.js'),{LESSONS:L}=require(root+'/lessons.js');
const p=(a,b,s)=>+(a+s*Math.floor(Math.random()*(Math.round((b-a)/s)+1))).toFixed(6),D=Math.PI/180;
const N=t=>(t.replace(/<sub>[^<]*<\/sub>/g,'').replace(/[₀-₉]/g,'').replace(/(\d),(\d{3})/g,'$1$2').replace(/−/g,'-').match(/(?<![\d°])-?\d+(\.\d+)?/g)||[]).map(Number);
const root1=(f,a,b)=>{const s=Math.sign(f(a));for(let i=0;i<200;i++){const c=(a+b)/2;Math.sign(f(c))===s?a=c:b=c}return(a+b)/2};
const quad=(f,a,b,n=2000)=>{const h=(b-a)/n;let s=f(a)+f(b);for(let i=1;i<n;i++)s+=f(a+i*h)*(i%2?4:2);return s*h/3},erf=x=>quad(u=>Math.exp(-u*u),0,x)*2/Math.sqrt(Math.PI);
const rk=(f,y,t,n)=>{const h=t/n,ad=(u,v,s)=>u.map((x,i)=>x+v[i]*s);for(let i=0;i<n;i++){const a=f(y,i*h),b=f(ad(y,a,h/2),(i+.5)*h),c=f(ad(y,b,h/2),(i+.5)*h),d=f(ad(y,c,h),(i+1)*h);y=y.map((x,j)=>x+h/6*(a[j]+2*b[j]+2*c[j]+d[j]))}return y};
const trac=(sx,sy,t,a)=>{const n=[Math.cos(a),Math.sin(a)],f=[sx*n[0]+t*n[1],t*n[0]+sy*n[1]];return[f[0]*n[0]+f[1]*n[1],-f[0]*n[1]+f[1]*n[0]]}; // force on a cut, straight from the stress matrix
const most=(sx,sy,t)=>{let b=-1/0,k=0;for(let i=0;i<3600;i++){const v=trac(sx,sy,t,i*D/20)[0];if(v>b){b=v;k=i}}let lo=(k-1)*D/20,hi=(k+1)*D/20;for(let i=0;i<60;i++){const u=lo+(hi-lo)/3,v=hi-(hi-lo)/3;trac(sx,sy,t,u)[0]<trac(sx,sy,t,v)[0]?lo=u:hi=v}return trac(sx,sy,t,lo)[0]};
// shocks: solve mass, momentum and energy with the speed along the shock unchanged. p1=1, T1=1, R=1
const obl=(M,b)=>{const V=M*Math.sqrt(1.4),un=V*Math.sin(b),ut=V*Math.cos(b),h=3.5+un*un/2,F=v=>{const P=1+un*un-un*v;return 3.5*P*v/un+v*v/2-h},v=root1(F,un*1e-3,un*.99999);return{p:1+un*un-un*v,turn:b-Math.atan2(v,ut),rho:un/v}};
// smooth turning: dθ = √(M²−1) dV/V
const pm=M=>quad(x=>{const k=1+x*x;return x/(1+.2*k)/k*x},0,Math.sqrt(M*M-1));
const F={
'st-weld':q=>{const[s,t]=N(q);return trac(s,0,0,t*D)[0]},'st-principal':q=>{const[x,y,t]=N(q);return most(x,y,t)},
'st-vm':q=>{const[x,t,Y]=N(q),a=most(x,0,t),b=x-a;return Y/Math.sqrt(((a-b)**2+a*a+b*b)/2)},'st-hole':q=>{const[w,t,F]=N(q);return 3*F*1e3/w/t},
'st-thermal':q=>{const dT=+q.match(/by (\d+) °C/)[1],E=+q.match(/E = (\d+)/)[1],a=+q.match(/α = (\d+)/)[1];return E*1e3*a*1e-6*dT},
'adv-rosette':q=>{const[a,b,c]=q.replace(/−/g,'-').match(/read (-?\d+), (-?\d+),? and (-?\d+)/).slice(1).map(Number),E=200e3,G=E/2.6,g=2*b-a-c,sx=E/.91*(a+.3*c)*1e-6,sy=E/.91*(c+.3*a)*1e-6;return most(sx,sy,G*g*1e-6)},
'mi-lever':q=>{const[c,a,b]=N(q);return root1(w=>w*a/100+(1-w/100)*b-c,0,100)},'mi-pearl':q=>{const c=N(q)[0];return root1(w=>w/100*.76+(1-w/100)*.022-c,0,100)},
'mi-grain':q=>{const s=+q.match(/= (\d+) MPa/)[1],k=+q.match(/= ([\d.]+) MPa·√m/)[1],d=+q.match(/grains (\d+)/)[1];return s+k*1e3/Math.sqrt(d)},
'mi-density':q=>{const k=+q.match(/with (\d) atoms/)[1],a=+q.match(/([\d.]+) nm/)[1],M=+q.match(/weigh ([\d.]+)/)[1];return k*M*1.66054e-24/(a*1e-7)**3},
'mi-diffuse':q=>{const[Q,b,a]=N(q);return Math.exp(quad(T=>Q*1e3/8.314/T/T,a+273.15,b+273.15))},
'adv-case':q=>{const C0=+q.match(/of ([\d.]+)% carbon/)[1],T=+q.replace(/,/g,'').match(/at (\d+) °C/)[1],C=+q.match(/reaches ([\d.]+)%/)[1],x=+q.match(/of ([\d.]+) mm/)[1],z=root1(z=>1.1-(1.1-C0)*erf(z)-C,.01,3),d=2.3e-5*Math.exp(-148e3/8.314/(T+273.15));return(x/2e3/z)**2/d/3600},
'sa-volume':q=>{const[S,c,l,V]=N(q);return V*S*c/l},'sa-neutral':q=>{const n=N(q),[V,at,a,e]=n;return root1(h=>a*(h/100-.25)-V*at*(1-e),0,200)},
'sa-load':q=>{const n=N(q),[M,h,,b,d,hn]=n,x0=h/100*1.5;return hn-(M*x0+b*(x0+d))/(M+b)/1.5*100},'sa-tail':q=>{const[W,x,M,l]=N(q);return root1(t=>t*l-W*x-M,0,50)},
'sa-phugoid':q=>{const V=N(q)[0],g=9.81;/* swoop with lift ∝ V² and no drag */let y=[0,0],t=0,h=V/g/2000,last=null;const f=([u,a])=>[-g*Math.sin(a),(g*(1+u/V)**2-g*Math.cos(a))/(V+u)];y=[V*1e-4,0];for(let i=0;i<60000;i++){const o=y;y=rk(f,y,h,1);t+=h;if(o[1]<0&&y[1]>=0){return t-h+h*(-o[1])/(y[1]-o[1])}}return NaN},
'adv-short':q=>{const[Z]=q.replace(/−/g,'-').match(/-([\d.]+)α/).slice(1).map(Number),k=q.replace(/−/g,'-').match(/q̇ = -(\d+)α - ([\d.]+)q - ([\d.]+)α̇/).slice(1).map(Number),[Ma,Mq,Md]=k,A=[[-Z,1],[-Ma+Md*Z,-Mq-Md]],tr=A[0][0]+A[1][1],dt=A[0][0]*A[1][1]-A[0][1]*A[1][0];return-tr/2/Math.sqrt(dt)},
'sh-cone':q=>{const[M,h]=N(q);/* earliest arrival over all emission points */let best=0;const T=x=>{let lo=-60,hi=x;const f=e=>e/M+Math.hypot(x-e,h);for(let i=0;i<100;i++){const a=lo+(hi-lo)/3,b=hi-(hi-lo)/3;f(a)<f(b)?hi=b:lo=a}return f(lo)};return M*T(0)},
'sh-normal':q=>{const[M,b]=N(q);return obl(M,b*D).p},'sh-heat':q=>{const[T,M]=N(q),V2=M*M*1.4*287*T;return T+V2/2/1004.5-273.15},
'sh-fan':q=>{const[a,,b]=N(q),V=M=>M/Math.sqrt(1+.2*M*M);/* dp/p = −γM² dV/V */return 100*Math.exp(-quad(M=>1.4*M/(1+.2*M*M),a,b))},
'sh-angle':q=>{const[M,b]=N(q);return obl(M,b*D).turn/D},
'adv-ackeret':q=>{const[t,M,a,cf]=N(q),k=2/Math.sqrt(M*M-1),e=t/100,A=a*D;/* add pressure over four flat faces */let l=0,d=0;for(const[s,th]of[[1,e-A],[1,-e-A],[-1,e+A],[-1,-e+A]]){l-=s*k*th/2;d+=k*th*th/2}return l/(d+cf)},
'vb-sag':q=>{const d=N(q)[0]/1e3,k=9.81/d,y=rk(([x,v])=>[v,-k*x],[1,0],1e-3,1);return Math.sqrt(-y[1]/1e-3)/2/Math.PI},
'vb-amp':q=>{const[F,k,r,z]=N(q);const re=k*(1-r*r),im=k*2*z*r;return F/Math.sqrt(re*re+im*im)},'vb-pass':q=>{const[M,f,T]=N(q),w=2*Math.PI*f;return root1(k=>k*1e3/(M*w*w-k*1e3)-T/100,1e-3,M*w*w/2e3)},
'vb-decay':q=>{const[a,b,n]=N(q);return root1(z=>Math.exp(-z*2*Math.PI*n/Math.sqrt(1-z*z))-b/a,1e-6,.9)},'vb-decibel':q=>{const[A,x]=N(q);return x*Math.exp(A*Math.LN10/20)},
'adv-unbalance':q=>{const n=N(q),[M,f,z,e,rpm]=n,wn=2*Math.PI*f,w=rpm*Math.PI/30;/* solve the 2 by 2 for sine and cosine parts */const a=wn*wn-w*w,b=2*z*wn*w,F=e/M*w*w,s=F*a/(a*a+b*b),c=-F*b/(a*a+b*b);return Math.hypot(s,c)*1e3},
'hp-carnot':q=>{const[i,o]=N(q),H=i+273.15,C=o+273.15;return root1(c=>1/H-(1-1/c)/C,1.0001,1e4)},'hp-power':q=>{const[U,d,c]=N(q);return U*d/1e3/c},
'hp-cycle':q=>{const[a,b,c]=[...q.matchAll(/= (\d+) kJ/g)].map(x=>+x[1]);return((b-c)-(b-a))/(b-a)},'hp-flash':q=>{const[h3,hf,g]=[...q.matchAll(/(\d+) kJ/g)].map(x=>+x[1]);return root1(x=>hf+x/100*g-h3,0,100)},
'hp-flow':q=>{const[Q,c]=N(q);return Q/c*1e3},'adv-hp':q=>{const Q=+q.match(/delivers (\d+)/)[1],h1=+q.match(/= (\d+) kJ/)[1],d=+q.match(/by (\d+) kJ/)[1],n=+q.match(/(\d+)% eff/)[1],h3=+q.match(/= (\d+) kJ\/kg\. How/)[1];return root1(W=>{const f=W/(d*100/n);return f*(h1-h3)+W-Q},0,Q)},
'od-first':q=>{const[T,a,k,t]=N(q);return rk(([y])=>[-(y-a)/k],[T],t,2000)[0]},'od-eigen':q=>{const[a,b,c,d]=N(q);let v=[1,1],l=0;for(let i=0;i<4000;i++){v=[a*v[0]+b*v[1],c*v[0]+d*v[1]];l=Math.hypot(...v);v=v.map(x=>x/l)}return l},
'od-second':q=>{const c=+q.match(/ẍ \+ (\d+)/)[1],k=+q.match(/ẋ \+ (\d+)/)[1],t=+q.match(/after ([\d.]+)/)[1];return rk(([x,v])=>[v,-c*v-k*x],[1,0],t,4000)[0]},
'od-mode':q=>{const l=+q.match(/bar (\d+)/)[1],a=+q.match(/is ([\d.]+) mm²/)[1];return Math.LN2/(a*(Math.PI/l)**2)},
'od-step':q=>{const[l,n,a]=N(q),dx=l/n;/* the zigzag error must not grow */return root1(dt=>Math.abs(1-4*a*dt/dx/dx)-1,dx*dx/a*.3,dx*dx/a*3)},
'adv-fourier':q=>{const[l,T,,a,t]=N(q.replace('t = 0','t = 0'));const b=2/l*quad(x=>T*Math.sin(Math.PI*x/l),0,l);const tt=+q.replace(/,/g,'').match(/after (\d+) s/)[1],aa=+q.match(/is (\d+) mm²/)[1];return rk(([y])=>[-aa*(Math.PI/l)**2*y],[b],tt,4000)[0]},
'fluid-scale':q=>{const n=+q.match(/1:(\d+)/)[1],k=+q.match(/is (\d+) times/)[1],V=+q.match(/at (\d+) m/)[1];return root1(v=>k*v/n-V,0,1e4)},'fluid-jet':q=>{const[d,V]=N(q);return 1000*Math.PI*(d/2e3)**2*V*V},
'cycle-thrust':q=>{const[V,k,W]=N(q);return(k*W-k*V)/1e3},
'control-gm':q=>{const K=+q.replace(/,/g,'').match(/is ([\d.]+) ÷/)[1],[a,b]=[...q.matchAll(/s \+ (\d+)/g)].map(x=>+x[1]);const w=root1(w=>Math.atan(w/a)+Math.atan(w/b)-Math.PI/2,1e-6,1e3);return-20*Math.log10(K/(w*Math.hypot(w,a)*Math.hypot(w,b)))},
'control-pm':q=>{const a=+q.match(/s \+ (\d+)/)[1],w=+q.match(/ω = (\d+)/)[1],K=+q.replace(/,/g,'').match(/is ([\d.]+) ÷/)[1],wc=root1(w=>K/(w*Math.hypot(w,a))-1,1e-3,1e3);return Math.abs(wc/w-1)>.002?NaN:Math.atan2(a,wc)/D},
'wing-circ':q=>{const[R,w,V]=N(q);/* push from Bernoulli pressure around the surface */return Math.abs(quad(t=>{const u=-2*V*Math.sin(t)-R*w;return .5*1.225*u*u*Math.sin(t)*R},0,2*Math.PI))},
'rot-coriolis':q=>{const[M,v,w]=N(q);/* differentiate the path seen from the ground */const h=1e-4,X=t=>[(5+v*t)*Math.cos(w*t),(5+v*t)*Math.sin(w*t)],y=(X(h)[1]-2*X(0)[1]+X(-h)[1])/h/h;return M*y},
'beam-truss':q=>{const[P,a]=N(q);/* moment about a support, cutting one bar and the bottom */const R=P/2,tie=R/Math.tan(a*D);return Math.hypot(R,tie)}};
let n=0,bad=0;const mine=m.SKILLS.filter(s=>['stress','micro','stability','shock','vibration','heatpump','ode'].includes(s.topic)||['fluid-scale','fluid-jet','cycle-thrust','control-gm','control-pm','wing-circ','rot-coriolis','beam-truss'].includes(s.id));
for(const s of mine){if(!F[s.id]){console.log('no check',s.id);bad++;continue}for(let i=0;i<(s.id==='sa-phugoid'?6:60);i++){const q=s.g(p),r=F[s.id](q.q);n++;if(!(Math.abs(r-q.ans)<=Math.abs(q.ans)*.005)){console.log('MISMATCH',s.id,r,q.ans,q.q.replace(/<[^>]*>/g,''));bad++;break}}}
const near=(w,a,b,t)=>{if(!(Math.abs(a-b)<=Math.abs(b)*t)){console.log('MISMATCH',w,a,b);bad++}};
// Models against published values: oblique shock tables, and R-134a tables for a cycle between 0 and 40 °C
{const r=m.wedge({shM:3,wedgeA:15,turnO:0});near('shock angle',r.beta,32.24,.001);near('M2',r.M2,2.255,.002);near('turn limit at Mach 2',m.wedge({shM:2,wedgeA:5,turnO:0}).thMax,22.97,.001);near('expansion angle at Mach 2',m.pmAngle(2)/D,26.38,.001);near('expansion by integral',pm(2.4),m.pmAngle(2.4),.0001);
const o=obl(3,r.beta*D);near('shock conserves',o.p,r.p,1e-6);near('shock turns',o.turn/D,15,1e-6)}
{const r=m.heatpump({job:'warm',outT:8,inT:32,gapT:8,compE:100,leakUA:200});near('boiling pressure 0 °C',r.p1,292.8,.01);near('boiling pressure 40 °C',r.p2,1016.6,.01);near('heat out',r.qH,167,.03);near('work',r.w,25.5,.05)}
for(let i=0;i<400;i++){const s={job:i%2?'warm':'cool',outT:p(-25,45,1),inT:p(15,30,1),gapT:p(2,20,1),compE:p(40,100,1),leakUA:200},r=m.heatpump(s);if(r.need>0&&r.cop>r.carnot*1.001){console.log('MISMATCH beats Carnot',JSON.stringify(s),r.cop,r.carnot);bad++}}
// Bar: finite differences. Vibration: step the equation of motion. Stability: does the full motion agree with the sign of the margin?
for(const shape of ['block','left','full']){const l=.2,a=12e-6,n=200,dx=l/n,dt=.4*dx*dx/a,s={shape,warmT:25,terms:60,diffA:12,barL:l},r=m.heatbar(s);let T=Array.from({length:n+1},(_,i)=>{const f=i/n;return i===0||i===n?0:Math.abs(f-.25)<1e-9||Math.abs(f-.75)<1e-9?(shape==='block'?50:shape==='full'?100:f<.5?100:0):shape==='left'&&i===n/2?50:r.start(f)});const steps=Math.round(r.t/dt);for(let k=0;k<steps;k++)T=T.map((v,i)=>i===0||i===n?0:v+.4*(T[i-1]-2*v+T[i+1]));for(const f of [.2,.5,.7])near('bar '+shape+f,r.T(f),T[f*n],.01)}
for(let i=0;i<30;i++){const s={vibM:p(5,200,5),vibK:p(1,100,1),vibZ:p(.02,.9,.02),vibF:100,drvF:p(.3,8,.1)},r=m.vibration(s),y=rk(([x,v],t)=>[v,(100*Math.sin(2*Math.PI*s.drvF*t)-r.c*v-r.k*x)/s.vibM],[0,0],2,20000)[0];if(Math.abs(y-r.x(2))>1e-4*r.X0+1e-9){console.log('MISMATCH vibration',JSON.stringify(s),y,r.x(2));bad++}}
for(let i=0;i<150;i++){const s={cgPos:p(0,70,1),tailA:p(.5,6,.5),tailL:p(2.5,7,.5),flyV:p(35,90,5),gust:2},r=m.stability(s);if(Math.abs(r.SM)<.05)continue;const lost=r.fly().end==='lost';if(lost===r.stable){console.log('MISMATCH stability',JSON.stringify(s),r.SM,lost);bad++}}
{const r=m.stability({cgPos:30,tailA:3,tailL:4.5,flyV:50,gust:2}),o=r.fly().out.filter(q=>q[0]>4),z=[];for(let i=1;i<o.length;i++)if(o[i-1][2]*o[i][2]<0)z.push(o[i][0]);const k=(z[2]-z[0])/r.Tph;/* Lanchester's rule runs short; the page says 10 to 45% */if(k<1.1||k>1.45){console.log('MISMATCH slow swoop ratio',k);bad++}}
for(const x of [.1,.5,1,2,2.6])near('erf '+x,m.erf(x),erf(x),1e-6);
// Lessons say what the models say, and every challenge can be won
const src=fs.readFileSync(root+'/app.js','utf8'),ST=eval('('+src.match(/START = (\{[\s\S]*?\n\})/)[1]+')'),fn={stress:'stress',micro:'micro',stability:'stability',shock:'wedge',vibration:'vibration',heatpump:'heatpump',ode:'heatbar'};
const V={stress:[r=>r.cut.n,r=>r.cut.n,r=>r.cut.t,r=>r.vm],micro:[r=>r.yield,r=>r.phases,r=>r.pearl,r=>r.reach],stability:[r=>r.fly().end,r=>r.Lt,r=>r.SM,r=>r.Tph],shock:[r=>r.beta,r=>r.detached,r=>r.M3,r=>r.p],vibration:[r=>r.mag(r.r),r=>r.mag(r.r),r=>r.X,r=>r.T],heatpump:[r=>r.cop,r=>r.cop,r=>r.W,r=>r.QH/r.QL],ode:[r=>r.T(.26),r=>Math.abs(r.amp(5)/r.b(5))/Math.abs(r.amp(1)/r.b(1)),r=>r.tau,r=>r.tau]};
const OK={stress:[(a,b)=>b===50,(a,b)=>a===0&&Math.abs(b-60)<1e-9,(a,b)=>Math.abs(b)<1e-9&&Math.abs(a)>40,(a,b)=>Math.abs(a-b)<1e-9],micro:[(a,b)=>b/a>1.8&&b/a<2.3,(a,b)=>a==='fer+cem'&&b==='aust',(a,b)=>a>.2&&a<.28&&b>.99,(a,b)=>Math.abs(b/a-2)<1e-6],stability:[(a,b)=>a==='flying'&&b==='lost',(a,b)=>b<-5*Math.abs(a)+1&&b<-900,(a,b)=>b<a/2&&Math.round(a*100)===22&&Math.round(b*100)===9,(a,b)=>b/a===2],shock:[(a,b)=>b<a-10,(a,b)=>!a&&b,(a,b)=>b>a+.5,(a,b)=>a.toFixed(1)==='2.2'&&b.toFixed(1)==='3.7'],vibration:[(a,b)=>b>10*a,(a,b)=>b<.06,(a,b)=>Math.abs(b/a-.5)<.01,(a,b)=>b>50*a],heatpump:[(a,b)=>b>5.5&&b<6.6,(a,b)=>b/a>.45&&b/a<.6&&b>3,(a,b)=>b/a>.4&&b/a<.6,(a,b)=>b>1],ode:[(a,b)=>true,(a,b)=>a===1&&b<.1,(a,b)=>Math.abs(b/a-4)<1e-9,(a,b)=>a/b>9&&a/b<10.5]};
for(const t in V)L[t].forEach((q,i)=>{const[a,b]=['from','to'].map(k=>V[t][i](m[fn[t]]({...ST[t],...q[k]})));if(!OK[t][i](a,b)){console.log('MISMATCH lesson',t,i+1,a,b);bad++}});
const win=(t,f)=>{let c=0;f(()=>c++);console.log('ways to win',t,c);if(!c){console.log('MISMATCH no solution',t);bad++}};
win('stress',y=>{for(let s=60;s<=90;s++)for(let a=-90;a<=90;a+=.5){const r=m.stress({strx:120,stry:0,shr:s,cutA:a,sigy:250});if(s>=66&&r.nf>=1.5&&Math.abs(r.cut.t)<1.6)y()}});
win('micro',y=>{for(let T=850;T<=950;T+=5)for(let h=1;h<=10;h+=.5){const r=m.micro({carb:.2,mtemp:T,grainD:50,soakH:h});if(r.hot&&r.conc(1)>=.4)y()}});
win('stability',y=>{for(let A=1;A<2.05;A+=.1)for(let l=3;l<=6.5;l+=.1)if(m.stability({...ST.stability,cgPos:40,tailA:A,tailL:l}).SM>=.1)y()});
win('shock',y=>{for(let w=5;w<34;w+=.5){const r=m.wedge({shM:3,wedgeA:w,turnO:0});if(r.M2<=2.15&&r.p0>=.82)y()}});
win('vibration',y=>{for(let k=2;k<=60;k+=.5)for(let z=.01;z<.6;z+=.01){const r=m.vibration({vibM:50,vibK:k,vibZ:z,vibF:200,drvF:10});if(r.T<=.1&&r.peak<=3&&r.sag<=.06)y()}});
win('heatpump',y=>{for(let g=5;g<=20;g+=.5)for(let e=50;e<=70;e++)if(m.heatpump({job:'warm',outT:-10,inT:21,gapT:g,compE:e,leakUA:200}).W<=1.4)y()});
win('ode',y=>{for(let l=.16;l<.3;l+=.005)if(m.heatbar({shape:'full',warmT:100,terms:25,diffA:12,barL:l}).mid<10)y()});
// Extreme slider positions must not break a model
const CT=eval('('+src.match(/CONTROLS = (\{[\s\S]*?\n\})/)[1]+')');for(const t in fn)for(let i=0;i<(t==='stability'?300:3000);i++){const s={...ST[t]};for(const c of CT[t])s[c[0]]=Math.random()<.4?(Math.random()<.5?c[2]:c[3]):p(c[2],c[3],c[4]);const r=m[fn[t]](s);for(const k in r)if(typeof r[k]==='number'&&isNaN(r[k])){console.log('NaN in',t,k,JSON.stringify(s));bad++;break}}
console.log(n,'problems solved again');console.log('mismatches',bad);process.exitCode=bad?1:0;
