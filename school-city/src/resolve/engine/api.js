import { pick, rand } from '../../core/rand.js';
export const RULE_PARTS = [
    'roles',
    'joinery',
    'decoration',
    'urban',
    'life'
];
export const SHAPE_PARTS = [
    'roles',
    'joinery'
];
export const DRESSING_PARTS = [
    'decoration',
    'urban',
    'life'
];
const ID_PATTERN = /^[A-Z][A-Z0-9-]*\.[a-z0-9][a-z0-9-]*$/;
export function findEach(over, find) {
    return {
        find: (ctx)=>over(ctx).flatMap((s)=>find(ctx, s)),
        findEach: {
            over,
            find
        }
    };
}
export function defineRule(rule) {
    if (!ID_PATTERN.test(rule.id)) {
        throw new Error(`defineRule: id '${rule.id}' must look like 'D05.laundry-line' (catalogue id, dot, kebab name)`);
    }
    if (!RULE_PARTS.includes(rule.part)) throw new Error(`defineRule ${rule.id}: unknown part '${rule.part}'`);
    if (!Number.isFinite(rule.priority)) throw new Error(`defineRule ${rule.id}: priority must be a finite number`);
    if (rule.chance !== undefined && !(rule.chance > 0 && rule.chance <= 1)) {
        throw new Error(`defineRule ${rule.id}: chance must be in (0, 1]`);
    }
    return Object.freeze({
        ...rule,
        $type: 'rule'
    });
}
export function isRule(x) {
    return typeof x === 'object' && x !== null && x.$type === 'rule';
}
export const slot = {
    floor (cell, pos) {
        return `floor:${cell}:${pos}`;
    },
    cell (cell) {
        return [
            'c',
            'n',
            'e',
            's',
            'w',
            'ne',
            'se',
            'sw',
            'nw'
        ].map((p)=>`floor:${cell}:${p}`);
    },
    socket (id) {
        return `socket:${id}`;
    },
    line (a, b) {
        return a < b ? `line:${a}|${b}` : `line:${b}|${a}`;
    },
    role (s) {
        return `role:${s}`;
    },
    custom (namespace, ...parts) {
        return `${namespace}:${parts.join(':')}`;
    }
};
export function candidateRoll(seed, ruleId, c) {
    return c.key === undefined ? rand(seed, ruleId, c.anchor) : rand(seed, ruleId, c.anchor, c.key);
}
export function candidateRandom(seed, ruleId, c) {
    const k = c.key === undefined ? '' : c.key;
    return {
        rand: (...parts)=>rand(seed, ruleId, c.anchor, k, 'apply', ...parts),
        pick: (items, weights, ...parts)=>pick(items, weights, seed, ruleId, c.anchor, k, 'apply', ...parts)
    };
}
