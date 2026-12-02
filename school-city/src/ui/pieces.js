import { ALL_KINDS, FLOOR_KINDS } from '../core/kinds.js';
import { t } from '../i18n/index.js';
export const TOOL_IDS = [
    'change',
    'paint',
    'erase'
];
export const MISCHIEF_TOOL_IDS = [
    'torch',
    'bomb',
    'nuke',
    'raid',
    'mallet',
    'hand',
    'ufo',
    'mend'
];
export const LAND_IDS = [
    'raise',
    'dig',
    'level'
];
const pieceInfo = ()=>({
        auto: {
            label: t('Auto'),
            hint: t('Decides for itself what to be'),
            drawer: 'build',
            order: 0
        },
        house: {
            label: t('House'),
            hint: t('House'),
            drawer: 'build',
            order: 1
        },
        tower: {
            label: t('Tower'),
            hint: t('Tower'),
            drawer: 'build',
            order: 2
        },
        lighthouse: {
            label: t('Light'),
            hint: t('Lighthouse'),
            drawer: 'build',
            order: 3
        },
        arch: {
            label: t('Arch'),
            hint: t('Arch or bridge'),
            drawer: 'build',
            order: 4
        },
        dock: {
            label: t('Dock'),
            hint: t('Dock, on the water'),
            drawer: 'build',
            order: 5
        },
        marble: {
            label: t('Marble'),
            hint: t('Marble block'),
            drawer: 'build',
            order: 6
        },
        pillar: {
            label: t('Pillar'),
            hint: t('Pillar'),
            drawer: 'build',
            order: 7
        },
        stairs: {
            label: t('Stairs'),
            hint: t('Stairs'),
            drawer: 'build',
            order: 8
        },
        windmill: {
            label: t('Mill'),
            hint: t('Windmill'),
            drawer: 'build',
            order: 9
        },
        path: {
            label: t('Path'),
            hint: t('Path'),
            drawer: 'ground',
            order: 0
        },
        plaza: {
            label: t('Plaza'),
            hint: t('Plaza'),
            drawer: 'ground',
            order: 1
        },
        field: {
            label: t('Field'),
            hint: t('Playing field: its shape makes the court, and people come to play'),
            drawer: 'ground',
            order: 1.5
        },
        fence: {
            label: t('Fence'),
            hint: t('Fence: the middle of a square, or along its edge'),
            drawer: 'ground',
            order: 2
        },
        wall: {
            label: t('Wall'),
            hint: t('Low wall: the middle of a square, or along its edge'),
            drawer: 'ground',
            order: 3
        },
        stall: {
            label: t('Stall'),
            hint: t('Market stall'),
            drawer: 'ground',
            order: 4
        },
        tree: {
            label: t('Tree'),
            hint: t('Tree'),
            drawer: 'nature',
            order: 0
        },
        garden: {
            label: t('Garden'),
            hint: t('Garden'),
            drawer: 'nature',
            order: 1
        },
        fountain: {
            label: t('Fountain'),
            hint: t('Fountain'),
            drawer: 'nature',
            order: 2
        }
    });
const landInfo = ()=>({
        raise: {
            label: t('Raise'),
            hint: t('Raise the ground a level (Shift-drag to paint; scroll for a wider brush)')
        },
        dig: {
            label: t('Dig'),
            hint: t('Dig the ground down a level; at the bottom it fills with water')
        },
        level: {
            label: t('Level'),
            hint: t('Bring the ground to one height: click, or Shift-drag from the height you want')
        }
    });
const toolInfo = ()=>({
        change: {
            label: t('Change'),
            hint: t('Change what a block is, or turn stairs')
        },
        paint: {
            label: t('Paint'),
            hint: t('Recolour a block')
        },
        erase: {
            label: t('Erase'),
            hint: t('Remove a piece')
        },
        torch: {
            label: t('Lightning'),
            hint: t('Strike a building with lightning')
        },
        bomb: {
            label: t('Bomb'),
            hint: t('Drop a bomb')
        },
        nuke: {
            label: t('Nuke'),
            hint: t('The big one: a mushroom cloud and a crater')
        },
        raid: {
            label: t('Raid'),
            hint: t('Click a shore: raiders land there. Click again for more.')
        },
        mallet: {
            label: t('Mallet'),
            hint: t('Knock a building down a stage')
        },
        mend: {
            label: t('Mend'),
            hint: t('Mend a building a stage (Shift: all at once)')
        },
        ufo: {
            label: t('UFO'),
            hint: t('Call a flying saucer: it beams up somebody near where you click, and brings them back')
        },
        hand: {
            label: t('Hand'),
            hint: t('Pick up a person, an animal or a boat and throw it: press on it, drag, let go')
        }
    });
export const drawerLabels = ()=>({
        build: t('Build'),
        ground: t('Ground'),
        nature: t('Nature'),
        tools: t('Tools'),
        mischief: t('Mischief')
    });
export const DRAWER_IDS = [
    'build',
    'ground',
    'nature',
    'tools',
    'mischief'
];
const titleCase = (s)=>s.charAt(0).toUpperCase() + s.slice(1);
export function allPieceIds() {
    return [
        'auto',
        ...ALL_KINDS,
        ...FLOOR_KINDS
    ];
}
export function isToolId(id) {
    return id === 'change' || id === 'paint' || id === 'erase' || isMischiefTool(id);
}
export function isMischiefTool(id) {
    return MISCHIEF_TOOL_IDS.includes(id);
}
export function isLandTool(id) {
    return id === 'raise' || id === 'dig' || id === 'level';
}
export function isFloorPiece(id) {
    return FLOOR_KINDS.includes(id);
}
export function isEdgePiece(id) {
    return id === 'fence' || id === 'wall';
}
export function paintsRuns(id) {
    return isFloorPiece(id) || isEdgePiece(id) || id === 'marble' || isLandTool(id);
}
export function trayItem(id) {
    if (isToolId(id)) return {
        id,
        drawer: isMischiefTool(id) ? 'mischief' : 'tools',
        ...toolInfo()[id]
    };
    if (isLandTool(id)) return {
        id,
        drawer: 'nature',
        ...landInfo()[id],
        ...id === 'raise' ? {
            group: 'land'
        } : {}
    };
    const info = pieceInfo()[id];
    return {
        id,
        label: info?.label ?? titleCase(id),
        hint: info?.hint ?? titleCase(id),
        drawer: info?.drawer ?? 'build'
    };
}
export function drawerItems(drawer) {
    if (drawer === 'tools') return TOOL_IDS.map(trayItem);
    if (drawer === 'mischief') return MISCHIEF_TOOL_IDS.map(trayItem);
    const land = drawer === 'nature' ? LAND_IDS.map(trayItem) : [];
    return land.concat(pieceItems(drawer));
}
function pieceItems(drawer) {
    const info = pieceInfo();
    return allPieceIds().map((id, index)=>({
            item: trayItem(id),
            order: info[id]?.order ?? 100 + index
        })).filter(({ item })=>item.drawer === drawer).sort((a, b)=>a.order - b.order).map(({ item })=>item);
}
export function drawerOf(id) {
    return trayItem(id).drawer;
}
