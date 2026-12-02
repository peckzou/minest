import { LIGHTHOUSE_SLOT, CHAPEL_SLOT, PLAZA } from './school-town.js';
import { COVE_X0, DISTRICTS, LAGOON_X0, LAKE_CX, LAKE_CZ, PROM_Z, POCKET_S, SUMMIT } from './school-districts.js';
export const PLACES_KEY = 'lc:school:places';
export const DISCOVER_RADIUS = 3;
export const PLACE_XP = 8;
const rect = (id)=>DISTRICTS.find((d)=>d.id === id).rect;
const mid = (a, b)=>Math.floor((a + b) / 2);
const SPECS = [
    {
        id: 'pier',
        zh: '湖畔栈桥',
        en: 'Lakeside Pier',
        zhNote: '木栈桥伸进湖里，坐在尽头看水鸟。',
        enNote: 'A wooden pier reaches into the lake. Sit at the end and watch the water birds.',
        zhHint: '从大道北端的湖畔小路往西走',
        enHint: 'West along the lakeside walk at the north end of the avenue',
        at: [
            LAKE_CX,
            LAKE_CZ + 3
        ]
    },
    {
        id: 'cove',
        zh: '小海湾木栈道',
        en: 'Cove Boardwalk',
        zhNote: '一条木栈道横过安静的小海湾。',
        enNote: 'A boardwalk crosses a quiet little cove.',
        zhHint: '湖畔小路上，栈桥的东边',
        enHint: 'On the lakeside walk, east of the pier',
        at: [
            COVE_X0 - 1,
            LAKE_CZ + 1
        ]
    },
    {
        id: 'bridge',
        zh: '石拱桥',
        en: 'Stone Bridge',
        zhNote: '三孔石拱桥，桥下的潟湖里有睡莲。',
        enNote: 'A stone bridge over the lagoon, with water lilies below.',
        zhHint: '湖畔小路的东端',
        enHint: 'At the east end of the lakeside walk',
        at: [
            LAGOON_X0 - 1,
            PROM_Z
        ]
    },
    {
        id: 'shore-garden',
        zh: '湖畔花圃',
        en: 'Shore Flower Beds',
        zhNote: '沿着湖岸种满了花。',
        enNote: 'Flowers planted all along the shore.',
        zhHint: '湖畔小路旁的花圃',
        enHint: 'The flower beds beside the lakeside walk',
        at: [
            LAKE_CX - 10,
            LAKE_CZ + 1
        ]
    },
    {
        id: 'observatory',
        zh: '天文台',
        en: 'Observatory',
        zhNote: '山顶的天文台，晴夜能看见很多星星。',
        enNote: 'The observatory on the summit: on a clear night you can count the stars.',
        zhHint: '沿北街走到山顶',
        enHint: 'Climb to the summit from the north street',
        at: [
            SUMMIT[0],
            SUMMIT[1] + 2
        ]
    },
    {
        id: 'fountain',
        zh: '广场喷泉',
        en: 'Plaza Fountain',
        zhNote: '三层的喷泉，是大家碰面的地方。',
        enNote: 'A tiered fountain, where everyone meets.',
        zhHint: '大道上的广场中央',
        enHint: 'The middle of the plaza on the avenue',
        at: [
            PLAZA.x,
            PLAZA.z
        ]
    },
    {
        id: 'clock',
        zh: '钟楼',
        en: 'Clock Tower',
        zhNote: '每个整点，钟楼都会准时。',
        enNote: 'The clock tower keeps good time.',
        zhHint: '广场的东边',
        enHint: 'The east side of the plaza',
        at: [
            PLAZA.x + 5,
            PLAZA.z + 1
        ]
    },
    {
        id: 'obelisk',
        zh: '纪念方尖碑',
        en: 'Memorial Obelisk',
        zhNote: '方尖碑纪念第一批学生。',
        enNote: 'An obelisk for the very first students.',
        zhHint: '广场的东南角',
        enHint: 'The south-east corner of the plaza',
        at: [
            PLAZA.x + 3,
            PLAZA.z + 4
        ]
    },
    {
        id: 'bandstand',
        zh: '中央公园音乐亭',
        en: 'Park Bandstand',
        zhNote: '四根柱子撑起的小舞台，周末有人演奏。',
        enNote: 'A little stage on four pillars. Someone plays here at the weekend.',
        zhHint: '广场南边的中央公园',
        enHint: 'Central Park, south of the plaza',
        at: [
            mid(rect('central-park').x0, rect('central-park').x1),
            rect('central-park').z1 + 1
        ]
    },
    {
        id: 'rose',
        zh: '玫瑰园',
        en: 'Rose Garden',
        zhNote: '六块花圃围着十字小径。',
        enNote: 'Six flower beds round a cross of walks.',
        zhHint: '广场西南的小径',
        enHint: 'The walks south-west of the plaza',
        at: [
            mid(rect('rose-garden').x0, rect('rose-garden').x1) + 1,
            mid(rect('rose-garden').z0, rect('rose-garden').z1)
        ]
    },
    {
        id: 'glasshouse',
        zh: '植物园温室',
        en: 'Botanical Glasshouses',
        zhNote: '三座玻璃温室，里面有热带植物。',
        enNote: 'Three glasshouses full of tropical plants.',
        zhHint: '主街南边的植物园',
        enHint: 'The botanical garden south of the main street',
        at: [
            mid(rect('botanical').x0, rect('botanical').x1),
            rect('botanical').z0
        ]
    },
    {
        id: 'sports',
        zh: '运动场',
        en: 'Sports Fields',
        zhNote: '足球场和篮球场，课间总是满的。',
        enNote: 'A football pitch and a basketball court, always busy at break.',
        zhHint: '大道南段的运动场',
        enHint: 'The sports fields along the south of the avenue',
        at: [
            rect('sports').x0 + 8,
            rect('sports').z0
        ]
    },
    {
        id: 'orchard',
        zh: '果园',
        en: 'Orchard',
        zhNote: '果树排得整整齐齐，树下的草修得短短的。',
        enNote: 'Fruit trees in tidy rows, with the grass mown short beneath.',
        zhHint: '城南的果树林',
        enHint: 'The rows of fruit trees in the south',
        at: [
            mid(rect('orchard-hill').x0, rect('orchard-hill').x1),
            rect('orchard-hill').z1 + 1
        ]
    },
    {
        id: 'windmill',
        zh: '风车草地',
        en: 'Windmill Meadow',
        zhNote: '风车慢慢转，麦田里起了波浪。',
        enNote: 'The windmill turns slowly and the wheat ripples.',
        zhHint: '主街东段南侧的草地',
        enHint: 'The meadow south of the east end of the main street',
        at: [
            rect('windmill').x0 + 18,
            rect('windmill').z1
        ]
    },
    {
        id: 'library',
        zh: '图书馆花园露台',
        en: 'Library Garden Terrace',
        zhNote: '白色的露台，适合读书和看风景。',
        enNote: 'A white terrace for reading and looking out.',
        zhHint: '大道中段南边的图书馆花园',
        enHint: 'The library garden on the avenue, south of the main street',
        at: [
            rect('library').x0,
            rect('library').z0
        ]
    },
    {
        id: 'harbour',
        zh: '港湾露台',
        en: 'Harbour Terrace',
        zhNote: '从这个露台望出去，是一整片海。',
        enNote: 'From this terrace you look out over the whole sea.',
        zhHint: '城南靠海的露台',
        enHint: 'The terrace by the sea in the south',
        at: [
            rect('harbour').x0,
            rect('harbour').z0
        ]
    },
    {
        id: 'pocket-west',
        zh: '西口袋公园',
        en: 'West Pocket Park',
        zhNote: '藏在城西的小草坪。',
        enNote: 'A small lawn tucked into the west of town.',
        zhHint: '城市最西边的小路',
        enHint: 'The path at the far west of town',
        at: [
            rect('pocket').x1,
            rect('pocket').z0
        ]
    },
    {
        id: 'pocket-south',
        zh: '南口袋公园',
        en: 'South Pocket Park',
        zhNote: '一小片树林和草坪。',
        enNote: 'A little wood and lawn.',
        zhHint: '城市西南角',
        enHint: 'The south-west corner of town',
        at: [
            POCKET_S.x1,
            POCKET_S.z0
        ]
    },
    {
        id: 'lighthouse',
        zh: '灯塔',
        en: 'Lighthouse',
        zhNote: '东岸的灯塔，夜里为船照路。',
        enNote: 'The lighthouse on the east shore lights ships home at night.',
        zhHint: '主街最东端',
        enHint: 'The far east end of the main street',
        at: [
            LIGHTHOUSE_SLOT.x,
            LIGHTHOUSE_SLOT.z + LIGHTHOUSE_SLOT.d + 1
        ]
    },
    {
        id: 'chapel',
        zh: '山边小教堂',
        en: 'Hillside Chapel',
        zhNote: '安静的小教堂，钟声传得很远。',
        enNote: 'A quiet chapel. Its bell carries far.',
        zhHint: '北街西段',
        enHint: 'The west end of the north street',
        at: [
            CHAPEL_SLOT.x + 3,
            CHAPEL_SLOT.z + CHAPEL_SLOT.d + 1
        ]
    },
    {
        id: 'mountain-view',
        zh: '半山观景点',
        en: 'Mountain Lookout',
        zhNote: '半山腰的一块平地，整座城尽收眼底。',
        enNote: 'A flat spot halfway up the mountain with the whole town below.',
        at: [
            SUMMIT[0] + 6,
            SUMMIT[1] + 2
        ]
    },
    {
        id: 'secret-garden',
        zh: '秘密花园',
        en: 'Secret Garden',
        zhNote: '玫瑰园角落里，一扇没人注意的小门。',
        enNote: 'Behind the rose garden is a little gate nobody notices.',
        at: [
            rect('rose-garden').x0 - 1,
            rect('rose-garden').z1
        ]
    },
    {
        id: 'cove-lights',
        zh: '灯塔小海湾',
        en: 'Lighthouse Cove',
        zhNote: '灯塔脚下的小海湾，浪很轻。',
        enNote: 'A small cove at the foot of the lighthouse with a gentle swell.',
        at: [
            LIGHTHOUSE_SLOT.x - 3,
            LIGHTHOUSE_SLOT.z + LIGHTHOUSE_SLOT.d + 1
        ]
    },
    {
        id: 'shrine',
        zh: '路边小神龛',
        en: 'Wayside Shrine',
        zhNote: '路边的小龛，有人放了一朵花。',
        enNote: 'A tiny wayside shrine. Someone left a flower.',
        at: [
            CHAPEL_SLOT.x - 4,
            CHAPEL_SLOT.z + CHAPEL_SLOT.d + 1
        ]
    },
    {
        id: 'rope-swing',
        zh: '树上的秋千',
        en: 'Rope Swing',
        zhNote: '果树下挂着一架绳秋千。',
        enNote: 'A rope swing hangs from an old tree in the orchard.',
        at: [
            rect('orchard-hill').x0 - 1,
            rect('orchard-hill').z1 + 1
        ]
    }
];
export const PLACES = SPECS.map((s)=>({
        id: s.id,
        zh: s.zh,
        en: s.en,
        zhNote: s.zhNote,
        enNote: s.enNote,
        zhHint: s.zhHint ?? '',
        enHint: s.enHint ?? '',
        hidden: s.zhHint === undefined,
        x: s.at[0],
        z: s.at[1]
    }));
export function readPlaces(storage) {
    try {
        const v = JSON.parse(storage?.getItem(PLACES_KEY) ?? '[]');
        if (!Array.isArray(v)) return new Set();
        const known = new Set(PLACES.map((p)=>p.id));
        return new Set(v.filter((id)=>typeof id === 'string' && known.has(id)));
    } catch  {
        return new Set();
    }
}
export function writePlaces(storage, found) {
    try {
        storage?.setItem(PLACES_KEY, JSON.stringify([
            ...found
        ]));
    } catch  {}
}
export function placesNear(found, x, z, radius = DISCOVER_RADIUS) {
    const out = [];
    for (const p of PLACES){
        if (found.has(p.id)) continue;
        const d = Math.hypot(p.x + 0.5 - x, p.z + 0.5 - z);
        if (d <= radius) out.push({
            p,
            d
        });
    }
    return out.sort((a, b)=>a.d - b.d).map((o)=>o.p);
}
export function discover(found, storage, x, z) {
    const fresh = placesNear(found, x, z);
    if (!fresh.length) return fresh;
    for (const p of fresh)found.add(p.id);
    writePlaces(storage, found);
    return fresh;
}
export const placesXp = (found)=>found.size * PLACE_XP;
