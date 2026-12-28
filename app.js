const USER = 'ferrittech';
const PRINTABLES = ''; // paste your Printables profile link here
const $ = s => document.querySelector(s);
const raw = r => `https://raw.githubusercontent.com/${USER}/${r}/HEAD/`;
const gh = r => `https://github.com/${USER}/${r}`;
const zip = r => `${gh(r)}/archive/HEAD.zip`;
const slug = t => t.toLowerCase().trim().replace(/[^\w\- ]/g, '').replace(/ /g, '-');
const cache = {};
let repos = [];

const readme = r => cache[r] ||= fetch(raw(r) + 'README.md').then(x => {
  if (!x.ok) throw Error(x.status);
  return x.text();
}).catch(e => { delete cache[r]; throw e; });

function placeholder(img, text) {
  const d = document.createElement('div');
  d.className = img.className ? 'ph ' + img.className : 'ph'; d.textContent = text || 'Photo coming soon';
  img.replaceWith(d);
}

function render(md, repo) {
  const el = document.createElement('div');
  el.innerHTML = DOMPurify.sanitize(marked.parse(md), { ADD_ATTR: ['target'] });
  el.querySelectorAll('img').forEach(i => {
    const src = i.getAttribute('src') || '';
    i.onerror = () => placeholder(i, i.alt);
    i.src = new URL(src.replace(/^\//, ''), raw(repo));
  });
  el.querySelectorAll('a[href]').forEach(a => {
    const h = a.getAttribute('href');
    if (h.startsWith('#') || h.startsWith('mailto:')) return;
    a.href = new URL(h.replace(/^\//, ''), gh(repo) + '/blob/HEAD/');
    a.target = '_blank'; a.rel = 'noopener';
  });
  el.querySelectorAll('h1,h2,h3,h4').forEach(h => h.dataset.slug = slug(h.textContent));
  el.querySelectorAll('blockquote p:first-child').forEach(p =>
    p.innerHTML = p.innerHTML.replace(/^\[!(\w+)\]/, (m, k) => k[0] + k.slice(1).toLowerCase() + ': '));
  return el;
}

async function show(box, repo) {
  box.dataset.repo = repo;
  box.textContent = 'Loading...';
  try {
    const el = render(await readme(repo), repo);
    if (box.dataset.repo !== repo) return;
    const dl = `<p><a class="btn" href="${zip(repo)}">Download files (ZIP)</a></p>`;
    const others = repos.filter(r => r !== repo).map(r =>
      `<a href="${gh(r)}">${r.replace(/_/g, ' ')}</a>`).join(', ');
    box.innerHTML = dl + (others ? `<p>Other parts: ${others}</p>` : '');
    box.append(...el.childNodes);
  } catch {
    box.innerHTML = `Could not load this guide. <a href="${gh(repo)}" target="_blank">Read it on GitHub</a>`;
  }
}

document.addEventListener('click', e => {
  const a = e.target.closest('.md a');
  if (!a) return;
  const h = a.getAttribute('href') || '';
  const box = a.closest('.md');
  if (h.startsWith('#') && !h.startsWith('#p/')) {
    e.preventDefault();
    box.querySelector(`[data-slug="${CSS.escape(h.slice(1))}"]`)?.scrollIntoView();
    return;
  }
  // links to another project open beside the page, so your spot is kept
  const repo = repos.find(r => a.href.replace(/\/$/, '') === gh(r));
  if (repo) {
    e.preventDefault();
    const peek = $('#peek');
    if (!peek.open) peek.showModal();
    show(peek.querySelector('.md'), repo);
    peek.scrollTop = 0;
  }
});
$('#peek button').onclick = () => $('#peek').close();

function route() {
  const repo = location.hash.startsWith('#p/') && location.hash.slice(3);
  $('#peek').close();
  $('#home').hidden = !!repo;
  $('#guide').hidden = !repo;
  if (repo && repos.includes(repo)) { show($('#guide .md'), repo); scrollTo(0, 0); }
  else if (!repo) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

async function start() {
  repos = (await (await fetch('projects.txt', { cache: 'no-cache' })).text())
    .split('\n').map(s => s.trim()).filter(Boolean);
  $('#guide-link').href = '#p/' + repos[0];
  if (PRINTABLES) $('#printables').innerHTML = `<a href="${PRINTABLES}" target="_blank">Printables</a>`;

  $('#nav-guide').href = '#p/' + repos[0];
  // file names become download links once the file exists in the main repo
  document.querySelectorAll('[data-file]').forEach(async li => {
    const path = li.dataset.file;
    const ok = await fetch(raw(repos[0]) + path, { method: 'HEAD' }).then(x => x.ok).catch(() => false);
    if (ok) li.innerHTML = `<a href="${gh(repos[0])}/raw/HEAD/${path}">${li.textContent}</a>`;
    else li.insertAdjacentHTML('beforeend', ' <small>coming soon</small>');
  });

  for (const r of repos) {
    const row = document.createElement('div');
    row.className = 'tile';
    row.innerHTML = `<img class="art" alt=""><h3>${r.replace(/_/g, ' ')}</h3><p></p><div class="acts"><a class="btn" href="#p/${r}">Read guide</a><a href="${zip(r)}">Download ZIP</a></div>`;
    $('#list').append(row);
    const art = row.querySelector('.art');
    art.onerror = () => { placeholder(art, 'Linework coming soon'); };
    art.src = r === repos[0] ? 'assets/shell.png' : raw(r) + 'images/linework.png';
    readme(r).then(md => {
      const el = render(md, r);
      const h1 = el.querySelector('h1');
      if (h1) row.querySelector('h3').textContent = h1.textContent;
      const p = [...el.querySelectorAll('p')].find(p => p.textContent.trim().length > 40);
      if (p) row.querySelector('p').textContent = p.textContent.split('. ')[0].replace(/\.?$/, '.');

      // any "## Troubleshooting" section in a README shows up on the front page
      const t = md.match(/^## .*troubleshoot.*$([\s\S]*?)(?=^## |(?![\s\S]))/im);
      if (t) {
        const d = document.createElement('div');
        d.innerHTML = `<h3>${r.replace(/_/g, ' ')}</h3>`;
        d.append(...render(t[1], r).childNodes);
        $('#trouble .none')?.remove();
        $('#trouble').append(d);
      }
    }).catch(() => {});
  }
  route();
}
$('#trouble').innerHTML = '<p class="none">No common problems listed yet. If you are stuck, use the contact options below.</p>';
addEventListener('hashchange', route);
start();

document.addEventListener('click', e => {
  const p = e.target.closest('[data-part]');
  if (p) {
    const peek = $('#peek'), box = peek.querySelector('.md');
    box.dataset.repo = '';
    box.replaceChildren($('#t-' + p.dataset.part).content.cloneNode(true));
    if (!peek.open) peek.showModal();
    peek.scrollTop = 0;
  }
  if (e.target.id === 'discord') navigator.clipboard.writeText('ftech').then(() => e.target.textContent = 'Copied ftech');
});
