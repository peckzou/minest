/* 71 · building standard: the registered buildings of an engine world (as Santorini's world.buildings).
   Source: tools/myworld/voxel-shell/registry.js; build_world_shells.py inserts it into each engine's world.js (between the
   markers) and wraps create(), so world.buildings = [{ id: 'b1', key, kind, name, x0, z0, x1, z1, y, floors, door: [x, y, z],
   enter, rooms, movable }] with stable ids (the order the world is generated in; the generator is seeded). */
/* 71 buildings begin */
function registerBuildings71(world, cfg) {
  var B = world.B || {}, W = world.W, D = world.D, H = world.H, cells = world.blocks;
  var raw = [], lms = world.landmarks || [], doors = world.doors || [];
  (world.buildings || []).forEach(function (b) { raw.push(b); });
  if (cfg.houses && world.houses) {
    world.houses.forEach(function (h) { raw.push({ key: 'house', kind: h[4] > 2 ? 'palazzo' : 'house', x0: h[0], z0: h[1], x1: h[0] + h[2] - 1, z1: h[1] + h[3] - 1, y: world.BASE, floors: h[4] }); });
  }
  if (cfg.landmarkBoxes) {
    lms.forEach(function (l) {
      if (!l || l.hide || !l.name) return;
      var r = Math.max(2, Math.round((l.r || 8) * 0.5)), cx = Math.floor(l.x), cz = Math.floor(l.z);
      raw.push({ key: l.id, kind: 'landmark', name: l.name + (l.en ? ' ' + l.en : ''), x0: cx - r, z0: cz - r, x1: cx + r, z1: cz + r, y: world.BASE, floors: 1, fixed: true });
    });
  }
  var kindName = cfg.kindName || {};
  function isDoorCell(x, y, z) { return x >= 0 && x < W && z >= 0 && z < D && y >= 0 && y < H && cells[x + W * (z + D * y)] === B.DOOR; }
  function high(b) {   // how many blocks the building stands above its floor
    var top = 0;
    for (var z = b.z0; z <= b.z1; z += 1) for (var x = b.x0; x <= b.x1; x += 1) {
      for (var y = Math.min(H - 1, b.y + 40); y > b.y + top; y--) { if (cells[x + W * (z + D * y)] !== 0) { top = y - b.y; break; } }
    }
    return top + 1;
  }
  var walk = !!cfg.doorBlocks;   // the world's door blocks are doorways (Venice: walked through), so a door block makes the building enterable
  function doorOf(b) {   // a registered door at the walls first, else a door block in the walls
    var best = null;
    doors.forEach(function (d) {
      var x = Math.floor(d.x), z = Math.floor(d.z), y = Math.floor(d.y);
      if (x < b.x0 - 1 || x > b.x1 + 1 || z < b.z0 - 1 || z > b.z1 + 1 || y < b.y - 1 || y > b.y + 3) return;
      if (!best || y < best[1]) best = [x, y, z];
    });
    if (best) return { door: best, real: true };
    for (var y = b.y; y <= b.y + 2; y++) {
      for (var x = b.x0; x <= b.x1; x++) { if (isDoorCell(x, y, b.z0)) return { door: [x, y, b.z0], real: walk }; if (isDoorCell(x, y, b.z1)) return { door: [x, y, b.z1], real: walk }; }
      for (var z = b.z0; z <= b.z1; z++) { if (isDoorCell(b.x0, y, z)) return { door: [b.x0, y, z], real: walk }; if (isDoorCell(b.x1, y, z)) return { door: [b.x1, y, z], real: walk }; }
    }
    return { door: null, real: false };
  }
  world.buildings = [];   // the record: { id: 'b1', kind, name, x0, z0, x1, z1, y, floors, door: [x, y, z] (or null), enter, rooms, movable }
  raw.forEach(function (b, n) {
    var x0 = Math.min(b.x0, b.x1), x1 = Math.max(b.x0, b.x1), z0 = Math.min(b.z0, b.z1), z1 = Math.max(b.z0, b.z1);
    var e = { x0: x0, z0: z0, x1: x1, z1: z1, y: b.y == null ? world.BASE : b.y };
    var fl = b.floors || Math.max(1, Math.min(6, Math.round(high(e) / (cfg.floorH || 5))));
    var lm = null; lms.forEach(function (l) { if (l && l.id === (b.key || b.id)) lm = l; });
    var dd = b.fixed && b.kind === 'landmark' ? { door: null, real: false } : doorOf(e), key = b.key || b.id || 'b';
    var rooms = 0; if (dd.real) { rooms = 0; lms.forEach(function (l) { if (l && l.x >= x0 && l.x <= x1 + 1 && l.z >= z0 && l.z <= z1 + 1) rooms++; }); rooms = Math.max(rooms, fl); }
    var kd = b.kind || key, mv = !b.fixed && ((cfg.movable || []).indexOf(key) >= 0 || (cfg.movableKinds || []).indexOf(kd) >= 0);
    world.buildings.push({ id: 'b' + (n + 1), key: key, kind: kd, name: b.name || (lm && lm.name) || (cfg.names && cfg.names[key]) || kindName[kd] || '建筑 ' + (n + 1),
      x0: x0, z0: z0, x1: x1, z1: z1, y: e.y, floors: fl, door: dd.door, enter: dd.real, rooms: rooms, movable: mv });
    if (cfg.padZ) { world.buildings[world.buildings.length - 1].z0 -= cfg.padZ; world.buildings[world.buildings.length - 1].z1 += cfg.padZ; }   // a gable roof reaches past the walls
  });
  return world;
}
/* 71 buildings end */
