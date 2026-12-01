export class FakeEvent {
    type;
    target = null;
    bubbles;
    key;
    shiftKey = false;
    isComposing = false;
    stopped = false;
    defaultPrevented = false;
    constructor(type, init = {}){
        this.type = type;
        this.bubbles = init.bubbles ?? true;
        this.key = init.key ?? '';
    }
    stopPropagation() {
        this.stopped = true;
    }
    preventDefault() {
        this.defaultPrevented = true;
    }
}
class FakeText {
    data;
    nodeType = 3;
    parentNode = null;
    constructor(data){
        this.data = data;
    }
    get textContent() {
        return this.data;
    }
    remove() {
        this.parentNode?.removeChild(this);
    }
}
export const htmlWrites = [];
export class FakeElement {
    nodeType = 1;
    tagName;
    parentNode = null;
    childNodes = [];
    attrs = new Map();
    listeners = new Map();
    html = '';
    value = '';
    style = {};
    scrollTop = 0;
    clientHeight = 600;
    scrollHeight = 600;
    constructor(tag){
        this.tagName = tag.toUpperCase();
    }
    setAttribute(name, value) {
        this.attrs.set(name, String(value));
        if (name === 'value') this.value = String(value);
    }
    getAttribute(name) {
        return this.attrs.get(name) ?? null;
    }
    hasAttribute(name) {
        return this.attrs.has(name);
    }
    removeAttribute(name) {
        this.attrs.delete(name);
    }
    toggleAttribute(name, force) {
        const on = force ?? !this.attrs.has(name);
        if (on) this.attrs.set(name, '');
        else this.attrs.delete(name);
        return on;
    }
    get className() {
        return this.attrs.get('class') ?? '';
    }
    set className(v) {
        this.attrs.set('class', v);
    }
    get classList() {
        const read = ()=>this.className.split(/\s+/).filter(Boolean);
        const write = (list)=>void (this.className = [
                ...new Set(list)
            ].join(' '));
        return {
            add: (...c)=>write([
                    ...read(),
                    ...c
                ]),
            remove: (...c)=>write(read().filter((x)=>!c.includes(x))),
            toggle: (c, force)=>{
                const on = force ?? !read().includes(c);
                write(on ? [
                    ...read(),
                    c
                ] : read().filter((x)=>x !== c));
                return on;
            },
            contains: (c)=>read().includes(c)
        };
    }
    get title() {
        return this.attrs.get('title') ?? '';
    }
    set title(v) {
        this.attrs.set('title', v);
    }
    get id() {
        return this.attrs.get('id') ?? '';
    }
    get disabled() {
        return this.attrs.has('disabled');
    }
    set disabled(v) {
        this.toggleAttribute('disabled', v);
    }
    get dataset() {
        const out = {};
        for (const [k, v] of this.attrs)if (k.startsWith('data-')) out[k.slice(5).replace(/-([a-z])/g, (_, c)=>c.toUpperCase())] = v;
        return out;
    }
    get textContent() {
        return this.childNodes.map((c)=>c.textContent).join('');
    }
    set textContent(v) {
        this.replaceChildren(v);
    }
    get innerHTML() {
        return this.html;
    }
    set innerHTML(v) {
        htmlWrites.push(v);
        this.childNodes = [];
        this.html = v;
    }
    get children() {
        return this.childNodes.filter((c)=>c instanceof FakeElement);
    }
    get firstElementChild() {
        return this.children[0] ?? null;
    }
    get lastElementChild() {
        return this.children.at(-1) ?? null;
    }
    get isConnected() {
        let n = this.parentNode;
        while(n){
            if (n === fakeDocument.body) return true;
            n = n.parentNode;
        }
        return false;
    }
    adopt(nodes) {
        return nodes.map((n)=>{
            const c = typeof n === 'string' ? new FakeText(n) : n;
            c.parentNode?.removeChild(c);
            c.parentNode = this;
            return c;
        });
    }
    append(...nodes) {
        this.childNodes.push(...this.adopt(nodes));
    }
    prepend(...nodes) {
        this.childNodes.unshift(...this.adopt(nodes));
    }
    replaceChildren(...nodes) {
        for (const c of this.childNodes)c.parentNode = null;
        this.childNodes = [];
        this.html = '';
        this.append(...nodes);
    }
    after(...nodes) {
        const p = this.parentNode;
        if (!p) return;
        const adopted = p.adopt(nodes);
        p.childNodes.splice(p.childNodes.indexOf(this) + 1, 0, ...adopted);
    }
    removeChild(c) {
        const i = this.childNodes.indexOf(c);
        if (i >= 0) this.childNodes.splice(i, 1);
        c.parentNode = null;
    }
    remove() {
        this.parentNode?.removeChild(this);
    }
    addEventListener(type, fn) {
        this.listeners.set(type, [
            ...this.listeners.get(type) ?? [],
            fn
        ]);
    }
    removeEventListener(type, fn) {
        this.listeners.set(type, (this.listeners.get(type) ?? []).filter((f)=>f !== fn));
    }
    dispatchEvent(e) {
        e.target ??= this;
        let n = this;
        while(n){
            for (const fn of n.listeners.get(e.type) ?? [])fn(e);
            if (!e.bubbles || e.stopped) break;
            n = n.parentNode;
        }
        return !e.defaultPrevented;
    }
    click() {
        if (this.disabled) return;
        this.dispatchEvent(new FakeEvent('click'));
    }
    focus() {}
    blur() {}
    scrollIntoView() {}
    matches(selector) {
        return selector.split(',').some((s)=>matchChain(this, s.trim().split(/\s+/)));
    }
    closest(selector) {
        let n = this;
        while(n){
            if (n.matches(selector)) return n;
            n = n.parentNode;
        }
        return null;
    }
    querySelectorAll(selector) {
        const out = [];
        const walk = (e)=>{
            for (const c of e.children){
                if (c.matches(selector)) out.push(c);
                walk(c);
            }
        };
        walk(this);
        return out;
    }
    querySelector(selector) {
        return this.querySelectorAll(selector)[0] ?? null;
    }
}
function matchOne(e, part) {
    const re = /([a-zA-Z][\w-]*)|\.([\w-]+)|\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]|:not\(([^)]*)\)/g;
    let m;
    let used = 0;
    while(m = re.exec(part)){
        used += m[0].length;
        if (m[1] && e.tagName !== m[1].toUpperCase()) return false;
        if (m[2] && !e.classList.contains(m[2])) return false;
        if (m[3] && (!e.hasAttribute(m[3]) || m[4] !== undefined && e.getAttribute(m[3]) !== m[4])) return false;
        if (m[5] && matchOne(e, m[5])) return false;
    }
    return used === part.length;
}
function matchChain(e, parts) {
    const last = parts.at(-1);
    if (!last || !matchOne(e, last)) return false;
    if (parts.length === 1) return true;
    let n = e.parentNode;
    while(n){
        if (matchChain(n, parts.slice(0, -1))) return true;
        n = n.parentNode;
    }
    return false;
}
export const fakeDocument = {
    body: new FakeElement('body'),
    createElement: (tag)=>new FakeElement(tag),
    createTextNode: (text)=>new FakeText(text),
    querySelector: (s)=>fakeDocument.body.querySelector(s),
    querySelectorAll: (s)=>fakeDocument.body.querySelectorAll(s)
};
export function installFakeDom() {
    const g = globalThis;
    const had = g.document;
    g.document = fakeDocument;
    return ()=>{
        g.document = had;
        fakeDocument.body.replaceChildren();
        htmlWrites.length = 0;
    };
}
export const settle = async (rounds = 5)=>{
    for(let i = 0; i < rounds; i++)await new Promise((r)=>setTimeout(r, 0));
};
export const textOf = (root)=>root.textContent;
