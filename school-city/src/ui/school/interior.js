import { slotOf } from '../../school/school-town.js';
import { SCHOOL_BY_ID } from '../../school/schools.js';
import { INTERIORS, INTERIOR_TYPE, INTERIOR_WORDS, frontOf, interiorMessage, interiorUrl } from '../../school/interiors.js';
import { el } from '../dom.js';
if (typeof document !== 'undefined') document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL("./interior.css", import.meta.url).href }));
const NEAR = 3.5;
const SILENT_MS = 6000;
function distToSlot(x, z, s) {
    const dx = Math.max(s.x - x, 0, x - (s.x + s.w));
    const dz = Math.max(s.z - z, 0, z - (s.z + s.d));
    return Math.hypot(dx, dz);
}
export function mountInterior(deps) {
    const base = deps.base ?? (()=>location.href);
    const w = (k)=>INTERIOR_WORDS[k][deps.lang()];
    const schools = INTERIORS.map((id)=>SCHOOL_BY_ID.get(id)).filter((s)=>!!s);
    let near = null;
    const bubble = el('button', {
        class: 'lc-btn lc-int-go',
        attrs: {
            type: 'button',
            hidden: '',
            'data-ui': 'interior-go'
        },
        on: {
            click: ()=>near && api.open(near)
        }
    });
    deps.host.append(bubble);
    let clock = 0;
    let shown = '';
    let back = null;
    let frame = null;
    let openId = null;
    let restWas = false;
    let lastFocus = null;
    let heard = false;
    let silent = 0;
    let frameWin = null;
    const onMessage = (e)=>{
        if (!openId || !frame) return;
        const m = interiorMessage(e, frame.contentWindow, location.origin, openId);
        if (!m) return;
        heard = true;
        if (m.op === 'hello' || m.op === 'ready') back?.querySelector('.lc-int-x')?.setAttribute('hidden', '');
        if (m.op === 'leave') api.close();
        else if (m.op === 'skill' && m.skill) {
            const s = SCHOOL_BY_ID.get(openId);
            const k = s?.skills.find((x)=>x.id === m.skill);
            if (!s || !k) return;
            api.close();
            deps.skill(s, k);
        }
    };
    const onKey = (e)=>{
        if (e.key !== 'Escape' || !openId) return;
        e.preventDefault();
        e.stopPropagation();
        api.close();
    };
    const onFrameKey = (e)=>{
        if (e.key !== 'Escape' || !openId) return;
        const id = openId;
        setTimeout(()=>{
            if (!e.defaultPrevented && openId === id) api.close();
        }, 0);
    };
    const api = {
        can: (s)=>interiorUrl(s.id, deps.lang(), base()) !== null && !!slotOf(s),
        get isOpen () {
            return openId !== null;
        },
        get school () {
            return openId;
        },
        open (s) {
            if (openId) return false;
            const url = interiorUrl(s.id, deps.lang(), base());
            if (!url || !slotOf(s)) return false;
            openId = s.id;
            const active = document.activeElement;
            lastFocus = active instanceof HTMLElement && active !== document.body ? active : null;
            restWas = deps.rest.on;
            deps.rest.on = true;
            heard = false;
            bubble.setAttribute('hidden', '');
            shown = '';
            frame = el('iframe', {
                class: 'lc-int-frame',
                attrs: {
                    src: url,
                    title: `${w('frame')} · ${deps.lang() === 'zh' ? s.name : s.en}`
                }
            });
            const x = el('button', {
                class: 'lc-btn lc-int-x',
                text: '✕',
                attrs: {
                    type: 'button',
                    hidden: '',
                    'aria-label': w('close'),
                    title: w('close')
                },
                on: {
                    click: ()=>api.close()
                }
            });
            back = el('div', {
                class: 'lc-int-back',
                attrs: {
                    'data-ui': 'interior',
                    'data-school': s.id,
                    role: 'dialog',
                    'aria-modal': 'true',
                    'aria-label': w('frame')
                }
            }, [
                frame,
                x
            ]);
            frame.addEventListener('load', ()=>{
                try {
                    frameWin = frame?.contentWindow ?? null;
                    frameWin?.addEventListener('keydown', onFrameKey);
                } catch  {
                    frameWin = null;
                }
                frame?.focus();
            });
            frame.addEventListener('error', ()=>x.removeAttribute('hidden'));
            silent = window.setTimeout(()=>{
                if (!heard) x.removeAttribute('hidden');
            }, SILENT_MS);
            addEventListener('message', onMessage);
            addEventListener('keydown', onKey, true);
            document.body.append(back);
            deps.host.classList.add('lc-int-open');
            frame.focus();
            return true;
        },
        close () {
            if (!openId) return;
            const s = SCHOOL_BY_ID.get(openId);
            try {
                frame?.contentWindow?.postMessage({
                    type: INTERIOR_TYPE,
                    op: 'close',
                    school: openId
                }, location.origin);
            } catch  {}
            try {
                frameWin?.removeEventListener('keydown', onFrameKey);
            } catch  {}
            frameWin = null;
            clearTimeout(silent);
            removeEventListener('message', onMessage);
            removeEventListener('keydown', onKey, true);
            back?.remove();
            back = null;
            frame = null;
            openId = null;
            deps.host.classList.remove('lc-int-open');
            deps.rest.on = restWas;
            const slot = s && slotOf(s);
            if (slot) {
                const h = deps.hero.state;
                if (distToSlot(h.x, h.z, slot) > NEAR) {
                    const f = frontOf(slot);
                    deps.hero.placeAt(f.x, f.z);
                }
                deps.locateOn?.(slot.x + slot.w / 2, 1 + slot.floors / 2, slot.z + slot.d / 2);
            }
            if (lastFocus === bubble && near) {
                bubble.removeAttribute('hidden');
                shown = `${near.id}|${deps.lang()}`;
            }
            const to = lastFocus && lastFocus.isConnected && !lastFocus.closest('[hidden]') ? lastFocus : deps.fallbackFocus?.() ?? null;
            lastFocus = null;
            to?.focus({
                preventScroll: true
            });
        },
        frame () {
            if (openId) return;
            const now = performance.now();
            if (now - clock > 250) {
                clock = now;
                near = null;
                const h = deps.hero.state;
                if (!deps.covered() && !deps.flying() && !h.sequence && h.mode !== 'warp' && (h.x !== 0 || h.z !== 0)) {
                    let best = NEAR;
                    for (const s of schools){
                        const slot = slotOf(s);
                        if (!slot || !api.can(s)) continue;
                        const d = distToSlot(h.x, h.z, slot);
                        if (d <= best) best = d, near = s;
                    }
                }
                const key = near ? `${near.id}|${deps.lang()}` : '';
                if (key !== shown) {
                    shown = key;
                    if (near) {
                        bubble.textContent = `🚪 ${w('enter')}`;
                        bubble.setAttribute('aria-label', `${w('enter')} · ${deps.lang() === 'zh' ? near.name : near.en}`);
                        bubble.setAttribute('data-school', near.id);
                        bubble.removeAttribute('hidden');
                    } else {
                        if (bubble === document.activeElement) deps.fallbackFocus?.()?.focus({
                            preventScroll: true
                        });
                        bubble.setAttribute('hidden', '');
                    }
                }
            }
            if (!near) return;
            const [sx, sy] = deps.hero.screenPoint();
            if (!Number.isFinite(sx) || !Number.isFinite(sy)) return;
            const r = deps.host.getBoundingClientRect();
            const x = Math.min(Math.max(sx, 70), Math.max(70, r.width - 70));
            const y = Math.min(Math.max(sy - 54, 40), Math.max(40, r.height - 40));
            bubble.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
        }
    };
    return api;
}
