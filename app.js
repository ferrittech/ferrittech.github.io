const USER='ferrittech',PRINTABLES=''; // paste your Printables profile link between the quotes
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const raw=r=>`https://raw.githubusercontent.com/${USER}/${r}/HEAD/`,gh=r=>`https://github.com/${USER}/${r}`;
const cache={},readme=r=>cache[r]||=fetch(raw(r)+'README.md').then(x=>{if(!x.ok)throw 0;return x.text()}).catch(e=>{delete cache[r];throw e});
const slug=t=>t.toLowerCase().trim().replace(/[^\w\- ]/g,'').replace(/ /g,'-');
const none=(i,t)=>{const d=document.createElement('div');d.className='none '+i.className;d.textContent=t;i.replaceWith(d)};
const tpl=id=>$('#'+id).innerHTML,nice=r=>r==='adapter'?'7G button to 5G click wheel adapter':r.replace(/_/g,' ');
let repos=[];
function render(md,r){const el=document.createElement('div');el.innerHTML=DOMPurify.sanitize(marked.parse(md));
  el.querySelectorAll('img').forEach(i=>{i.onerror=()=>none(i,i.alt||'Photo coming soon');i.src=new URL(i.getAttribute('src').replace(/^\//,''),raw(r))});
  el.querySelectorAll('a[href]').forEach(a=>{const h=a.getAttribute('href');if(h[0]==='#'||h.startsWith('mailto:'))return;a.href=new URL(h,gh(r)+'/blob/HEAD/');a.target='_blank'});
  el.querySelectorAll('h2,h3').forEach(h=>h.dataset.slug=slug(h.textContent));
  el.querySelectorAll('blockquote p:first-child').forEach(p=>p.innerHTML=p.innerHTML.replace(/^\[!(\w+)\]/,'$1: '));
  return el}

async function guide(r){const box=$('#guide'),main=r===repos[0];box.dataset.r=r;box.innerHTML='<p>Loading the guide...</p>';
  let md;try{md=await readme(r)}catch{box.innerHTML=`<p>Could not load this guide. <a href="${gh(r)}">Open it on GitHub</a></p>`;return}
  if(box.dataset.r!==r)return;
  box.innerHTML=`<a href="#guides">&larr; All projects</a><h1>${nice(r)}</h1><a href="${gh(r)}/archive/HEAD.zip">Download files (ZIP)</a><div class="doc"><nav class="side"></nav><div></div></div>`;
  const side=box.querySelector('.side'),body=box.querySelector('.doc>div');
  const add=(title,nodes)=>{const s=document.createElement('section');s.className='ch';s.innerHTML=`<h2 data-slug="${slug(title)}">${title}</h2>`;s.append(...nodes);body.append(s);
    const b=document.createElement('button');b.textContent=title;b.onclick=()=>s.scrollIntoView();side.append(b)};
  const html=h=>{const d=document.createElement('div');d.innerHTML=h;return d.childNodes};
  if(main)add('Overview',html(tpl('intro')));
  const parts=md.split(/^(?=## )/m);
  parts.slice(parts.length>1?1:0).filter(c=>!/^## (contents|features|versions|what|need)/i.test(c)).forEach(c=>{
    const el=render(c,r),h=el.querySelector('h2'),title=h?h.textContent:'Guide';h?.remove();add(title,[...el.childNodes])});
  if(!main)return;
  add('Files',html(tpl('files')));
  body.querySelectorAll('.fc li').forEach(async li=>{const a=li.querySelector('a'),name=li.firstElementChild.textContent.trim();
    const path=a?a.getAttribute('href'):(name.endsWith('.step')?'STEP%20Files/':'Shell/')+encodeURIComponent(name);
    const ok=await fetch(raw(r)+path,{method:'HEAD'}).then(x=>x.ok).catch(()=>false);
    li.innerHTML=ok?`<a href="${gh(r)}/raw/HEAD/${path}">${name}</a>`:`<span>${name}</span><em>coming soon</em>`})}

function tiles(){const all=repos.some(r=>/adapter/i.test(r))?repos:[...repos,'adapter'];
  $$('[data-list]').forEach(list=>all.forEach(r=>{const soon=r==='adapter',a=document.createElement('a');a.className='f';
    a.href=soon?'#guides':'#g/'+r;if(soon)a.onclick=e=>{e.preventDefault();const d=$('dialog');d.lastElementChild.innerHTML=tpl('t-adapter').replace(/<h3>Goes with.*$/s,'');d.showModal()};
    a.innerHTML=`<img class="art" alt=""><b>${nice(r)}</b><span>${soon?'Metal buttons on a 5th gen. Coming later.':'Open the guide'}</span>`;list.append(a);
    const i=a.querySelector('img');i.onerror=()=>none(i,'Linework coming soon');i.src=r===repos[0]?$('.hero img').src:soon?'data:,':raw(r)+'images/linework.png'}))}

// one hover reaction for every project tile: a gentle tilt toward the cursor
if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
  let last;const reset=()=>{if(last)last.style.transform='';last=null};
  addEventListener('pointermove',e=>{const t=e.target.closest?.('.f');if(t!==last)reset();if(!t)return;last=t;
    const b=t.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;
    t.style.transform=`perspective(900px) rotateX(${-y*5}deg) rotateY(${x*5}deg) translateY(-6px)`},{passive:true});
  document.documentElement.addEventListener('mouseleave',reset)}

// photos
const track=$('.track'),slides=$$('.sl');let playing=!matchMedia('(prefers-reduced-motion:reduce)').matches,down=null;
const step=d=>{const w=slides[0].offsetWidth+16,end=track.scrollLeft>=track.scrollWidth-track.clientWidth-4;
  track.scrollTo({left:d>0&&end?0:track.scrollLeft+d*w,behavior:'smooth'})};
setInterval(()=>{const b=track.getBoundingClientRect();if(playing&&!down&&b.width&&b.bottom>0&&b.top<innerHeight)step(1)},3500);
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
$('#pp').textContent=playing?'Pause':'Play';$('#pp').onclick=e=>{playing=!playing;e.target.textContent=playing?'Pause':'Play'};
track.onpointerdown=e=>{if(e.pointerType!=='mouse')return;e.preventDefault();down=[e.clientX,track.scrollLeft];track.classList.add('drag');track.setPointerCapture(e.pointerId)};
track.onpointermove=e=>{if(down)track.scrollLeft=down[1]-e.clientX+down[0]};
track.onpointerup=track.onpointercancel=()=>{down=null;track.classList.remove('drag')};

function route(){const h=location.hash.slice(1),r=h.startsWith('g/')&&h.slice(2);$('dialog').close();
  $('#home').hidden=!!r||h==='guides';$('#guides').hidden=h!=='guides';$('#guide').hidden=!r;
  if(r&&repos.includes(r))guide(r);
  if(h==='contact')$('#contact').scrollIntoView();else scrollTo({top:0,behavior:'instant'})}
addEventListener('click',e=>{
  if(e.target.id==='discord')navigator.clipboard.writeText('ftech').then(()=>e.target.textContent='Copied ftech');
  if(e.target.closest('dialog>button'))$('dialog').close();
  const a=e.target.closest('a[href^="#"]');if(!a)return;
  if(a.closest('.ch')){e.preventDefault();$(`#guide [data-slug="${CSS.escape(a.hash.slice(1))}"]`)?.scrollIntoView()}
  else if(a.hash===location.hash){e.preventDefault();route()}});
addEventListener('hashchange',route);
if(PRINTABLES)$('#printables').innerHTML=`<a href="${PRINTABLES}">Printables</a>`;
fetch('projects.txt',{cache:'no-cache'}).then(x=>x.text()).then(t=>{repos=t.split('\n').map(x=>x.trim()).filter(Boolean);tiles();route()});
