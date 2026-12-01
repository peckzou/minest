/**
 * Minest Universal Display System V2 — Paradigm 12: 3D Closed-Loop Conveyor Belt Apparatus (`paradigms/conveyor-engine.js`)
 *
 * Authentic 3D Mechanical & Magnetic Conveyor Belt System (`回转传送带流水线`):
 *  1. Three Physical 3D Conveyor Track Topologies:
 *     - `stadium`    (`🔁 环形`): Sushi-train closed stadium loop with twin brass drive drums, idler rollers & 56 belt slats
 *     - `serpentine` (`🐍 蛇形`): Multi-tier S-curve cascading assembly line with return ramp
 *     - `incline`    (`📐 斜坡`): Inclined escalator-style climbing inspection conveyor
 *  2. Front Optical Scanner Gantry (`检视龙门架`):
 *     - Automatically locks onto each 3D item passing through the front inspection gate (showing live word + meaning),
 *       or click any moving 3D item to brake the belt and magnetically levitate the pallet for close-up study!
 *  3. Interactive Controls:
 *     - Hover auto-deceleration (`0.22×`), Click-to-pause levitation, Mouse wheel manual belt scrubbing,
 *       Direction reverse (`⇄`), Speed (`0.5× / 1× / 2×`), and `🎲 器物混排`.
 */

import * as THREE from 'three';
import { sampleConveyorStadiumPose } from '../core/adapters.js?v=10p10';
import { stepCarrierItemDynamics, stepGlobalMaterialDynamics } from '../render/carriers.js?v=10p10';
import { buildStandaloneCarrierGroup, getSharedParadigmWebGLCore } from './holo-console-engine.js?v=10p10';

const TRACK_MODES = [
  { id: 'stadium', icon: '🔁', label: '环形' },
  { id: 'serpentine', icon: '🐍', label: '蛇形' },
  { id: 'incline', icon: '📐', label: '斜坡' }
];

const SPEED_TIERS = [0.5, 1.0, 2.0];

export class ConveyorBelt3DEngine {
  constructor(rootEl, callbacks = {}) {
    this.root = rootEl;
    this.callbacks = callbacks;
    this.core = getSharedParadigmWebGLCore();

    this.active = false;
    this._ctx = null;
    this.sceneKey = '';

    this.trackMode = 'stadium'; // 'stadium' | 'serpentine' | 'incline'
    this.paused = false;
    this.direction = 1; // 1 | -1
    this.speedIdx = 1;  // 1.0x
    this.beltProgress = 0; // continuous [0..1) loop phase
    this.currentVelocityScale = 1;

    this.hoveredItemId = null;
    this.lockedItemId = null; // Clicked item paused & magnetically lifted
    this.gateItemId = null;   // Item currently passing under front optical scanner gate

    this.scene = new THREE.Scene();
    this.scene.environment = this.core.envTexture;
    this.rigGroup = new THREE.Group();
    this.slatsGroup = new THREE.Group();
    this.itemsGroup = new THREE.Group();
    this.scene.add(this.rigGroup, this.slatsGroup, this.itemsGroup);

    this.setupLights();

    this.slats = [];
    this.rollers = [];
    this.nodes = []; // { item, baseU, pallet, group, wrapper, curLift }
    this.splineCurve = null;
    this.gateArchMat = null;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.pointerDown = null;
    this.cameraGlide = null;

    this.clock = 0;
    this.lastTime = performance.now();

    this.buildDOM();
    this.bindEvents();
    this.animate = this.animate.bind(this);
  }

  setupLights() {
    const hemi = new THREE.HemisphereLight('#f8fafc', '#0f172a', 1.05);
    const key = new THREE.DirectionalLight('#fef3c7', 1.75);
    key.position.set(5, 10, 8);
    const cyanGateLight = new THREE.PointLight('#38bdf8', 2.2, 12);
    cyanGateLight.position.set(0, 2.6, 2.4);
    const warmRim = new THREE.PointLight('#f59e0b', 1.4, 20);
    warmRim.position.set(-6, 4, -3);
    this.scene.add(hemi, key, cyanGateLight, warmRim);
  }

  buildDOM() {
    this.root.innerHTML = `
      <div class="v2-s3d-workbench">
        <div class="v2-s3d-stage" data-conv-stage>
          <div class="v2-s3d-tophud" data-conv-tophud></div>
          <div class="v2-s3d-bottomhud" data-conv-bottomhud></div>
        </div>
      </div>
    `;
    this.stageEl = this.root.querySelector('[data-conv-stage]');
    this.topHudEl = this.root.querySelector('[data-conv-tophud]');
    this.bottomHudEl = this.root.querySelector('[data-conv-bottomhud]');
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-conv-act]');
      if (!btn || !this._ctx) return;
      const act = btn.getAttribute('data-conv-act');

      if (act === 'track') {
        this.trackMode = btn.getAttribute('data-track') || 'stadium';
        this.lockedItemId = null;
        this.sceneKey = '';
        this.render(this._ctx.list, this._ctx.state, this._ctx.selectedItemId);
      } else if (act === 'toggle-pause') {
        this.paused = !this.paused;
        if (!this.paused) this.lockedItemId = null;
        this.renderHUD();
      } else if (act === 'reverse') {
        this.direction *= -1;
        this.renderHUD();
      } else if (act === 'speed') {
        this.speedIdx = (this.speedIdx + 1) % SPEED_TIERS.length;
        this.renderHUD();
      } else if (act === 'mix') {
        this.callbacks.onMix3DShelfCarriers?.();
      } else if (act === 'reset-cam') {
        this.lockedItemId = null;
        this.paused = false;
        this.resetCamera(false);
        this.renderHUD();
      }
    });

    this.stageEl.addEventListener('wheel', (e) => {
      if (e.target !== this.core.renderer.domElement) return;
      e.preventDefault();
      this.beltProgress = ((this.beltProgress + (e.deltaY > 0 ? 1 : -1) * 0.012) % 1 + 1) % 1;
    }, { passive: false });

    this.stageEl.addEventListener('pointermove', (e) => {
      if (!this.active || e.target !== this.core.renderer.domElement) return;
      const hit = this.raycastItemNode(e);
      this.hoveredItemId = hit ? hit.item.id : null;
    });

    this.stageEl.addEventListener('pointerdown', (e) => {
      if (e.target !== this.core.renderer.domElement) return;
      this.pointerDown = { x: e.clientX, y: e.clientY };
    });

    this.stageEl.addEventListener('pointerup', (e) => {
      if (!this.pointerDown || e.target !== this.core.renderer.domElement || !this._ctx) return;
      const moved = Math.hypot(e.clientX - this.pointerDown.x, e.clientY - this.pointerDown.y);
      this.pointerDown = null;
      if (moved > 6) return;

      const hit = this.raycastItemNode(e);
      if (hit) {
        if (this.lockedItemId === hit.item.id) {
          this.lockedItemId = null;
          this.paused = false;
        } else {
          this.lockedItemId = hit.item.id;
          this.paused = true;
          this._ctx.selectedItemId = hit.item.id;
          this.callbacks.onSelectItem?.(hit.item);
        }
        this.renderHUD();
      } else if (this.lockedItemId) {
        this.lockedItemId = null;
        this.paused = false;
        this.renderHUD();
      }
    });
  }

  raycastItemNode(e) {
    const rect = this.core.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.core.camera);
    const hits = this.raycaster.intersectObjects(this.itemsGroup.children, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData?.itemId) o = o.parent;
      if (o?.userData?.itemId) {
        return this.nodes.find((n) => n.item.id === o.userData.itemId) || null;
      }
    }
    return null;
  }

  setActive(active) {
    const becomingActive = Boolean(active) && !this.active;
    this.active = Boolean(active);
    if (this.active) {
      this.core.attachTo(this.stageEl, this);
      this.core.controls.enableZoom = true;
      if (becomingActive) {
        this.resetCamera(true);
      }
      this.lastTime = performance.now();
      requestAnimationFrame(this.animate);
    }
  }

  onCoreDetached() {
    this.active = false;
  }

  resetCamera(immediate = false) {
    const toPos = new THREE.Vector3(0, 3.85, 8.95);
    const toTarget = new THREE.Vector3(0, 0.75, 0.45);
    if (immediate) {
      this.core.camera.position.copy(toPos);
      this.core.controls.target.copy(toTarget);
      this.core.controls.update();
      this.cameraGlide = null;
    } else {
      this.cameraGlide = {
        t: 0,
        fromPos: this.core.camera.position.clone(),
        toPos,
        fromTarget: this.core.controls.target.clone(),
        toTarget
      };
    }
  }

  render(list, state, selectedItemId = null) {
    if (!list) return;
    const activeId = selectedItemId || list.items[0]?.id || null;
    this._ctx = { list, state, selectedItemId: activeId };

    const key = JSON.stringify({
      listId: list.id,
      len: list.items.length,
      track: this.trackMode,
      apps: list.items.map((it) => state.appearances[it.id])
    });

    if (key !== this.sceneKey) {
      this.sceneKey = key;
      this.rebuildConveyorScene(list, state);
    }

    this.renderHUD();
  }

  clearScene() {
    for (const grp of [this.rigGroup, this.slatsGroup, this.itemsGroup]) {
      while (grp.children.length) {
        const ch = grp.children[0];
        grp.remove(ch);
        if (ch.geometry && !ch.geometry.userData?.shared) ch.geometry.dispose?.();
        if (ch.material && !ch.material.userData?.shared) ch.material.dispose?.();
      }
    }
    this.slats = [];
    this.rollers = [];
    this.nodes = [];
    this.splineCurve = null;
  }

  /**
   * Sample `[x, y, z, yaw]` along whichever 3D conveyor topology is active!
   */
  sampleTrack(uRaw) {
    const u = ((uRaw % 1) + 1) % 1;
    if (this.trackMode === 'serpentine' && this.splineCurve) {
      const pt = this.splineCurve.getPointAt(u);
      const tan = this.splineCurve.getTangentAt(u);
      // Outward readable normal perpendicular to belt tangent
      const yaw = Math.atan2(tan.z, tan.x);
      return { x: pt.x, y: pt.y, z: pt.z, yaw };
    }

    const straightLen = 7.6;
    const turnRadius = 2.05;
    const p = sampleConveyorStadiumPose(u, straightLen, turnRadius);
    const y = this.trackMode === 'incline'
      ? 0.92 + ((p.x + 5.8) / 11.6) * 1.45
      : 0.85;
    return { x: p.x, y, z: p.z, yaw: p.yaw };
  }

  rebuildConveyorScene(list, state) {
    this.clearScene();
    this.scene.background = new THREE.Color('#060a13');
    this.scene.fog = new THREE.FogExp2('#060a13', 0.017);

    const darkSteel = new THREE.MeshPhysicalMaterial({ color: '#111827', roughness: 0.34, metalness: 0.82, clearcoat: 0.4 });
    const brassMat = new THREE.MeshPhysicalMaterial({ color: '#d4af37', roughness: 0.24, metalness: 0.90 });
    const slatDarkMat = new THREE.MeshPhysicalMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.68 });
    const slatAccentMat = new THREE.MeshPhysicalMaterial({ color: '#0284c7', roughness: 0.3, metalness: 0.72, emissive: new THREE.Color('#0ea5e9'), emissiveIntensity: 0.24 });

    // Showroom Reflective Floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(32, 22),
      new THREE.MeshPhysicalMaterial({ color: '#080d18', roughness: 0.25, metalness: 0.5, clearcoat: 0.6 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    this.rigGroup.add(floor);

    if (this.trackMode === 'serpentine') {
      // Closed 3-tier S-curve assembly conveyor spline
      const pts = [
        new THREE.Vector3(-4.6, 2.15, -1.6),
        new THREE.Vector3(0.0, 2.15, -1.6),
        new THREE.Vector3(4.6, 1.95, -0.8),
        new THREE.Vector3(4.2, 1.45, 0.35),
        new THREE.Vector3(0.0, 1.45, 0.35),
        new THREE.Vector3(-4.4, 1.25, 1.15),
        new THREE.Vector3(-4.0, 0.78, 2.15),
        new THREE.Vector3(0.0, 0.78, 2.15),
        new THREE.Vector3(4.6, 0.78, 2.15),
        new THREE.Vector3(5.2, 1.45, 0.0),
        new THREE.Vector3(4.6, 2.15, -1.6)
      ];
      // Exclude duplicate endpoint for closed CatmullRomCurve3
      this.splineCurve = new THREE.CatmullRomCurve3(pts.slice(0, -1), true, 'catmullrom', 0.35);

      const railGeo = new THREE.TubeGeometry(this.splineCurve, 140, 0.055, 8, true);
      const railMesh = new THREE.Mesh(railGeo, brassMat);
      railMesh.position.y = -0.08;
      this.rigGroup.add(railMesh);
    } else {
      // Stadium / Incline Heavy Industrial Brass & Steel Frame + Twin Drive Drums + Idler Rollers!
      const halfL = 3.8;
      const R = 2.05;
      for (const dx of [-halfL, halfL]) {
        const yEnd = this.trackMode === 'incline' ? (0.92 + ((dx + 5.8) / 11.6) * 1.45) : 0.85;
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.92, R * 0.92, 0.32, 40), brassMat);
        drum.position.set(dx, yEnd - 0.16, 0);
        this.rigGroup.add(drum);
        this.rollers.push(drum);

        const Hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, yEnd, 20), darkSteel);
        Hub.position.set(dx, yEnd * 0.5 - 0.08, 0);
        this.rigGroup.add(Hub);
      }

      // Spinning transverse idler rollers along front & back straights
      for (let k = -3; k <= 3; k++) {
        const rx = k * 1.1;
        const ry = this.trackMode === 'incline' ? (0.92 + ((rx + 5.8) / 11.6) * 1.45) : 0.85;
        for (const rz of [-R, R]) {
          const idler = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.72, 14), brassMat);
          idler.rotation.x = Math.PI / 2;
          idler.position.set(rx, ry - 0.10, rz);
          this.rigGroup.add(idler);
          this.rollers.push(idler);
        }
      }
    }

    // Front-Center Optical Inspection Gantry Arch (`检视龙门光拱`)
    const gateZ = this.trackMode === 'serpentine' ? 2.15 : 2.05;
    const gateY = this.trackMode === 'incline' ? 1.64 : 0.82;
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, gateY, gateZ);
    for (const gx of [-0.95, 0.95]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.95, 0.14), darkSteel);
      post.position.set(gx, 0.95, 0);
      gateGroup.add(post);
    }
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.12, 0.22), brassMat);
    crossBeam.position.set(0, 1.92, 0);
    this.gateArchMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.78 });
    const laserBar = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.035, 0.06), this.gateArchMat);
    laserBar.position.set(0, 1.84, 0);
    gateGroup.add(crossBeam, laserBar);
    this.rigGroup.add(gateGroup);

    // 60 Articulated 3D Conveyor Belt Slats marching continuously around the closed track!
    const slatCount = 60;
    const slatGeo = new THREE.BoxGeometry(0.32, 0.048, 0.74);
    slatGeo.userData.shared = true;
    for (let i = 0; i < slatCount; i++) {
      const baseU = i / slatCount;
      const slat = new THREE.Mesh(slatGeo, i % 5 === 0 ? slatAccentMat : slatDarkMat);
      slat.userData.baseU = baseU;
      this.slatsGroup.add(slat);
      this.slats.push(slat);
    }

    // Place every V2 3D Item on its own Magnetic Conveyor Pallet along the closed belt!
    const palletGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.075, 24);
    palletGeo.userData.shared = true;
    const count = Math.max(1, list.items.length);

    list.items.forEach((item, idx) => {
      const baseU = idx / count;
      const wrapper = new THREE.Group();
      wrapper.userData.itemId = item.id;

      const pallet = new THREE.Mesh(
        palletGeo,
        new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.26, metalness: 0.85, emissive: new THREE.Color('#38bdf8'), emissiveIntensity: 0.16 })
      );
      pallet.userData.itemId = item.id;

      const lockRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.52, 0.022, 10, 32),
        new THREE.MeshBasicMaterial({ color: '#fbbf24' })
      );
      lockRing.name = 'pallet-lock-ring';
      lockRing.rotation.x = Math.PI / 2;
      lockRing.position.y = 0.04;
      lockRing.visible = false;
      wrapper.add(pallet, lockRing);

      const carrier = buildStandaloneCarrierGroup(item, state.appearances[item.id], idx, false);
      carrier.position.y = 0.62;
      carrier.scale.setScalar(0.86);
      wrapper.add(carrier);

      this.itemsGroup.add(wrapper);
      this.nodes.push({
        item,
        baseU,
        wrapper,
        pallet,
        lockRing,
        group: carrier,
        curLift: 0
      });
    });

    this.updateBeltPositions(0, false);
  }

  updateBeltPositions(dt, reducedMotion) {
    // Smooth belt speed modulation: 0 on pause/lock, 0.22x on hover, full speed otherwise!
    let targetVel = 1.0;
    if (reducedMotion || this.paused || this.lockedItemId) {
      targetVel = 0.0;
    } else if (this.hoveredItemId) {
      targetVel = 0.22;
    }
    this.currentVelocityScale += (targetVel - this.currentVelocityScale) * Math.min(1, dt * 7.5 || 1);

    const speedMult = SPEED_TIERS[this.speedIdx] || 1.0;
    const deltaU = dt * 0.055 * speedMult * this.direction * this.currentVelocityScale;
    this.beltProgress = ((this.beltProgress + deltaU) % 1 + 1) % 1;

    // 1. March all 60 physical 3D belt slats & spin brass rollers
    for (const slat of this.slats) {
      const p = this.sampleTrack(slat.userData.baseU + this.beltProgress);
      slat.position.set(p.x, p.y - 0.025, p.z);
      slat.rotation.y = p.yaw;
    }
    for (const r of this.rollers) {
      if (r.geometry.parameters.height > 0.5) {
        r.rotation.z -= deltaU * Math.PI * 16;
      } else {
        r.rotation.y -= deltaU * Math.PI * 6;
      }
    }

    // 2. Advance all 3D Items on their pallets & detect whichever item is passing under the Front Optical Scanner Gate!
    let closestGateNode = null;
    let bestGateDist = Infinity;
    const gateZ = this.trackMode === 'serpentine' ? 2.15 : 2.05;

    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      const p = this.sampleTrack(n.baseU + this.beltProgress);
      const isLocked = n.item.id === this.lockedItemId;
      const isHovered = n.item.id === this.hoveredItemId;
      const wantLift = isLocked ? 0.44 : (isHovered ? 0.14 : 0);
      n.curLift += (wantLift - n.curLift) * Math.min(1, (dt || 0.016) * 8.5);

      n.wrapper.position.set(p.x, p.y + 0.04 + n.curLift, p.z);

      // Keep front-readable 3D carriers angled cleanly toward the viewer camera!
      const yawToCam = Math.atan2(this.core.camera.position.x - p.x, this.core.camera.position.z - p.z);
      n.group.rotation.y = isLocked ? (this.clock * 0.65) : yawToCam;
      const sc = isLocked ? 1.18 : (isHovered ? 0.94 : 0.86);
      n.group.scale.setScalar(sc);

      stepCarrierItemDynamics(n.group, this.clock, i, reducedMotion);

      const dGate = Math.hypot(p.x - 0, p.z - gateZ);
      if (dGate < bestGateDist) {
        bestGateDist = dGate;
        closestGateNode = n;
      }
    }

    const activeDisplayId = this.lockedItemId || closestGateNode?.item?.id || null;
    for (const n of this.nodes) {
      n.lockRing.visible = n.item.id === activeDisplayId;
    }

    if (closestGateNode && closestGateNode.item.id !== this.gateItemId && !this.lockedItemId) {
      this.gateItemId = closestGateNode.item.id;
      if (this._ctx) this._ctx.selectedItemId = this.gateItemId;
      this.renderHUD();
    }
  }

  renderHUD() {
    if (!this._ctx || !this.topHudEl || !this.bottomHudEl) return;
    const { list } = this._ctx;
    const focusId = this.lockedItemId || this.gateItemId || this._ctx.selectedItemId || list.items[0]?.id;
    const activeItem = list.items.find((x) => x.id === focusId) || list.items[0];
    const speedLabel = `${SPEED_TIERS[this.speedIdx]}×`;

    this.topHudEl.innerHTML = `
      <div class="s3d-pill-bar">
        ${TRACK_MODES.map((tm) => `
          <button type="button" class="s3d-btn ${this.trackMode === tm.id ? 'is-on' : ''}" data-conv-act="track" data-track="${tm.id}" title="${tm.label}传送带">
            ${tm.icon} ${tm.label}
          </button>
        `).join('')}
        <button type="button" class="s3d-btn ${this.paused ? 'is-on' : ''}" data-conv-act="toggle-pause" title="暂停 / 启动传送带">
          ${this.paused ? '▶ 启动' : '⏸ 运转'}
        </button>
        <button type="button" class="s3d-btn" data-conv-act="reverse" title="切换正反转方向">${this.direction > 0 ? '↻' : '↺'}</button>
        <button type="button" class="s3d-btn" data-conv-act="speed" title="切换传送速率">${speedLabel}</button>
        <button type="button" class="s3d-btn" data-conv-act="mix" title="混搭立体器物上带">🎲</button>
        <button type="button" class="s3d-btn" data-conv-act="reset-cam" title="视角归位">⟲</button>
      </div>
    `;

    this.bottomHudEl.innerHTML = activeItem ? `
      <div class="s3d-pill-bar">
        <span class="s3d-badge">${this.lockedItemId ? '📌 驻留检视' : '⛓ 龙门过检'}</span>
        <b style="color:#fef3c7;font-size:13px">${esc(activeItem.text)}</b>
        ${activeItem.subtitle ? `<span class="s3d-sub">· ${esc(activeItem.subtitle.slice(0, 26))}</span>` : ''}
      </div>
    ` : '';
  }

  animate(now) {
    if (!this.active) return;
    requestAnimationFrame(this.animate);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.clock += dt;

    if (this.cameraGlide) {
      this.cameraGlide.t = Math.min(1, this.cameraGlide.t + dt * 2.5);
      const ease = 1 - Math.pow(1 - this.cameraGlide.t, 3);
      this.core.camera.position.lerpVectors(this.cameraGlide.fromPos, this.cameraGlide.toPos, ease);
      this.core.controls.target.lerpVectors(this.cameraGlide.fromTarget, this.cameraGlide.toTarget, ease);
      if (this.cameraGlide.t >= 1) this.cameraGlide = null;
    }
    this.core.controls.update();

    const reducedMotion = Boolean(this._ctx?.state?.exhibition?.environment?.reducedMotion);
    stepGlobalMaterialDynamics(this.clock, reducedMotion);
    this.updateBeltPositions(dt, reducedMotion);

    if (this.gateArchMat && !reducedMotion) {
      this.gateArchMat.opacity = 0.58 + Math.sin(this.clock * 4.2) * 0.24;
    }

    this.core.renderer.render(this.scene, this.core.camera);
  }
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
