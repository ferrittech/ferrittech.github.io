const USER='ferrittech';
const PRINTABLES=''; // paste your Printables profile link here
const WISE=''; // paste your Wise payment link here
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
const v=$$('.view'),head=$('header');let chs=[],side=[];
// slideshow
const box=$('.show'),stage=$('.stage'),sl=$$('.sl'),pp=$('#pp');let cur=0,on=!matchMedia('(prefers-reduced-motion:reduce)').matches,timer,sx=null;
const th=sl.map((s,i)=>{const i0=s.firstChild,b=document.createElement('button');b.type='button';b.setAttribute('aria-label',i0.alt);b.innerHTML=`<img src="${i0.getAttribute('src')}" alt="" loading="lazy">`;b.onclick=()=>move(i);$('.th').append(b);return b});
function wait(){clearTimeout(timer);if(on)timer=setTimeout(()=>{const r=box.getBoundingClientRect();r.width&&r.bottom>0&&r.top<innerHeight&&!document.hidden?move(cur+1):wait()},5000)}
function move(i){cur=(i+sl.length)%sl.length;[sl,th].forEach(l=>l.forEach((e,k)=>e.classList.toggle('cur',k===cur)));$('.cap').textContent=`${sl[cur].firstChild.alt} (${cur+1} of ${sl.length})`;wait()}
$('#prev').onclick=()=>move(cur-1);$('#next').onclick=()=>move(cur+1);
pp.textContent=on?'Pause':'Play';pp.onclick=()=>{on=!on;pp.textContent=on?'Pause':'Play';wait()};
box.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')move(cur-1);if(e.key==='ArrowRight')move(cur+1)});
stage.addEventListener('pointerdown',e=>{sx=e.clientX;stage.setPointerCapture(e.pointerId)});
stage.addEventListener('pointerup',e=>{if(sx!==null&&Math.abs(e.clientX-sx)>40)move(cur-Math.sign(e.clientX-sx));sx=null});
stage.addEventListener('pointercancel',()=>sx=null);
move(0);
function spy(){if(!side.length)return;let k=0;chs.forEach((c,i)=>{if(c.getBoundingClientRect().top<innerHeight*.4)k=i});side.forEach((a,i)=>a.classList.toggle('cur',i===k));const n=side[0].parentNode;n.scrollLeft=side[k].offsetLeft-side[0].offsetLeft}
addEventListener('scroll',spy,{passive:true});
function go(){const h=location.hash.slice(1),g=h.startsWith('g/');if(repos.length&&(h==='guides'||g||(h.startsWith('g-')&&!shown)))guide(g?h.slice(2):repos[0]);const ch=h.startsWith('g-')&&document.getElementById(h),t=v.find(x=>x.dataset.v===(ch||g?'guides':h))||v[0];
v.forEach(x=>x.classList.toggle('on',x===t));$$('header nav a').forEach(a=>a.classList.toggle('cur',a.hash==='#'+(t.dataset.v==='guides'?'pick':t.dataset.v)));
document.documentElement.style.setProperty('--h',head.offsetHeight+'px');
if(ch)ch.scrollIntoView({behavior:'instant'});else if(document.getElementById(h))document.getElementById(h).scrollIntoView();else scrollTo({top:0,behavior:'instant'});spy();wait()}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash){e.preventDefault();go()}});
history.scrollRestoration='manual';const seen={};let now=location.hash,back=false;
addEventListener('popstate',()=>back=true);document.addEventListener('click',e=>{if(e.target.closest('a[href^="#"]'))back=false},true);
addEventListener('hashchange',e=>{const from=new URL(e.oldURL).hash;go();if(back&&seen[location.hash]!==undefined)scrollTo({top:seen[location.hash],behavior:'instant'});back=false});
let y=0;addEventListener('scroll',()=>{seen[now]=scrollY;const max=document.documentElement.scrollHeight-innerHeight;$('#bar').style.width=$('[data-v=guides]').classList.contains('on')?(scrollY/max*100)+'%':'0';$('#up').classList.toggle('on',scrollY>innerHeight*1.5)},{passive:true});
addEventListener('hashchange',()=>now=location.hash);$('#up').onclick=()=>scrollTo({top:0,behavior:'smooth'});go();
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
// background: one small shader. slow soft colour, frosted unevenness, live grain
(()=>{const cv=$('#bg'),gl=cv.getContext('webgl',{antialias:false,powerPreference:'low-power'});if(!gl){cv.remove();return}
const prog=gl.createProgram();[[35633,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],[35632,`precision highp float;uniform vec2 r;uniform float t,s;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float blob(vec2 p,vec2 c,float k){vec2 d=p-c;return exp(-dot(d,d)*k);}
void main(){vec2 q=gl_FragCoord.xy,u=q/r,a=vec2(r.x/r.y,1.),g=mat2(.8,.6,-.6,.8)*q/s,p=u*a;
float c=n(g/1.7),dx=n((g+vec2(1.,0.))/1.7)-c,dy=n((g+vec2(0.,1.))/1.7)-c,w=n(g/6.);
p+=vec2(dx,dy)*.09+(vec2(w,n(g/6.+9.))-.5)*.035;
vec3 col=vec3(.07,.084,.094);
col=mix(col,vec3(.20,.38,.44),.8*blob(p,vec2(.22+.2*sin(t*.14),.75+.18*cos(t*.11))*a,2.8));
col=mix(col,vec3(.15,.27,.38),.8*blob(p,vec2(.78+.18*cos(t*.12),.28+.2*sin(t*.1))*a,3.));
col=mix(col,vec3(.30,.46,.47),.35*blob(p,vec2(.5+.3*sin(t*.09),.5+.25*cos(t*.13))*a,7.));
col+=(dx-dy)*.075+(w-.5)*.018;
gl_FragColor=vec4(col,1.);}`]].forEach(([type,src])=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);gl.attachShader(prog,sh)});
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){cv.remove();return}gl.useProgram(prog);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const [R,T,S]=['r','t','s'].map(n=>gl.getUniformLocation(prog,n));let frame=0;
const draw=ms=>{const d=Math.min(devicePixelRatio||1,2),W=Math.round(cv.clientWidth*d),H=Math.round(cv.clientHeight*d);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;gl.viewport(0,0,cv.width,cv.height)}
gl.uniform2f(R,cv.width,cv.height);gl.uniform1f(T,ms/1000);gl.uniform1f(S,d);gl.drawArrays(gl.TRIANGLES,0,3)};
draw(0);addEventListener('resize',()=>draw(performance.now()));
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)setInterval(()=>{if(!document.hidden)draw(performance.now())},66)})();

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
if(WISE)document.querySelector('.wise').outerHTML=`<a class="wise" href="${WISE}" target="_blank">Contribute through Wise</a>`;
document.querySelectorAll('[data-file]').forEach(async li=>{const p=li.dataset.file;if((await fetch(raw(main)+p,{method:'HEAD'}).catch(()=>0)).ok){li.querySelector('span').innerHTML=`<a href="${gh(main)}/raw/HEAD/${p}">${li.querySelector('span').textContent}</a>`;li.querySelector('em').remove()}});
if(PRINTABLES)$('.cx-bar').insertAdjacentHTML('beforeend',`<a href="${PRINTABLES}"><i>Printables</i>ferrit tech</a>`);
go()}
load();
