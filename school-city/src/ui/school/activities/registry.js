import { setActLang } from '../../../school/i18n-en.js';
const KINDS = new Map();
export function registerKind(kind) {
    if (KINDS.has(kind.id)) throw new Error(`activity kind registered twice: ${kind.id}`);
    KINDS.set(kind.id, {
        ...kind,
        mount: (host, spec, ctx)=>(setActLang(ctx.lang), kind.mount(host, spec, ctx))
    });
}
export function getKind(id) {
    return KINDS.get(id);
}
export function kindIds() {
    return [
        ...KINDS.keys()
    ];
}
