import { PALETTE_SIZE, placedInfo } from '../core/kinds.js';
import { RAMPS } from '../style/palette.js';
import { houseStyle, RANDOM_STYLE } from '../style/houses.js';
import { el, iconButton, setIcon } from './dom.js';
import { icon, styleIcon } from './icons.js';
import { t } from '../i18n/index.js';
import { DRAWER_IDS, drawerItems, drawerLabels, drawerOf, isFloorPiece, isLandTool, isToolId } from './pieces.js';
import { createStyleFlyout, styleName } from './styles.js';
export function swatchColors(item) {
    const ramp = isToolId(item) || isFloorPiece(item) || isLandTool(item) ? 'wall' : placedInfo(item).ramp;
    return RAMPS[ramp === 'none' ? 'wall' : ramp];
}
const keyTip = (hint, key)=>key ? t('{hint} ({key})', {
        hint,
        key
    }) : hint;
export function createTray(start = {}) {
    const state = {
        drawer: 'build',
        item: 'auto',
        swatch: 'auto',
        style: RANDOM_STYLE,
        idle: false,
        ...start
    };
    const listeners = [];
    const emit = ()=>listeners.forEach((fn)=>fn(state));
    const tabs = el('div', {
        class: 'lc-tabs',
        attrs: {
            role: 'tablist',
            'aria-label': t('Drawers')
        }
    });
    const row = el('div', {
        class: 'lc-row',
        attrs: {
            role: 'group'
        }
    });
    const swatchButton = el('button', {
        class: 'lc-btn lc-swatch-btn',
        attrs: {
            type: 'button',
            'aria-haspopup': 'true',
            'aria-expanded': 'false',
            'data-ui': 'swatch'
        }
    });
    const swatches = el('div', {
        class: 'lc-pop lc-swatches',
        attrs: {
            role: 'group',
            'aria-label': t('Colour'),
            hidden: ''
        }
    });
    const card = el('div', {
        class: 'lc-card lc-tray-card'
    }, [
        row,
        el('div', {
            class: 'lc-tray-side'
        }, [
            swatchButton
        ])
    ]);
    const root = el('div', {
        class: 'lc-tray',
        attrs: {
            role: 'toolbar',
            'aria-label': t('Pieces and tools')
        }
    }, [
        tabs,
        card,
        swatches
    ]);
    const avoid = [];
    const styles = createStyleFlyout({
        tray: root,
        avoid: ()=>avoid,
        choose (style) {
            state.style = style;
            styles.close();
            renderStyle();
            if (state.item !== 'house') api.select('house');
            else emit();
        }
    });
    root.append(styles.el);
    const wallIndex = (style)=>state.swatch !== 'auto' ? state.swatch : houseStyle(style)?.wall ?? 0;
    const renderStyle = ()=>{
        const house = row.querySelector('[data-item="house"]');
        if (house) {
            const holder = house.querySelector('.lc-btn-icon');
            if (state.style === RANDOM_STYLE) setIcon(house, 'house');
            else if (holder) holder.innerHTML = styleIcon(state.style, wallIndex(state.style));
            house.dataset.houseStyle = String(state.style);
            const label = state.style === RANDOM_STYLE ? t('House') : t('House: {style}', {
                style: styleName(state.style)
            });
            house.setAttribute('aria-label', label);
            house.title = t('{what}. Hover for styles', {
                what: keyTip(label, house.dataset.key ?? '')
            });
        }
        styles.render(state.style, wallIndex);
    };
    const tabButtons = new Map();
    const labels = drawerLabels();
    for (const id of DRAWER_IDS){
        const tab = el('button', {
            class: 'lc-tab',
            text: labels[id],
            attrs: {
                type: 'button',
                role: 'tab',
                'data-drawer': id
            },
            on: {
                click: ()=>api.openDrawer(id)
            }
        });
        tabButtons.set(id, tab);
        tabs.append(tab);
    }
    let fittedWidth = -1;
    const fitTabs = ()=>{
        const width = tabs.clientWidth;
        if (width === fittedWidth || width === 0) return;
        fittedWidth = width;
        tabs.style.removeProperty('--lc-tab-font');
        const first = tabButtons.values().next().value;
        if (!first) return;
        let size = parseFloat(getComputedStyle(first).fontSize);
        const over = ()=>tabs.scrollWidth > tabs.clientWidth + 1 || [
                ...tabButtons.values()
            ].some((b)=>b.scrollWidth > b.clientWidth + 1);
        while(over() && size > 9){
            size -= 0.5;
            tabs.style.setProperty('--lc-tab-font', `${size}px`);
        }
    };
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(()=>fitTabs()).observe(tabs);
    const renderRow = ()=>{
        row.replaceChildren();
        drawerItems(state.drawer).forEach((item, index)=>{
            const key = index < 9 ? String(index + 1) : index === 9 ? '0' : '';
            const button = iconButton(item.id, item.label, {
                class: 'lc-item',
                showLabel: true,
                title: keyTip(item.hint, key),
                attrs: {
                    'data-item': item.id,
                    'data-key': key,
                    'aria-pressed': String(item.id === state.item && !state.idle)
                },
                on: {
                    click: ()=>item.id === state.item && !state.idle ? api.setIdle(true) : api.select(item.id)
                }
            });
            if (item.group === 'land') button.classList.add('lc-group-start');
            if (index > 0 && item.drawer === 'nature' && isLandTool(drawerItems(state.drawer)[index - 1].id) && !isLandTool(item.id)) button.classList.add('lc-group-after');
            row.append(button);
            if (item.id === 'house') styles.attach(button);
        });
        row.scrollLeft = 0;
        renderStyle();
    };
    const renderSwatch = ()=>{
        const colors = swatchColors(state.item);
        const auto = state.swatch === 'auto';
        swatchButton.title = auto ? t('Colour: auto (matches what you build on)') : t('Colour');
        swatchButton.setAttribute('aria-label', auto ? t('Colour: auto') : t('Colour {n}', {
            n: Number(state.swatch) + 1
        }));
        swatchButton.setAttribute('data-swatch', String(state.swatch));
        swatchButton.replaceChildren(auto ? el('span', {
            class: 'lc-btn-icon',
            html: icon('swatch-auto')
        }) : el('span', {
            class: 'lc-dot',
            attrs: {
                style: `background:${colors[Number(state.swatch) % colors.length]}`
            }
        }), el('span', {
            class: 'lc-btn-label',
            text: t('Colour')
        }));
        swatches.replaceChildren(el('button', {
            class: 'lc-swatch lc-swatch-auto',
            html: icon('swatch-auto'),
            title: t('Auto: match what you build on'),
            attrs: {
                type: 'button',
                'aria-label': t('Auto colour'),
                'aria-pressed': String(auto),
                'data-swatch': 'auto'
            },
            on: {
                click: ()=>api.setSwatch('auto')
            }
        }), ...Array.from({
            length: PALETTE_SIZE
        }, (_, i)=>el('button', {
                class: 'lc-swatch',
                attrs: {
                    type: 'button',
                    'aria-label': t('Colour {n}', {
                        n: i + 1
                    }),
                    'aria-pressed': String(state.swatch === i),
                    'data-swatch': String(i),
                    style: `--c:${colors[i % colors.length]}`
                },
                on: {
                    click: ()=>api.setSwatch(i)
                }
            })));
    };
    const renderSelection = ()=>{
        for (const [id, tab] of tabButtons){
            tab.setAttribute('aria-selected', String(id === state.drawer));
            tab.classList.toggle('lc-tab-holds', id === drawerOf(state.item) && id !== state.drawer);
        }
        for (const button of row.querySelectorAll('[data-item]')){
            button.setAttribute('aria-pressed', String(button.dataset.item === state.item && !state.idle));
        }
        row.querySelector('[aria-pressed="true"]')?.scrollIntoView?.({
            block: 'nearest',
            inline: 'nearest'
        });
    };
    const setPopup = (open)=>{
        swatches.toggleAttribute('hidden', !open);
        swatchButton.setAttribute('aria-expanded', String(open));
    };
    swatchButton.addEventListener('click', ()=>setPopup(swatches.hasAttribute('hidden')));
    const api = {
        el: root,
        state,
        setIdle (idle) {
            if (state.idle === idle) return;
            state.idle = idle;
            renderSelection();
            emit();
        },
        select (item) {
            const drawer = drawerOf(item);
            const drawerChanged = drawer !== state.drawer;
            state.idle = false;
            state.item = item;
            state.drawer = drawer;
            if (drawerChanged) renderRow();
            renderSelection();
            renderSwatch();
            emit();
        },
        openDrawer (drawer) {
            if (drawer === state.drawer) return;
            state.drawer = drawer;
            renderRow();
            renderSelection();
            emit();
        },
        setSwatch (swatch) {
            state.swatch = swatch;
            renderSwatch();
            renderStyle();
            setPopup(false);
            emit();
        },
        setStyle (style) {
            if (style === state.style) return;
            state.style = style;
            renderStyle();
            emit();
        },
        styles,
        avoid (element) {
            avoid.push(element);
        },
        pickNumber (n) {
            const items = drawerItems(state.drawer);
            const item = items[n === 0 ? 9 : n - 1];
            if (!item) return false;
            api.select(item.id);
            return true;
        },
        shake () {
            const target = row.querySelector('[aria-pressed="true"]') ?? tabButtons.get(drawerOf(state.item));
            target.classList.remove('lc-shake');
            void target.offsetWidth;
            target.classList.add('lc-shake');
        },
        get popupOpen () {
            return !swatches.hasAttribute('hidden') || styles.isOpen;
        },
        closePopups () {
            const wasOpen = !swatches.hasAttribute('hidden');
            setPopup(false);
            return styles.close() || wasOpen;
        },
        onChange (fn) {
            listeners.push(fn);
        }
    };
    renderRow();
    renderSelection();
    renderSwatch();
    return api;
}
