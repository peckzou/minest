const base = {
    solid: false,
    building: false,
    autoTarget: false,
    merge: 'none',
    mergeNeedsColor: false,
    needsWalkableTop: false,
    waterOnly: false,
    keepsFloor: false,
    variedColor: false,
    ramp: 'none'
};
export const KINDS = {
    house: {
        ...base,
        solid: true,
        building: true,
        autoTarget: true,
        merge: 'touching',
        mergeNeedsColor: true,
        variedColor: true,
        ramp: 'wall'
    },
    tower: {
        ...base,
        solid: true,
        building: true,
        autoTarget: true,
        merge: 'vertical',
        mergeNeedsColor: true,
        variedColor: true,
        ramp: 'stone'
    },
    lighthouse: {
        ...base,
        solid: true,
        building: true,
        autoTarget: true,
        merge: 'vertical'
    },
    arch: {
        ...base,
        solid: true,
        autoTarget: true,
        merge: 'run',
        keepsFloor: true,
        ramp: 'stone'
    },
    dock: {
        ...base,
        solid: true,
        autoTarget: true,
        merge: 'touching',
        waterOnly: true,
        ramp: 'wood'
    },
    marble: {
        ...base,
        solid: true,
        building: true,
        merge: 'touching',
        mergeNeedsColor: true,
        ramp: 'stone'
    },
    pillar: {
        ...base,
        solid: true,
        merge: 'vertical',
        ramp: 'stone'
    },
    stairs: {
        ...base,
        merge: 'run',
        needsWalkableTop: true,
        ramp: 'stone'
    },
    windmill: {
        ...base,
        building: true,
        merge: 'vertical',
        needsWalkableTop: true
    },
    tree: {
        ...base,
        needsWalkableTop: true,
        keepsFloor: true
    },
    fountain: {
        ...base,
        needsWalkableTop: true,
        keepsFloor: true
    },
    stall: {
        ...base,
        needsWalkableTop: true,
        keepsFloor: true
    },
    fence: {
        ...base,
        merge: 'run',
        needsWalkableTop: true,
        keepsFloor: true
    },
    wall: {
        ...base,
        merge: 'run',
        needsWalkableTop: true,
        keepsFloor: true,
        ramp: 'stone'
    }
};
export const AUTO_INFO = {
    ...base,
    solid: true,
    building: true,
    variedColor: true,
    ramp: 'wall'
};
export function placedInfo(kind) {
    return kind === 'auto' ? AUTO_INFO : KINDS[kind];
}
export const ALL_KINDS = Object.keys(KINDS);
export const AUTO_KINDS = [
    'house',
    'tower',
    'lighthouse',
    'arch',
    'dock'
];
export const FLOOR_KINDS = [
    'path',
    'plaza',
    'garden',
    'field'
];
export const EDGE_KINDS = [
    'fence',
    'wall'
];
export const PALETTE_SIZE = 8;
export function isFloorKind(k) {
    return k === 'path' || k === 'plaza' || k === 'garden' || k === 'field';
}
