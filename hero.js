
const c=document.querySelector('.hr4 canvas'),fig=c&&c.parentNode;
if(!c||!window.THREE)h4fail();else
(async()=>{try{
const D=await (await fetch('assets/shell-model.json')).json();
const load=async(k,T)=>new T(await new Response(new Blob([Uint8Array.from(atob(D[k]),x=>x.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const f=a=>Float32Array.from(a,v=>v/20000);
const V=f(await load('V',Int16Array)),N=Float32Array.from(await load('N',Int8Array),v=>v/127),I=await load('I',Uint32Array),CI=await load('C',Uint32Array);
const R=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true}),S=new THREE.Scene(),C=new THREE.PerspectiveCamera(20.8,1,1,60),M=new THREE.Group();S.add(M);
const geo=p=>new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(p,3));
const solid=geo(V);solid.setIndex(new THREE.BufferAttribute(I,1));
M.add(new THREE.Mesh(solid,new THREE.MeshBasicMaterial({colorWrite:false,side:2,polygonOffset:true,polygonOffsetFactor:1.5,polygonOffsetUnits:2})));
const line=(g,o)=>{const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xcfd9dd,transparent:true,opacity:o}));l.frustumCulled=false;M.add(l);return l};
line(geo(f(await load('H',Int16Array))),.95);line(geo(f(await load('S',Int16Array))),.45);
// view-dependent silhouettes: where n·view changes sign across a curved triangle
const sil=new Float32Array(CI.length*2),sg=geo(sil);line(sg,.95);const s=new Float32Array(V.length/3),eye=new THREE.Vector3();
const silhouettes=()=>{M.updateMatrixWorld();eye.copy(C.position);M.worldToLocal(eye);
for(let i=0,j=0;j<V.length;i++,j+=3)s[i]=N[j]*(eye.x-V[j])+N[j+1]*(eye.y-V[j+1])+N[j+2]*(eye.z-V[j+2])||1e-6;
let n=0;for(let t=0;t<CI.length;t+=3){const a=CI[t],b=CI[t+1],d=CI[t+2],p=s[a]>0,q=s[b]>0,r=s[d]>0;if(p==q&&q==r)continue;
for(const[u,v]of[[a,b],[b,d],[d,a]])if((s[u]>0)!=(s[v]>0)){const k=s[u]/(s[u]-s[v]);for(let m=0;m<3;m++)sil[n++]=V[u*3+m]+(V[v*3+m]-V[u*3+m])*k}}
sg.setDrawRange(0,n/3);sg.attributes.position.needsUpdate=true};
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,Q=THREE.Quaternion,V3=THREE.Vector3;
// turntable: fixed lean, then clamped tilt, then free spin; home pose matches the Fusion screenshot (mirrored in step_to_model.py's fallback)
const rad=Math.PI/180,LEAN=-27.32*rad,P0=-23.17*rad,Y0=-28.22*rad,LO=-65*rad,HI=40*rad,SOFT=30*rad;
const B=new Q().setFromAxisAngle(new V3(1,0,0),Math.PI/2),eu=new THREE.Euler(0,0,0,'ZXY');
let yaw=Y0,pit=P0,vy=0,vp=0,drag=null,prev=0,phase=0,env=0,seen=true,dirty=true;
M.position.set(0,0,0);
const halt=()=>{vy=vp=env=phase=0};
// sensitivity fades out inside the last 30 degrees before either limit
const tilt=(p,d)=>{const lim=d>0?HI:LO,room=Math.abs(lim-p);return room>SOFT?p+d:lim-(lim-p)*Math.exp(-Math.abs(d)/SOFT)};
const turn=(dx,dy)=>{yaw+=dx;pit=tilt(pit,dy);halt();dirty=true};
c.onpointerdown=ev=>{ptr=[ev.clientX,ev.clientY];const on=hit();if(ev.pointerType!=='mouse')ptr=null;if(!on)return;over=true;c.style.cursor='grabbing';drag=[ev.clientX,ev.clientY];halt();c.setPointerCapture(ev.pointerId)};
c.onpointermove=ev=>{if(!drag)return;turn((ev.clientX-drag[0])*.008,(ev.clientY-drag[1])*.008);drag=[ev.clientX,ev.clientY]};
c.onpointerup=c.onpointercancel=c.onlostpointercapture=()=>{if(drag){drag=null;moved=true}};
const held=new Set();let kx=0,ky=0;
c.onkeydown=ev=>{if(!/^Arrow/.test(ev.key))return;ev.preventDefault();ev.stopPropagation();held.add(ev.key)};
c.onkeyup=ev=>held.delete(ev.key);c.onblur=()=>held.clear();
const keys=dt=>{const a=k=>held.has('Arrow'+k)?1:0,e=1-Math.exp(-dt*8);kx+=((a('Right')-a('Left'))*1.8-kx)*e;ky+=((a('Down')-a('Up'))*1.6-ky)*e;
if(!held.size&&Math.abs(kx)+Math.abs(ky)<.02){kx=ky=0;return false}
yaw+=kx*dt;pit=tilt(pit,ky*dt);vy=vp=env=phase=0;dirty=true;return true};
new ResizeObserver(()=>{const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;R.setPixelRatio(Math.min(devicePixelRatio,2));R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix();frame();dirty=true;}).observe(c);
new IntersectionObserver(en=>{seen=en[0].isIntersecting}).observe(c);
// critically damped spring home (shortest way round), then a sway that fades in
const SWAY=.16;
const step=dt=>{const ey=Math.atan2(Math.sin(yaw-Y0+SWAY*env*Math.sin(phase)),Math.cos(yaw-Y0+SWAY*env*Math.sin(phase))),ep=pit-P0;
if(!still&&Math.hypot(ey,ep)<.05){env=Math.min(1,env+dt/3);phase+=dt*env*.45}
if(!env&&Math.abs(ey)+Math.abs(ep)+Math.abs(vy)+Math.abs(vp)<1e-4)return;
vy+=(-20*ey-9*vy)*dt;vp+=(-20*ep-9*vp)*dt;yaw+=vy*dt;pit+=vp*dt;dirty=true};
// entrance: one continuous sweep into the home pose, already under way as it fades in
const Z=new V3(0,0,1),qa=new Q();
// part of the roll, a little turn and a little distance, all unwound together
const ROLL=.9,TURN=0,FAR=.05,RATE=3;
// critically damped: picks up quickly, then a long soft landing
const left=s=>s>2.8?0:(1+RATE*s)*Math.exp(-RATE*s);
const Y=new V3(0,1,0),qs=new Q();let sc=0;
// scrolling towards the next section turns and rolls the part, and scrolling back undoes it
const scrollT=()=>Math.min(1,Math.max(0,scrollY/(innerHeight*.85)));
const scrolled=(q,k)=>{q.premultiply(qs.setFromAxisAngle(Y,.9*k));return q.multiply(qs.setFromAxisAngle(Z,.55*k))};
// k runs from 1 (start pose) to 0 (home)
let k=still?0:1,t0=null,shown=false,go=false;
const drop=()=>{k=still?0:1;t0=null};
const qOf=(y,p,out)=>out.setFromEuler(eu.set(p,y,LEAN)).multiply(B);
// extreme points of the mesh: enough to know the bounds of any rotation
const hull=[];{const seen=new Set();for(let k=0;k<200;k++){const zz=1-(k+.5)/100,rr=Math.sqrt(1-zz*zz),dx=Math.cos(k*2.39996)*rr,dy=Math.sin(k*2.39996)*rr;let best=-1e9,at=0;
for(let j=0;j<V.length;j+=3){const d=V[j]*dx+V[j+1]*dy+V[j+2]*zz;if(d>best){best=d;at=j}}if(!seen.has(at)){seen.add(at);hull.push(new V3(V[at],V[at+1],V[at+2]))}}}
const tmp=new V3();
const D0=qOf(Y0,P0,new Q()).invert().multiply(new Q(.02367,.26393,-.89066,-.36946));if(D0.w<0)D0.set(-D0.x,-D0.y,-D0.z,-D0.w);
const ANG=2*Math.acos(D0.w),AX=new V3(D0.x,D0.y,D0.z).normalize();
// hovering with a mouse brings the part slightly closer, so it reads as something you can grab
const GROW=.03;let over=false,hov=0,ptr=null,moved=false,last=0;
// only the visible part counts, not the empty canvas around it
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),body=M.children[0];
const hit=()=>{if(!ptr)return false;const r=c.getBoundingClientRect();ndc.set((ptr[0]-r.left)/r.width*2-1,1-(ptr[1]-r.top)/r.height*2);
M.updateMatrixWorld();C.updateMatrixWorld();ray.setFromCamera(ndc,C);return ray.intersectObject(body).length>0};
const point=ev=>{if(ev.pointerType==='mouse'){ptr=[ev.clientX,ev.clientY];moved=true}};
c.addEventListener('pointerenter',point);c.addEventListener('pointermove',point);
c.addEventListener('pointerleave',()=>{ptr=null;moved=true});
const need=q=>{const tv=Math.tan(C.fov*Math.PI/360),th=tv*C.aspect;let d=0;for(const v of hull){tmp.copy(v).applyQuaternion(q);
d=Math.max(d,(Math.abs(tmp.x+M.position.x))/th+tmp.z,(Math.abs(tmp.y+M.position.y))/tv+tmp.z)}return d*1.035};
// post-multiplied, so it turns in model space; k=1 is the start pose, k=0 the home pose
const rolled=(q,k)=>q.multiply(qa.setFromAxisAngle(AX,ANG*k));
let base=9;
// one fixed distance per canvas size, fitted to every reachable angle: all yaw, the full tilt range and the entrance roll
function frame(){const q=new Q();base=0;for(let y=0;y<72;y++)for(let p=0;p<=21;p++)base=Math.max(base,need(qOf(y*5*rad,LO+(HI-LO)*p/21,q)));
for(let k=0;k<=1;k+=.02)base=Math.max(base,need(qOf(Y0,P0,q).multiply(qa.setFromAxisAngle(Z,Math.PI*2*k)))); // keeps the home size as it was
for(let k=0;k<=1;k+=.02)base=Math.max(base,need(rolled(qOf(Y0,P0,q),k)));
for(let k=0;k<=1;k+=.05)base=Math.max(base,need(scrolled(qOf(Y0,P0,q),k)))}
const pose=()=>{qOf(yaw,pit,M.quaternion);
if(k){rolled(M.quaternion,ROLL*k);M.quaternion.premultiply(qs.setFromAxisAngle(Y,-TURN*k))}
if(sc)scrolled(M.quaternion,sc);
fig.style.transform=sc?`translateY(${sc*90}px)`:'';
// never closer than the current angle needs, so the larger hover size cannot clip
C.position.set(0,0,Math.max(base/(1+GROW*hov),need(M.quaternion))*(1+FAR*k));c.style.pointerEvents=k>.05?'none':''};
window.heroReplay=()=>{held.clear();kx=ky=0;yaw=Y0;pit=P0;halt();drag=null;drop();ptr=null;over=false;hov=0;dirty=true;sc=0;
const root=document.documentElement;if(!shown||still)return;root.classList.remove('h4re');void root.offsetWidth;root.classList.add('h4re')};
R.setAnimationLoop(t=>{const dt=Math.min((t-prev)/1000,.05);prev=t;if(window.h4dead){R.setAnimationLoop(null);return}if((shown&&!seen)||!fig.clientWidth)return;
if(k&&go){if(t0===null)t0=t;k=left((t-t0)/1000);dirty=true} // clock time, so it stays in step with the text
if(k<.02&&!drag&&!keys(dt))step(dt);
if(!shown)sc=still?0:scrollT();else if(!still){const to=scrollT(),d=to-sc;if(Math.abs(d)>5e-4){sc+=d*(1-Math.exp(-dt*7));dirty=true}else if(sc!==to){sc=to;dirty=true}}
if((moved||(dirty&&ptr))&&t-last>80){moved=false;last=t;over=!!drag&&over||hit();c.style.cursor=over?drag?'grabbing':'grab':'default'}
const h=over?1:0;if(hov!==h&&!still){hov+=(h-hov)*(1-Math.exp(-dt*12));if(Math.abs(h-hov)<.002)hov=h;dirty=true}
if(!dirty)return;dirty=false;pose();silhouettes();R.render(S,C);
if(!shown){shown=true;setTimeout(()=>{go=true;document.documentElement.classList.remove('h4wait')},Math.max(30,700-performance.now()))}});
}catch(e){console.error(e);h4fail()}})();

// returning to Home: top of the page, entrance again
(()=>{const onHome=()=>document.querySelector('[data-v=home]').classList.contains('on');let was=null;
const replay=()=>{scrollTo({top:0,behavior:'instant'});if(window.heroReplay&&!window.h4dead)heroReplay()};
addEventListener('DOMContentLoaded',()=>{was=onHome()});
addEventListener('hashchange',()=>setTimeout(()=>{const now=onHome(),h=location.hash;if(now&&!was&&(h===''||h==='#home'))replay();was=now},30));
document.addEventListener('click',e=>{const a=e.target.closest('header a');if(a&&(a.hash==='#home'||a.classList.contains('logo')||a.classList.contains('mark'))&&onHome()&&(location.hash===a.hash||!a.hash)){e.preventDefault();replay()}else if(a&&a.hash==='#home'&&onHome())setTimeout(replay,40)},true);
addEventListener('pageshow',e=>{if(e.persisted&&onHome())replay()})})();
