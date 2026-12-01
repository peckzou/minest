import { track } from '../app/analytics.js';
import { t } from '../i18n/index.js';
import { el } from './dom.js';
import { icon } from './icons.js';
import { saveTutorial, showing, startTutorial, stepTutorial } from './tutorial-state.js';
export const TUTORIAL_KEY = 'lc:tutorial';
const SETTLE = 1.2;
const LOOK_EVERY = 0.4;
export function createTutorial(host) {
    const hand = el('div', {
        class: 'lc-tutor-hand',
        html: icon('point')
    });
    const say = el('div', {
        class: 'lc-tutor-say'
    });
    const layer = el('div', {
        class: 'lc-tutor',
        attrs: {
            'data-ui': 'tutorial',
            'aria-hidden': 'true',
            hidden: ''
        }
    }, [
        hand,
        say
    ]);
    const saved = (()=>{
        try {
            return host.storage?.getItem(TUTORIAL_KEY) ?? null;
        } catch  {
            return null;
        }
    })();
    let state = host.forced ? startTutorial(null) : startTutorial(saved);
    if (!host.enabled && !host.forced) state = {
        ...state,
        step: 'done'
    };
    let quiet = 0;
    let spot = null;
    let piece = null;
    let since = LOOK_EVERY;
    let words = '';
    let started = performance.now();
    let shownAt = '';
    const remember = ()=>{
        if (host.forced) return;
        try {
            host.storage?.setItem(TUTORIAL_KEY, saveTutorial(state));
        } catch  {}
    };
    const apply = (e)=>{
        const was = state;
        const { state: next, news } = stepTutorial(state, e);
        state = next;
        if (news === 'shown') {
            started = performance.now();
            track('tutorial_shown', {
                step: state.step,
                touch: host.touch()
            });
        } else if (news) {
            track('tutorial_step', {
                step: news,
                from: was.step,
                seconds: Math.round((performance.now() - started) / 1000),
                touch: host.touch()
            });
        }
        if (news && news !== 'shown') remember();
        if (state.step !== was.step) {
            spot = null;
            since = LOOK_EVERY;
        }
    };
    const hide = ()=>{
        if (!layer.hidden) layer.hidden = true;
    };
    const draw = (x, y, up, text)=>{
        if (text !== words) {
            words = text;
            say.textContent = text;
        }
        layer.hidden = false;
        layer.classList.toggle('lc-tutor-up', up);
        const W = window.innerWidth;
        const size = hand.offsetWidth || 52;
        const hx = x - size * 0.475;
        const hy = up ? y + size * 0.02 : y - size * 0.95;
        const sw = say.offsetWidth, sh = say.offsetHeight;
        const sx = Math.min(Math.max(8, x - sw / 2), Math.max(8, W - sw - 8));
        const sy = up ? hy + size + 14 : hy - sh - 14;
        const key = `${hx.toFixed(0)},${hy.toFixed(0)},${sx.toFixed(0)},${sy.toFixed(0)}`;
        if (key === shownAt) return;
        shownAt = key;
        hand.style.transform = `translate(${hx.toFixed(0)}px, ${hy.toFixed(0)}px)`;
        say.style.transform = `translate(${sx.toFixed(0)}px, ${sy.toFixed(0)}px)`;
    };
    const target = (dt)=>{
        const touch = host.touch();
        if (state.step === 'place') {
            if (!host.canPlace()) return null;
            since += dt;
            if (since >= LOOK_EVERY) {
                since = 0;
                if (!spot || !host.stillGood(spot)) spot = host.spot();
            }
            if (!spot) return null;
            const [x, y] = host.view.worldToScreen(spot);
            return {
                x,
                y,
                up: false,
                text: touch ? t('tap to place') : t('left click to place')
            };
        }
        if (touch) {
            const button = host.undoButton();
            if (!button) return null;
            const r = button.getBoundingClientRect();
            if (r.width === 0) return null;
            return {
                x: r.left + r.width / 2,
                y: r.bottom + 2,
                up: true,
                text: t('tap to undo')
            };
        }
        if (!piece || !host.canRemove()) return null;
        const [x, y] = host.view.worldToScreen(piece);
        return {
            x,
            y,
            up: false,
            text: t('right click to remove')
        };
    };
    return {
        el: layer,
        placed (at) {
            piece = at;
            apply({
                type: 'placed'
            });
        },
        undone () {
            apply({
                type: 'undone'
            });
        },
        frame (dt) {
            if (!showing(state)) return hide();
            quiet = host.free() ? quiet + dt : 0;
            const aim = quiet >= SETTLE ? target(dt) : null;
            apply({
                type: 'tick',
                dt,
                visible: aim !== null
            });
            if (!aim || !showing(state)) return hide();
            draw(aim.x, aim.y, aim.up, aim.text);
        },
        get step () {
            return state.step;
        },
        get showing () {
            return !layer.hidden;
        },
        debug: ()=>({
                step: state.step,
                showing: !layer.hidden,
                say: layer.hidden ? '' : words
            })
    };
}
