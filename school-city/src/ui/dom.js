import { PALETTE } from '../style/palette.js';
import { icon, iconDefs } from './icons.js';
export function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    if (props.class) node.className = props.class;
    if (props.text !== undefined) node.textContent = props.text;
    if (props.html !== undefined) node.innerHTML = props.html;
    if (props.title) node.title = props.title;
    for (const [name, value] of Object.entries(props.attrs ?? {}))node.setAttribute(name, value);
    for (const [type, fn] of Object.entries(props.on ?? {}))node.addEventListener(type, fn);
    for (const child of children)if (child) node.append(child);
    return node;
}
export function iconButton(iconId, label, props = {}) {
    const button = el('button', {
        ...props,
        class: `lc-btn ${props.class ?? ''}`.trim(),
        title: props.title ?? label,
        attrs: {
            type: 'button',
            'aria-label': label,
            ...props.attrs
        }
    });
    button.append(el('span', {
        class: 'lc-btn-icon',
        html: icon(iconId)
    }));
    if (props.showLabel) button.append(el('span', {
        class: 'lc-btn-label',
        text: label
    }));
    return button;
}
const iconsSet = new WeakMap();
export function setIcon(button, iconId) {
    const holder = button.querySelector('.lc-btn-icon');
    if (!holder || iconsSet.get(holder) === iconId) return;
    iconsSet.set(holder, iconId);
    holder.innerHTML = icon(iconId);
}
export function installTheme(root = document.body) {
    if (!document.getElementById('lc-wobble')) root.insertAdjacentHTML('afterbegin', iconDefs());
    const style = document.documentElement.style;
    style.setProperty('--lc-ink', PALETTE.ink);
    style.setProperty('--lc-paper', PALETTE.paper);
    style.setProperty('--lc-card', PALETTE.white);
    style.setProperty('--lc-pick', PALETTE.yellow);
    style.setProperty('--lc-refuse', PALETTE.red);
    style.setProperty('--lc-dot', PALETTE.red);
}
export const PHONE_QUERY = '(max-width: 640px), (pointer: coarse) and (max-height: 500px)';
export function isPhone() {
    return window.matchMedia(PHONE_QUERY).matches;
}
export function isCoarsePointer() {
    return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}
