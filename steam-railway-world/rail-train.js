// Steam locomotives and their trains.
(function () {
  'use strict';
  const T = window.THREE, R = window.SteamRail, K = window.SteamRailKit;
  const { mat, add, box, cyl, cone, sph, bake } = K;
  const STUD = new T.OctahedronGeometry(1, 0);
  const WHEEL_Y = 0;                        // rail top in a car's own frame
  function wheel(parent, r, x, z, m, spokes) {
    const w = new T.Group(); w.position.set(x, r, z); w.userData.live = true; parent.add(w);
    const tyre = cyl(w, r, 0.07, m, 0, 0, 0); tyre.rotation.z = Math.PI / 2;
    const fl = cyl(w, r + 0.04, 0.02, m, x > 0 ? -0.03 : 0.03, 0, 0); fl.rotation.z = Math.PI / 2;
    if (spokes) for (let k = 0; k < 4; k++) { const s = box(w, 0.075, r * 1.8, 0.04, spokes, 0, 0, 0); s.rotation.x = k * Math.PI / 4; }
    return w;
  }
  function locomotive(style) {
    const g = new T.Group(); g.name = 'Locomotive';
    const body = mat(style.body, 0.35, 0.6), black = mat(0x18191b, 0.45, 0.6), brass = mat(0xd0a04a, 0.25, 0.95), red = mat(0x9a1f1a, 0.5, 0.3), steel = mat(0xc6c8cc, 0.25, 0.95);
    const wheels = [];
    box(g, 0.56, 0.12, 3.5, black, 0, 0.5, -0.1);
    const boiler = cyl(g, 0.36, 2.2, body, 0, 0.98, 0.45); boiler.rotation.x = Math.PI / 2;
    for (const z of [-0.3, 0.3, 0.9, 1.45]) { const b = cyl(g, 0.372, 0.04, brass, 0, 0.98, z); b.rotation.x = Math.PI / 2; }
    // the smokebox and chimney are burnt matt black; rivet rings, handrails and pipework break up the boiler barrel
    const soot = mat(0x121212, 0.92, 0.15), rivet = mat(0x2a2b2d, 0.5, 0.7), stud = (r, m, x, y, z) => add(g, STUD, m, x, y, z).scale.setScalar(r);
    const smoke = cyl(g, 0.38, 0.5, soot, 0, 0.98, 1.75); smoke.rotation.x = Math.PI / 2;
    for (const z of [1.54, 1.96]) for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; stud(0.017, rivet, Math.cos(a) * 0.382, 0.98 + Math.sin(a) * 0.382, z); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; stud(0.014, rivet, Math.cos(a) * 0.26, 0.98 + Math.sin(a) * 0.26, 2.01); }
    for (const sd of [-1, 1]) { const hr = cyl(g, 0.012, 2.3, steel, sd * 0.4, 1.1, 0.55); hr.rotation.x = Math.PI / 2; for (const z of [-0.4, 0.3, 1.0, 1.6]) stud(0.022, brass, sd * 0.4, 1.1, z); const pipe = cyl(g, 0.022, 1.5, mat(0x8a5a36, 0.45, 0.8), sd * 0.3, 0.72, 0.6); pipe.rotation.x = Math.PI / 2;
      for (const y of [0.7, 0.95, 1.2, 1.45]) for (const z of [-1.44, -0.66]) stud(0.014, rivet, sd * 0.475, y, z); }
    box(g, 0.2, 0.012, 0.32, soot, 0, 1.345, 1.72);
    const door = sph(g, 0.3, black, 0, 0.98, 1.98); door.scale.z = 0.12;
    cyl(g, 0.11, 0.42, soot, 0, 1.5, 1.72, 0.15); cyl(g, 0.16, 0.06, brass, 0, 1.72, 1.72);
    sph(g, 0.2, brass, 0, 1.36, 0.9); cyl(g, 0.17, 0.2, brass, 0, 1.3, 0.9); sph(g, 0.15, body, 0, 1.36, 0.25); cyl(g, 0.03, 0.2, brass, 0.1, 1.45, -0.25);
    const hl = cyl(g, 0.11, 0.16, black, 0, 1.46, 2.0); hl.rotation.x = Math.PI / 2;
    const lens = add(g, K.unit.sph, new T.MeshStandardMaterial({ color: 0xfff4d0, emissive: 0xffe2a0, emissiveIntensity: 2.5 }), 0, 1.46, 2.09); lens.scale.set(0.09, 0.09, 0.02); lens.userData.live = true;
    // cab
    box(g, 0.94, 0.95, 0.85, body, 0, 1.08, -1.05); box(g, 1.06, 0.06, 1.1, black, 0, 1.6, -1.1);
    for (const s of [-1, 1]) box(g, 0.02, 0.3, 0.42, mat(0x1c2a30, 0.1, 0.2, { emissive: 0xff9a3a, emissiveIntensity: 0.5 }), s * 0.48, 1.25, -1.05);
    box(g, 0.8, 0.5, 0.75, black, 0, 0.72, -0.62);
    // running boards, cylinders, pilot
    for (const s of [-1, 1]) { box(g, 0.14, 0.04, 2.7, black, s * 0.44, 0.6, 0.55); const c = cyl(g, 0.15, 0.5, body, s * 0.46, 0.3, 1.55); c.rotation.x = Math.PI / 2; const cc = cyl(g, 0.155, 0.04, brass, s * 0.46, 0.3, 1.8); cc.rotation.x = Math.PI / 2; }
    box(g, 0.95, 0.14, 0.1, red, 0, 0.36, 2.2);
    for (let k = -3; k <= 3; k++) { const b = K.beam(g, [k * 0.13, 0.32, 2.24], [k * 0.07, 0.06, 2.55], 0.035, black); }
    // wheels: leading truck, three coupled pairs, trailing pair
    const rims = mat(0x1b1b1d, 0.4, 0.7), spoke = mat(style.wheel, 0.45, 0.5);
    for (const s of [-1, 1]) {
      for (const z of [1.95, 1.55]) wheels.push({ w: wheel(g, 0.16, s * 0.3, z, rims, spoke), r: 0.16 });
      for (const z of [0.95, 0.25, -0.45]) wheels.push({ w: wheel(g, 0.32, s * 0.3, z, rims, spoke), r: 0.32 });
      wheels.push({ w: wheel(g, 0.19, s * 0.3, -1.15, rims, spoke), r: 0.19 });
    }
    // side rods that ride the crank pins
    const rods = [];
    for (const s of [-1, 1]) {
      const side = new T.Group(); side.userData.live = true; side.position.set(s * 0.4, 0.32, 0); g.add(side);
      const rod = box(side, 0.03, 0.055, 1.5, steel, 0, 0, 0.25); const main = new T.Group(); side.add(main); const mr = box(main, 0.025, 0.05, 1.3, steel, 0, 0, 0.65);
      const cross = box(g, 0.03, 0.05, 0.2, steel, s * 0.43, 0.3, 1.2); cross.userData.live = true;
      rods.push({ side, main, cross, phase: s > 0 ? 0 : Math.PI / 2 });
    }
    bake(g);
    g.userData = { wheels, rods, stack: new T.Vector3(0, 1.8, 1.72), whistle: new T.Vector3(0.1, 1.6, -0.25), cyls: [new T.Vector3(0.5, 0.25, 1.9), new T.Vector3(-0.5, 0.25, 1.9)], lens, len: 4.4 };
    return g;
  }
  function trucks(g, len, wheels) { const m = mat(0x1b1b1d, 0.4, 0.7); for (const end of [-1, 1]) { box(g, 0.5, 0.1, 0.8, m, 0, 0.26, end * (len / 2 - 0.65)); for (const s of [-1, 1]) for (const dz of [-0.26, 0.26]) wheels.push({ w: wheel(g, 0.15, s * 0.3, end * (len / 2 - 0.65) + dz, m), r: 0.15 }); } box(g, 0.1, 0.08, len + 0.3, m, 0, 0.36, 0); }
  function tender(style) {
    const g = new T.Group(), wheels = [];
    box(g, 0.9, 0.78, 2.1, mat(style.body, 0.35, 0.6), 0, 0.86, 0); box(g, 0.94, 0.05, 2.14, mat(0xd0a04a, 0.25, 0.95), 0, 1.26, 0);
    const coal = sph(g, 0.4, mat(0x121214, 1, 0, { flatShading: true }), 0, 1.24, 0.25); coal.scale.set(1, 0.35, 2);
    trucks(g, 2.3, wheels); bake(g); g.userData = { wheels, len: 2.5 }; return g;
  }
  function coach(color, last) {
    const g = new T.Group(), wheels = [], c = mat(color, 0.4, 0.3), win = mat(0x2a2620, 0.3, 0, { emissive: 0xffc878, emissiveIntensity: 0.9 });
    box(g, 0.92, 0.95, 3.5, c, 0, 0.92, 0); box(g, 0.94, 0.06, 3.52, mat(0xd8b24a, 0.3, 0.9), 0, 0.72, 0);
    const roof = cyl(g, 0.5, 3.6, mat(0x2a2c2e, 0.7), 0, 1.36, 0); roof.rotation.x = Math.PI / 2; roof.scale.set(0.5, 3.6, 0.16);
    box(g, 0.4, 0.1, 3.0, mat(0x2a2c2e, 0.7), 0, 1.5, 0);
    for (let k = 0; k < 8; k++) for (const s of [-1, 1]) box(g, 0.02, 0.3, 0.28, win, s * 0.465, 1.08, -1.3 + k * 0.37);
    // a sliding door at each corner, with the lit vestibule behind it
    const doors = [], inside = mat(0x1a1410, 0.5, 0, { emissive: 0xffc878, emissiveIntensity: 0.7 }), leaf = mat(0xd8b24a, 0.35, 0.8);
    for (const s of [-1, 1]) for (const e of [-1, 1]) { box(g, 0.02, 0.68, 0.28, inside, s * 0.464, 0.98, e * 1.58); const d = box(g, 0.03, 0.7, 0.3, leaf, s * 0.478, 0.98, e * 1.58); d.userData.live = true; doors.push({ d, z: e * 1.58, dir: -e }); }
    if (last) { for (const s of [-1, 1]) { const l = add(g, K.unit.sph, new T.MeshStandardMaterial({ color: 0x400, emissive: 0xff2010, emissiveIntensity: 2 }), s * 0.3, 0.8, -1.78); l.scale.setScalar(0.05); } box(g, 0.9, 0.04, 0.4, mat(0x2a2c2e), 0, 0.46, -1.9); }
    trucks(g, 3.5, wheels); bake(g); g.userData = { wheels, len: 3.75, doors }; return g;
  }
  function wagon(kind, r) {
    const g = new T.Group(), wheels = [], len = 2.6; let setLoad = null;
    const keep = o => { o.userData.live = true; return o; };
    if (kind === 'box') { box(g, 0.92, 1.0, len, mat([0x7a2f22, 0x5a4a2c, 0x34503c][(r() * 3) | 0], 0.8), 0, 0.94, 0); box(g, 0.98, 0.05, len + 0.06, mat(0x2a2c2e, 0.7), 0, 1.46, 0); const dm = mat(0x4a2a1c, 0.8), ds = [], crates = keep(new T.Group()); g.add(crates); for (const s of [-1, 1]) { box(g, 0.02, 0.8, 0.7, mat(0x0e0b08, 1), s * 0.465, 0.9, 0); ds.push(keep(box(g, 0.03, 0.82, 0.72, dm, s * 0.478, 0.9, 0))); for (let k = 0; k < 2; k++) keep(box(crates, 0.04, 0.3, 0.3, mat(0x9a7a4a, 0.9), s * 0.47, 0.67 + k * 0.32, -0.15 + k * 0.2)); } setLoad = (f, busy, open) => { ds.forEach(d => { d.position.z = open * 0.72; }); crates.visible = open > 0.05 && f > 0.05; crates.children.forEach((c, i) => { c.visible = f > (i % 2 ? 0.6 : 0.15); }); }; }
    else if (kind === 'tank') { const t = cyl(g, 0.42, len - 0.3, mat(0x1c1d20, 0.35, 0.7), 0, 0.92, 0); t.rotation.x = Math.PI / 2; cyl(g, 0.16, 0.2, mat(0x1c1d20, 0.35, 0.7), 0, 1.4, 0); box(g, 0.8, 0.06, len, mat(0x2a2c2e), 0, 0.46, 0); }
    else if (kind === 'coal') { box(g, 0.92, 0.6, len, mat(0x3a3c40, 0.7, 0.3), 0, 0.74, 0); box(g, 0.8, 0.02, len - 0.12, mat(0x0c0c0d, 1), 0, 1.0, 0); const c = keep(sph(g, 0.42, mat(0x121214, 1, 0, { flatShading: true }), 0, 1.02, 0)); c.scale.set(1, 0.4, 2.8); setLoad = f => { c.visible = f > 0.03; c.scale.y = 0.05 + 0.35 * f; }; }
    else if (kind === 'log') { const logs = []; box(g, 0.9, 0.08, len, mat(0x4a3526, 0.9), 0, 0.48, 0); for (const [x, y] of [[-0.24, 0.66], [0.24, 0.66], [0, 0.66], [-0.12, 0.88], [0.12, 0.88]]) { const l = keep(cyl(g, 0.115, len - 0.2, mat(0x8a6238, 0.9), x, y, 0)); l.rotation.x = Math.PI / 2; logs.push(l); } setLoad = f => logs.forEach((l, i) => { l.visible = f > (i + 0.5) / 5; }); for (const s of [-1, 1]) for (const z of [-0.9, 0.9]) box(g, 0.04, 0.6, 0.04, mat(0x2a2c2e), s * 0.42, 0.78, z); }
    else { box(g, 0.9, 0.8, len - 0.4, mat(0x9a1f1a, 0.6), 0, 0.86, 0); box(g, 0.6, 0.35, 0.8, mat(0x9a1f1a, 0.6), 0, 1.42, 0); box(g, 0.66, 0.04, 0.9, mat(0x2a2c2e), 0, 1.61, 0); box(g, 0.98, 0.05, len, mat(0x2a2c2e), 0, 1.28, 0); for (const s of [-1, 1]) box(g, 0.62, 0.2, 0.02, mat(0x2a2620, 0.3, 0, { emissive: 0xffc878, emissiveIntensity: 1 }), 0, 1.44, s * 0.41); }
    trucks(g, len, wheels); bake(g); g.userData = { wheels, len: len + 0.25, setLoad, freight: kind !== 'caboose' }; return g;
  }

  function makeTrain(scene, line, spec) {
    const r = R.rng(spec.seed), cars = [locomotive(spec), tender(spec)];
    spec.cars.forEach((c, i) => cars.push(c === 'coach' ? coach(spec.coach, i === spec.cars.length - 1) : wagon(c, r)));
    let off = 0; cars.forEach(c => { c.userData.offset = off + c.userData.len / 2; off += c.userData.len; scene.add(c); });
    const loco = cars[0], lamp = new T.SpotLight(0xffe2a0, 0, 26, 0.32, 0.6, 1.2); lamp.position.set(0, 1.46, 2.1); lamp.target.position.set(0, 0.3, 14); loco.add(lamp, lamp.target);
    const fire = new T.PointLight(0xff7a2a, 0, 5, 2); fire.position.set(0, 1.0, -1.3); loco.add(fire);
    const hasCoach = spec.cars.includes('coach'), hasFreight = spec.cars.some(c => c !== 'coach' && c !== 'caboose');
    return { kind: spec.kind || (hasCoach ? 'passenger' : 'freight'), hasCoach, hasFreight, throttle: 1, brake: false, blower: false, doors: 0, doorsWant: false, cargo: spec.cargo === undefined ? 1 : spec.cargo, cargoWant: spec.cargo === undefined ? 1 : spec.cargo, hatch: 0, loading: false, line, cars, loco, lamp, fire, s: spec.start, v: 0, cruise: spec.cruise, dir: spec.dir, length: off, name: spec.name, puff: 0, wait: 0, stops: spec.stops || [], state: 'run', spin: 0, hidden: 0 };
  }
  const A = {}, B = {};
  function place(train) {
    const { line, dir } = train;
    for (const car of train.cars) {
      const u = car.userData, half = Math.min(1.3, u.len / 2 - 0.3), sc = train.s - dir * u.offset;
      line.at(sc + dir * half, A); line.at(sc - dir * half, B);
      car.position.set((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
      car.rotation.set(0, 0, 0); car.rotation.order = 'YXZ';
      car.rotation.y = Math.atan2(A.x - B.x, A.z - B.z); car.rotation.x = -Math.atan2(A.y - B.y, Math.hypot(A.x - B.x, A.z - B.z));
      for (const w of u.wheels) w.w.rotation.x = train.spin / w.r;
      if (u.doors) for (const d of u.doors) d.d.position.z = d.z + d.dir * 0.3 * train.doors;
      if (u.setLoad) u.setLoad(train.cargo, train.loading, train.hatch);
      if (u.rods) { const a = train.spin / 0.32; for (const rod of u.rods) { const cy = Math.cos(a + rod.phase) * 0.14, cz = Math.sin(a + rod.phase) * 0.14; rod.side.position.y = 0.32 - cy; rod.side.position.z = cz; rod.main.position.set(0, 0, 0.25); rod.main.rotation.x = Math.atan2(-cy, 1.3) * -1; rod.cross.position.z = 1.2 + cz; } }
    }
    const q = line.samples[line.at(train.s, A).i]; train.inTunnel = q.kind === 'tunnel' || !!(q.shared && q.shared.kind === 'tunnel');
  }
  // signals drop to clear as a train comes up to them
  function nearStop(train) { for (const st of train.stops) { let d = (st.s - train.s) * train.dir; const L = train.line.length; d = ((d % L) + L) % L; if (d < 20 + train.v * train.v / 1.2) return { d, st }; } return null; }
  // Switches. A joined line and the line it left share rails from where it comes back round to where it leaves again;
  // a train wholly on that stretch is moved onto the joined line when its switch is thrown, and back when it is not.
  const mod = (v, L) => ((v % L) + L) % L;
  // Where the two are one, a train runs on the line the branch left; it is put on the branch only as it comes up
  // to a switch that is thrown, so one branch never carries it past the switch of another.
  function route(train) {
    if (train.state === 'wait') return false;
    const line = train.line, tail = train.s - train.dir * train.length, near = train.length + 12;
    const due = (j, f, span) => j.thrown && (train.dir > 0 ? f > span - near : f < near);
    if (line.joined) {
      const base = line.from, span = mod(line.fromS - line.backS, base.length), k = span / (line.length - line.joinS);
      const f = s => (mod(s, line.length) - line.joinS) * k, ok = s => f(s) > 1 && f(s) < span - 1;
      // the whole train is off the branch's own track, however short that is
      const off = train.dir > 0 ? mod(train.s, line.length) - line.joinS : line.length - mod(train.s, line.length);
      if (!ok(train.s) || !ok(tail) || off <= train.length || due(line, f(train.s), span)) return false;
      return move(train, base, mod(line.backS + f(train.s), base.length));
    }
    for (const j of R.lines) {
      if (!j.joined || j.from !== line) continue;
      const span = mod(j.fromS - j.backS, line.length), f = s => mod(s - j.backS, line.length), ok = s => f(s) > 1 && f(s) < span - 1;
      if (ok(train.s) && ok(tail) && due(j, f(train.s), span)) return move(train, j, j.joinS + f(train.s) * (j.length - j.joinS) / span);
    }
    return false;
  }
  // its stops go with it where the two lines are one
  function move(train, line, s) {
    if (!train.home) { train.home = train.line; train.homeStops = train.stops; }
    train.line = line; train.s = s; if (train.state === 'leave') train.state = 'run';
    if (line === train.home) train.stops = train.homeStops;
    else if (line.joined && line.from === train.home) { const H = train.home.length, span = mod(line.fromS - line.backS, H); train.stops = train.homeStops.filter(st => { const f = mod(st.s - line.backS, H); return f > 0 && f < span; }).map(st => Object.assign({}, st, { s: line.joinS + mod(st.s - line.backS, H) * (line.length - line.joinS) / span })); }
    else train.stops = [];
    return true;
  }
  function step(train, dt, running) {
    route(train);
    let target = running && !train.brake ? train.cruise * train.throttle : 0;
    const ns = nearStop(train);
    if (train.state === 'run' && ns && running) { const brake = Math.sqrt(2 * 0.9 * Math.max(0, ns.d - 0.05)); target = Math.min(target, Math.max(brake, 0.25)); if (ns.d < 0.12) { train.state = 'wait'; train.wait = ns.st.wait; train.v = 0; train.atStop = ns.st; if (ns.st.cargo && train.hasFreight) train.cargoWant = train.cargo > 0.5 ? 0 : 1; } }
    // doors and loading only work at a stand, and the train will not move until both are done
    const still = train.v < 0.05, autoDoor = train.state === 'wait' && train.wait > 1.6 && train.hasCoach;
    const open = still && (train.doorsWant || autoDoor) ? 1 : 0; train.doors += R.clamp(open - train.doors, -dt * 1.3, dt * 1.3);
    train.loading = still && Math.abs(train.cargoWant - train.cargo) > 0.001;
    if (train.loading) train.cargo += R.clamp(train.cargoWant - train.cargo, -dt * 0.2, dt * 0.2);
    train.hatch += R.clamp((train.loading ? 1 : 0) - train.hatch, -dt * 1.5, dt * 1.5);
    const held = train.doors > 0.01 || train.loading || train.hatch > 0.01; if (held) target = 0;
    if (train.state === 'wait') { target = 0; if (running && !(train.doorsWant || train.loading)) train.wait -= dt; if (train.wait <= 0 && !held) { train.state = 'leave'; train.leaveS = train.s; train.whistle = true; } }
    if (train.state === 'leave' && Math.abs(train.s - train.leaveS) > 62) train.state = 'run';
    const grade = train.line.at(train.s, A).grade * train.dir; if (target > 0) target *= 1 - R.clamp(grade * 4, -0.25, 0.4);
    const acc = target > train.v ? 0.75 : 1.5; train.v += R.clamp(target - train.v, -acc * dt, acc * dt);
    const ds = train.v * dt; train.s += ds * train.dir; train.spin += ds; train.puff += ds;
    const L = train.line.length; train.s = ((train.s % L) + L) % L;
    place(train);
  }
  // the levers: each returns false with a reason when the train is not in a state to obey
  function control(train, what, on) {
    const moving = train.v >= 0.05;
    if (what === 'doors') { if (!train.hasCoach) return '这列车没有客车厢'; if (on && moving) return '列车停稳后才能开门'; train.doorsWant = !!on; return true; }
    if (what === 'cargo') { if (!train.hasFreight) return '这列车没有货车厢'; if (moving) return '列车停稳后才能装卸货'; train.cargoWant = on ? 1 : 0; return true; }
    if (what === 'throttle') { train.throttle = R.clamp(+on || 0, 0, 1.6); return true; }
    if (what === 'brake') { train.brake = !!on; return true; }
    if (what === 'blower') { train.blower = !!on; return true; }
    if (what === 'whistle') { train.whistle = true; return true; }
    return '没有这个操作';
  }
  window.SteamRailTrain = { control, locomotive, tender, coach, wagon, makeTrain, place, step, route, WHEEL_Y };
})();
