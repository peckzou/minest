/**
 * Minest Universal Display System V2 — Unified Motion Coordinator
 *
 * Implements Coordination Principle 2 & 6:
 *  - Parent display motion (orbital rotation, holo wave) and child Item motion (float, spin, sway)
 *    are computed independently and composed cleanly.
 *  - Readability orientation compensation keeps camera-facing / front-readable carriers legible during parent rotation.
 *  - Interaction state machine: normal -> hover (decelerate 0.25x) -> focus (pause 0x, enlarge & step forward, neighbors yield)
 *    -> resume (smoothly return to exact orbital phase without discontinuities).
 *  - Full `reducedMotion` & distance LOD support.
 */

import { sampleConveyorStadiumPose } from './adapters.js?v=10p10';

export class UnifiedMotionCoordinator {
  constructor() {
    this.displayPhases = new Map(); // displayId -> { phase, speedScale, focusBlend }
    this.itemStates = new Map();    // itemId -> { hoverBlend, focusBlend }
    this.localClock = 0;
    this.hoveredItemId = null;
    this.focusedItemId = null;
    this.focusedDisplayId = null;
  }

  setHovered(itemId = null) {
    this.hoveredItemId = itemId;
  }

  setFocused(itemId = null, displayId = null) {
    this.focusedItemId = itemId;
    this.focusedDisplayId = itemId ? displayId : null;
  }

  reset() {
    this.displayPhases.clear();
    this.itemStates.clear();
    this.localClock = 0;
    this.hoveredItemId = null;
    this.focusedItemId = null;
    this.focusedDisplayId = null;
  }

  /**
   * Advance parent and child motion clocks by `dt` seconds (clamped for tab-switch safety).
   */
  step(dt, displays = [], options = {}) {
    const safeDt = Math.min(0.05, Math.max(0, dt || 0));
    const reducedMotion = Boolean(options.reducedMotion);

    if (!reducedMotion) {
      this.localClock += safeDt;
    }

    for (const disp of displays) {
      let st = this.displayPhases.get(disp.id);
      if (!st) {
        st = { phase: 0, speedScale: 1, manualOffset: 0 };
        this.displayPhases.set(disp.id, st);
      }

      const hasFocusedHere = this.focusedDisplayId === disp.id && Boolean(this.focusedItemId);
      const hasHoveredHere = Boolean(this.hoveredItemId) && (disp.itemIds || []).includes(this.hoveredItemId);

      // Target parent speed multiplier: pause on focus, slow down to 0.22x on hover, 0 on reducedMotion
      let targetScale = 1.0;
      if (reducedMotion || disp.motion?.mode === 'static') {
        targetScale = 0.0;
      } else if (hasFocusedHere && disp.motion?.focusBehavior !== 'continue') {
        targetScale = 0.0;
      } else if (hasHoveredHere) {
        targetScale = 0.22;
      }

      const blendRate = Math.min(1, safeDt * 6.5);
      st.speedScale += (targetScale - st.speedScale) * blendRate;
      if (Math.abs(st.speedScale) < 0.001) st.speedScale = 0;

      const angularSpeed = (Number(disp.motion?.speed) || 0) * Math.PI * 2 * 0.25; // rad/s
      st.phase += angularSpeed * st.speedScale * safeDt;
    }

    // Smooth per-item hover & focus blends
    const activeIds = new Set();
    for (const disp of displays) {
      for (const id of disp.itemIds || []) activeIds.add(id);
    }

    for (const id of activeIds) {
      let ist = this.itemStates.get(id);
      if (!ist) {
        ist = { hoverBlend: 0, focusBlend: 0 };
        this.itemStates.set(id, ist);
      }
      const wantHover = this.hoveredItemId === id ? 1 : 0;
      const wantFocus = this.focusedItemId === id ? 1 : 0;
      const rate = reducedMotion ? 1 : Math.min(1, safeDt * 8.5);
      ist.hoverBlend += (wantHover - ist.hoverBlend) * rate;
      ist.focusBlend += (wantFocus - ist.focusBlend) * rate;
    }
  }

  nudgeDisplayPhase(displayId, deltaRadians) {
    let st = this.displayPhases.get(displayId);
    if (!st) {
      st = { phase: 0, speedScale: 1, manualOffset: 0 };
      this.displayPhases.set(displayId, st);
    }
    st.manualOffset += deltaRadians;
  }

  /**
   * Compute coordinated local transform (within Display coordinate space) for a single composed Slot.
   *
   * @param {object} slot - Composed slot from `composeDisplay()`
   * @param {object} display - Display config
   * @param {object} context - { cameraWorldPos: [x,y,z], reducedMotion: boolean, lodTier: 'full'|'simplified'|'static' }
   */
  computeSlotPose(slot, display, context = {}) {
    const st = this.displayPhases.get(display.id) || { phase: 0, speedScale: 1, manualOffset: 0 };
    const ist = this.itemStates.get(slot.itemId) || { hoverBlend: 0, focusBlend: 0 };
    const reducedMotion = Boolean(context.reducedMotion);
    const lodTier = context.lodTier || 'full';
    const dispRotY = Number(display.transform?.rotY) || 0;
    const dispPos = [
      Number(display.transform?.x) || 0,
      Number(display.transform?.y) || 0,
      Number(display.transform?.z) || 0
    ];

    let x = slot.basePosition[0];
    let y = slot.basePosition[1];
    let z = slot.basePosition[2];
    let rx = slot.baseRotation[0] || 0;
    let ry = slot.baseRotation[1] || 0;
    let rz = slot.baseRotation[2] || 0;

    // 1. Parent Display Motion (independent calculation)
    if (display.type === 'orbital-carousel') {
      const dir = slot.ringDirection || 1;
      let angle = slot.baseAngle + (st.phase + st.manualOffset) * dir;

      // Dynamic neighbor collision avoidance when a sibling on the same ring is focused/hovered!
      const activeSiblingId = this.focusedDisplayId === display.id ? this.focusedItemId : this.hoveredItemId;
      if (activeSiblingId && activeSiblingId !== slot.itemId && slot.ringCount > 2) {
        // Subtle angular yield away from sibling if needed
        const activeState = this.itemStates.get(activeSiblingId);
        const push = (activeState ? Math.max(activeState.focusBlend * 0.16, activeState.hoverBlend * 0.06) : 0);
        if (push > 0.005 && context.focusedBaseAngle != null && context.focusedRingIndex === slot.ringIndex) {
          const diff = normalizeAngleSigned(slot.baseAngle - context.focusedBaseAngle);
          if (Math.abs(diff) > 0.001 && Math.abs(diff) < Math.PI * 0.65) {
            angle += Math.sign(diff) * push * (1 - Math.abs(diff) / (Math.PI * 0.65));
          }
        }
      }

      x = Math.sin(angle) * slot.ringRadius;
      z = Math.cos(angle) * slot.ringRadius;
      ry = angle; // Outward radial normal in display local space
    } else if (display.type === 'conveyor-belt' || display.motion?.mode === 'conveyor') {
      const u = (slot.beltProgress || 0) + (st.phase + st.manualOffset) / (Math.PI * 2);
      const pose = sampleConveyorStadiumPose(u, slot.straightLen || 4.4, slot.turnRadius || 1.45);
      x = pose.x;
      z = pose.z;
      ry = pose.yaw;
    } else if (display.type === 'holo-wall' && display.motion?.mode === 'pulse-grid' && !reducedMotion && lodTier === 'full') {
      const wave = Math.sin(this.localClock * 1.6 + slot.col * 0.55 + slot.row * 0.45);
      z += wave * 0.025 * (st.speedScale || 1);
    }

    // 2. Readability Orientation Compensation (Principle 2)
    const cam = context.cameraWorldPos || [0, 2.2, 8];
    const compensate = display.motion?.compensateOrientation !== false;
    const isLoopingDisplay = display.type === 'orbital-carousel' || display.type === 'conveyor-belt';
    if (compensate && (isLoopingDisplay || slot.spec.readableFace === 'camera-facing')) {
      // Transform slot position to world XZ to find true vector toward viewer camera
      const cosD = Math.cos(dispRotY);
      const sinD = Math.sin(dispRotY);
      const worldX = dispPos[0] + x * cosD + z * sinD;
      const worldZ = dispPos[2] - x * sinD + z * cosD;
      const worldYawToCam = Math.atan2(cam[0] - worldX, cam[2] - worldZ);
      const localYawToCam = normalizeAngleSigned(worldYawToCam - dispRotY);

      if (slot.spec.readableFace === 'camera-facing') {
        // Full horizon-level camera facing (e.g. Crystal Sphere internal etching always crisp & upright)
        ry = localYawToCam;
      } else if (isLoopingDisplay) {
        // Front-facing plaques & cards on orbital track blend smoothly toward viewer when on the front hemisphere,
        // and never show unreadable mirrored text!
        const angularDiff = normalizeAngleSigned(localYawToCam - ry);
        if (Math.abs(angularDiff) <= Math.PI * 0.68) {
          ry = ry + angularDiff * 0.78;
        } else {
          // On back side of orbit: keep facing camera cleanly so even rear-ring items stay readable through gap
          ry = localYawToCam;
        }
      }
    }

    // 3. Child Item Local Motion (independent calculation, skipped on distant LOD or reducedMotion)
    const localMode = slot.appearance?.localMotion || 'none';
    const phaseSeed = (slot.slotIndex || 0) * 1.37;
    if (!reducedMotion && lodTier === 'full' && ist.focusBlend < 0.85) {
      const attenuate = 1 - ist.focusBlend * 0.85;
      if (localMode === 'gentle-float') {
        y += Math.sin(this.localClock * 2.1 + phaseSeed) * 0.045 * attenuate;
      } else if (localMode === 'slow-spin') {
        // Oscillate within readable ±26 deg for front-only items, or full gentle spin if camera-compensated core stays legible
        const swing = Math.sin(this.localClock * 1.35 + phaseSeed) * 0.36 * attenuate;
        ry += swing;
      } else if (localMode === 'subtle-tilt') {
        rz += Math.sin(this.localClock * 1.8 + phaseSeed) * 0.055 * attenuate;
        rx += Math.cos(this.localClock * 1.4 + phaseSeed) * 0.035 * attenuate;
      }
    }

    // 4. Hover & Focus Coordination (Select -> Pause -> Focus -> Resume)
    const lift = ist.hoverBlend * 0.06 + ist.focusBlend * 0.14;
    const stepOut = ist.hoverBlend * 0.12 + ist.focusBlend * 0.58;
    // Step outward toward viewer along current facing normal
    x += Math.sin(ry) * stepOut;
    z += Math.cos(ry) * stepOut;
    y += lift;

    const scaleMultiplier = 1 + ist.hoverBlend * 0.06 + ist.focusBlend * 0.28;
    const finalScale = +(slot.fittedScale * scaleMultiplier).toFixed(4);

    // Dim non-focused items slightly when another item in the exhibition is focused
    const anyFocused = Boolean(this.focusedItemId);
    const dimmed = anyFocused && this.focusedItemId !== slot.itemId;

    return {
      position: [x, y, z],
      rotation: [rx, ry, rz],
      scale: finalScale,
      hoverBlend: ist.hoverBlend,
      focusBlend: ist.focusBlend,
      dimmed,
      parentSpeedScale: st.speedScale
    };
  }
}

export function normalizeAngleSigned(a) {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}
