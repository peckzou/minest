// The plan of the layout as data: lines, bridges, roads, places and trains. Add to these lists (or call
// SteamRailWorld.addModel / addLine in the page) to extend the railway; nothing else needs to change.
(function (root) {
  'use strict';
  const L = {
    size: { x: 143, z: 90 },               // half extents of the table
    // closed lines through [x, z] at one height, or [x, z, y]
    lines: [
      { id: 'main', name: '干线', y: 0.3, pts: [[-52, 24], [-30, 28], [-6, 28], [12, 27.5], [34, 28], [53, 21], [57, 0], [52, -20], [35, -31], [12, -31], [-8, -31], [-30, -29.5], [-49, -25], [-58, -8], [-58, 8]] },
      { id: 'hill', name: '山线', pts: [[-42, 11, 4.0], [-28, 2, 4.0], [-8, -2, 4.2], [14, -3, 4.6], [32, -6, 5.0], [43, -15, 5.4], [37, -25, 5.8], [22, -23, 6.0], [10, -21, 6.2], [-6, -19, 6.4], [-22, -17, 6.4], [-37, -13, 6.0], [-47, -4, 5.2], [-48, 5, 4.5]] },
      // the ring round the whole table; at the east end it loops and climbs over itself on the flyover at (100, 0)
      { id: 'loop', name: '环线', pts: [[-60, -80, 0.3], [0, -79, 0.3], [45, -80, 0.3], [70, -62, 0.3], [84, -30, 0.3], [100, 0, 0.3], [116, 26, 0.8], [131, 0, 2.4], [117, -25, 3.8], [100, 0, 4.3], [84, 28, 3.6], [72, 58, 1.6], [50, 79, 0.3], [0, 80, 0.3], [-60, 80, 0.3], [-110, 74, 0.3], [-132, 40, 0.3], [-134, 0, 0.3], [-130, -40, 0.3], [-108, -74, 0.3]] },
      // the exhibition lines: a country oval north and south of the valley, and a short show line in the east
      { id: 'north', name: '北原线', y: 0.3, pts: [[-100, -44], [-50, -44], [0, -45], [28, -44], [42, -48], [46, -56], [42, -64], [28, -68], [0, -68], [-50, -68], [-100, -68], [-112, -64], [-116, -56], [-112, -48]] },
      { id: 'south', name: '南原线', y: 0.3, pts: [[-50, 44], [0, 44], [50, 44], [62, 48], [66, 57], [62, 65], [50, 69], [0, 69], [-50, 69], [-62, 65], [-66, 57], [-62, 48]] },
      { id: 'show', name: '博览线', y: 0.3, pts: [[64, -18], [72, -22], [78, -14], [80, 0], [78, 14], [72, 22], [64, 18], [62, 0]] }
    ],
    river: [[4, -92], [6, -70], [7, -44], [12, -31], [11, -21], [14, -9], [13, 2], [10, 14], [13, 27.5], [17, 44], [19, 66], [16, 92]],
    // a bridge is found by the line and a point on it; y picks the upper track where a line crosses itself
    bridges: [
      { line: 'main', x: 13, z: 27.5, half: 6.5, kind: 'truss' }, { line: 'main', x: 12, z: -31, half: 5, kind: 'girder' },
      { line: 'hill', x: 14, z: -3, half: 10.5, kind: 'trestle' }, { line: 'hill', x: 10.4, z: -21, half: 10, kind: 'viaduct' },
      { line: 'loop', x: 100, z: 0, y: 4.3, half: 9, kind: 'flyover' },
      { line: 'loop', z: -79.5, half: 6, kind: 'girder', river: true }, { line: 'loop', z: 79.8, half: 7, kind: 'truss', river: true },
      { line: 'north', z: -44.6, half: 6, kind: 'truss', river: true }, { line: 'north', z: -68, half: 6, kind: 'girder', river: true },
      { line: 'south', z: 44, half: 6, kind: 'girder', river: true }, { line: 'south', z: 69, half: 7, kind: 'viaduct', river: true }
    ],
    flyover: { x: 100, z: 0 },
    roads: [
      { id: 'valley', pts: [[-36, 15], [-18, 15], [-4, 14], [3.5, 14], [17.5, 14], [24, 14.6], [34, 15.5], [45, 18]] },
      { id: 'station', pts: [[-18, 23], [-18, 8.5]] }, { id: 'back', pts: [[-28, 20.5], [-28, 9.5]] }, { id: 'chapel', pts: [[-9, 20.5], [-9, 9]] },
      { id: 'east', pts: [[34, 22.5], [34, 7.5]] }, { id: 'east2', pts: [[27, 21], [27, 10]] }, { id: 'high', pts: [[-7, -11.5], [9, -11]] },
      { id: 'northrow', pts: [[-66, -60], [-40, -62], [-16, -60]] }, { id: 'northeast', pts: [[16, -56], [36, -56]] },
      { id: 'southrow', pts: [[-52, 60], [-22, 62], [2, 60]] }, { id: 'eastrow', pts: [[32, 56], [54, 58]] },
      { id: 'westway', pts: [[-114, 42], [-92, 46], [-74, 52]] }, { id: 'lakeside', pts: [[-116, 24], [-116, -6]] }
    ],
    villages: [
      { name: 'Village-Northrow', roads: ['northrow'], seed: 51 }, { name: 'Village-Hazel', roads: ['northeast'], seed: 52 },
      { name: 'Village-Southrow', roads: ['southrow'], seed: 53 }, { name: 'Village-Ferry', roads: ['eastrow'], seed: 54 },
      { name: 'Village-Westmere', roads: ['westway'], seed: 55 }, { name: 'Village-Lakeside', roads: ['lakeside'], seed: 56 }
    ],
    // models standing on the land: type is a name in the model registry (SteamRail.models)
    places: [
      { type: 'fair', x: -1.5, z: 19.5, r: 5.2 }, { type: 'shed', x: 47.5, z: 12.5, r: 7.5 }, { type: 'mine', x: -30, z: -8, r: 4.5 },
      { type: 'sawmill', x: 24.5, z: -12.5, r: 5 }, { type: 'farm', x: -43, z: 17, r: 5.5 },
      { type: 'farm', x: -84, z: 66, r: 5.5 }, { type: 'farm', x: -96, z: -56, r: 5.5 }, { type: 'farm', x: 96, z: -50, r: 5.5 },
      { type: 'sawmill', x: -78, z: -30, r: 5 }, { type: 'mine', x: 92, z: 52, r: 4.5 }, { type: 'fair', x: -74, z: 34, r: 5.2 },
      { type: 'castle', x: 116, z: 0, r: 6 }, { type: 'lighthouse', x: -84, z: 12, r: 2.5 }, { type: 'yard', line: 'loop', x: -134, z: 20, r: 11, name: 'WESTMERE GOODS' },
      { type: 'halt', line: 'loop', x: -20, z: -79, r: 9, name: 'NORTHROW' }, { type: 'halt', line: 'loop', x: -30, z: 80, r: 9, name: 'SOUTHROW' }
    ],
    trains: [
      { name: '客运快车', kind: 'passenger', line: 'main', seed: 1, body: 0x1f4a36, wheel: 0x8a1f1a, coach: 0x7a1f22, cars: ['coach', 'coach', 'coach', 'coach', 'coach'], cruise: 7.5, stops: [{ x: -17, z: 28, ahead: 11, wait: 9, name: '明谷站' }], startBefore: 80 },
      { name: '山线货运', kind: 'freight', line: 'hill', seed: 2, body: 0x1c1d20, wheel: 0x2a2c2e, cars: ['box', 'log', 'tank', 'coal', 'box', 'log', 'caboose'], cruise: 5, stops: [{ x: -26.5, z: 1.6, ahead: 9, wait: 7, name: '高坡小站' }], startBefore: -60 },
      { name: '环线特快', kind: 'mixed', line: 'loop', seed: 3, body: 0x1f3a5a, wheel: 0xb8923f, coach: 0x23405e, cars: ['coach', 'coach', 'coach', 'coach', 'box', 'coal', 'log', 'box', 'caboose'], cruise: 9, stops: [{ x: -8, z: -79, wait: 8, name: '北排站' }, { x: -42, z: 80, wait: 8, name: '南排站' }, { x: -134, z: -6, wait: 12, name: '西湖货场', cargo: true }], startBefore: 70 }
    ]
  };
  // what the visitor has added in the page, kept in this browser
  L.KEY = 'minest.rail.additions.v1';
  L.additions = { places: [], lines: [], order: [] };
  // a loop that can be built: at least four points, none on top of its neighbour, and room for the curves
  L.validLine = pts => Array.isArray(pts) && pts.length >= 4 && pts.length <= 60 && pts.every(p => Array.isArray(p) && isFinite(p[0]) && isFinite(p[1])) &&
    pts.every((p, i) => Math.hypot(p[0] - pts[(i + 1) % pts.length][0], p[1] - pts[(i + 1) % pts.length][1]) >= 3) &&
    Math.max(...pts.map(p => p[0])) - Math.min(...pts.map(p => p[0])) >= 8 && Math.max(...pts.map(p => p[1])) - Math.min(...pts.map(p => p[1])) >= 8;
  try { const s = root.localStorage && root.localStorage.getItem(L.KEY); if (s) { const a = JSON.parse(s); if (Array.isArray(a.places)) L.additions.places = a.places.filter(p => p && typeof p.type === 'string' && isFinite(p.x) && isFinite(p.z)).slice(0, 200); if (Array.isArray(a.lines)) L.additions.lines = a.lines.filter(l => l && L.validLine(l.pts)).slice(0, 6); if (Array.isArray(a.order)) L.additions.order = a.order.filter(k => k === 'place' || k === 'line'); } } catch (e) { /* nothing saved, or storage is closed */ }
  L.additions.lines.forEach((l, i) => { L.lines.push({ id: 'user' + (i + 1), name: '自建线 ' + (i + 1), pts: l.pts, user: true }); L.trains.push({ name: '自建线列车 ' + (i + 1), kind: 'mixed', line: 'user' + (i + 1), seed: 20 + i, body: 0x6a1f1c, wheel: 0x2a2c2e, coach: 0x3d5a3a, cars: ['coach', 'box', 'caboose'], cruise: 5, stops: [], startBefore: 0 }); });
  L.save = () => { try { root.localStorage.setItem(L.KEY, JSON.stringify(L.additions)); return true; } catch (e) { return false; } };
  root.SteamRailLayout = L;
  if (typeof module !== 'undefined') module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
