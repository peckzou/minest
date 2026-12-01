export function dismissLoader(doc = document) {
    const el = doc.querySelector('.lc-loading');
    if (!el || el.dataset.state === 'done') return;
    el.dataset.state = 'done';
    if (doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches) return el.remove();
    el.addEventListener('transitionend', (e)=>{
        if (e.target === el) el.remove();
    });
    setTimeout(()=>el.remove(), 600);
}
