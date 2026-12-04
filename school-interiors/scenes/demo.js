/* School City interiors — the engine's own test scene (index.html?school=demo). Never a real school, never linked from
   the School City: it exercises the kit, levels, doors, portals and cards so the engine can be checked on its own. */
(function (root, scene) { if (typeof module === 'object' && module.exports) module.exports = scene; else (root.SchoolInteriorScenes = root.SchoolInteriorScenes || {})[scene.id] = scene; })(typeof self === 'undefined' ? this : self, {
  id: 'demo',
  name: { zh: '测试学校', en: 'Test school' },
  kind: 'primary',
  spawn: { space: 'yard', x: 0, z: 6, face: 'N' },
  skillNames: { 'demo-skill': { zh: '测试技能', en: 'Test skill' } },
  spaces: [
    {
      id: 'yard', name: { zh: '校园', en: 'The yard' }, outdoor: true, representative: true, w: 30, d: 26, height: 0, floor: 'grass', ceiling: 'none', theme: 'outdoor',
      doors: [
        { id: 'in', x: 0, z: -2.4, face: 'S', label: { zh: '走进大楼', en: 'Into the building' } },
        { id: 'out', x: 0, z: 12.2, face: 'N', exit: true }
      ],
      items: [
        { k: 'building', style: 'georgian', x: 0, z: -7, w: 16, d: 8, h: 8, cupola: true, label: { zh: '测试学校', en: 'Test school' } },
        { k: 'building', style: 'gothic', x: -11, z: -4, w: 6, d: 10, h: 7, face: 'E', door: false },
        { k: 'path', x: 0, z: 4.6, w: 2.4, d: 15 },
        { k: 'lawn', x: -8, z: 5, w: 9, d: 9 }, { k: 'lawn', x: 8, z: 5, w: 9, d: 9 },
        { k: 'gate', x: 0, z: 11, w: 5 },
        { k: 'fence', x: -7.5, z: 11, w: 10 }, { k: 'fence', x: 7.5, z: 11, w: 10 },
        { k: 'pool', x: 0, z: 2.4, w: 5, d: 1.6 },
        { k: 'statue', x: -6, z: 1.5, face: 'S', pose: 'seated' },
        { k: 'flagpole', x: 6, z: 1.5 },
        { k: 'tree', x: -10, z: 8, grid: [2, 1, 4, 0] }, { k: 'tree', x: 10, z: 8, react: { kind: 'custom', fn: 'sway', r: 3 } },
        { k: 'lamp-post', x: -2, z: 6, grid: [2, 1, 4, 0] },
        { k: 'bench', x: 5, z: 6.5, face: 'W', rot: 270 },
        { k: 'hedge', x: -6, z: -1.6 }, { k: 'hedge', x: 6, z: -1.6 },
        { k: 'signboard', x: 3, z: 9.5, text: { zh: '欢迎', en: 'Welcome' } },
        { k: 'marker', x: -3, z: 9.5, face: 'S', text: { zh: '测试标牌', en: 'Test marker' } },
        { k: 'bike-rack', x: 9, z: 0 },
        { k: 'building', style: 'station', x: 11, z: -8, w: 6, d: 4, h: 3.4, canopy: 2.4, label: { zh: '小站', en: 'Station' } },
        { k: 'gas-pump', x: 10, z: -4.6 }
      ]
    },
    {
      id: 'hall', name: { zh: '走廊', en: 'Hallway' }, outdoor: false, representative: true, w: 18, d: 5, height: 3.6, floor: 'terrazzo', ceiling: 'tile', theme: 'sky',
      doors: [
        { id: 'front', wall: 'S', at: 0, w: 2, style: 'double' },
        { id: 'class', wall: 'N', at: -5 },
        { id: 'aud', wall: 'N', at: 4, w: 1.8, style: 'double' },
        { id: 'side', wall: 'E', at: 0, blocked: true, stairs: true, label: { zh: '楼上', en: 'Upstairs' } }
      ],
      items: [
        { k: 'lockers', x: -5, z: 2.25, face: 'N' }, { k: 'lockers', x: 4.5, z: 2.25, face: 'N' },
        { k: 'trophy-case', x: -0.5, z: -2.2, face: 'S', react: 'pop' },
        { k: 'drinking-fountain', x: 1.4, z: -2.25, face: 'S' },
        { k: 'stairs', x: 6.9, z: -0.3, w: 1.6, d: 3, h: 1.9, face: 'S', blocked: true },
        { k: 'bulletin', wall: 'N', at: -2.6, w: 1.6, h: 1 },
        { k: 'clock', wall: 'S', at: 2.2, y: 2.9 },
        { k: 'sign', wall: 'N', at: 1.5, y: 2.9, w: 1.6, h: .4, text: { zh: '冠军柜', en: 'Trophies' } },
        { k: 'pendant', x: -6, z: 0, grid: [4, 1, 4, 0], drop: .5 }
      ]
    },
    {
      id: 'class', name: { zh: '教室', en: 'Classroom' }, outdoor: false, representative: true, w: 9, d: 7.5, height: 3.3, floor: 'wood', ceiling: 'tile', theme: 'lemon',
      doors: [{ id: 'door', wall: 'E', at: 2.2 }],
      items: [
        { k: 'desk', x: -2.6, z: -0.6, face: 'N', grid: [4, 3, 1.3, 1.4] },
        { k: 'teacher-desk', x: 0, z: -2.5, face: 'S' },
        { k: 'rug', x: 3.2, z: 2.4, w: 1.8, d: 1.6 },
        { k: 'cubbies', x: -3, z: 3.5, face: 'N' },
        { k: 'bookshelf', x: 3.9, z: -2.4, face: 'W' },
        { k: 'globe', x: 3.6, z: -0.8, react: { kind: 'spin', say: { zh: '地球仪转起来了', en: 'The globe spins' } } },
        { k: 'plant', x: -4.0, z: -3.2, react: 'wiggle' },
        { k: 'easel', x: 2.4, z: 2.6, face: 'N', text: { zh: '画', en: 'Art' } },
        { k: 'blackboard', wall: 'N', at: 0, w: 3.6, text: { zh: '你好', en: 'Hello' } },
        { k: 'alphabet', wall: 'N', at: 0, w: 6, y: 2.7 },
        { k: 'window', wall: 'W', at: -2.4, grid: [3, 1, 2.2, 0], w: 1.3, h: 1.6, style: 'sash' },
        { k: 'radiator', wall: 'W', at: -1.3 },
        { k: 'clock', wall: 'S', at: 0, y: 2.6, react: { kind: 'swing', r: 3 } },
        { k: 'flag', wall: 'N', at: 3.4, w: 1, h: .55, y: 2.4 },
        { k: 'map', wall: 'S', at: -2.4, w: 1.6, h: 1 },
        { k: 'coat-hooks', wall: 'S', at: 2, w: 2.2 },
        { k: 'pendant', x: -2, z: 0, grid: [2, 2, 4, 2.4], drop: .4 }
      ]
    },
    {
      id: 'aud', name: { zh: '礼堂', en: 'Auditorium' }, outdoor: false, representative: true, w: 18, d: 16, height: 7, floor: 'wood', ceiling: 'hammerbeam', theme: 'hall',
      doors: [{ id: 'door', wall: 'S', at: -5, w: 1.8, style: 'arch' }],
      items: [
        { k: 'stage', x: 0, z: -6.2, w: 10, d: 3.5 },
        { k: 'steps', x: 4, z: -3.85, w: 1.4, d: 1.2, h: .9 },
        { k: 'lectern', x: -1.5, z: -6, face: 'S' },
        { k: 'piano', x: 2.6, z: -6.6, face: 'S' },
        { k: 'tiers', x: 0, z: -4, r0: 5, r1: 8.5, a0: -55, a1: 55, rows: 5 },
        { k: 'seats', x: -2.2, z: -1.2, w: 3.3, face: 'N', grid: [2, 1, 4.4, 0] },
        { k: 'curtain', wall: 'N', at: 0, w: 9, h: 4.4, y: 3.1 },
        { k: 'window', wall: 'E', at: -2, style: 'lancet', w: 1, h: 3.2, y: 4, grid: [3, 1, 3.4, 0] },
        { k: 'window', wall: 'W', at: -2, style: 'lancet', w: 1, h: 3.2, y: 4, grid: [3, 1, 3.4, 0] },
        { k: 'banner', wall: 'S', at: 2.5, w: 1.4, h: 2, y: 3.4, text: { zh: '测试', en: 'Test' } },
        { k: 'tablet', wall: 'S', at: 6, w: .7, h: 1.1 },
        { k: 'chandelier', x: 0, z: 2, drop: 1.6, react: { kind: 'glow', r: 4 } }
      ]
    }
  ],
  /* react kind 'custom': moves o.pivot; returns true while it is still moving */
  reactors: { sway: function (o) { o.pivot.rotation.z = o.calm ? 0 : Math.sin(o.t * 2) * 0.06 * o.near; return o.near > 0; } },
  links: [['yard:in', 'hall:front'], ['hall:class', 'class:door'], ['hall:aud', 'aud:door']],
  pois: [
    { id: 'statue', space: 'yard', x: -6, z: 1.5, y: 2.2, stand: { x: -4.5, z: 3.4 }, title: { zh: '一座雕像', en: 'A statue' }, text: { zh: '这是引擎的测试场景：这座雕像只是用来试试看卡片。', en: 'This is the engine’s test scene: the statue is here to try the card.' }, src: ['G'], skills: ['demo-skill'] },
    { id: 'trophies', space: 'hall', x: -0.5, z: -2.2, y: 1.3, stand: { x: -0.5, z: -0.9 }, title: { zh: '冠军柜', en: 'The trophy case' }, text: { zh: '测试：走近亮点，按 E 或点它。', en: 'Test: walk near the spark and press E, or tap it.' }, src: ['G'], skills: [] },
    { id: 'board', space: 'class', x: 0, z: -3.6, y: 1.5, stand: { x: 0.9, z: -1.6 }, title: { zh: '黑板', en: 'The blackboard' }, text: { zh: '测试：镜头会慢慢靠近。', en: 'Test: the camera eases in.' }, src: ['G'], skills: [] },
    { id: 'stage', space: 'aud', x: 0, z: -6.5, y: 1.6, stand: { x: 0.3, z: -5.4 }, title: { zh: '舞台', en: 'The stage' }, text: { zh: '测试：走台阶上舞台。', en: 'Test: climb the steps to the stage.' }, src: ['G'], skills: ['demo-skill'] }
  ]
});
