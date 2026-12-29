const USER='ferrittech';
const PRINTABLES=''; // paste your Printables profile link here
const raw=r=>`https://raw.githubusercontent.com/${USER}/${r}/HEAD/`,gh=r=>`https://github.com/${USER}/${r}`;
const readme=r=>fetch(raw(r)+'README.md').then(x=>{if(!x.ok)throw 0;return x.text()});
const none=(img,t)=>{const d=document.createElement('div');d.className='none '+img.className;d.textContent=t;img.replaceWith(d)};
const slug=t=>t.toLowerCase().trim().replace(/[^\w\- ]/g,'').replace(/ /g,'-');
function render(md,r){const el=document.createElement('div');el.innerHTML=DOMPurify.sanitize(marked.parse(md));
el.querySelectorAll('img').forEach(i=>{i.onerror=()=>none(i,i.alt||'Photo coming soon');i.src=new URL(i.getAttribute('src').replace(/^\//,''),raw(r))});
el.querySelectorAll('a[href]').forEach(a=>{const h=a.getAttribute('href');if(h[0]==='#'||h.startsWith('mailto:'))return;a.href=new URL(h,gh(r)+'/blob/HEAD/');a.target='_blank'});
el.querySelectorAll('blockquote p:first-child').forEach(p=>p.innerHTML=p.innerHTML.replace(/^\[!(\w+)\]/,'$1: '));return el}
// parts linked from the guide, matched to repos in projects.txt
const PARTS={bracket:/bracket/i,buttons:/center_buttons/i,adapter:/adapter/i};let repos=[];
function fill(box,id){const t=document.getElementById('t-'+id),r=repos.find(x=>x===id||PARTS[id]?.test(x));
box.dataset.id=id;box.innerHTML=t?t.innerHTML:'<p>Loading...</p>';if(!r)return;
const dl=`<p><a href="${gh(r)}/archive/HEAD.zip">Download files (ZIP)</a></p>`;
readme(r).then(md=>{if(box.dataset.id!==id)return;box.innerHTML=dl;box.append(...render(md,r).childNodes)}).catch(()=>box.insertAdjacentHTML('beforeend',dl))}

const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const v=$$('.view'),track=$('.track'),sl=$$('.sl'),th=$$('.th button'),pp=$('#pp'),head=$('header');let chs=[],side=[];
let cur=0,on=!matchMedia('(prefers-reduced-motion:reduce)').matches,timer,down=null;
const pos=i=>sl[i].offsetLeft-sl[0].offsetLeft;
const move=i=>{track.scrollTo({left:pos((i+sl.length)%sl.length),behavior:'smooth'})};
function wait(){clearTimeout(timer);if(on&&!down)timer=setTimeout(()=>{const r=track.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<innerHeight)move(cur+1);wait()},4000)}
function mark(){if(!track.clientWidth)return;cur=sl.reduce((b,_,i)=>Math.abs(pos(i)-track.scrollLeft)<Math.abs(pos(b)-track.scrollLeft)?i:b,0);sl.forEach((e,i)=>e.classList.toggle('cur',i===cur));th.forEach((e,i)=>e.classList.toggle('cur',i===cur))}
track.addEventListener('scroll',()=>{mark();wait()},{passive:true});
// mouse drag (touch screens swipe natively)
track.addEventListener('pointerdown',e=>{clearTimeout(timer);if(e.pointerType!=='mouse')return;down={x:e.clientX,left:track.scrollLeft,i:cur};track.classList.add('drag');track.setPointerCapture(e.pointerId)});
track.addEventListener('pointermove',e=>{if(down)track.scrollLeft=down.left-(e.clientX-down.x)});
function drop(e){if(down){const d=e.clientX-down.x;let t=cur;if(t===down.i&&Math.abs(d)>40)t=Math.max(0,Math.min(sl.length-1,t-Math.sign(d)));down=null;track.classList.remove('drag');move(t)}wait()}
['pointerup','pointercancel','touchend'].forEach(n=>track.addEventListener(n,drop));
$('#prev').onclick=()=>move(cur-1);$('#next').onclick=()=>move(cur+1);th.forEach((b,i)=>b.onclick=()=>move(i));
pp.textContent=on?'Pause':'Play';pp.onclick=()=>{on=!on;pp.textContent=on?'Pause':'Play';wait()};
function spy(){if(!side.length)return;let k=0;chs.forEach((c,i)=>{if(c.getBoundingClientRect().top<innerHeight*.4)k=i});side.forEach((a,i)=>a.classList.toggle('cur',i===k));const n=side[0].parentNode;n.scrollLeft=side[k].offsetLeft-side[0].offsetLeft}
addEventListener('scroll',spy,{passive:true});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');io.unobserve(e.target)}}),{threshold:.1});$$('.rv').forEach(e=>io.observe(e));
const nav=()=>{document.body.classList.toggle('home',$('[data-v=home]').classList.contains('on'));document.body.classList.toggle('past',scrollY>innerHeight*.7)};
addEventListener('scroll',nav,{passive:true});
const hx=$('.hx-a'),nd=$('.nudge');let tx=0,ty=0,ts=1,cx=0,cy=0,cs=1;
if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
hx.addEventListener('pointermove',e=>{const r=hx.getBoundingClientRect();tx=((e.clientX-r.left)/r.width-.5)*22;ty=((e.clientY-r.top)/r.height-.5)*16;ts=1.025},{passive:true});
['pointerleave','pointercancel','pointerup'].forEach(n=>hx.addEventListener(n,e=>{if(n!=='pointerup'||e.pointerType!=='mouse'){tx=ty=0;ts=1}}));
let raf=0;const ease=()=>{cx+=(tx-cx)*.07;cy+=(ty-cy)*.07;cs+=(ts-cs)*.07;nd.style.transform=`translate(${cx}px,${cy}px) scale(${cs})`;raf=Math.abs(tx-cx)+Math.abs(ty-cy)>.1||Math.abs(ts-cs)>.001?requestAnimationFrame(ease):0};['pointermove','pointerleave','pointerup'].forEach(n=>hx.addEventListener(n,()=>{raf||=requestAnimationFrame(ease)}))}addEventListener('hashchange',()=>setTimeout(nav));setTimeout(nav);
// photos drift inside their frames as you scroll
const ph=$$('.ph img'),drift=()=>ph.forEach(i=>{const r=i.parentNode.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)i.style.transform=`translateY(${((r.top+r.height/2)/innerHeight-.5)*-r.height*.1}px)`});
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)addEventListener('scroll',drift,{passive:true});
function go(){const h=location.hash.slice(1),g=h.startsWith('g/');if(repos.length&&(h==='guides'||g||(h.startsWith('g-')&&!shown)))guide(g?h.slice(2):repos[0]);const ch=h.startsWith('g-')&&document.getElementById(h),t=v.find(x=>x.dataset.v===(ch||g?'guides':h))||v[0];
v.forEach(x=>x.classList.toggle('on',x===t));$$('header nav a').forEach(a=>a.classList.toggle('cur',a.hash==='#'+(t.dataset.v==='guides'?'pick':t.dataset.v)));
document.documentElement.style.setProperty('--h',head.offsetHeight+'px');
if(ch)ch.scrollIntoView({behavior:'instant'});else if(document.getElementById(h))document.getElementById(h).scrollIntoView();else scrollTo({top:0,behavior:'instant'});spy();mark();wait()}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash){e.preventDefault();go()}});
history.scrollRestoration='manual';const seen={};let now=location.hash,back=false;
addEventListener('popstate',()=>back=true);document.addEventListener('click',e=>{if(e.target.closest('a[href^="#"]'))back=false},true);
addEventListener('hashchange',e=>{const from=new URL(e.oldURL).hash;go();if(back&&seen[location.hash]!==undefined)scrollTo({top:seen[location.hash],behavior:'instant'});back=false});
let y=0;addEventListener('scroll',()=>{seen[now]=scrollY;const max=document.documentElement.scrollHeight-innerHeight;$('#bar').style.width=$('[data-v=guides]').classList.contains('on')?(scrollY/max*100)+'%':'0';$('#up').classList.toggle('on',scrollY>innerHeight*1.5)},{passive:true});
addEventListener('hashchange',()=>now=location.hash);$('#up').onclick=()=>scrollTo({top:0,behavior:'smooth'});addEventListener('resize',mark);go();track.scrollLeft=pos(1);mark();
document.addEventListener('click',e=>{const b=e.target.closest('.cp');if(!b)return;const u=b.querySelector('u');try{navigator.clipboard.writeText('ftech').then(()=>{u.textContent='copied';setTimeout(()=>u.textContent='ftech',1500)}).catch(()=>{})}catch(x){}});;
(()=>{const sh=document.getElementById('sheet'),sc=document.getElementById('scrim'),body=document.getElementById('sh-body'),back=document.getElementById('sh-back');
let depth=0,opener=null,gy=0;const inGuide=()=>document.querySelector('[data-v=guides]').classList.contains('on');
function show(id){fill(body,id);sh.scrollTop=0;sh.classList.add('open');sc.classList.add('open');document.documentElement.style.overflow='hidden';back.textContent=inGuide()?'\u2190 Back to the guide':'\u2190 Back';back.focus({preventScroll:true})}
function hide(){sh.classList.remove('open');sc.classList.remove('open');document.documentElement.style.overflow='';if(opener)opener.focus({preventScroll:true})}
// the page underneath never moves: the address stays the same while a part is open
document.addEventListener('click',e=>{const b=e.target.closest('[data-part]');if(!b)return;if(!depth)opener=b;depth++;history.pushState({part:b.dataset.part,depth},'');show(b.dataset.part)});
addEventListener('popstate',e=>{if(e.state&&e.state.part){depth=e.state.depth;show(e.state.part)}else if(depth){depth=0;hide()}});
const close=()=>{if(depth)history.go(-depth)};back.onclick=()=>history.back();sc.onclick=close;addEventListener('keydown',e=>{if(e.key==='Escape')close()});
// the Guide tab returns to the last place you were reading
addEventListener('scroll',()=>{if(inGuide())gy=scrollY},{passive:true});
addEventListener('hashchange',()=>{if(location.hash==='#guides'&&gy)scrollTo({top:gy,behavior:'instant'})});})();
;
(()=>{if(!matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches)return;let last;
const reset=()=>{if(last){last.style.transform='';last.style.borderColor=''}last=null};
addEventListener('pointermove',e=>{const t=e.target.closest?.('.pt,.pic,.lead');if(t!==last)reset();if(!t)return;last=t;const r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5,m=t.matches('.pt')?7:3;
t.style.transform=`perspective(1000px) rotateX(${-y*m}deg) rotateY(${x*m}deg) translateY(-5px)`;t.style.borderColor='#86bccb80'},{passive:true});
document.documentElement.addEventListener('mouseleave',reset)})();

// background: one small shader. slow soft colour, frosted unevenness, live grain
(()=>{const cv=$('#bg'),gl=cv.getContext('webgl',{antialias:false,powerPreference:'low-power'});if(!gl){cv.remove();return}
const prog=gl.createProgram();[[35633,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],[35632,`precision highp float;uniform vec2 r;uniform float t,s;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float blob(vec2 p,vec2 c,float k){vec2 d=p-c;return exp(-dot(d,d)*k);}
void main(){vec2 u=gl_FragCoord.xy/r,a=vec2(r.x/r.y,1.),p=u*a;p+=(vec2(n(p*3.),n(p*3.+7.))-.5)*.14;
vec3 col=vec3(.082,.098,.106);
col=mix(col,vec3(.19,.34,.39),.6*blob(p,vec2(.18+.04*sin(t*.07),.82+.03*cos(t*.05))*a,3.));
col=mix(col,vec3(.17,.29,.34),.5*blob(p,vec2(.85+.03*cos(t*.06),.25+.04*sin(t*.045))*a,3.5));
col=mix(col,vec3(.30,.42,.45),.18*blob(p,vec2(.6+.05*sin(t*.04),.55)*a,7.));
col+=(n(gl_FragCoord.xy/3.)-.5)*.022+(h(gl_FragCoord.xy+s*61.7)-.5)*.055;
gl_FragColor=vec4(col,1.);}`]].forEach(([type,src])=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);gl.attachShader(prog,sh)});
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){cv.remove();return}gl.useProgram(prog);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const [R,T,S]=['r','t','s'].map(n=>gl.getUniformLocation(prog,n));let frame=0;
const draw=ms=>{if(cv.width!==cv.clientWidth||cv.height!==cv.clientHeight){cv.width=cv.clientWidth;cv.height=cv.clientHeight;gl.viewport(0,0,cv.width,cv.height)}
gl.uniform2f(R,cv.width,cv.height);gl.uniform1f(T,ms/1000);gl.uniform1f(S,frame++%16);gl.drawArrays(gl.TRIANGLES,0,3)};
draw(0);addEventListener('resize',()=>draw(performance.now()));
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)setInterval(()=>{if(!document.hidden)draw(performance.now())},80)})();

// bending glass on the top bar (Chrome and Edge, others keep the frosted blur)
if(navigator.userAgentData){const bar=$('header .wrap'),map=$('#map');new ResizeObserver(()=>{const w=bar.offsetWidth,h=bar.offsetHeight,e=24;
const s=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><linearGradient id="x"><stop stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="y" x2="0" y2="1"><stop stop-color="#00f"/><stop offset="1" stop-color="#000"/></linearGradient><rect width="100%" height="100%" fill="url(#x)"/><rect width="100%" height="100%" fill="url(#y)" style="mix-blend-mode:screen"/><rect x="${e}" y="${e/2}" width="${w-e*2}" height="${h-e}" rx="10" fill="#800080" style="filter:blur(8px)"/></svg>`;
map.setAttribute('href','data:image/svg+xml,'+encodeURIComponent(s));map.setAttribute('width',w);map.setAttribute('height',h);document.documentElement.classList.add('lens')}).observe(bar)}

// project tiles
function tiles(main){const all=repos.some(r=>PARTS.adapter.test(r))?repos:[...repos,'adapter'];
[$('#list'),$('#choose')].forEach(list=>all.forEach(r=>{const soon=r==='adapter',b=document.createElement(soon?'button':'a');b.className='pt';
if(soon){b.type='button';b.dataset.part=r}else b.href=r===main?'#guides':'#g/'+r;
b.innerHTML=`<img class="art" alt=""><b>${soon?'7G button to 5G click wheel adapter':r.replace(/_/g,' ')}</b><span>${soon?'Use metal buttons on a 5th gen.':''}</span>`;list.append(b);
const i=b.querySelector('img');i.onerror=()=>none(i,'Linework coming soon');i.src=r===main?$('.loop').src:soon?'data:,':raw(r)+'images/linework.png';
if(!soon)readme(r).then(md=>{const p=[...render(md,r).querySelectorAll('p')].find(p=>p.textContent.trim().length>40);if(p)b.querySelector('span').textContent=p.textContent.split('. ')[0].replace(/\.?$/,'.')}).catch(()=>{})}))}

// guide for whichever project was picked
var shown;
async function guide(r){if(r===shown||!repos.includes(r))return;shown=r;const main=r===repos[0],box=$('#chapters');
box.textContent='Loading the guide...';$('.side').textContent='';$('.chap').textContent='';chs=[];side=[];
$('[data-v=guides] h2').textContent=main?'Build guide':r.replace(/_/g,' ');$('[data-v=guides] blockquote').hidden=!main;
let md;try{md=await readme(r)}catch(e){shown=null;box.innerHTML=`<a href="${gh(r)}">Read the guide on GitHub</a>`;return}
if(shown!==r)return;box.textContent='';
const parts=md.split(/^(?=## )/m);
parts.slice(parts.length>1?1:0).filter(c=>!/^## (contents|features|versions|what|need)/i.test(c)).forEach((c,n)=>{
const el=render(c,r),h=el.querySelector('h2'),title=h?h.textContent:'Guide',id='g-'+slug(title),sec=document.createElement('section');
sec.className='ch';sec.id=id;if(h)h.textContent=`${n+1}. ${title}`;sec.append(...el.childNodes);
if(main&&/parts and tools/i.test(title))sec.insertAdjacentHTML('beforeend','<p>Goes with: <button type="button" class="pl" data-part="bracket">flash card bracket</button>, <button type="button" class="pl" data-part="buttons">centre button and click wheel</button>, <button type="button" class="pl" data-part="adapter">7G button adapter</button></p>');
if(!main&&n===0)sec.insertAdjacentHTML('afterbegin',`<p><a href="${gh(r)}/archive/HEAD.zip">Download files (ZIP)</a></p>`);
box.append(sec);const link=`<a href="#${id}"><i>${String(n+1).padStart(2,'0')}</i>${title}</a>`;
$('.side').insertAdjacentHTML('beforeend',link);$('.chap').insertAdjacentHTML('beforeend',link)});
chs=$$('.ch');side=$$('.side a');if(location.hash.startsWith('#g-'))go();spy()}

async function load(){
repos=(await fetch('projects.txt',{cache:'no-cache'}).then(x=>x.text())).split('\n').map(x=>x.trim()).filter(Boolean);
const main=repos[0];tiles(main);
document.querySelectorAll('[data-file]').forEach(async li=>{const p=li.dataset.file;if((await fetch(raw(main)+p,{method:'HEAD'}).catch(()=>0)).ok){li.querySelector('span').innerHTML=`<a href="${gh(main)}/raw/HEAD/${p}">${li.querySelector('span').textContent}</a>`;li.querySelector('em').remove()}});
if(PRINTABLES)$('.cx-bar').insertAdjacentHTML('beforeend',`<a href="${PRINTABLES}"><i>Printables</i>ferrit tech</a>`);
go()}
load();
