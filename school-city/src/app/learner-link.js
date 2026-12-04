import { applyBundle, encodeBundle, mergeBundles, readBundle, snapshot } from '../school/learner-sync.js';
const framed = (()=>{
    try {
        return window.parent !== window;
    } catch  {
        return false;
    }
})();
const HELLO_MS = 2500;
const SEND_MS = 8000;
const post = (op, extra = {})=>{
    if (framed) window.parent.postMessage({
        type: 'minest-school',
        op,
        ...extra
    }, '*');
};
export function askLearner(ms = HELLO_MS) {
    if (!framed) return Promise.resolve(null);
    return new Promise((resolve)=>{
        const on = (e)=>{
            const m = e.data;
            if (e.source !== window.parent || !m || typeof m !== 'object' || m.type !== 'minest-school' || m.op !== 'learner') return;
            done(typeof m.data === 'string' ? m.data : '');
        };
        const timer = setTimeout(()=>done(null), ms);
        const done = (v)=>{
            clearTimeout(timer);
            window.removeEventListener('message', on);
            resolve(v);
        };
        window.addEventListener('message', on);
        post('hello');
    });
}
export async function linkLearner(asked, store, answers = store) {
    const kept = await asked;
    if (kept === null || !store) return false;
    try {
        applyBundle(store, mergeBundles(snapshot(store, answers), readBundle(kept)), answers);
    } catch  {
        return false;
    }
    let last = kept;
    const send = ()=>{
        try {
            const s = encodeBundle(snapshot(store, answers));
            if (s !== last) post('save', {
                data: last = s
            });
        } catch  {}
    };
    send();
    setInterval(send, SEND_MS);
    document.addEventListener('visibilitychange', ()=>{
        if (document.visibilityState === 'hidden') send();
    });
    window.addEventListener('pagehide', send);
    return true;
}
