import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  applyTemplateToNewList,
  CARRIER_TYPES,
  createAcceptance30List,
  createDefaultSceneState,
  DISPLAY_TYPES,
  dockDisplaysToHostSystem,
  exportV2Config,
  importV2Config,
  MVP_TRIO_CARRIERS,
  normalizeAppearance,
  projectBoardToLists
} from '../../display-v2/core/schema.js';
import {
  computeHostBerthPlacements,
  EXHIBITION_HOST_SYSTEMS
} from '../../display-v2/core/exhibition-hosts-spec.js';
import {
  computeItemVisualSkinVars,
  deriveElementSymbol,
  getHostParadigmSpec,
  HOST_PARADIGM_IDS,
  HOST_PARADIGMS
} from '../../display-v2/core/host-paradigms.js';
import {
  CARRIER_VISUALS,
  computeMaterialOrbStyle,
  PARADIGM_VISUALS,
  TEXT_CRAFT_VISUALS
} from '../../display-v2/core/visual-glyphs.js';
import {
  getSilhouetteContourPoints,
  getSilhouetteCssClipPath
} from '../../display-v2/core/material-silhouettes.js';
import {
  analyzeDatasetFeatures,
  buildOfflineBundle,
  createMvp100WordsList,
  evaluateCompatibility,
  parseUserRawInputToItems,
  recommendViewPresets,
  toStrictItemJsonV01,
  UNIVERSAL_CARRIERS,
  UNIVERSAL_MATERIALS,
  validateStrictItemSchemaV01
} from '../../display-v2/core/item-generator.js';
import {
  composeDisplay,
  getItemAdapterSpec,
  resolveAdapterCompatibility,
  resolveGalleryPlacementCollision,
  verifyDisplayCollisionFree
} from '../../display-v2/core/adapters.js';
import { UnifiedMotionCoordinator } from '../../display-v2/core/motion.js';
import { StateHistoryManager, V2PersistenceStore } from '../../display-v2/core/history.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

test('Blueprint specs/example-config.json imports, composes, and exports cleanly', () => {
  const raw = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'DOCS/universal-display-v2/blueprint/specs/example-config.json'), 'utf8')
  );
  const { list, state } = importV2Config(raw, []);
  assert.equal(list.id, 'english-civics-01');
  assert.deepEqual(list.items.map((x) => x.id), ['item-executive', 'item-legislative']);
  assert.equal(state.appearances['item-executive'].type, 'wood-plaque');
  assert.equal(state.appearances['item-legislative'].type, 'crystal-sphere');
  assert.equal(state.displays[0].type, 'orbital-carousel');

  const itemsById = new Map(list.items.map((it) => [it.id, it]));
  const composed = composeDisplay(state.displays[0], itemsById, state.appearances);
  assert.equal(composed.slots.length, 2);
  assert.equal(verifyDisplayCollisionFree(composed).ok, true);

  const exported = exportV2Config(state, list, getItemAdapterSpec);
  assert.equal(exported.items.length, 2);
  assert.equal(exported.items[0].id, 'item-executive');
  assert.ok(Array.isArray(exported.items[0].adapter.bounds));
});

test('30 mixed-material items switch across all 3 displays & Gallery Trio with zero collisions and unchanged IDs', () => {
  const list30 = createAcceptance30List();
  assert.equal(list30.items.length, 30);
  const originalSnapshot = JSON.stringify(list30.items);
  const originalIds = list30.items.map((it) => it.id);
  const itemsById = new Map(list30.items.map((it) => [it.id, it]));

  // Verify mixed carrier distribution contains all 3 MVP carrier types
  const singleState = createDefaultSceneState(list30, { showcaseMode: 'single-display' });
  const usedCarriers = new Set(Object.values(singleState.appearances).map((a) => a.type));
  assert.deepEqual([...usedCarriers].sort(), [...MVP_TRIO_CARRIERS].sort());

  // Switch the exact same 30 mixed items across Holo Wall -> Modular Shelf -> Orbital Carousel
  for (const displayType of DISPLAY_TYPES) {
    singleState.displays[0].type = displayType;
    const composed = composeDisplay(singleState.displays[0], itemsById, singleState.appearances);
    assert.equal(composed.slots.length, 30, `Expected 30 slots in ${displayType}`);
    const check = verifyDisplayCollisionFree(composed);
    assert.equal(check.ok, true, `Collision detected in ${displayType}: ${JSON.stringify(check.collisions)}`);

    // Verify incompatible anchors automatically received adapter mounts (e.g. crystal-sphere on holo-wall -> holo-cradle)
    for (const slot of composed.slots) {
      assert.equal(slot.adapter.compatible, true);
      if (displayType === 'holo-wall' && slot.appearance.type === 'crystal-sphere') {
        assert.equal(slot.adapter.mountType, 'holo-cradle');
      }
    }
  }

  // Move into Gallery Trio (3 displays in same exhibition space) + test display-to-display collision avoidance
  const trioState = createDefaultSceneState(list30, { showcaseMode: 'gallery-trio', appearances: singleState.appearances });
  assert.equal(trioState.displays.length, 3);
  const displaysWithComp = trioState.displays.map((d) => ({
    display: d,
    composed: composeDisplay(d, itemsById, trioState.appearances)
  }));
  for (const entry of displaysWithComp) {
    assert.equal(verifyDisplayCollisionFree(entry.composed).ok, true);
  }

  // Attempting to drag display-holo-01 right on top of display-orbit-01 at its central berth must push it clear!
  const orbitTransform = trioState.displays[1].transform;
  const resolved = resolveGalleryPlacementCollision(displaysWithComp, 'display-holo-01', { x: orbitTransform.x, z: orbitTransform.z });
  assert.equal(resolved.collidedWith, 'display-orbit-01');
  assert.ok(Math.hypot(resolved.x - orbitTransform.x, resolved.z - orbitTransform.z) > 3.0);

  // Content & Item IDs remain 100% untouched; save & reload restores state identically
  assert.deepEqual(list30.items.map((it) => it.id), originalIds);
  assert.equal(JSON.stringify(list30.items), originalSnapshot);

  const store = new V2PersistenceStore();
  store.saveScene(list30.id, trioState);
  const reloaded = store.loadScene(list30.id);
  assert.deepEqual(reloaded, trioState);
});

test('UnifiedMotionCoordinator coordinates parent orbit, child motion, readability compensation, pause/focus/resume & reducedMotion', () => {
  const list = createAcceptance30List();
  const state = createDefaultSceneState(list, { showcaseMode: 'single-display', displayType: 'orbital-carousel' });
  const disp = state.displays[0];
  const itemsById = new Map(list.items.map((it) => [it.id, it]));
  const composed = composeDisplay(disp, itemsById, state.appearances);

  const motion = new UnifiedMotionCoordinator();
  motion.step(0.04, [disp], { reducedMotion: false });
  motion.step(0.04, [disp], { reducedMotion: false });
  const runningPhase = motion.displayPhases.get(disp.id).phase;
  assert.ok(runningPhase > 0, 'Orbital carousel should advance phase when active');

  // Focus an item -> parent speed smoothly decelerates toward 0 (pause) and focused item scales up & steps forward
  const targetSlot = composed.slots.find((s) => s.appearance.type === 'crystal-sphere');
  motion.setFocused(targetSlot.itemId, disp.id);
  for (let i = 0; i < 40; i++) {
    motion.step(0.04, [disp], { reducedMotion: false });
  }
  const pausedState = motion.displayPhases.get(disp.id);
  assert.ok(pausedState.speedScale < 0.02, `Expected parent orbit to pause on focus, got ${pausedState.speedScale}`);

  const focusedPose = motion.computeSlotPose(targetSlot, disp, { cameraWorldPos: [0, 2.5, 9], reducedMotion: false });
  assert.ok(focusedPose.scale > targetSlot.fittedScale * 1.2, 'Focused item should enlarge');
  assert.equal(focusedPose.dimmed, false);

  // Neighboring unfocused item dims slightly while sibling is focused
  const otherSlot = composed.slots.find((s) => s.itemId !== targetSlot.itemId);
  const otherPose = motion.computeSlotPose(otherSlot, disp, { cameraWorldPos: [0, 2.5, 9], reducedMotion: false });
  assert.equal(otherPose.dimmed, true);

  // Resume -> parent accelerates back to normal speed
  motion.setFocused(null, null);
  for (let i = 0; i < 40; i++) {
    motion.step(0.04, [disp], { reducedMotion: false });
  }
  assert.ok(motion.displayPhases.get(disp.id).speedScale > 0.9);

  // Reduced motion -> freezes phase advance immediately
  const phaseBeforeReduced = motion.displayPhases.get(disp.id).phase;
  for (let i = 0; i < 30; i++) {
    motion.step(0.04, [disp], { reducedMotion: true });
  }
  assert.equal(motion.displayPhases.get(disp.id).speedScale, 0);
  assert.ok(motion.displayPhases.get(disp.id).phase >= phaseBeforeReduced);
});

test('StateHistoryManager Undo/Redo & applying Exhibition Template to real Minest boards preserves target card IDs', () => {
  const boards = JSON.parse(fs.readFileSync(path.join(ROOT, 'default_boards_extracted.json'), 'utf8'));
  const minestLists = projectBoardToLists(boards);
  assert.ok(minestLists.length >= 4, 'Should project multiple lists from default_boards_extracted.json');

  const sourceList = createAcceptance30List();
  const baseState = createDefaultSceneState(sourceList, { showcaseMode: 'gallery-trio' });
  const history = new StateHistoryManager(baseState);

  const edited = JSON.parse(JSON.stringify(baseState));
  edited.exhibition.environment.lighting = 'cyber-holo';
  history.commit(edited, '切换赛博灯光');
  assert.equal(history.canUndo(), true);
  assert.equal(history.getState().exhibition.environment.lighting, 'cyber-holo');

  history.undo();
  assert.equal(history.getState().exhibition.environment.lighting, 'host-default');
  assert.equal(history.canRedo(), true);

  history.redo();
  assert.equal(history.getState().exhibition.environment.lighting, 'cyber-holo');

  // Apply this customized V2 exhibition template onto a real Minest EC-6 board list!
  const targetBoardList = minestLists[0];
  const beforeTargetItems = JSON.stringify(targetBoardList.items);
  const adapted = applyTemplateToNewList(history.getState(), targetBoardList);

  assert.equal(adapted.listId, targetBoardList.id);
  assert.equal(adapted.exhibition.environment.lighting, 'cyber-holo');
  const assignedTotal = adapted.displays.reduce((sum, d) => sum + d.itemIds.length, 0);
  assert.equal(assignedTotal, targetBoardList.items.length);
  // Underlying Minest board items & IDs are completely unchanged
  assert.equal(JSON.stringify(targetBoardList.items), beforeTargetItems);

  // Also check explicit warning when autoMount is disabled on incompatible carrier/display
  const compatOff = resolveAdapterCompatibility({ type: 'crystal-sphere' }, 'holo-wall', false);
  assert.equal(compatOff.compatible, false);
});

test('Visual Engine v0.1: Item Schema, Orthogonal 7-Carrier x 16-Material Matrix, 100-Word MVP & Offline Bundle', () => {
  // 1. Verify blueprint example-content.json & view-preset.json
  const exampleItem = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'DOCS/universal-display-v2/visual-engine-v0.1/minest_visual_engine/specs/example-content.json'), 'utf8')
  );
  assert.equal(validateStrictItemSchemaV01(exampleItem).valid, true);

  const viewPreset = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'DOCS/universal-display-v2/visual-engine-v0.1/minest_visual_engine/specs/view-preset.json'), 'utf8')
  );
  const presetCompat = evaluateCompatibility(viewPreset);
  assert.equal(presetCompat.resolved.carrier, 'wood-plaque');
  assert.equal(presetCompat.resolved.material, 'oak');

  // 2. Verify compatibility.csv rules & orthogonal Carrier x Material ("同一球体可以用木、金属、玻璃材质")
  for (const matId of ['walnut', 'brushed-brass', 'clear-glass', 'paper-ivory', 'granite-stele', 'frosted-acrylic']) {
    const app = normalizeAppearance({ type: 'sphere', material: matId, textEffect: 'internal-etch' });
    assert.equal(app.type, 'crystal-sphere');
    assert.equal(app.material, matId);
    if (matId === 'walnut' || matId === 'brushed-brass' || matId === 'granite-stele') {
      assert.equal(app.textEffect, 'engraved', `Opaque ${matId} sphere should adapt internal-etch -> engraved`);
    } else if (matId === 'clear-glass') {
      assert.equal(app.textEffect, 'internal-etch');
    }
  }

  const sphereFlip = evaluateCompatibility({ carrier: 'sphere', material: 'glass', layout: 'cover-flow', motion: 'flip' });
  assert.equal(sphereFlip.status, 'needs-validation');

  // 3. Verify all 7 Universal Carriers compose collision-free together inside every Display Structure
  assert.equal(UNIVERSAL_CARRIERS.length, 7);
  assert.equal(UNIVERSAL_MATERIALS.length, 26);
  const list30 = createAcceptance30List();
  const state7 = createDefaultSceneState(list30, { showcaseMode: 'single-display' });
  list30.items.forEach((it, idx) => {
    state7.appearances[it.id] = normalizeAppearance({
      type: CARRIER_TYPES[idx % CARRIER_TYPES.length],
      material: UNIVERSAL_MATERIALS[idx % UNIVERSAL_MATERIALS.length].id
    }, idx);
  });
  const itemsById30 = new Map(list30.items.map((it) => [it.id, it]));
  for (const dt of DISPLAY_TYPES) {
    state7.displays[0].type = dt;
    const comp = composeDisplay(state7.displays[0], itemsById30, state7.appearances);
    assert.equal(comp.slots.length, 30);
    assert.equal(verifyDisplayCollisionFree(comp).ok, true, `7-carrier mix should be collision-free in ${dt}`);
  }

  // 4. Verify 100-English-Word MVP dataset, automated feature analysis, 2-4 preset recommendations & offline bundle
  const list100 = createMvp100WordsList();
  assert.equal(list100.items.length, 100);
  for (const it of list100.items) {
    assert.equal(validateStrictItemSchemaV01(toStrictItemJsonV01(it)).valid, true);
  }

  const features100 = analyzeDatasetFeatures(list100.items);
  assert.equal(features100.isLargeSet, true);
  const recs = recommendViewPresets(features100);
  assert.ok(recs.length >= 2 && recs.length <= 4);

  const dslParsed = parseUserRawInputToItems('Metacognition | 元认知监控 | pedagogy,EC6 | learning\nEntropy | 熵 | physics | mastered');
  assert.equal(dslParsed.valid, true);
  assert.equal(dslParsed.items.length, 2);

  const state100 = createDefaultSceneState(list100, { showcaseMode: 'gallery-trio' });
  const bundle = buildOfflineBundle(list100, recs[0], exportV2Config(state100, list100, getItemAdapterSpec));
  assert.equal(bundle.manifest.itemCount, 100);
  assert.equal(bundle.manifest.offlineReady, true);
  assert.ok(bundle.manifest.contentHash.length === 8);
});

test('Layer 3: All 12 Exhibition Host Systems define distinct structural berths & native bridges for Kanban and Holo Console', () => {
  assert.equal(EXHIBITION_HOST_SYSTEMS.length, 12);

  const kanbanHost = EXHIBITION_HOST_SYSTEMS.find((h) => h.id === 'kanban-studio');
  const holoHost = EXHIBITION_HOST_SYSTEMS.find((h) => h.id === 'holo-console');
  assert.equal(kanbanHost.nativeBridge.appId, 'ec6-board-2');
  assert.equal(holoHost.nativeBridge.appId, 'holo-lab-2');

  const list30 = createAcceptance30List();
  const state = createDefaultSceneState(list30, { showcaseMode: 'gallery-trio' });
  const itemsById = new Map(list30.items.map((it) => [it.id, it]));

  for (const host of EXHIBITION_HOST_SYSTEMS) {
    dockDisplaysToHostSystem(state, host.id);
    assert.equal(state.exhibition.hostSystem, host.id);
    const berths = computeHostBerthPlacements(host.id, 3);
    assert.equal(berths.length, 3);
    // Verify the 3 berths are spatially separated (>= 5m apart) so docked displays never collide!
    const d01 = Math.hypot(berths[0].x - berths[1].x, berths[0].z - berths[1].z);
    const d12 = Math.hypot(berths[1].x - berths[2].x, berths[1].z - berths[2].z);
    assert.ok(d01 >= 5.5, `${host.id} berth 0 & 1 too close: ${d01}`);
    assert.ok(d12 >= 5.5, `${host.id} berth 1 & 2 too close: ${d12}`);

    for (const disp of state.displays) {
      const composed = composeDisplay(disp, itemsById, state.appearances);
      assert.equal(verifyDisplayCollisionFree(composed).ok, true);
    }
  }
});


test('12 Distinct Underlying Host Paradigms (incl. 3D Curio Shelf & Conveyor Belt): schema persistence, skin vars & immutable Item IDs', () => {
  assert.equal(HOST_PARADIGMS.length, 12);
  assert.deepEqual(HOST_PARADIGM_IDS, [
    'kanban-board',
    'holo-console',
    'infinite-canvas',
    'cover-flow',
    'knowledge-galaxy',
    'chrono-timeline',
    'mechanical-atelier',
    'curated-museum',
    'periodic-matrix',
    'focus-arena',
    'curio-shelf',
    'conveyor-belt'
  ]);

  assert.equal(deriveElementSymbol('Photosynthesis'), 'Ph');
  assert.equal(deriveElementSymbol('Due Process'), 'DP');
  assert.equal(deriveElementSymbol('光合作用'), '光');

  const list30 = createAcceptance30List();
  const list100 = createMvp100WordsList();
  const snap30 = JSON.stringify(list30.items);
  const snap100 = JSON.stringify(list100.items);

  for (const pid of HOST_PARADIGM_IDS) {
    const spec = getHostParadigmSpec(pid);
    assert.equal(spec.id, pid);
    assert.ok(spec.engineType.length > 0);

    const st = createDefaultSceneState(list30, { paradigm: pid });
    assert.equal(st.exhibition.paradigm, pid);

    // Export -> Import round-trip preserves active paradigm
    const exported = exportV2Config(st, list30, getItemAdapterSpec);
    const reimported = importV2Config(exported, [list30]);
    assert.equal(reimported.state.exhibition.paradigm, pid);

    // Applying template onto 100-word list preserves paradigm and never mutates target items
    const adapted100 = applyTemplateToNewList(st, list100);
    assert.equal(adapted100.exhibition.paradigm, pid);
    assert.equal(Object.keys(adapted100.appearances).length, 100);
  }

  for (const mat of UNIVERSAL_MATERIALS) {
    for (const c of UNIVERSAL_CARRIERS) {
      const skin = computeItemVisualSkinVars({ type: c.id, material: mat.id });
      assert.ok(skin.cssText.includes('--sk-bg:'));
      assert.equal(skin.carrier.id, c.id);
      assert.equal(skin.mat.id, mat.id);
    }
  }

  assert.equal(JSON.stringify(list30.items), snap30);
  assert.equal(JSON.stringify(list100.items), snap100);
});


test('Graphics-First UI Glyphs & 26 Unique Non-Rectangular Material Silhouettes', () => {
  for (const pid of HOST_PARADIGM_IDS) {
    assert.ok(PARADIGM_VISUALS[pid]?.svg.includes('<svg'), `Missing SVG for paradigm ${pid}`);
    assert.ok(PARADIGM_VISUALS[pid].short.length <= 2);
  }
  for (const c of UNIVERSAL_CARRIERS) {
    assert.ok(CARRIER_VISUALS[c.id]?.svg.includes('<svg'), `Missing SVG silhouette for carrier ${c.id}`);
  }
  const uniqueSilhouettes = new Set();
  for (const m of UNIVERSAL_MATERIALS) {
    assert.ok(m.silhouette, `Material ${m.id} must define a bespoke silhouette`);
    uniqueSilhouettes.add(m.silhouette);
    const pts = getSilhouetteContourPoints(m.silhouette);
    assert.ok(pts.length >= 5, `Silhouette ${m.silhouette} must have non-rectangular polygon/curve vertices`);
    const clip = getSilhouetteCssClipPath(m.silhouette);
    assert.ok(clip.startsWith('polygon('));
    const css = computeMaterialOrbStyle(m, true);
    assert.ok(css.includes('gradient') && css.includes('clip-path:'), `Expected silhouette swatch CSS for ${m.id}`);
  }
  assert.equal(uniqueSilhouettes.size, 26, 'All 26 materials must have distinct silhouettes!');
  assert.equal(TEXT_CRAFT_VISUALS.length, 6);
});
