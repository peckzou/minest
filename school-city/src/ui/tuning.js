import * as __glob0 from "../style/animation.js";
import * as __glob1 from "../style/auto.js";
import * as __glob2 from "../style/birds.js";
import * as __glob3 from "../style/boats.js";
import * as __glob4 from "../style/coats.js";
import * as __glob5 from "../style/damage.js";
import * as __glob6 from "../style/depth.js";
import * as __glob7 from "../style/dock.js";
import * as __glob8 from "../style/dressing.js";
import * as __glob9 from "../style/edges.js";
import * as __glob10 from "../style/facts.js";
import * as __glob11 from "../style/festival-style.js";
import * as __glob12 from "../style/field.js";
import * as __glob13 from "../style/ground.js";
import * as __glob14 from "../style/houses.js";
import * as __glob15 from "../style/input.js";
import * as __glob16 from "../style/island.js";
import * as __glob17 from "../style/island2.js";
import * as __glob18 from "../style/look.js";
import * as __glob19 from "../style/monuments.js";
import * as __glob20 from "../style/palette.js";
import * as __glob21 from "../style/people.js";
import * as __glob22 from "../style/port.js";
import * as __glob23 from "../style/props.js";
import * as __glob24 from "../style/raid.js";
import * as __glob25 from "../style/scenes.js";
import * as __glob26 from "../style/season.js";
import * as __glob27 from "../style/ships.js";
import * as __glob28 from "../style/shipyard.js";
import * as __glob29 from "../style/terrain.js";
import * as __glob30 from "../style/time.js";
import * as __glob31 from "../style/town-life.js";
import * as __glob32 from "../style/wind.js";
import { allStyles, resetStyles, setStyle } from '../core/style.js';
import { el } from './dom.js';
({
  "/src/style/animation.ts": __glob0,
  "/src/style/auto.ts": __glob1,
  "/src/style/birds.ts": __glob2,
  "/src/style/boats.ts": __glob3,
  "/src/style/coats.ts": __glob4,
  "/src/style/damage.ts": __glob5,
  "/src/style/depth.ts": __glob6,
  "/src/style/dock.ts": __glob7,
  "/src/style/dressing.ts": __glob8,
  "/src/style/edges.ts": __glob9,
  "/src/style/facts.ts": __glob10,
  "/src/style/festival-style.ts": __glob11,
  "/src/style/field.ts": __glob12,
  "/src/style/ground.ts": __glob13,
  "/src/style/houses.ts": __glob14,
  "/src/style/input.ts": __glob15,
  "/src/style/island.ts": __glob16,
  "/src/style/island2.ts": __glob17,
  "/src/style/look.ts": __glob18,
  "/src/style/monuments.ts": __glob19,
  "/src/style/palette.ts": __glob20,
  "/src/style/people.ts": __glob21,
  "/src/style/port.ts": __glob22,
  "/src/style/props.ts": __glob23,
  "/src/style/raid.ts": __glob24,
  "/src/style/scenes.ts": __glob25,
  "/src/style/season.ts": __glob26,
  "/src/style/ships.ts": __glob27,
  "/src/style/shipyard.ts": __glob28,
  "/src/style/terrain.ts": __glob29,
  "/src/style/time.ts": __glob30,
  "/src/style/town-life.ts": __glob31,
  "/src/style/wind.ts": __glob32
});
const isColor = (v)=>typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const same = (a, b)=>Array.isArray(a) && Array.isArray(b) ? a.join() === b.join() : a === b;
function format(n) {
    if (Number.isInteger(n)) return String(n);
    return Math.abs(n) < 0.01 ? n.toPrecision(2) : String(Number(n.toFixed(4)));
}
export function changedStyles() {
    const out = {};
    for (const mod of allStyles()){
        for (const key of Object.keys(mod.values)){
            if (same(mod.values[key], mod.defaults[key])) continue;
            (out[mod.name] ??= {})[key] = mod.values[key];
        }
    }
    return out;
}
export function createSliders(onChange, open = []) {
    const root = el('div', {
        class: 'lc-sliders',
        attrs: {
            'data-ui': 'sliders'
        }
    });
    const control = (mod, key)=>{
        const value = mod.values[key];
        const row = el('label', {
            class: 'lc-slider',
            attrs: {
                'data-style': `${mod.name}.${key}`
            }
        }, [
            el('span', {
                text: key,
                title: `${mod.name}.${key}`
            })
        ]);
        const mark = ()=>{
            row.classList.toggle('lc-changed', !same(mod.values[key], mod.defaults[key]));
        };
        const set = (next)=>{
            setStyle(mod.name, key, next);
            mark();
            onChange();
        };
        if (typeof value === 'number') {
            const range = mod.ranges[key];
            const out = el('output', {
                text: format(value)
            });
            if (range) {
                const [min, max, step] = range;
                const input = el('input', {
                    attrs: {
                        type: 'range',
                        min: String(min),
                        max: String(max),
                        step: String(step ?? (max - min) / 100),
                        value: String(value)
                    }
                });
                input.addEventListener('input', ()=>{
                    out.textContent = format(input.valueAsNumber);
                    set(input.valueAsNumber);
                });
                row.append(input, out);
            } else {
                const input = el('input', {
                    attrs: {
                        type: 'number',
                        step: 'any',
                        value: String(value)
                    }
                });
                input.addEventListener('input', ()=>{
                    if (Number.isFinite(input.valueAsNumber)) set(input.valueAsNumber);
                });
                row.append(input, el('span'));
            }
        } else if (typeof value === 'boolean') {
            const input = el('input', {
                attrs: {
                    type: 'checkbox'
                }
            });
            input.checked = value;
            input.addEventListener('change', ()=>set(input.checked));
            row.append(input, el('span'));
        } else if (isColor(value)) {
            const input = el('input', {
                attrs: {
                    type: 'color',
                    value
                }
            });
            input.addEventListener('input', ()=>set(input.value));
            row.append(input, el('output', {
                text: ''
            }));
        } else if (Array.isArray(value)) {
            const list = el('span', {
                class: 'lc-colors'
            });
            value.forEach((entry, i)=>{
                const color = isColor(entry);
                const input = el('input', {
                    attrs: {
                        type: color ? 'color' : typeof entry === 'number' ? 'number' : 'text',
                        value: String(entry),
                        step: 'any'
                    }
                });
                input.addEventListener('input', ()=>{
                    const next = [
                        ...mod.values[key]
                    ];
                    next[i] = typeof entry === 'number' ? input.valueAsNumber : input.value;
                    set(next);
                });
                list.append(input);
            });
            row.append(list);
        } else {
            const input = el('input', {
                attrs: {
                    type: 'text',
                    value: String(value)
                }
            });
            input.addEventListener('change', ()=>set(input.value));
            row.append(input, el('span'));
        }
        mark();
        return row;
    };
    const build = ()=>{
        const wasOpen = new Set([
            ...root.querySelectorAll('details[open]')
        ].map((d)=>d.dataset.module));
        const first = root.childElementCount === 0;
        root.replaceChildren(...allStyles().map((mod)=>{
            const group = el('details', {
                attrs: {
                    'data-module': mod.name
                }
            }, [
                el('summary', {
                    text: mod.name
                })
            ]);
            group.open = first ? open.includes(mod.name) : wasOpen.has(mod.name);
            for (const key of Object.keys(mod.values))group.append(control(mod, key));
            return group;
        }));
    };
    build();
    return {
        el: root,
        refresh: build
    };
}
export function createTuningPanel(onChange, opts = {}) {
    const sliders = createSliders(onChange, opts.open);
    const button = (text, title, run)=>el('button', {
            class: 'lc-text-btn',
            text,
            title,
            attrs: {
                type: 'button',
                style: 'min-height:28px;padding:3px 10px;font-size:12px'
            },
            on: {
                click: run
            }
        });
    const copy = button('Copy', 'Copy the changed values as JSON, to paste into the style files', ()=>{
        const json = JSON.stringify(changedStyles(), null, 2);
        void navigator.clipboard?.writeText(json).catch(()=>{});
        copy.textContent = 'Copied';
        setTimeout(()=>copy.textContent = 'Copy', 1200);
    });
    const head = el('div', {
        class: 'lc-tuning-head'
    }, [
        el('span', {
            text: opts.title ?? 'Tuning'
        }),
        copy,
        button('Reset', 'Put every value back', ()=>{
            resetStyles();
            sliders.refresh();
            onChange();
        }),
        opts.onClose ? button('Close', 'Close', opts.onClose) : null
    ]);
    return el('div', {
        class: 'lc-card lc-tuning',
        attrs: {
            'data-ui': 'tuning'
        }
    }, [
        head,
        sliders.el
    ]);
}
