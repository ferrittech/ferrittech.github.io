document.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{const v=b.dataset.set;
document.querySelectorAll('[data-set]').forEach(x=>x.setAttribute('aria-pressed',x===b));
document.querySelectorAll('[data-v]').forEach(e=>e.hidden=e.dataset.v!==v)});
