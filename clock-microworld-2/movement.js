(function (root) {
  'use strict';
  const T = root.THREE;
  const tau = Math.PI * 2;
  const linear = hex => new T.Color(hex).convertSRGBToLinear();
  const material = (hex, metalness, roughness, extra) =>
    new T.MeshPhysicalMaterial({ color: linear(hex), metalness, roughness, ...extra });

  function mesh(parent, geo, mat, x = 0, y = 0, z = 0, shadow = true) {
    const item = new T.Mesh(geo, mat);
    item.position.set(x, y, z);
    item.castShadow = shadow;
    item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  function box(parent, mat, x, y, z, w, h, d) {
    return mesh(parent, new T.BoxGeometry(w, h, d), mat, x, y, z);
  }
  function disc(parent, mat, x, y, z, r, h, sides = 72) {
    return mesh(parent, new T.CylinderGeometry(r, r, h, sides), mat, x, y, z);
  }
  function torus(parent, mat, x, y, z, r, thickness) {
    const item = mesh(parent, new T.TorusGeometry(r, thickness, 6, r > 1 ? 96 : 24), mat, x, y, z);
    item.rotation.x = -Math.PI / 2;
    return item;
  }
  function outline(parent, shape, mat, x, y, z, h, bevel = .035) {
    const geo = new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: !!bevel,
      bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 30 });
    const item = mesh(parent, geo, mat, x, y, z);
    item.rotation.x = -Math.PI / 2;
    return item;
  }
  function roundPath(r, Path = T.Shape) {
    const path = new Path();
    path.absarc(0, 0, r, 0, tau, Path === T.Path);
    return path;
  }
  function ring(parent, mat, x, y, z, r, inner, h) {
    const shape = roundPath(r);
    shape.holes.push(roundPath(inner, T.Path));
    return outline(parent, shape, mat, x, y, z, h, .028);
  }
  function random(seed) {
    return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  }
  function brushed(radial, stripes = false) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const ctx = c.getContext('2d');
    const rnd = random(radial ? 27 : 91);
    ctx.fillStyle = '#777';
    ctx.fillRect(0, 0, 512, 512);
    if (stripes) {
      for (let y = 0; y < 512; y++) {
        const g = Math.floor(104 + 44 * Math.cos(y * tau / 64));
        ctx.fillStyle = `rgb(${g},${g},${g})`;
        ctx.fillRect(0, y, 512, 1);
      }
    }
    for (let i = 0; i < 770; i++) {
      const tone = Math.floor(50 + rnd() * 155);
      ctx.strokeStyle = `rgba(${tone},${tone},${tone},${.14 + rnd() * .49})`;
      ctx.lineWidth = .3 + rnd() * 1.3;
      ctx.beginPath();
      if (radial) ctx.arc(256, 256, .5 + i * .45, 0, tau);
      else if (stripes) {
        const band = Math.floor(rnd() * 8), y = 6 + rnd() * 52;
        ctx.arc(256, band * 64 + y - 690, 690, Math.PI * .401, Math.PI * .599);
      } else { const y = rnd() * 512; ctx.moveTo(0, y); ctx.lineTo(512, y + 2); }
      ctx.stroke();
    }
    const tx = new T.CanvasTexture(c);
    if (!radial) {
      tx.wrapS = tx.wrapT = T.RepeatWrapping;
      tx.repeat.set(.22, .28);
    }
    tx.anisotropy = 8;
    return tx;
  }
  function perlage() {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#777';
    ctx.fillRect(0, 0, 512, 512);
    for (let row = -1; row <= 8; row++) for (let col = -1; col <= 8; col++) {
      const x = col * 64 + (row % 2) * 32, y = row * 64;
      for (let r = 36; r > 0; r -= 1.65) {
        const light = Math.round(120 + 37 * Math.cos(r * 2.3));
        ctx.strokeStyle = `rgb(${light},${light},${light})`;
        ctx.lineWidth = 1.24;
        ctx.beginPath();
        ctx.arc(x, y, r, .2, tau - .2);
        ctx.stroke();
      }
    }
    const tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(7, 7);
    tex.anisotropy = 8;
    return tex;
  }
  function createMovement(scene) {
    const jitter = random(1908);
    const grain = brushed(false, true);
    const grooves = brushed(true);
    const gilt = material(0xcfa24e, 1, .23);
    const brass = material(0xaa702c, .98, .32);
    const black = material(0x292a28, .65, .41);
    const steel = material(0xa9b2bd, .99, .35, { bumpMap: grain, bumpScale: .041, roughnessMap: grain });
    const brightSteel = material(0xc8d2da, 1, .14);
    const polish = material(0xe6ba65, 1, .13);
    const blue = material(0x244873, .96, .23, { clearcoat: .5, clearcoatRoughness: .22 });
    const ruby = material(0x8e0631, .05, .10, { transparent: true, opacity: .82,
      depthWrite: false, clearcoat: 1, emissive: linear(0xf11142), emissiveIntensity: .24 });
    const plate = material(0xa88648, .98, .46, { bumpMap: perlage(), bumpScale: .009 });
    const rim = material(0x514338, .97, .30);
    const barrel = material(0xc99642, 1, .32, { bumpMap: grooves, bumpScale: .026 });
    const turn = [];
    const sceneItems = new T.Group();
    scene.add(sceneItems);
    disc(sceneItems, rim, 0, -.63, 0, 11.8, .72, 144);
    disc(sceneItems, plate, 0, -.20, 0, 11.47, .42, 144);
    ring(sceneItems, brightSteel, 0, .03, 0, 11.76, 11.32, .19);
    torus(sceneItems, polish, 0, .235, 0, 11.56, .033);
    for (let i = 0; i < 6; i++) torus(sceneItems, brass, 0, .02, 0, 10.2 + i * .17, .009);

    function jewel(parent, x, y, z, r) {
      disc(parent, black, x, y, z, r * 1.17, .075, 30);
      torus(parent, gilt, x, y + .05, z, r * .89, r * .16);
      disc(parent, polish, x, y + .027, z, r * .77, .053, 24);
      const gem = mesh(parent, new T.IcosahedronGeometry(r * .87, 1), ruby, x, y + .079, z, false);
      gem.scale.y = .43;
      disc(parent, black, x, y + r * .37 + .079, z, r * .16, .013, 16);
    }
    function screw(parent, x, y, z, r, angle) {
      const group = new T.Group();
      parent.add(group);
      group.position.set(x, y, z);
      group.rotation.y = angle;
      disc(group, black, 0, 0, 0, r * 1.12, .065, 30);
      disc(group, blue, 0, .053, 0, r, .09, 32);
      torus(group, blue, 0, .098, 0, r * .91, r * .085);
      box(group, black, 0, .103, 0, r * 1.61, .008, r * .21);
    }
    function toothed(radius, teeth) {
      const s = new T.Shape(), pitch = tau / teeth, module = 2 * radius / teeth;
      const base = radius * Math.cos(Math.PI / 9), root = radius - 1.02 * module, tip = radius + .82 * module;
      const involute = r => {
        const t = Math.sqrt(Math.max(0, (r / base) ** 2 - 1));
        return t - Math.atan(t);
      };
      const flank = Array.from({ length: 4 }, (_, i) => {
        const r = Math.max(root, base) + (tip - Math.max(root, base)) * i / 3;
        return [pitch * .25 + involute(radius) - involute(r), r];
      });
      const profile = [[-pitch * .50, root], [-flank[0][0] - pitch * .045, root],
        ...flank.map(([a, r]) => [-a, r]), [0, tip], ...flank.slice().reverse(),
        [flank[0][0] + pitch * .045, root]];
      for (let i = 0; i < teeth; i++) {
        profile.forEach(([delta, r], j) => {
          const a = i * pitch + delta;
          s[i === 0 && j === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
        });
      }
      s.closePath();
      return s;
    }
    function gear(x, y, z, radius, teeth, speed, solid = false, phase = 0) {
      const group = new T.Group();
      group.position.set(x, y, z);
      sceneItems.add(group);
      const s = toothed(radius, teeth);
      s.holes.push(roundPath(radius * (solid ? .93 : .79), T.Path));
      outline(group, s, [gilt, brass], 0, -.10, 0, .17, .008);
      if (solid) {
        disc(group, gilt, 0, -.012, 0, radius * .95, .16);
        const face = mesh(group, new T.CircleGeometry(radius * .938, 108), barrel, 0, .075, 0, false);
        face.rotation.x = -Math.PI / 2;
      } else {
        for (let k = 0; k < 4; k++) {
          const crossing = new T.Shape();
          crossing.moveTo(-radius * .072, radius * .17);
          crossing.quadraticCurveTo(-radius * .03, radius * .49, -radius * .055, radius * .83);
          crossing.lineTo(radius * .055, radius * .83);
          crossing.quadraticCurveTo(radius * .03, radius * .49, radius * .072, radius * .17);
          crossing.closePath();
          const joint = new T.Group();
          group.add(joint);
          outline(joint, crossing, [gilt, polish], 0, -.049, 0, .10, .013);
          joint.rotation.y = k * tau / 4;
        }
      }
      torus(group, polish, 0, .075, 0, radius * (solid ? .925 : .813), .012);
      disc(group, gilt, 0, .027, 0, radius * .245, .21, 32);
      disc(group, brightSteel, 0, .151, 0, radius * .17, .064, 32);
      jewel(group, 0, .19, 0, radius * .099);
      turn.push({ group, speed, phase });
      return group;
    }
    gear(5.20, 1.27, -.66, 3.17, 108, .16, true);
    gear(1.05, 1.27, -2.47, 1.42, 48, -.36, false, .12);
    gear(-1.49, 1.27, -3.45, 1.30, 44, .39);
    gear(-4.08, 1.27, -4.03, 1.33, 45, -.38, true);
    gear(-5.92, .78, 3.15, 2.25, 76, -.21);
    gear(-2.44, .79, 4.32, 1.45, 49, .33, false, .1);
    gear(2.87, .67, 5.62, 1.18, 40, -.42);
    gear(5.60, .68, 6.43, 1.72, 58, .29, false, .07);

    function bridge(points, height, width, label) {
      const c = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, -z)));
      const left = [], right = [];
      for (let i = 0; i <= 36; i++) {
        const t = i / 36, p = c.getPoint(t), d = c.getTangent(t);
        const w = width * (.67 + .33 * Math.cos(t * tau) ** 2);
        left.push(new T.Vector2(p.x - d.z * w, p.z + d.x * w));
        right.push(new T.Vector2(p.x + d.z * w, p.z - d.x * w));
      }
      const shape = new T.Shape([...left, ...right.reverse()]);
      shape.closePath();
      outline(sceneItems, shape, [steel, brightSteel], 0, height, 0, .20, .059);
      for (const i of [0, points.length - 1]) {
        const [x, z] = points[i];
        disc(sceneItems, brass, x, height * .5, z, width * .35, height, 32);
        for (const y of [.08, height - .12]) {
          disc(sceneItems, rim, x, y, z, width * .49, .17, 32);
          torus(sceneItems, polish, x, y + .084, z, width * .458, .019);
        }
        screw(sceneItems, x, height + .249, z, width * .28, jitter() * tau);
      }
      const [x, z] = points[1];
      jewel(sceneItems, x, height + .244, z, width * .43);
      if (label) {
        const tex = document.createElement('canvas');
        tex.width = 512; tex.height = 128;
        const ctx = tex.getContext('2d');
        ctx.fillStyle = '#20232d'; ctx.textAlign = 'center'; ctx.font = '42px Georgia';
        ctx.fillText(label, 256, 80);
        const decal = mesh(sceneItems, new T.PlaneGeometry(width * 3.1, width * .78),
          new T.MeshBasicMaterial({ map: new T.CanvasTexture(tex), transparent: true, depthWrite: false }),
          x + width * .72, height + .202, z + width * .53, false);
        decal.rotation.x = -Math.PI / 2;
        decal.rotation.z = .45;
      }
    }
    bridge([[-9.2, -1.95], [-7.8, -4.2], [-5.50, -6.12], [-2.52, -6.38]], 2.87, .89, 'Atelier Minest');
    bridge([[-1.62, -8.6], [1.68, -6.46], [4.10, -6.8], [6.42, -5.65]], 2.50, .66);
    bridge([[7.59, -5.71], [8.33, -2.20], [9.03, .20], [9.20, 2.40]], 3.00, .69);
    bridge([[-9.76, .8], [-7.38, .26], [-5.85, 1.46], [-4.10, .96]], 2.51, .52);
    bridge([[-7.30, 7.55], [-5.38, 8.06], [-3.54, 8.12]], 1.76, .54);

    const bal = new T.Group();
    bal.position.set(-5.76, 2.14, -.32);
    sceneItems.add(bal);
    ring(bal, gilt, 0, 0, 0, 2.03, 1.80, .15);
    torus(bal, polish, 0, .19, 0, 1.97, .026);
    for (let i = 0; i < 3; i++) {
      const bar = new T.Group();
      bal.add(bar);
      bar.rotation.y = i * tau / 3;
      box(bar, gilt, 0, .02, .91, .13, .13, 1.83);
    }
    const spring = [];
    for (let i = 0; i < 330; i++) {
      const t = i / 329, theta = t * tau * 4.75, r = .17 + t * 1.2;
      spring.push(new T.Vector3(Math.cos(theta) * r, .29, Math.sin(theta) * r));
    }
    mesh(bal, new T.TubeGeometry(new T.CatmullRomCurve3(spring), 330, .024, 5, false), blue);
    jewel(bal, 0, .33, 0, .30);
    for (let i = 0; i < 12; i++) screw(bal, Math.cos(i * tau / 12) * 2.012, .17,
      Math.sin(i * tau / 12) * 2.012, .085, i * tau / 12);
    const fork = new T.Group();
    fork.position.set(-3.22, 1.62, -.33);
    sceneItems.add(fork);
    box(fork, steel, 0, .03, 0, .22, .12, 1.33);
    box(fork, steel, 0, .03, -.62, .77, .12, .16);
    jewel(fork, -.36, .13, -.63, .11);
    jewel(fork, .36, .13, -.63, .11);
    gear(-3.18, 1.12, -1.33, .64, 24, .72);

    const traffic = buildCity(sceneItems, jitter);
    for (let i = 0; i < 13; i++) {
      const a = i * tau / 13 + .2;
      screw(sceneItems, Math.cos(a) * 10.97, .20, Math.sin(a) * 10.97, .21, a);
    }
    return time => {
      for (const { group, speed, phase } of turn) group.rotation.y = phase + time * speed;
      bal.rotation.y = Math.sin(time * tau * 1.7) * .78;
      fork.rotation.y = Math.sin(time * tau * 1.7 + .7) * .27;
      traffic(time);
    };
  }

  function facade(floors, color, seed) {
    const colorMap = document.createElement('canvas'), emission = document.createElement('canvas');
    colorMap.width = emission.width = 64;
    colorMap.height = emission.height = 128;
    const wall = colorMap.getContext('2d'), light = emission.getContext('2d'), rnd = random(seed);
    wall.fillStyle = color;
    wall.fillRect(0, 0, 64, 128);
    light.fillStyle = '#000';
    light.fillRect(0, 0, 64, 128);
    for (let y = 2; y < 128; y += 5) {
      wall.fillStyle = y % 2 ? '#0002' : '#ffc78b27';
      wall.fillRect(0, y, 64, 1);
      for (let x = y % 2 ? 7 : 0; x < 64; x += 14) wall.fillRect(x, y, 1, 5);
    }
    for (let floor = 0; floor < floors; floor++) {
      const story = 116 / floors, y = 5 + floor * story;
      wall.fillStyle = '#cab186';
      wall.fillRect(0, y, 64, 2);
      for (const x of [10, 28, 46]) {
        wall.fillStyle = '#a99173';
        wall.fillRect(x - 2, y + 4, 12, story * .62);
        wall.fillStyle = '#181719';
        wall.fillRect(x, y + 5, 8, story * .52);
        if (rnd() > .41) {
          light.fillStyle = rnd() > .35 ? '#ffb55f' : '#ffc684';
          light.fillRect(x + 1, y + 6, 6, story * .42);
          light.fillStyle = '#151015';
          light.fillRect(x + 4, y + 6, 1, story * .42);
        }
      }
    }
    wall.fillStyle = '#b9a080';
    for (const x of [0, 62]) wall.fillRect(x, 0, 2, 128);
    const map = new T.CanvasTexture(colorMap), emissiveMap = new T.CanvasTexture(emission);
    map.encoding = emissiveMap.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map, roughness: .83, emissiveMap,
      emissive: 0xffddba, emissiveIntensity: .82 });
  }

  function buildCity(scene, rnd) {
    const facades = [facade(3, '#665448', 279), facade(5, '#83725f', 222), facade(7, '#51413c', 921)];
    const slate = material(0x242e31, .36, .64), copper = material(0x665444, .70, .47);
    const zinc = material(0x55595a, .57, .59), avenue = material(0x403326, .23, .80);
    const lamp = new T.MeshBasicMaterial({ color: linear(0xffb85c).multiplyScalar(2) });
    const cube = new T.BoxGeometry();
    const mansard = new T.CylinderGeometry(.36, Math.SQRT1_2, 1, 4);
    mansard.rotateY(Math.PI / 4);
    const gable = new T.CylinderGeometry(.575, .575, 1, 3, 1, false, Math.PI / 2);
    gable.rotateX(Math.PI / 2);
    gable.rotateZ(Math.PI / 2);
    const batches = new Map();
    function collect(mat, geo = cube, casts = true) {
      const positions = [];
      batches.set(positions, { mat, geo, casts });
      return positions;
    }
    const houses = facades.map(mat => collect(mat));
    const lowRoofs = collect(zinc), steepRoofs = collect(slate, gable), tallRoofs = collect(copper, mansard);
    const chimneys = collect(zinc), roads = collect(avenue, cube, false);
    const kept = (x, z) => [[5.2,-.66,3.3], [5.6,6.43,1.67], [2.87,5.62,1.13],
      [-5.92,3.15,2.19], [-2.44,4.32,1.44], [-5.76,-.32,1.7], [-4.08,-4.03,1.34],
      [-1.49,-3.45,1.25], [1.05,-2.47,1.33], [-3.18,-1.33,.65],
      [-9.2,-1.95,.39], [-2.52,-6.38,.44], [9.2,2.4,.35]]
      .every(([a,b,r]) => (x-a) ** 2 + (z-b) ** 2 > r * r);
    const pitch = .255, limit = 10.82;
    const isStreet = i => (i % 6) === 0;
    const lanes = [];
    for (let i = -42; i <= 42; i += 6) {
      const offset = i * pitch, length = 2 * Math.sqrt(limit ** 2 - offset ** 2);
      roads.push([offset, .012, 0, .171, .004, length], [0, .013, offset, length, .004, .171]);
      if (length > 1.6) lanes.push({ offset, length, alongX: false }, { offset, length, alongX: true });
    }
    for (let row = -42; row <= 42; row++) for (let col = -42; col <= 42; col++) {
      if (isStreet(row) || isStreet(col)) continue;
      const x = col * pitch + (rnd() - .5) * .032, z = row * pitch + (rnd() - .5) * .032;
      if (x * x + z * z > limit ** 2 || !kept(x, z) || rnd() < .06) continue;
      const kind = Math.floor(rnd() * 3), w = .131 + rnd() * .075, d = .13 + rnd() * .08;
      const h = (.16 + kind * .122 + rnd() * .115) * (Math.hypot(x + 1.8, z - 1.7) < 2.8 ? 1.27 : 1);
      const y = .025 + h;
      houses[kind].push([x, .018 + h / 2, z, w, h, d]);
      lowRoofs.push([x, y, z, w * 1.07, .013, d * 1.07]);
      if (kind === 0) steepRoofs.push([x, y + .026, z, w * 1.06, .063, d]);
      if (kind === 2) tallRoofs.push([x, y + .037, z, w, .075, d]);
      if (rnd() > .58) chimneys.push([x + w * .23, y + .048 + kind * .015, z - d * .24, .026, .055, .026]);
    }
    const object = new T.Object3D();
    function place(batch, i, [x,y,z,w,h,d]) {
      object.position.set(x,y,z);
      object.scale.set(w,h,d);
      object.updateMatrix();
      batch.setMatrixAt(i, object.matrix);
    }
    for (const [positions, { mat, geo, casts }] of batches) {
      const batch = new T.InstancedMesh(geo, mat, positions.length);
      if (facades.includes(mat)) batch.name = 'city buildings';
      batch.castShadow = casts;
      batch.receiveShadow = true;
      positions.forEach((p, i) => place(batch, i, p));
      scene.add(batch);
    }
    const routes = lanes.flatMap(lane => Array.from({ length: Math.ceil(lane.length / 4) }, () => ({
      ...lane, start: rnd(), speed: .15 + rnd() * .23, side: rnd() < .5 ? -1 : 1
    })));
    const lights = new T.InstancedMesh(cube, lamp, routes.length);
    lights.name = 'city traffic';
    lights.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(lights);
    return time => {
      routes.forEach(({ offset, length, alongX, start, speed, side }, i) => {
        const t = ((start + time * speed / length) % 1 + 1) % 1;
        const a = (t - .5) * length * side, b = offset + side * .045;
        const size = .024 * Math.min(1, t * 40, (1 - t) * 40);
        place(lights, i, [alongX ? a : b, .035, alongX ? b : a, alongX ? size * 2 : size, size, alongX ? size : size * 2]);
      });
      lights.instanceMatrix.needsUpdate = true;
    };
  }
  root.ClockMovement = { createMovement, material, box, mesh };
})(window);
