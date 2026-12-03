/* Type Workshop 2.0 (type3d/workshop-2.html and its -2 modules): the pure parts of the three workspaces —
   the tool cart's docking stages (toolkits-2.js), the material / typeface / colour setup every craft goes through
   (craft-setup-2.js), the holo console's ring of controls (holo-console-2.js) — and 1.0 (type3d/workshop.html) left
   exactly as it was. Run from the repo root. */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert/strict');
const root = path.join(__dirname, '..', '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const near = (a, b, m) => assert(Math.abs(a - b) < 1e-9, `${m}: ${a} vs ${b}`);

/* 1.0 as it was when 2.0 was branched from it: the git blob id of type3d/workshop.html (git hash-object).
   2.0 is a page of its own; if 1.0 is ever changed on purpose, put the new id here in that same change. */
const WORKSHOP_1_BLOB = 'ce3e777cbc17927b447fee72e9b149faa976fbb3';

(async () => {
  const T = await import('../../type3d/toolkits-2.js'), S = await import('../../type3d/craft-setup-2.js'), H = await import('../../type3d/holo-console-2.js');

  /* ---- dockStages: seat, four tools one by one, clamps, lock ---- */
  const D = T.DOCK, FULL = [['seat', undefined], ['tool', 0], ['tool', 1], ['tool', 2], ['tool', 3], ['clamp', undefined], ['lock', undefined]];
  assert.deepEqual(T.dockStages(0, 1), FULL, 'a whole docking passes every stage once, in order');
  assert.deepEqual(T.dockStages(0, 0), [], 'no movement, no stage');
  assert.deepEqual(T.dockStages(1, 1), [], 'already docked');
  assert.deepEqual(T.dockStages(0.5, 0.5), []);
  assert.deepEqual(T.dockStages(0, D.seat), [['seat', undefined]], 'a stage is passed when its mark is reached');
  assert.deepEqual(T.dockStages(D.seat, D.tool0 - 0.01), [], '…and not again on the frame after');
  assert.deepEqual(T.dockStages(D.seat, D.tool0), [['tool', 0]]);
  assert.deepEqual(T.dockStages(D.clamp, 1), [['lock', undefined]]);
  assert.deepEqual(T.dockStages(0.99, 1), [['lock', undefined]], 'the lock is the last thing to happen');
  const at = [D.seat, ...[0, 1, 2, 3].map(i => D.tool0 + i * D.toolGap), D.clamp, D.lock];
  for (let i = 1; i < at.length; i++) assert(at[i] > at[i - 1], 'the stages are in rising order');
  assert(at[0] > 0 && D.lock === 1 && D.secs > 0);
  /* however the time is cut into frames, each stage is said exactly once and in the same order */
  for (const steps of [1, 2, 3, 7, 10, 60, 144, 1000]) {
    const said = []; let a = 0;
    for (let k = 1; k <= steps; k++) { const b = k === steps ? 1 : k / steps; said.push(...T.dockStages(a, b)); a = b; }
    assert.deepEqual(said, FULL, steps + ' frames');
  }
  { let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let run = 0; run < 50; run++) { const said = []; let a = 0; while (a < 1) { const b = Math.min(1, a + rnd() * 0.3); said.push(...T.dockStages(a, b)); a = b; } assert.deepEqual(said, FULL, 'uneven frames'); } }

  /* ---- the kit in use: a tool is carried out, works, is carried back; one tool for each station control ---- */
  assert.deepEqual(T.TOOL_ROLES, ['lever', 'valve', 'sw', 'pack'], 'the four tools are the four station controls');
  for (const [id, kit] of Object.entries(T.KITS)) for (const name of kit) assert(T.TOOL_ZH[name], `${id}: ${name} has a name to show`);
  for (const name of T.TOOL_NAMES) assert(T.TOOL_ZH[name], name + ' has a name to show');
  { const U = T.USE; assert(0 < U.out && U.out < U.work && U.work < 1 && U.secs > 0 && U.strokes >= 1);
    near(T.usePose(0).travel, 0, 'starts in the tray'); near(T.usePose(1).travel, 0, 'ends in the tray');
    near(T.usePose((U.out + U.work) / 2).travel, 1, 'at the work');
    let prev = -1; for (let u = 0; u <= U.out; u += 0.01) { const t = T.usePose(u).travel; assert(t >= prev - 1e-12, 'the way out never goes back'); prev = t; }
    prev = 2; for (let u = U.work; u <= 1; u += 0.01) { const t = T.usePose(u).travel; assert(t <= prev + 1e-12, 'the way back never goes out again'); prev = t; }
    for (let u = 0; u <= 1; u += 0.005) { const P = T.usePose(u); assert(P.travel >= 0 && P.travel <= 1 && P.strike >= 0 && P.strike <= 1 && P.work >= 0 && P.work <= 1); if (u < U.out || u >= U.work) assert.equal(P.strike, 0, 'no stroke on the way'); }
    assert.equal(T.useStrokes(0, 1), U.strokes, 'a whole use lands every stroke'); assert.equal(T.useStrokes(0, U.out), 0); assert.equal(T.useStrokes(U.work, 1), 0); assert.equal(T.useStrokes(0.5, 0.5), 0);
    for (const steps of [1, 2, 3, 7, 60, 1000]) { let n = 0, a = 0; for (let k = 1; k <= steps; k++) { const b = k === steps ? 1 : k / steps; n += T.useStrokes(a, b); a = b; } assert.equal(n, U.strokes, steps + ' frames: each stroke once'); } }

  /* ---- the commit lever: dragged down through its gate ---- */
  assert.equal(S.leverPull(0), 0); assert.equal(S.leverPull(-50), 0, 'pushing it up does nothing'); assert.equal(S.leverPull(S.LEVER_DRAG_PX), 1); assert.equal(S.leverPull(9999), 1);
  near(S.leverPull(S.LEVER_DRAG_PX / 2), 0.5, 'half the drag, half the throw');
  assert(S.LEVER_COMMIT > 0.3 && S.LEVER_COMMIT < 1, 'a nudge does not commit'); assert(S.LEVER_THROW[1] - S.LEVER_THROW[0] >= 1.5, 'a long throw (it was 0.9 rad)'); assert(S.LEVER_DRAG_PX >= 88, 'a drag a thumb can make on purpose');


  const s0 = S.newSetup();
  assert.deepEqual(s0, { mode: 'neon', step: 0, material: S.materialsFor('neon')[0].id, font: S.FONT_FACES[0].id, color: null, ready: false });
  assert.notEqual(S.newSetup(), S.newSetup(), 'a new object every time');
  for (const mode of H.HOLO_CRAFTS) {
    const s = S.newSetup(mode), list = S.materialsFor(mode);
    assert.equal(s.mode, mode); assert.equal(s.step, 0); assert.equal(s.ready, false); assert.equal(s.color, null, mode + ': no colour until one is picked');
    assert(list.length >= 2, mode + ' has materials to choose from');
    assert.equal(new Set(list.map(m => m.id)).size, list.length, mode + ': no material twice');
    for (const m of list) assert(m.id && m.zh && Number.isInteger(m.color) && m.color >= 0 && m.color <= 0xffffff, mode + ' material ' + m.id);
    assert.equal(s.material, list[0].id); assert.deepEqual(S.getCraftMaterial(mode, s.material), list[0]); assert.deepEqual(S.getCraftMaterial(mode, list[list.length - 1].id), list[list.length - 1]);
    assert.equal(S.getCraftMaterial(mode, 'no-such-material').id, list[0].id, 'an unknown material falls back to the first');
  }
  assert.notDeepEqual(S.materialsFor('neon'), S.materialsFor('carve'), 'a craft with a library of its own gets it');
  assert.deepEqual(S.materialsFor('no-such-craft'), S.materialsFor('another-unknown'), 'any other craft gets the general library');
  S.materialsFor('neon')[0].id = 'changed'; assert.notEqual(S.materialsFor('neon')[0].id, 'changed', 'the library is not handed out to be edited');
  assert(S.FONT_FACES.length >= 2); assert.equal(new Set(S.FONT_FACES.map(f => f.id)).size, S.FONT_FACES.length);
  for (const f of S.FONT_FACES) { assert(f.id && f.zh && f.sx > 0 && Number.isFinite(f.slant)); assert.equal(S.getFontFace(f.id), f); }
  assert.equal(S.getFontFace('no-such-face'), S.FONT_FACES[0]);
  assert.deepEqual([-3, 0, 2, 4, 9].map(i => S.clampIndex(i, 5)), [0, 0, 2, 4, 4]);

  const s = S.newSetup('print'), seen = [];
  for (let i = 0; i < 3; i++) { assert.equal(s.ready, false, 'not ready before the third step is done'); assert.equal(S.advanceSetup(s), s, 'the same object comes back'); seen.push([s.step, s.ready]); }
  assert.deepEqual(seen, [[1, false], [2, false], [3, true]], 'three steps, ready only after the third');
  const done = JSON.stringify(s);
  for (let i = 0; i < 5; i++) S.advanceSetup(s);
  assert.equal(JSON.stringify(s), done, 'a finished setup stays as it is');
  assert.equal(s.mode, 'print'); assert.equal(s.material, S.materialsFor('print')[0].id, 'advancing changes the step, not what was chosen');
  { const a = S.newSetup('carve'), b = S.newSetup('carve'); S.advanceSetup(a); assert.equal(b.step, 0, 'two setups do not share a state'); }

  /* ---- HOLO_CONTROLS and radialPose: the holo console's ring ---- */
  assert.deepEqual(H.HOLO_CONTROLS, ['material', 'font', 'color', 'confirm', 'fabricate', 'explode']);
  assert.equal(new Set(H.HOLO_CONTROLS).size, H.HOLO_CONTROLS.length);
  for (const step of ['material', 'font', 'color']) assert(H.HOLO_CONTROLS.includes(step), 'the console has a control for ' + step);
  assert(H.HOLO_CONTROLS.indexOf('material') < H.HOLO_CONTROLS.indexOf('font') && H.HOLO_CONTROLS.indexOf('font') < H.HOLO_CONTROLS.indexOf('color') && H.HOLO_CONTROLS.indexOf('color') < H.HOLO_CONTROLS.indexOf('fabricate'), 'in the order the steps are done');
  assert.equal(H.HOLO_CRAFTS.length, 14); assert.equal(new Set(H.HOLO_CRAFTS).size, 14);
  assert.deepEqual(H.HOLO_CRAFTS.slice().sort(), Object.keys(T.KITS).sort(), 'the console offers the crafts the tool wall has trays for');
  for (const [id, kit] of Object.entries(T.KITS)) assert.equal(kit.length, FULL.filter(x => x[0] === 'tool').length, id + ': one docking stage for each tool on the tray');

  { const p = H.radialPose(0, 6); near(p.x, 0, 'first x'); near(p.z, -1, 'first z'); near(p.a, -Math.PI / 2, 'first angle'); }
  { const p = H.radialPose(1, 4); near(p.x, 1, 'quarter x'); near(p.z, 0, 'quarter z'); }
  { const p = H.radialPose(2, 4, 3); near(p.x, 0, 'half x'); near(p.z, 3, 'half z'); }
  for (const [n, r] of [[H.HOLO_CONTROLS.length, 1], [H.HOLO_CRAFTS.length, 2.18], [1, 0.5], [3, 10]]) {
    const P = [...Array(n)].map((_, i) => H.radialPose(i, n, r));
    P.forEach((p, i) => { near(Math.hypot(p.x, p.z), r, `n=${n} i=${i} on the ring`); near(p.x, Math.cos(p.a) * r, 'x from the angle'); near(p.z, Math.sin(p.a) * r, 'z from the angle'); });
    for (let i = 1; i < n; i++) near(P[i].a - P[i - 1].a, Math.PI * 2 / n, `n=${n}: evenly spaced`);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) assert(Math.hypot(P[i].x - P[j].x, P[i].z - P[j].z) > 1e-6, `n=${n}: no two in one place`);
    if (n > 1) { near(P.reduce((t, p) => t + p.x, 0), 0, `n=${n}: centred in x`); near(P.reduce((t, p) => t + p.z, 0), 0, `n=${n}: centred in z`); }
  }
  { const a = H.radialPose(2, 6), b = H.radialPose(2, 6, 1); assert.deepEqual(a, b, 'the radius is 1 unless given'); }
  { const a = H.radialPose(0, 5, 2), b = H.radialPose(5, 5, 2); near(a.x, b.x, 'a full turn x'); near(a.z, b.z, 'a full turn z'); }

  /* ---- 1.0 is left as it was; 2.0 is a page of its own ---- */
  const one = fs.readFileSync(path.join(root, 'type3d/workshop.html'));
  const blob = crypto.createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${one.length}\0`), one])).digest('hex');
  assert.equal(blob, WORKSHOP_1_BLOB, 'type3d/workshop.html (1.0) has been changed; 2.0 work belongs in type3d/workshop-2.html');
  const oneText = one.toString('utf8');
  for (const f of ['workshop-2.html', 'toolkits-2.js', 'craft-setup-2.js', 'holo-console-2.js', 'gallery-bay-2.js', 'westworld-print-room-2.js']) assert(!oneText.includes(f), '1.0 does not load ' + f);
  assert(!oneText.includes('typeWorkshop2'), '1.0 does not read 2.0\'s settings');

  const two = read('type3d/workshop-2.html');
  for (const [name, file] of [['installToolkits', 'toolkits-2.js'], ['installCraftSetup', 'craft-setup-2.js'], ['installHoloConsole', 'holo-console-2.js']]) {
    assert(new RegExp(`import \\{[^}]*\\b${name}\\b[^}]*\\} from '\\./${file.replace('.', '\\.')}'`).test(two), `2.0 loads ${name} from ${file}`);
    assert(fs.existsSync(path.join(root, 'type3d', file)), file);
  }
  // the holo console's steps are done by hand: objects carried under the pointer into the core, the reactor held to charge
  assert(/installHoloConsole\(\{[^}]*\bcamera\b[^}]*\bdom: renderer\.domElement/.test(two), 'the page hands the holo console its camera and canvas');
  const holo = read('type3d/holo-console-2.js');
  assert(/function inject\(/.test(holo) && /carry\.inWell \|\| thrown/.test(holo), 'a choice is locked by carrying or throwing it into the core');
  assert(!/id: 'confirm' \}/.test(holo), 'no LOCK key: confirm is only sent when an object lands in the core');
  assert(/gesture\.hold[^;]*charge = Math\.min\(1, charge \+/.test(holo), 'fabrication is ignited by holding the reactor to a full charge');
  // every craft has its own process on the holo console: its four tools, each a known gesture with a name
  for (const id of H.HOLO_CRAFTS) { const steps = H.processFor(id); assert.equal(steps.length, 4, id + ' has four process steps'); for (const st of steps) assert(H.HOLO_GESTURES[st.kind] && st.zh && st.zh !== st.tool, id + ': ' + st.tool + ' has a gesture and a name'); }
  assert.notDeepEqual(H.processFor('neon').map(x => x.zh), H.processFor('carve').map(x => x.zh), 'the steps change with the craft');
  assert(/WS === 'holo' \? look\.yaw - /.test(two), 'the holo console can be walked all the way round');
  assert(/procAdd\(hdt \/ /.test(holo) && /charge \+ hdt \/ /.test(holo), 'holding is timed by the clock, so a slow frame does not stall it');
  assert(/tip\.label\.draw\(/.test(holo), 'the tool in the hand is named at the pointer');
  const ws = two.match(/const WORKSPACES = (\{[^}]*\})/); assert(ws, '2.0 names its workspaces');
  assert.deepEqual(Object.keys(new Function('return ' + ws[1])()), ['wood', 'tech', 'holo'], 'three workspaces: wood, tech, holo');
  assert(/URLSearchParams\(location\.search\)\.get\('ws'\)/.test(two), 'the workspace is read from ?ws=');

  /* ---- touch: drags belong to the page (a browser gesture cancels the pointer after its first move), and controls can be brought to the centre ---- */
  assert(/canvas#gl\{[^}]*touch-action:none/.test(two), 'the canvas keeps its own touch drags');
  for (const z of ['setup', 'mode', 'palette', 'tools', 'kit', 'station']) assert(new RegExp(`centreFirst\\('${z}', isTouch\\)`).test(two), 'a first touch on ' + z + ' centres it');
  const zones = two.match(/const DESK_ZONES = \{([\s\S]*?)\n\};/); assert(zones, 'the zones');
  for (const z of ['all', 'setup', 'mode', 'palette', 'type', 'tools', 'kit', 'station']) assert(new RegExp(`\\b${z}:\\s*\\{ id: '${z}'`).test(zones[1]), 'zone ' + z);
  assert(/import \{[^}]*\bTOOL_ROLES\b[^}]*\} from '\.\/toolkits-2\.js'/.test(two) && /function useKitTool\(/.test(two), 'the page puts the kit\'s tools to use');

  console.log('PASS: type workshop 2.0 — docking stages, tools in use, craft setup and lever, holo ring, touch, 1.0 unchanged');
})().catch(e => { console.error(e); process.exit(1); });
