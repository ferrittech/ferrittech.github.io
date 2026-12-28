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
(function ease(){cx+=(tx-cx)*.07;cy+=(ty-cy)*.07;cs+=(ts-cs)*.07;nd.style.transform=`translate(${cx}px,${cy}px) scale(${cs})`;requestAnimationFrame(ease)})()}addEventListener('hashchange',()=>setTimeout(nav));setTimeout(nav);
// photos drift inside their frames as you scroll
const ph=$$('.ph img'),drift=()=>ph.forEach(i=>{const r=i.parentNode.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)i.style.transform=`translateY(${((r.top+r.height/2)/innerHeight-.5)*-r.height*.1}px)`});
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)addEventListener('scroll',drift,{passive:true});
function go(){const h=location.hash.slice(1),ch=h.startsWith('g-')&&document.getElementById(h),t=v.find(x=>x.dataset.v===(ch?'guides':h))||v[0];
v.forEach(x=>x.classList.toggle('on',x===t));$$('header nav a').forEach(a=>a.classList.toggle('cur',a.hash==='#'+t.dataset.v));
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
(()=>{if(!matchMedia('(hover:hover) and (pointer:fine)').matches||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
document.querySelectorAll('.card,.tile,.cx-in,.cx-sup').forEach(e=>e.classList.add('f'));
document.querySelectorAll('.cx-bar>*').forEach(e=>e.classList.add('f','mag'));document.querySelectorAll('.btns a,[data-v=parts] .pt').forEach(e=>e.classList.add('mag'));
let pulled=null;const free=()=>{if(pulled){pulled.style.translate='';pulled=null}};
addEventListener('pointermove',e=>{const f=e.target.closest&&e.target.closest('.f');if(f){const r=f.getBoundingClientRect();f.style.setProperty('--mx',e.clientX-r.left+'px');f.style.setProperty('--my',e.clientY-r.top+'px')}
const m=e.target.closest&&e.target.closest('.mag');if(m!==pulled)free();if(m){const r=m.getBoundingClientRect(),c=v=>Math.max(-5,Math.min(5,v));m.style.translate=c((e.clientX-r.left-r.width/2)*.05)+'px '+c((e.clientY-r.top-r.height/2)*.09)+'px';pulled=m}},{passive:true});
document.documentElement.addEventListener('mouseleave',free);})();

async function load(){
repos=(await fetch('projects.txt',{cache:'no-cache'}).then(x=>x.text())).split('\n').map(x=>x.trim()).filter(Boolean);
const main=repos[0],list=$('#list'),all=repos.some(r=>PARTS.adapter.test(r))?repos:[...repos,'adapter'];
all.forEach(r=>{const soon=r==='adapter',b=document.createElement(r===main?'a':'button');b.className='pt f mag';
if(r===main)b.href='#guides';else{b.type='button';b.dataset.part=r}
const name=soon?'7G button to 5G click wheel adapter':r.replace(/_/g,' ');
b.innerHTML=`<img class="art" alt=""><b>${name}</b><span>${soon?'Use metal buttons on a 5th gen. Coming later.':''}</span>`;list.append(b);
const i=b.querySelector('img');i.onerror=()=>none(i,'Linework coming soon');
i.src=r===main?document.querySelector('.loop').src:soon?'x':raw(r)+'images/linework.png';
if(!soon)readme(r).then(md=>{const p=[...render(md,r).querySelectorAll('p')].find(p=>p.textContent.trim().length>40);if(p)b.querySelector('span').textContent=p.textContent.split('. ')[0].replace(/\.?$/,'.')}).catch(()=>{})});
document.querySelectorAll('[data-file]').forEach(async li=>{const p=li.dataset.file;if((await fetch(raw(main)+p,{method:'HEAD'}).catch(()=>0)).ok){li.querySelector('span').innerHTML=`<a href="${gh(main)}/raw/HEAD/${p}">${li.textContent.replace('coming soon','')}</a>`;li.querySelector('em').remove()}});
if(PRINTABLES)$('.cx-bar').insertAdjacentHTML('beforeend',`<a href="${PRINTABLES}"><i>Printables</i>ferrit tech</a>`);
try{const md=await readme(main),box=$('#chapters');box.textContent='';
md.split(/^(?=## )/m).slice(1).filter(c=>!/^## (contents|features|versions|what|need)/i.test(c)).forEach((c,n)=>{
const el=render(c,main),h=el.querySelector('h2'),title=h.textContent,id='g-'+slug(title),sec=document.createElement('section');
sec.className='ch';sec.id=id;h.textContent=`${n+1}. ${title}`;sec.append(...el.childNodes);
if(/parts and tools/i.test(title))sec.insertAdjacentHTML('beforeend','<p>Goes with: <button type="button" class="pl" data-part="bracket">flash card bracket</button>, <button type="button" class="pl" data-part="buttons">centre button and click wheel</button>, <button type="button" class="pl" data-part="adapter">7G button adapter</button></p>');
box.append(sec);const link=`<a href="#${id}"><i>${String(n+1).padStart(2,'0')}</i>${title}</a>`;
$('.side').insertAdjacentHTML('beforeend',link);$('.chap').insertAdjacentHTML('beforeend',link)});
chs=$$('.ch');side=$$('.side a');if(location.hash.startsWith('#g-'))go();spy();
}catch(e){$('#chapters').innerHTML=`<a href="${gh(main)}">Read the guide on GitHub</a>`}}
load();
