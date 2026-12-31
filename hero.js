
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
// turntable: fixed lean, then clamped tilt, then free spin; home pose matches the Fusion screenshot
const rad=Math.PI/180,LEAN=-27.32*rad,P0=-23.17*rad,Y0=-28.22*rad,LO=-65*rad,HI=40*rad,SOFT=30*rad;
const B=new Q().setFromAxisAngle(new V3(1,0,0),Math.PI/2),eu=new THREE.Euler(0,0,0,'ZXY');
let yaw=Y0,pit=P0,vy=0,vp=0,drag=null,prev=0,phase=0,env=0,seen=true,dirty=true;
M.position.set(0.059,0.080,0);
const halt=()=>{vy=vp=env=phase=0};
// sensitivity fades out inside the last 30 degrees before either limit
const tilt=(p,d)=>{const lim=d>0?HI:LO,room=Math.abs(lim-p);return room>SOFT?p+d:lim-(lim-p)*Math.exp(-Math.abs(d)/SOFT)};
const turn=(dx,dy)=>{yaw+=dx;pit=tilt(pit,dy);halt();dirty=true};
c.onpointerdown=ev=>{drag=[ev.clientX,ev.clientY];halt();c.setPointerCapture(ev.pointerId)};
c.onpointermove=ev=>{if(!drag)return;turn((ev.clientX-drag[0])*.008,(ev.clientY-drag[1])*.008);drag=[ev.clientX,ev.clientY]};
c.onpointerup=c.onpointercancel=c.onlostpointercapture=()=>drag=null;
c.onkeydown=ev=>{const k={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]}[ev.key];if(k){ev.preventDefault();ev.stopPropagation();turn(...k)}};
new ResizeObserver(()=>{const w=fig.clientWidth,h=fig.clientHeight;if(!w||!h)return;R.setPixelRatio(Math.min(devicePixelRatio,2));R.setSize(w,h,false);C.aspect=w/h;C.position.set(0,0,9.19*Math.max(1,.9/C.aspect));C.updateProjectionMatrix();dirty=true;}).observe(fig);
new IntersectionObserver(en=>seen=en[0].isIntersecting).observe(c);
// critically damped spring home (shortest way round), then a sway that fades in
const step=dt=>{const ey=Math.atan2(Math.sin(yaw-Y0+.11*env*Math.sin(phase)),Math.cos(yaw-Y0+.11*env*Math.sin(phase))),ep=pit-P0;
if(!still&&Math.hypot(ey,ep)<.05){env=Math.min(1,env+dt/3);phase+=dt*env*.45}
if(!env&&Math.abs(ey)+Math.abs(ep)+Math.abs(vy)+Math.abs(vp)<1e-4)return;
vy+=(-20*ey-9*vy)*dt;vp+=(-20*ep-9*vp)*dt;yaw+=vy*dt;pit+=vp*dt;dirty=true};
// entrance: descends and swivels in, nearest bottom corner leading, settling into the home pose
const UP=new V3(0,1,0),rest=new Q().setFromEuler(eu.set(P0,Y0,LEAN)).multiply(B);
const lead=[[-1,0],[-1,1],[1,0],[1,1]].map(([x,d])=>new V3(x*32.5,d?8.75:-8.75,53).multiplyScalar(3/106.6).applyQuaternion(rest)).sort((a,b)=>b.z-a.z)[0];
const axis=lead.clone().cross(new V3(0,-1,0)).normalize(),qa=new Q(),qb=new Q(),DUR=1.7;let et=still?DUR:0,shown=false;
const pose=()=>{const k=et>=DUR?0:Math.exp(-4*et)*(Math.cos(4*et)+Math.sin(4*et));
M.quaternion.setFromEuler(eu.set(pit,yaw,LEAN)).multiply(B).premultiply(qa.setFromAxisAngle(UP,-1.1*k)).premultiply(qb.setFromAxisAngle(axis,.45*k));
M.scale.setScalar(1-.12*k);c.style.transform=k?`translateY(${-70*k}px)`:'';c.style.pointerEvents=k?'none':''};
R.setAnimationLoop(t=>{const dt=Math.min((t-prev)/1000,.05);prev=t;if(window.h4dead){R.setAnimationLoop(null);return}if(!seen||!fig.clientWidth)return;
if(et<DUR){if(shown){et+=dt;dirty=true}}else if(!drag)step(dt);
if(!dirty)return;dirty=false;pose();silhouettes();R.render(S,C);
if(!shown){shown=true;requestAnimationFrame(()=>document.documentElement.classList.remove('h4wait'))}});
}catch(e){console.error(e);h4fail()}})();
