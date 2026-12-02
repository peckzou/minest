export const consoleMode = new URLSearchParams(location.search).get('console') === '1' && window.parent !== window;
const HELLO_MS = 6000;
export function sendConsole(op, data = {}) {
    if (consoleMode) window.parent.postMessage({
        type: 'minest-city',
        op,
        ...data
    }, '*');
}
function listen(fn) {
    const on = (e)=>{
        const m = e.data;
        if (e.source === window.parent && m && typeof m === 'object' && m.type === 'minest-city') fn(m);
    };
    window.addEventListener('message', on);
    return ()=>window.removeEventListener('message', on);
}
export function readStart(m) {
    return {
        town: typeof m.town === 'string' && m.town !== '' ? m.town : null,
        start: m.start === 'island' ? 'island' : 'school',
        answers: typeof m.answers === 'string' ? m.answers : null,
        look: Object.fromEntries(Object.entries(m.look && typeof m.look === 'object' ? m.look : {}).filter((e)=>typeof e[1] === 'string')),
        decor: m.decor
    };
}
export function consoleHello(ms = HELLO_MS) {
    if (!consoleMode) return Promise.resolve(null);
    return new Promise((resolve)=>{
        const off = listen((m)=>{
            if (m.op === 'start') done(readStart(m));
        });
        const timer = setTimeout(()=>done(null), ms);
        const done = (s)=>{
            clearTimeout(timer);
            off();
            resolve(s);
        };
        sendConsole('hello');
    });
}
export function onConsoleAct(fn) {
    listen((m)=>{
        if (m.op === 'do' && typeof m.act === 'string') fn(m);
    });
}
export function consoleAnswers(first) {
    let value = first;
    return {
        getItem: ()=>value,
        setItem: (_k, v)=>{
            value = v;
            sendConsole('answers', {
                value: v
            });
        }
    };
}
export const rest = {
    on: false
};
export const consoleLang = (lang)=>sendConsole('lang', {
        lang
    });
