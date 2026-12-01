import { track } from '../app/analytics.js';
import { el } from './dom.js';
import { DOT_IDS, dotted, menuDotted, saveDots, startDots, stepDots } from './dots-state.js';
export const DOTS_KEY = 'lc:dots';
export function setDot(button, on) {
    const dot = button.querySelector(':scope > .lc-dot');
    if (on === (dot !== null)) return;
    if (dot) {
        dot.remove();
        button.classList.remove('lc-has-dot');
        return;
    }
    button.classList.add('lc-has-dot');
    button.append(el('span', {
        class: 'lc-dot',
        attrs: {
            'aria-hidden': 'true',
            'data-ui': 'dot'
        }
    }));
}
export function createDots(host) {
    const { storage } = host;
    if (host.reset) {
        try {
            storage?.removeItem(DOTS_KEY);
        } catch  {}
    }
    const saved = (()=>{
        try {
            return storage?.getItem(DOTS_KEY) ?? null;
        } catch  {
            return null;
        }
    })();
    let state = startDots(saved, host.reset ? {} : host.known);
    const drawn = new Map();
    const remember = ()=>{
        try {
            storage?.setItem(DOTS_KEY, saveDots(state));
        } catch  {}
    };
    const apply = (e)=>{
        if (!host.enabled) return;
        const { state: next, cleared } = stepDots(state, e);
        if (next === state) return;
        state = next;
        remember();
        if (cleared) {
            const { what } = cleared;
            const button = what === 'grow' || what === 'almanac' && host.almanacInMenu() ? host.buttons.menu : host.buttons[what] ?? null;
            track('dot_cleared', {
                what,
                after_unlock: cleared.afterUnlock,
                on_screen: button ? drawn.get(button) === true : false
            });
        }
    };
    const showing = (id)=>host.enabled && (id === 'forum' ? !!host.buttons.forum : !host.hidden()) && dotted(state, id);
    return {
        placed: ()=>apply({
                type: 'ready'
            }),
        used: (id)=>apply({
                type: 'used',
                id
            }),
        unlocked: ()=>apply({
                type: 'unlocked'
            }),
        showing,
        frame () {
            if (!state.ready && host.placed()) apply({
                type: 'ready'
            });
            const now = host.inUse();
            if (now.almanac) apply({
                type: 'used',
                id: 'almanac'
            });
            if (now.fly) apply({
                type: 'used',
                id: 'fly'
            });
            if (now.mischief) apply({
                type: 'used',
                id: 'mischief'
            });
            if (now.forum) apply({
                type: 'used',
                id: 'forum'
            });
            const { buttons } = host;
            const inMenu = host.almanacInMenu();
            const show = (button, on)=>{
                if (!button || drawn.get(button) === on) return;
                drawn.set(button, on);
                setDot(button, on);
            };
            const hidden = !host.enabled || host.hidden();
            show(buttons.almanac, !hidden && !inMenu && dotted(state, 'almanac'));
            show(buttons.fly, !hidden && dotted(state, 'fly'));
            show(buttons.mischief, !hidden && dotted(state, 'mischief'));
            show(buttons.forum ?? null, host.enabled && dotted(state, 'forum'));
            show(buttons.menu, !hidden && menuDotted(state, inMenu));
        },
        debug: ()=>({
                ready: state.ready,
                showing: DOT_IDS.filter(showing),
                menu: host.enabled && !host.hidden() && menuDotted(state, host.almanacInMenu())
            })
    };
}
