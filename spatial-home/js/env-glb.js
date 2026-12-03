/* Minest · Spatial Home — two rooms made from the interiors' GLBs (interiors-glb/assets, 2026-11-13):
   "kings-hall"  The King's Hall, Skokloster Castle (scan by Erik Lernestål, CC BY 4.0 — credited on screen)
   "victorian"   The Victorian Study (Minest's own rebuild: CC0 models from Poly Haven, tools/victorian-cc0)
   Each room gets an office corner with Spatial Home's own desk, chair, shelf and cabinet, so every thing keeps its usual
   place (the same anchor names as the other rooms); the EC–6 board stands on an easel. The rest of the hall is open to
   walk; what you cannot walk through comes from the model itself (triangles between knee and chest height, rasterised
   into a 20 cm grid once it has loaded — the same method as the walk-in viewer). The GLB loads in the background; the
   office corner is there at once. */
(function (root) {
  'use strict';
  var THREE = root.THREE, SR = root.SpatialRoom, PT = SR && SR.parts;
  if (!SR || !PT) return;

  function siteBase() {
    if (/^https?:$/.test(location.protocol)) return /\/spatial-home\//.test(location.pathname) ? '../' : '';
    return 'https://minest-app.vercel.app/';
  }
  var loaderP = null;
  function gltfLoader() {
    if (THREE.GLTFLoader && root.MeshoptDecoder) return Promise.resolve();
    function add(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = siteBase() + src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
    if (!loaderP) loaderP = Promise.all([THREE.GLTFLoader ? null : add('vendor/GLTFLoader.js'), root.MeshoptDecoder ? null : add('vendor/meshopt_decoder.js')]);   // the scans ship meshopt-compressed
    return loaderP;
  }
  /* 2026-11-26 打开快：模型的字节在房间一搭就开始下（或更早：开屏时 SpatialGLB.prefetch），不再等房间搭完、解码脚本 onload 之后 */
  var GLB_BYTES = root.MinestRenderRuntime.byteCache(root.MinestRenderRuntime.tier.modelCacheBytes), GLB_DEFS = {};
  function glbUrl(def) { return siteBase() + (def.lite && TEXCAP && TEXCAP <= 1024 ? def.lite : def.glb); }   // phones: the same model with its textures already at 1024² (a third of the bytes)
  function glbBytes(def) {
    var u = glbUrl(def);
    return GLB_BYTES.load(u, function () {
      return new Promise(function (res, rej) {
        var x = new XMLHttpRequest(); x.open('GET', u, true); x.responseType = 'arraybuffer';
        x.onload = function () { if ((x.status === 200 || x.status === 0) && x.response && x.response.byteLength) res(x.response); else rej(new Error('glb ' + x.status)); };
        x.onerror = function () { rej(new Error('glb network')); }; x.send();
      });
    });
  }
  var GLB_PENDING = 0;
  root.SpatialGLB = { prefetch: function (id) { var d = GLB_DEFS[id]; if (!d) return false; gltfLoader().catch(function () {}); glbBytes(d).catch(function () {}); return true; },
    warm: function () { gltfLoader().catch(function () {}); }, has: function (id) { return !!GLB_DEFS[id]; }, pending: function () { return GLB_PENDING > 0; },
    stats: GLB_BYTES.stats };
  function raw(attr, i, c) {
    var a = attr.isInterleavedBufferAttribute ? attr.data.array : attr.array, v = c === 0 ? attr.getX(i) : c === 1 ? attr.getY(i) : attr.getZ(i);
    if (!attr.normalized) return v;
    if (a instanceof Int16Array) return Math.max(v / 32767, -1); if (a instanceof Uint16Array) return v / 65535;
    if (a instanceof Int8Array) return Math.max(v / 127, -1); if (a instanceof Uint8Array) return v / 255; return v;
  }
  /* obstacles of a loaded model, in room coordinates: runs of blocked 20 cm cells → [x0, z0, x1, z1] boxes */
  function solidsOf(model, floorY, keepOut) {
    model.updateMatrixWorld(true);
    var CELL = 0.2, box = new THREE.Box3().setFromObject(model), x0 = box.min.x, z0 = box.min.z, nx = Math.ceil((box.max.x - x0) / CELL) + 1, nz = Math.ceil((box.max.z - z0) / CELL) + 1;
    var block = new Uint8Array(nx * nz), lo = floorY + 0.32, hi = floorY + 1.7, A = new THREE.Vector3();
    model.traverse(function (m) {
      if (!m.isMesh) return; var pos = m.geometry.attributes.position, idx = m.geometry.index, cnt = idx ? idx.count : pos.count, M = m.matrixWorld, P = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (var k = 0; k + 2 < cnt; k += 3) {
        for (var j = 0; j < 3; j++) { var i = idx ? idx.getX(k + j) : k + j; A.set(raw(pos, i, 0), raw(pos, i, 1), raw(pos, i, 2)).applyMatrix4(M); P[j * 3] = A.x; P[j * 3 + 1] = A.y; P[j * 3 + 2] = A.z; }
        var ymin = Math.min(P[1], P[4], P[7]), ymax = Math.max(P[1], P[4], P[7]); if (ymax < lo || ymin > hi) continue;
        var xa = Math.min(P[0], P[3], P[6]), xb = Math.max(P[0], P[3], P[6]), za = Math.min(P[2], P[5], P[8]), zb = Math.max(P[2], P[5], P[8]);
        if ((xb - xa) * (zb - za) > 2.5) continue;
        for (var gz = Math.floor((za - z0) / CELL); gz <= Math.floor((zb - z0) / CELL); gz++) for (var gx = Math.floor((xa - x0) / CELL); gx <= Math.floor((xb - x0) / CELL); gx++)
          if (gx >= 0 && gz >= 0 && gx < nx && gz < nz) block[gz * nx + gx] = 1;
      }
    });
    for (var e = 0; e < nx; e++) { block[e] = block[(nz - 1) * nx + e] = 1; } for (var f = 0; f < nz; f++) { block[f * nx] = block[f * nx + nx - 1] = 1; }
    var out = [];
    for (var z = 0; z < nz; z++) {
      var run = -1;
      for (var x = 0; x <= nx; x++) {
        var b = x < nx && block[z * nx + x];
        if (b && run < 0) run = x;
        if (!b && run >= 0) {
          var r = [x0 + run * CELL, z0 + z * CELL, x0 + x * CELL, z0 + (z + 1) * CELL];
          if (!keepOut || !(r[2] > keepOut[0] && r[0] < keepOut[2] && r[3] > keepOut[1] && r[1] < keepOut[3])) out.push(r);   // the office corner is ours
          run = -1;
        }
      }
    }
    return { solids: out, box: box };
  }
  /* an easel for the board (the hall has no wall where the board should hang) */
  function easel(g, x, z, ry) {
    var e = new THREE.Group(); e.position.set(x, 0, z); e.rotation.y = ry || 0; g.add(e);
    var wood = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.6 }), brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.35, metalness: 0.8 });
    function b(m, px, py, pz, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(px, py, pz); k.castShadow = true; e.add(k); return k; }
    [-1.12, 1.12].forEach(function (dx) { b(wood, dx, 1.25, -0.06, 0.07, 2.5, 0.07).rotation.x = 0.06; b(wood, dx, 0.03, -0.06, 0.12, 0.06, 0.5); });
    b(wood, 0, 0.86, -0.18, 2.3, 0.05, 0.16); b(wood, 0, 2.42, 0, 2.4, 0.08, 0.08); b(brass, 0, 2.42, -0.05, 0.1, 0.1, 0.1);
    return e;
  }

  /* take the scanned furniture out of the room mesh (it is fused in, full of holes): drop every triangle whose centre
     falls in a cut box [x0, y0, z0, x1, y1, z1] (room coordinates) — the floor under it stays */
  function cut(model, boxes) {
    if (!boxes || !boxes.length) return; model.updateMatrixWorld(true);
    var A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), q7 = boxes.some(function (q) { return q[6]; });
    model.traverse(function (m) {
      if (!m.isMesh) return; if (!m.geometry.index) { var nIdx = []; for (var ii = 0; ii < m.geometry.attributes.position.count; ii++) nIdx.push(ii); m.geometry.setIndex(nIdx); }
      var g = m.geometry, pos = g.attributes.position, idx = g.index, M = m.matrixWorld, keep = [];
      var get = function (i, v) { return v.set(raw(pos, i, 0), raw(pos, i, 1), raw(pos, i, 2)).applyMatrix4(M); };
      for (var k = 0; k + 2 < idx.count; k += 3) {
        var a = idx.getX(k), b = idx.getX(k + 1), c = idx.getX(k + 2); get(a, A); get(b, B); get(c, C);
        var x = (A.x + B.x + C.x) / 3, y = (A.y + B.y + C.y) / 3, z = (A.z + B.z + C.z) / 3;
        var e = q7 ? Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) : 0;
        if (boxes.some(function (q) { return x > q[0] && x < q[3] && y > q[1] && y < q[4] && z > q[2] && z < q[5] && !(q[6] && e > q[6]); })) continue;   // q[6]: only pieces smaller than this (keeps the wall behind a bookcase)
        keep.push(a, b, c);
      }
      if (keep.length !== idx.count) { g = m.geometry = g.clone(); g.setIndex(keep); }   // on its own copy: a model's rooms share one geometry (the study's four quadrants do) — cutting the shared one cut all four
    });
  }
  /* Subtract a box from triangles, splitting boundary-crossing faces and interpolating UVs.
     Unlike centroid cuts, this opens large wall panels as well as shelf boards. */
  function carveNiches(model, boxes) {
    model.updateMatrixWorld(true);
    model.traverse(function (m) {
      if (!m.isMesh || !m.geometry.attributes.position) return;
      var src=m.geometry, attrs=Object.keys(src.attributes), pos=src.attributes.position, idx=src.index;
      var bounds=new THREE.Box3().setFromObject(m);
      var cuts=boxes.filter(function(q){return bounds.intersectsBox(new THREE.Box3(new THREE.Vector3(q[0],q[1],q[2]),new THREE.Vector3(q[3],q[4],q[5])));});
      if (!cuts.length) return;
      var out={}, groups=[], cursor=0, changed=false;
      attrs.forEach(function(k){out[k]=[];});
      function vertex(i){var a={};attrs.forEach(function(k){var at=src.attributes[k],v=[];for(var c=0;c<at.itemSize;c++){var v0=at.isInterleavedBufferAttribute?at.data.array[i*at.data.stride+at.offset+c]:at.array[i*at.itemSize+c];if(at.normalized){var ar=at.isInterleavedBufferAttribute?at.data.array:at.array;if(ar instanceof Int16Array)v0=Math.max(-1,v0/32767);else if(ar instanceof Uint16Array)v0/=65535;else if(ar instanceof Int8Array)v0=Math.max(-1,v0/127);else if(ar instanceof Uint8Array)v0/=255;}v.push(v0);}a[k]=v;});a.world=new THREE.Vector3().fromArray(a.position).applyMatrix4(m.matrixWorld).toArray();return a;}
      function mix(a,b,t){var v={};attrs.concat(['world']).forEach(function(k){v[k]=a[k].map(function(x,c){return x+(b[k][c]-x)*t;});});return v;}
      function partition(poly,axis,limit,sign){var inside=[],outside=[];for(var i=0;i<poly.length;i++){var a=poly[i],b=poly[(i+1)%poly.length],da=(a.world[axis]-limit)*sign,db=(b.world[axis]-limit)*sign,ia=da>=0,ib=db>=0;(ia?inside:outside).push(a);if(ia!==ib){var v=mix(a,b,da/(da-db));inside.push(v);outside.push(v);}}return [inside,outside];}
      function subtract(poly,q){var planes=[[0,q[0],1],[0,q[3],-1],[1,q[1],1],[1,q[4],-1],[2,q[2],1],[2,q[5],-1]],rem=poly,kept=[];for(var j=0;j<6&&rem.length>=3;j++){var p=planes[j],s=partition(rem,p[0],p[1],p[2]);if(s[1].length>=3)kept.push(s[1]);rem=s[0];}if(rem.length>=3)changed=true;return kept;}
      function emit(poly,mat){for(var j=1;j+1<poly.length;j++){[poly[0],poly[j],poly[j+1]].forEach(function(v){attrs.forEach(function(k){Array.prototype.push.apply(out[k],v[k]);});});var last=groups[groups.length-1];if(last&&last.materialIndex===mat)last.count+=3;else groups.push({start:cursor,count:3,materialIndex:mat});cursor+=3;}}
      var count=idx?idx.count:pos.count;
      for(var i=0;i+2<count;i+=3){var tri=[vertex(idx?idx.getX(i):i),vertex(idx?idx.getX(i+1):i+1),vertex(idx?idx.getX(i+2):i+2)],polys=[tri];cuts.forEach(function(q){var next=[];polys.forEach(function(p){var lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];p.forEach(function(v){for(var a=0;a<3;a++){lo[a]=Math.min(lo[a],v.world[a]);hi[a]=Math.max(hi[a],v.world[a]);}});if(hi[0]<=q[0]||lo[0]>=q[3]||hi[1]<=q[1]||lo[1]>=q[4]||hi[2]<=q[2]||lo[2]>=q[5])next.push(p);else Array.prototype.push.apply(next,subtract(p,q));});polys=next;});var sg=src.groups.find(function(gr){return i>=gr.start&&i<gr.start+gr.count;}),mat=sg?sg.materialIndex:0;polys.forEach(function(p){emit(p,mat);});}
      if(!changed)return;
      var dst=new THREE.BufferGeometry();attrs.forEach(function(k){dst.setAttribute(k,new THREE.Float32BufferAttribute(out[k],src.attributes[k].itemSize));});groups.forEach(function(g){dst.addGroup(g.start,g.count,g.materialIndex);});dst.computeBoundingBox();dst.computeBoundingSphere();m.geometry=dst;
    });
  }
  /* a twin of one bookcase bay (2026-11-19, the user: "the secret door must not look like a door"): every visible
     triangle of the room inside box q, clipped to it, in world space, moved dz along z and mirrored about the bay's
     middle (so it is not the bay beside it again). The rotating bookcase wears it as its face. */
  function liftBay(holder, q, dz) {
    holder.updateMatrixWorld(true);
    var out = new THREE.Group(), zc = (q[2] + q[5]) / 2, qb = new THREE.Box3(new THREE.Vector3(q[0], q[1], q[2]), new THREE.Vector3(q[3], q[4], q[5]));
    var A = new THREE.Vector3(), N = new THREE.Vector3(), nm = new THREE.Matrix3();
    holder.traverse(function (m) {
      if (!m.isMesh || !m.geometry || !m.geometry.attributes.position || !m.material || Array.isArray(m.material) && !m.geometry.groups.length) return;
      for (var o = m; o; o = o.parent) if (!o.visible) return;
      if (!m.isInstancedMesh) { if (new THREE.Box3().setFromObject(m).intersectsBox(qb)) lift(m, m.matrixWorld, null, m.material); return; }
      /* the shelves' own books are instanced: each one is lifted alone, its instance colour baked into its vertices */
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      var IM = new THREE.Matrix4(), W = new THREE.Matrix4(), col = new THREE.Color(), mat = null;
      for (var n = 0; n < m.count; n++) {
        m.getMatrixAt(n, IM); W.multiplyMatrices(m.matrixWorld, IM);
        if (!m.geometry.boundingBox.clone().applyMatrix4(W).intersectsBox(qb)) continue;
        if (m.instanceColor) { m.getColorAt(n, col); if (!mat) { mat = m.material.clone(); mat.vertexColors = true; } }
        lift(m, W.clone(), m.instanceColor ? col.clone() : null, mat || m.material, m.geometry.attributes.aCol ? m.geometry.attributes.aCol.getX(n) : null);   // a book's spine column, baked into its UVs
      }
    });
    function lift(m, MW, tint, material, ucol) {
      var src = m.geometry, pos = src.attributes.position, nrm = src.attributes.normal, uv = src.attributes.uv, idx = src.index, multi = Array.isArray(material);
      nm.getNormalMatrix(MW);
      var P = [], NN = [], UV = [], groups = [], cursor = 0;
      function vtx(i) { A.set(raw(pos, i, 0), raw(pos, i, 1), raw(pos, i, 2)).applyMatrix4(MW); var v = { w: [A.x, A.y, A.z] };
        if (nrm) { N.set(raw(nrm, i, 0), raw(nrm, i, 1), raw(nrm, i, 2)).applyMatrix3(nm).normalize(); v.n = [N.x, N.y, N.z]; }
        if (uv) v.u = [raw(uv, i, 0), raw(uv, i, 1)]; return v; }
      function mix(a, b, t) { var v = { w: a.w.map(function (x, c) { return x + (b.w[c] - x) * t; }) }; if (a.n) v.n = a.n.map(function (x, c) { return x + (b.n[c] - x) * t; }); if (a.u) v.u = a.u.map(function (x, c) { return x + (b.u[c] - x) * t; }); return v; }
      function keep(poly, axis, limit, sign) { var r = []; for (var i = 0; i < poly.length; i++) { var a = poly[i], b = poly[(i + 1) % poly.length], da = (a.w[axis] - limit) * sign, db = (b.w[axis] - limit) * sign; if (da >= 0) r.push(a); if ((da >= 0) !== (db >= 0)) r.push(mix(a, b, da / (da - db))); } return r; }
      var count = idx ? idx.count : pos.count;
      for (var i = 0; i + 2 < count; i += 3) {
        var poly = [vtx(idx ? idx.getX(i) : i), vtx(idx ? idx.getX(i + 1) : i + 1), vtx(idx ? idx.getX(i + 2) : i + 2)];
        var planes = [[0, q[0], 1], [0, q[3], -1], [1, q[1], 1], [1, q[4], -1], [2, q[2], 1], [2, q[5], -1]];
        for (var j = 0; j < 6 && poly.length >= 3; j++) poly = keep(poly, planes[j][0], planes[j][1], planes[j][2]);
        if (poly.length < 3) continue;
        var sg = multi ? src.groups.find(function (gr) { return i >= gr.start && i < gr.start + gr.count; }) : null, mat = sg ? sg.materialIndex : 0;
        for (var k = 1; k + 1 < poly.length; k++) [poly[0], poly[k + 1], poly[k]].forEach(function (v) {   // mirrored, so the winding turns round
          P.push(v.w[0], v.w[1], 2 * zc - v.w[2] + dz); if (v.n) NN.push(v.n[0], v.n[1], -v.n[2]); if (v.u) UV.push(ucol === null || ucol === undefined ? v.u[0] : (v.u[0] + ucol) / BOOK_N, v.u[1]);
          var last = groups[groups.length - 1]; if (last && last.materialIndex === mat) last.count++; else groups.push({ start: cursor, count: 1, materialIndex: mat }); cursor++;
        });
      }
      if (!P.length) return;
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      if (NN.length === P.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); else g.computeVertexNormals();
      if (uv && UV.length * 3 === P.length * 2) g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
      if (multi) groups.forEach(function (gr) { g.addGroup(gr.start, gr.count, gr.materialIndex); });
      if (tint) { var C3 = new Float32Array(P.length); for (var t = 0; t < P.length; t += 3) { C3[t] = tint.r; C3[t + 1] = tint.g; C3[t + 2] = tint.b; } g.setAttribute('color', new THREE.BufferAttribute(C3, 3)); }
      g.computeBoundingBox(); g.computeBoundingSphere();
      var c = new THREE.Mesh(g, material); c.castShadow = m.castShadow; c.receiveShadow = true; c.name = 'twin:' + (m.name || ''); out.add(c);
    }
    return out;
  }
  /* window glass out of a scan: inside each box, drop only the triangles whose texture is near-white (the blown-out
     glass and sheers); the frames and glazing bars, darker, stay — the view outside then shows through */
  function cutGlass(model, boxes, thr) {
    if (!boxes || !boxes.length) return; model.updateMatrixWorld(true);
    var A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), cv = document.createElement('canvas'), cx = cv.getContext('2d');
    model.traverse(function (m) {
      if (!m.isMesh || !m.geometry.index || !m.material || !m.material.map || !m.material.map.image || !m.geometry.attributes.uv) return;
      var g = m.geometry, pos = g.attributes.position, uv = g.attributes.uv, idx = g.index, M = m.matrixWorld, keep = [], img = m.material.map.image, D = null, w = 0, h = 0, fy = m.material.map.flipY;
      var get = function (i, v) { return v.set(raw(pos, i, 0), raw(pos, i, 1), raw(pos, i, 2)).applyMatrix4(M); };
      for (var k = 0; k + 2 < idx.count; k += 3) {
        var a = idx.getX(k), b = idx.getX(k + 1), c = idx.getX(k + 2); get(a, A); get(b, B); get(c, C);
        var x = (A.x + B.x + C.x) / 3, y = (A.y + B.y + C.y) / 3, z = (A.z + B.z + C.z) / 3;
        if (boxes.some(function (q) { return x > q[0] && x < q[3] && y > q[1] && y < q[4] && z > q[2] && z < q[5]; })) {
          if (!D) { w = Math.max(1, img.width / 4 | 0); h = Math.max(1, img.height / 4 | 0); cv.width = w; cv.height = h; cx.drawImage(img, 0, 0, w, h); D = cx.getImageData(0, 0, w, h).data; }
          var u = (raw(uv, a, 0) + raw(uv, b, 0) + raw(uv, c, 0)) / 3, v = (raw(uv, a, 1) + raw(uv, b, 1) + raw(uv, c, 1)) / 3;
          var px = Math.min(w - 1, Math.max(0, (u % 1) * w | 0)), py = Math.min(h - 1, Math.max(0, ((fy ? 1 - v : v) % 1) * h | 0)), o = (py * w + px) * 4;
          if ((D[o] + D[o + 1] + D[o + 2]) / 3 >= thr) continue;
        }
        keep.push(a, b, c);
      }
      if (keep.length !== idx.count) { g = m.geometry = g.clone(); g.setIndex(keep); }   // on its own copy: a model's rooms share one geometry (the study's four quadrants do) — cutting the shared one cut all four
    });
  }
  /* the royal garden outside the King's Hall windows (both sides): a sky, lawns, a broderie parterre with box hedges,
     topiary and a fountain, a canal between avenues of trees, bosquets, a rotunda at the end, woods on the horizon */
  function royalGarden(holder) {
    var root = new THREE.Group(), side = new THREE.Group(), G = -4.5, mats = [];   // the hall is on the upper floor: the garden is seen from above
    function L(h) { return new THREE.Color(h).convertSRGBToLinear(); }
    function lam(h, o) { var m = new THREE.MeshLambertMaterial(Object.assign({ color: L(h) }, o || {})); m.userData.base = m.color.clone(); mats.push(m); return m; }
    function cvs(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
    var skyT = cvs(8, 512, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3f78c0'); g.addColorStop(0.38, '#86b4e0'); g.addColorStop(0.5, '#e4edf2'); g.addColorStop(1, '#cfd8c8'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    var skyM = new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, depthWrite: false, fog: false }); skyM.userData.base = new THREE.Color(1, 1, 1); mats.push(skyM);
    var sky = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 16), skyM); sky.renderOrder = -10; root.add(sky);
    var cl = cvs(1024, 256, function (x, w, h) { for (var i = 0; i < 70; i++) { var px = Math.random() * w, py = 40 + Math.random() * 150, r = 20 + Math.random() * 50, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(px, py, r * 1.8, r * 0.6, 0, 0, 6.3); x.fill(); } });
    cl.wrapS = THREE.RepeatWrapping; var clM = new THREE.MeshBasicMaterial({ map: cl, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false }); clM.userData.base = new THREE.Color(1, 1, 1); mats.push(clM);
    var clouds = new THREE.Mesh(new THREE.CylinderGeometry(300, 300, 90, 32, 1, true), clM); clouds.position.y = 70; clouds.renderOrder = -9; root.add(clouds);
    var grassT = cvs(128, 128, function (x, w, h) { x.fillStyle = '#6b9a44'; x.fillRect(0, 0, w, h); for (var i = 0; i < 1600; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(40,80,30,.25)' : 'rgba(150,190,90,.25)'; x.fillRect(Math.random() * w, Math.random() * h, 1, 2); } });
    grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(160, 160);
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(640, 640), lam(0xffffff, { map: grassT })); ground.rotation.x = -Math.PI / 2; ground.position.y = G; root.add(ground);
    /* one side's garden, built toward −z, then mirrored to the south windows */
    var parT = cvs(1024, 1024, function (x, w, h) {
      x.fillStyle = '#d6cbb0'; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 6000; i++) { x.fillStyle = 'rgba(120,105,80,' + Math.random() * 0.2 + ')'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      function quad() {
        x.fillStyle = '#4c7a34'; x.fillRect(60, 60, 380, 380); x.fillStyle = '#d6cbb0'; x.fillRect(80, 80, 340, 340);
        x.strokeStyle = '#2f5a24'; x.lineWidth = 16; x.lineCap = 'round';
        for (var k = 0; k < 2; k++) { x.save(); if (k) { x.translate(500, 0); x.scale(-1, 1); }
          x.beginPath(); x.moveTo(250, 120); x.bezierCurveTo(140, 120, 120, 220, 190, 250); x.bezierCurveTo(250, 280, 230, 340, 160, 360); x.stroke();
          x.beginPath(); x.arc(150, 170, 34, 0.4, 5.6); x.stroke(); x.beginPath(); x.arc(170, 330, 26, 3.6, 2.6 + 6.28); x.stroke(); x.restore(); }
        x.fillStyle = '#b0303a'; for (var j = 0; j < 40; j++) { x.beginPath(); x.arc(92 + j * 8.2, 92, 4, 0, 6.3); x.arc(92 + j * 8.2, 408, 4, 0, 6.3); x.fill(); }
        x.fillStyle = '#4c7a34'; x.beginPath(); x.arc(250, 250, 40, 0, 6.3); x.fill(); x.fillStyle = '#d9a0b0'; x.beginPath(); x.arc(250, 250, 26, 0, 6.3); x.fill();
      }
      [[0, 0], [512, 0], [0, 512], [512, 512]].forEach(function (q) { x.save(); x.translate(q[0], q[1]); quad(); x.restore(); });
      x.fillStyle = '#d6cbb0'; x.beginPath(); x.arc(512, 512, 110, 0, 6.3); x.fill();
    });
    parT.anisotropy = 8;
    var parterre = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), lam(0xffffff, { map: parT })); parterre.rotation.x = -Math.PI / 2; parterre.position.set(0, G + 0.02, -34); side.add(parterre);
    var gravel = lam(0xd6cbb0), stone = lam(0xe8e2d4), water = new THREE.MeshLambertMaterial({ color: L(0x7aa8c8), transparent: true, opacity: 0.92 }); water.userData.base = water.color.clone(); mats.push(water);
    var walk = new THREE.Mesh(new THREE.PlaneGeometry(44, 3), gravel); walk.rotation.x = -Math.PI / 2; walk.position.set(0, G + 0.015, -11); side.add(walk);   // the walk along the façade
    var axis = new THREE.Mesh(new THREE.PlaneGeometry(8, 30), gravel); axis.rotation.x = -Math.PI / 2; axis.position.set(0, G + 0.015, -68); side.add(axis);
    var canal = new THREE.Mesh(new THREE.PlaneGeometry(14, 110), water); canal.rotation.x = -Math.PI / 2; canal.position.set(0, G + 0.03, -138); side.add(canal);
    var rim = lam(0xe8e2d4); [[-7.3, 0], [7.3, 0]].forEach(function (q) { var r = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.35, 110), rim); r.position.set(q[0], G + 0.17, -138); side.add(r); });
    /* the fountain in the parterre's heart */
    var f = new THREE.Group(); f.position.set(0, G, -34); side.add(f);
    var basin = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.6, 40, 1, true), stone); basin.position.y = 0.3; f.add(basin);
    var wd = new THREE.Mesh(new THREE.CircleGeometry(4.15, 40), water); wd.rotation.x = -Math.PI / 2; wd.position.y = 0.45; f.add(wd);
    var tier = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.35, 0.6], [0.3, 1.2], [1.4, 1.5], [1.5, 1.65], [0.3, 1.7], [0.2, 2.4], [0.7, 2.6], [0.75, 2.7], [0.15, 2.75], [0.1, 3.3], [0, 3.4]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 24), stone); f.add(tier);
    var jetM = new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.55, depthWrite: false }); jetM.userData.base = jetM.color.clone(); mats.push(jetM);
    var jet = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.4, 12, 1, true), jetM); jet.position.y = 4.4; jet.rotation.x = Math.PI; f.add(jet);
    /* box hedges round the parterre, cone topiary on its corners and edges */
    var hedgeM = lam(0x2f5a28), hb = [];
    [[0, -14, 40.6, 0.7], [0, -54, 40.6, 0.7], [-20, -34, 0.7, 40.6], [20, -34, 0.7, 40.6]].forEach(function (q) { hb.push(q); });
    hb.forEach(function (q) { var m = new THREE.Mesh(new THREE.BoxGeometry(q[2], 0.8, q[3]), hedgeM); m.position.set(q[0], G + 0.4, q[1]); side.add(m); });
    var topi = [], tr = [];
    for (var i = 0; i <= 8; i++) { var t = -20 + i * 5; topi.push([t, -14], [t, -54], [-20, -14 - i * 5], [20, -14 - i * 5]); }
    var coneG = new THREE.ConeGeometry(0.75, 2.6, 10), cones = new THREE.InstancedMesh(coneG, lam(0x2a5224), topi.length), M4 = new THREE.Matrix4();
    topi.forEach(function (q, k) { M4.makeTranslation(q[0], G + 1.3 + 0.4, q[1]); cones.setMatrixAt(k, M4); }); side.add(cones);
    /* avenues of clipped limes along the canal, bosquets behind them */
    for (var z = -16; z > -196; z -= 7) { tr.push([-26, z, 1], [26, z, 1], [-33, z - 3.5, 1], [33, z - 3.5, 1]); }
    for (var b = 0; b < 240; b++) { var bx = (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 60), bz = -12 - Math.random() * 180; tr.push([bx, bz, 0.8 + Math.random() * 0.6]); }
    var crownG = new THREE.SphereGeometry(3.2, 12, 8), trunkG = new THREE.CylinderGeometry(0.35, 0.45, 4, 6);
    var crowns = new THREE.InstancedMesh(crownG, lam(0xffffff), tr.length), trunks = new THREE.InstancedMesh(trunkG, lam(0x4a3626), tr.length), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), P3 = new THREE.Vector3(), col = new THREE.Color();
    tr.forEach(function (q, k) { var sc = q[2]; P3.set(q[0], G + 4 * sc + 2.4 * sc, q[1]); S3.set(sc, sc * 1.1, sc); M4.compose(P3, Q, S3); crowns.setMatrixAt(k, M4); col.setHSL(0.27 + Math.random() * 0.06, 0.45, 0.22 + Math.random() * 0.1).convertSRGBToLinear(); crowns.setColorAt(k, col);
      P3.set(q[0], G + 2 * sc, q[1]); S3.set(sc, sc, sc); M4.compose(P3, Q, S3); trunks.setMatrixAt(k, M4); });
    side.add(crowns); side.add(trunks);
    /* the rotunda at the canal's end */
    var rot = new THREE.Group(); rot.position.set(0, G, -200); side.add(rot);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.4, 1, 32), stone); base.position.y = 0.5; rot.add(base);
    for (var c = 0; c < 12; c++) { var a = c / 12 * Math.PI * 2, colm = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 7, 12), stone); colm.position.set(Math.cos(a) * 6, 4.5, Math.sin(a) * 6); rot.add(colm); }
    var ent = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 1.2, 32), stone); ent.position.y = 8.6; rot.add(ent);
    var dome = new THREE.Mesh(new THREE.SphereGeometry(6.6, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam(0x6f8f88)); dome.position.y = 9.2; rot.add(dome);
    var lan = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 2, 12), stone); lan.position.y = 16.4; rot.add(lan);
    /* woods all round the horizon */
    var ring = []; for (var r = 0; r < 420; r++) { var ra = Math.random() * Math.PI * 2, rr = 215 + Math.random() * 60; ring.push([Math.cos(ra) * rr, Math.sin(ra) * rr, 2 + Math.random() * 2]); }
    var woods = new THREE.InstancedMesh(crownG, lam(0xffffff), ring.length);
    ring.forEach(function (q, k) { P3.set(q[0], G + 4 * q[2], q[1]); S3.set(q[2], q[2] * 1.2, q[2]); M4.compose(P3, Q, S3); woods.setMatrixAt(k, M4); col.setHSL(0.28 + Math.random() * 0.05, 0.35, 0.2 + Math.random() * 0.08).convertSRGBToLinear(); woods.setColorAt(k, col); });
    root.add(woods);
    root.add(side); var south = side.clone(); south.rotation.y = Math.PI; south.position.z = -3.9; root.add(south);   // the south windows look on a mirror garden (walls at −8.7 and +4.8)
    root.traverse(function (o) { o.castShadow = false; o.receiveShadow = false; });
    holder.add(root);
    return { jet: jet, north: side, south: south, set: function (light, dusk) { var k = 0.12 + 0.88 * light; mats.forEach(function (m) { m.color.copy(m.userData.base).multiplyScalar(k); if (dusk > 0.05) m.color.lerp(new THREE.Color(1, 0.62, 0.42).multiply(m.userData.base), dusk * 0.35); }); } };
  }
  /* the surfaces of an outside model that things can stand on — so Spatial Home's things can be set out on it, not only
     on our own furniture: every horizontal face between 0.2 m and 2.3 m (table tops, cabinets, sills, mantels, shelves)
     plus one floor plane, as an invisible mesh the placing ray looks at (far fewer triangles than the model itself) */
  function surfacesOf(model, walk) {
    model.updateMatrixWorld(true);
    var A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(), out = [];
    model.traverse(function (m) {
      if (!m.isMesh || !m.visible) return; var pos = m.geometry.attributes.position, idx = m.geometry.index, cnt = idx ? idx.count : pos.count, M = m.matrixWorld;
      var get = function (k, v) { var i = idx ? idx.getX(k) : k; return v.set(raw(pos, i, 0), raw(pos, i, 1), raw(pos, i, 2)).applyMatrix4(M); };
      for (var k = 0; k + 2 < cnt; k += 3) {
        get(k, A); get(k + 1, B); get(k + 2, C); var y = (A.y + B.y + C.y) / 3; if (y < 0.2 || y > 2.3) continue;
        e1.subVectors(B, A); e2.subVectors(C, A); n.crossVectors(e1, e2); var L = n.length(); if (L < 2e-4 || Math.abs(n.y / L) < 0.82) continue;
        out.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z);
      }
    });
    var mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), grp = new THREE.Group(); grp.name = 'surfaces';
    if (out.length) { var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); geo.computeBoundingSphere(); var sm = new THREE.Mesh(geo, mat); sm.visible = false; grp.add(sm); }
    var fl = new THREE.Mesh(new THREE.PlaneGeometry(walk[2] - walk[0], walk[3] - walk[1]), mat); fl.rotation.x = -Math.PI / 2; fl.position.set((walk[0] + walk[2]) / 2, 0.001, (walk[1] + walk[3]) / 2); fl.visible = false; grp.add(fl);
    return { group: grp, tris: out.length / 9 };
  }
  /* the King's Hall chandelier, after the photograph of the room: a long red velvet rope from the ceiling sculpture, a gilt
     crown, and a cascade of crystal strands (clear, with blue glass beads) — narrow at the top, full in the middle,
     drawn to a point at the bottom — with candles inside. ~700 beads in one instanced mesh. */
  function chandelier(g, x, z, ceil) {
    var L = function (h) { return new THREE.Color(h).convertSRGBToLinear(); };
    var gold = new THREE.MeshStandardMaterial({ color: L(0xc9a24a), roughness: 0.28, metalness: 0.9 }), velvet = new THREE.MeshStandardMaterial({ color: L(0x8a1f2c), roughness: 0.85 });
    var wax = new THREE.MeshStandardMaterial({ color: L(0xf3ead6), roughness: 0.6 });
    var flame = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    var c = new THREE.Group(); c.name = 'chandelier'; c.position.set(x, 0, z); g.add(c);
    var top = 2.78, bottom = 1.72;
    var rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, ceil - top - 0.02, 12), velvet); rope.position.y = (ceil + top) / 2; c.add(rope);
    var tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.08, 12), velvet); tassel.position.y = top + 0.06; c.add(tassel);
    /* 2026-12-03 (royal standard): a true crown at the top — a jewelled band, eight arches to an orb and cross */
    var cr = new THREE.Group(); cr.position.y = top - 0.03; c.add(cr);
    var band = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.175, 0.07, 40, 1, true), gold); band.material = gold; cr.add(band);
    [0.035, -0.035].forEach(function (yy) { var rr = new THREE.Mesh(new THREE.TorusGeometry(yy > 0 ? 0.19 : 0.175, 0.008, 8, 48), gold); rr.rotation.x = Math.PI / 2; rr.position.y = yy; cr.add(rr); });
    var gemM = [new THREE.MeshStandardMaterial({ color: 0xb01020, roughness: 0.08, metalness: 0.3 }), new THREE.MeshStandardMaterial({ color: 0x1a48b0, roughness: 0.08, metalness: 0.3 }), new THREE.MeshStandardMaterial({ color: 0x1a8a48, roughness: 0.08, metalness: 0.3 })];
    for (var gi = 0; gi < 16; gi++) { var ga = gi / 16 * Math.PI * 2, gem = new THREE.Mesh(new THREE.SphereGeometry(gi % 2 ? 0.011 : 0.016, 10, 8), gi % 2 ? wax : gemM[(gi / 2) % 3]); gem.position.set(Math.cos(ga) * 0.186, 0, Math.sin(ga) * 0.186); cr.add(gem);
      if (gi % 2 === 0) { var fl2 = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.06, 4), gold); fl2.position.set(Math.cos(ga) * 0.185, 0.065, Math.sin(ga) * 0.185); fl2.rotation.y = -ga; cr.add(fl2); } }
    for (var ai = 0; ai < 4; ai++) { var arch = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.012, 8, 32, Math.PI), gold); arch.rotation.y = ai / 4 * Math.PI; arch.scale.y = 0.85; arch.position.y = 0.035; cr.add(arch);
      for (var pi2 = 1; pi2 < 8; pi2++) { var pa = pi2 / 8 * Math.PI, pr = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 4), wax); pr.position.set(Math.cos(pa) * 0.18 * Math.cos(ai / 4 * Math.PI), 0.035 + Math.sin(pa) * 0.153, -Math.cos(pa) * 0.18 * Math.sin(ai / 4 * Math.PI)); cr.add(pr); } }
    var cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), velvet); cap.scale.y = 0.8; cap.position.y = 0.03; cr.add(cap);
    var orb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), gold); orb.position.y = 0.21; cr.add(orb);
    var cx1 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.07, 0.014), gold); cx1.position.y = 0.27; cr.add(cx1); var cx2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.014, 0.014), gold); cx2.position.y = 0.28; cr.add(cx2);
    var hoop = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 8, 48), gold); hoop.rotation.x = Math.PI / 2; hoop.position.y = 2.2; c.add(hoop);
    for (var hi = 0; hi < 24; hi++) { var ha = hi / 24 * Math.PI * 2, leafM = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.045, 4), gold); leafM.position.set(Math.cos(ha) * 0.3, 2.19, Math.sin(ha) * 0.3); leafM.rotation.z = Math.PI; c.add(leafM); }
    /* the profile of the cascade: radius at height y */
    function rad(y) { var t = (top - y) / (top - bottom); return t < 0.55 ? 0.17 + (0.42 - 0.17) * Math.sin(t / 0.55 * Math.PI / 2) : 0.42 * Math.cos((t - 0.55) / 0.45 * Math.PI / 2) + 0.012; }
    /* cut crystal: an outer cascade of 48 strands and an inner veil, faceted drops that take the room's reflections */
    var beadG = new THREE.OctahedronGeometry(0.014, 0), beadM = new THREE.MeshStandardMaterial({ color: 0xf6f9ff, roughness: 0.03, metalness: 0.55, envMapIntensity: 2.6, transparent: true, opacity: 0.86 });
    var LAY = [[48, 38, 1, 0.034], [32, 28, 0.72, 0.05]], n = 0; LAY.forEach(function (l) { n += l[0] * l[1]; });
    var inst = new THREE.InstancedMesh(beadG, beadM, n); inst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), blue = new THREE.Color(0x7a9cf0), clear = new THREE.Color(0xffffff), k = 0, E = new THREE.Euler();
    LAY.forEach(function (l, li) { for (var s2 = 0; s2 < l[0]; s2++) {
      var a0 = s2 / l[0] * Math.PI * 2 + li * 0.07;
      for (var j2 = 0; j2 < l[1]; j2++) {
        var y = top - 0.03 - j2 / (l[1] - 1) * (top - bottom - 0.03), r = rad(y) * l[2], a = a0 + j2 * l[3];
        pos.set(Math.cos(a) * r, y, Math.sin(a) * r); var big = 0.75 + 0.45 * Math.sin(j2 * 1.7 + s2);
        E.set(0, a + j2, 0); q.setFromEuler(E); sc.set(big, big * 1.6, big); m4.compose(pos, q, sc); inst.setMatrixAt(k, m4);
        var col = li === 0 && (j2 + s2) % 6 === 0 ? blue : clear; inst.instanceColor.setXYZ(k, col.r, col.g, col.b); k++;
      } } });
    inst.instanceMatrix.needsUpdate = true; c.add(inst);
    var tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), beadM); tip.scale.set(1, 2.4, 1); tip.position.y = bottom - 0.06; c.add(tip);
    var tb = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 8), gold); tb.position.y = bottom + 0.0; c.add(tb);
    var cupG = new THREE.CylinderGeometry(0.03, 0.02, 0.025, 12), candleG = new THREE.CylinderGeometry(0.011, 0.011, 0.1, 8), flameG = new THREE.SphereGeometry(0.013, 8, 6);
    for (var i2 = 0; i2 < 8; i2++) {                                          // candles inside the cascade
      var b = i2 / 8 * Math.PI * 2, cx = Math.cos(b) * 0.24, cz = Math.sin(b) * 0.24;
      var cup = new THREE.Mesh(cupG, gold); cup.position.set(cx, 2.2, cz); c.add(cup);
      var cd = new THREE.Mesh(candleG, wax); cd.position.set(cx, 2.26, cz); c.add(cd);
      var fl = new THREE.Mesh(flameG, flame); fl.scale.set(1, 1.7, 1); fl.position.set(cx, 2.33, cz); c.add(fl);
    }
    var light = new THREE.PointLight(0xffe2b0, 0.85, 7, 2); light.position.y = 2.25; c.add(light);
    mergeStatic(c);                                                     // one draw per material (the crystals are already instanced)
    return c;
  }
  /* deep embedding: an outside model's own furniture becomes Spatial Home furniture. Each named node in def.movable is
     taken out of the room, kept as a template (origin at the bottom centre of its box) and offered as a Magical Backpack
     fixture 'glb:<room>:<node>'; the room is furnished once with them where they stood (event 'spatialhome:furnish'),
     after that they move, turn, carry things and go into the backpack like any other furniture. */
  var TPL = {};
  /* ───────── static batching (2026-12-03, the user: "有的地方有点卡顿") ─────────
     The King's Hall drew ~1030 draw calls a frame: every acanthus leaf, bead and shell of the furniture was its own
     mesh. mergeStatic(group, keep) folds, inside one piece of furniture, every plain leaf mesh that shares a material
     into one mesh (positions and normals baked into the group's own space), so the piece still moves as one. Left as
     they are: anything in `keep` (and below it), meshes with userData or a render hook, skinned / instanced / morphed
     meshes, multi-material meshes and meshes with children. Nothing is disposed: the parts were never drawn (no GPU
     buffers yet) and some geometries are shared caches. Returns how many meshes went away. */
  function mergeStatic(group, keep) {
    if (!group || !THREE.BufferGeometry) return 0;
    keep = keep || []; group.updateMatrixWorld(true);
    var inv = new THREE.Matrix4().copy(group.matrixWorld).invert ? new THREE.Matrix4().copy(group.matrixWorld).invert() : new THREE.Matrix4().getInverse(group.matrixWorld);
    var kept = function (o) { for (var q = o; q && q !== group; q = q.parent) if (keep.indexOf(q) >= 0) return true; return false; };
    var hook = THREE.Object3D.prototype.onBeforeRender, buckets = {}, order = [];
    group.traverse(function (o) {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.children.length || Array.isArray(o.material) || !o.material || o.material.visible === false) return;
      if (o.onBeforeRender !== hook || o.name || kept(o) || Object.keys(o.userData || {}).length || o.morphTargetInfluences) return;   // named parts may be looked up later
      for (var q = o; q && q !== group; q = q.parent) if (!q.visible) return;
      var g = o.geometry, A = g && g.attributes; if (!A || !A.position || g.morphAttributes && Object.keys(g.morphAttributes).length) return;
      var sig = o.material.uuid + '|' + (A.normal ? 'n' : '') + (A.uv ? 'u' : '') + (A.uv2 ? '2' : '') + (A.color ? 'c' + A.color.itemSize : '') + '|' + o.renderOrder + (o.frustumCulled ? '' : 'F');
      if (!buckets[sig]) { buckets[sig] = []; order.push(sig); } buckets[sig].push(o);
    });
    var gone = 0, M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3();
    order.forEach(function (sig) {
      var list = buckets[sig]; if (list.length < 2) return;
      var A0 = list[0].geometry.attributes, nv = 0, ni = 0;
      list.forEach(function (o) { var g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
      var P = new Float32Array(nv * 3), Nn = A0.normal ? new Float32Array(nv * 3) : null, U = A0.uv ? new Float32Array(nv * 2) : null, U2 = A0.uv2 ? new Float32Array(nv * 2) : null,
        cs = A0.color ? A0.color.itemSize : 0, C = cs ? new Float32Array(nv * cs) : null, I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), vo = 0, io = 0, cast = false, recv = false;
      list.forEach(function (o) {
        var g = o.geometry, a = g.attributes, n = a.position.count, k, i;
        M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M); var flip = M.determinant() < 0;
        for (k = 0; k < n; k++) {
          v.set(a.position.getX(k), a.position.getY(k), a.position.getZ(k)).applyMatrix4(M); P[(vo + k) * 3] = v.x; P[(vo + k) * 3 + 1] = v.y; P[(vo + k) * 3 + 2] = v.z;
          if (Nn) { v.set(a.normal.getX(k), a.normal.getY(k), a.normal.getZ(k)).applyMatrix3(N).normalize(); Nn[(vo + k) * 3] = v.x; Nn[(vo + k) * 3 + 1] = v.y; Nn[(vo + k) * 3 + 2] = v.z; }
          if (U) { U[(vo + k) * 2] = a.uv.getX(k); U[(vo + k) * 2 + 1] = a.uv.getY(k); }
          if (U2) { U2[(vo + k) * 2] = a.uv2.getX(k); U2[(vo + k) * 2 + 1] = a.uv2.getY(k); }
          if (C) for (i = 0; i < cs; i++) C[(vo + k) * cs + i] = a.color.getComponent ? a.color.getComponent(k, i) : a.color.array[k * cs + i];
        }
        var m = g.index ? g.index.count : n;
        for (k = 0; k < m; k += 3) {
          var i0 = g.index ? g.index.getX(k) : k, i1 = g.index ? g.index.getX(k + 1) : k + 1, i2 = g.index ? g.index.getX(k + 2) : k + 2;
          I[io + k] = vo + i0; I[io + k + 1] = vo + (flip ? i2 : i1); I[io + k + 2] = vo + (flip ? i1 : i2);
        }
        vo += n; io += m; cast = cast || o.castShadow; recv = recv || o.receiveShadow;
      });
      var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (Nn) G.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
      if (U) G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); if (U2) G.setAttribute('uv2', new THREE.BufferAttribute(U2, 2)); if (C) G.setAttribute('color', new THREE.BufferAttribute(C, cs));
      G.setIndex(new THREE.BufferAttribute(I, 1)); G.computeBoundingSphere(); G.computeBoundingBox();
      var mm = new THREE.Mesh(G, list[0].material); mm.castShadow = cast; mm.receiveShadow = recv; mm.renderOrder = list[0].renderOrder; mm.frustumCulled = list[0].frustumCulled; mm.name = 'merged';
      list.forEach(function (o) { o.parent.remove(o); }); group.add(mm); gone += list.length - 1;
    });
    return gone;
  }
  root.SpatialMerge = mergeStatic;

  function kindOf(env, node) { return 'glb:' + env + ':' + node; }
  function registerMovable(def) {
    var SF = root.SpatialFurniture = root.SpatialFurniture || {}, CAT = root.SpatialFurnitureCatalog = root.SpatialFurnitureCatalog || [];
    (def.movable || []).forEach(function (mv) {
      var k = kindOf(def.id, mv.node);
      SF[k] = function () { var t = TPL[k]; if (!t) return { group: new THREE.Group(), hb: [0.1, 0.1, 0.1], place: 'floor' };   // not loaded yet: nothing until the room has loaded
        return { group: t.group.clone(true), hb: t.hb.slice(), place: t.place }; };
      if (!CAT.some(function (c) { return c.id === k; })) CAT.push({ id: k, name: mv.name, en: mv.node, icon: '▣', place: mv.place || 'floor', size: [0.5, 0.5, 0.5], note: def.name + ' 的家具' });
    });
  }
  function takeMovables(def, model) {
    var items = [], box = new THREE.Box3(), c = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
    model.updateMatrixWorld(true);
    (def.movable || []).forEach(function (mv, i) {
      var n = model.getObjectByName(mv.node); if (!n) return; var k = kindOf(def.id, mv.node);
      box.setFromObject(n); box.getCenter(c); c.y = box.min.y; var size = box.getSize(new THREE.Vector3());
      var t = n.clone(true); n.matrixWorld.decompose(P, Q, S); t.position.copy(P).sub(c); t.quaternion.copy(Q); t.scale.copy(S);
      var g = new THREE.Group(); g.add(t); t.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      SR.retainTree(g);
      TPL[k] = { group: g, node: mv.node, hb: [size.x, size.y, size.z], place: c.y > 0.08 ? 'surface' : (mv.place || 'floor') };
      n.parent.remove(n);
      items.push({ kind: k, title: mv.name, p: [+c.x.toFixed(3), +c.y.toFixed(3), +c.z.toFixed(3)], ry: 0, uid: 9500 + i });
    });
    return items;
  }

  /* ───────── texture budget on phones and tablets (2026-11-13) ─────────
     The scanned rooms carry dozens of 2048² textures (the Victorian Study: 33 → ~550 MB once decoded). iOS kills the
     page's WebContent process well before that, so on iPhone / iPad every model texture is decoded straight to at most
     1024² (createImageBitmap's resize options, so the full size never exists in memory) and anything still larger
     after loading is drawn down on a canvas. Desktops keep the full textures. ?texcap=N forces a cap (0 = off). */
  var TEXCAP_Q = /[?&]texcap=(\d+)/.exec(location.search || ''), TEXCAP = TEXCAP_Q ? +TEXCAP_Q[1] : root.MinestRenderRuntime.tier.textures;
  /* 2026-12-03: a room can ask for a larger cap (def.texcap). The King's Hall is one 8192² atlas over the whole scan:
     at 1024² it was a blur on the phones; 4096² is 16× sharper and still well under what the study's 33 textures cost */
  function capFor(def) { return TEXCAP && !TEXCAP_Q && def && def.texcap ? Math.max(TEXCAP, def.texcap) : TEXCAP; }
  /* 2026-12-03: a room's atlas as a pre-encoded ASTC KTX2 (def.astc; the King's Hall: 8192², ASTC 8×8, mipmapped, ~22 MB
     on the GPU). Where a cap would draw the atlas down (phones) and the GPU takes ASTC (every iPhone / iPad), the full 8K
     replaces the capped copy, for less memory than a 4096² RGBA one. ?astc=0 turns it off, ?astc=1 forces it (a desktop
     with the extension). Anything wrong with the file and the room simply keeps its own texture. */
  var ASTC_Q = /[?&]astc=([01])/.exec(location.search || ''), ASTC_BASE = function (p) { return siteBase() + p; };
  function astcAtlas(def) {
    var want = def && def.astc && (ASTC_Q ? ASTC_Q[1] === '1' : (capFor(def) > 0 && capFor(def) < 8192));
    var R = want && SR.renderer, gl = R && R.getContext && R.getContext();
    if (!gl || !gl.getExtension('WEBGL_compressed_texture_astc')) return Promise.resolve(null);
    return new Promise(function (res, rej) {                       // XHR, not fetch: it also reads a file: page's neighbours
      var x = new XMLHttpRequest(); x.open('GET', ASTC_BASE(def.astc), true); x.responseType = 'arraybuffer';
      x.onload = function () { if ((x.status === 200 || x.status === 0) && x.response && x.response.byteLength) res(x.response); else rej(new Error('HTTP ' + x.status)); };
      x.onerror = function () { rej(new Error('network')); }; x.send();
    }).then(function (buf) {
      var dv = new DataView(buf), id = [0xAB, 0x4B, 0x54, 0x58, 0x20, 0x32, 0x30, 0xBB, 0x0D, 0x0A, 0x1A, 0x0A], i;
      for (i = 0; i < 12; i++) if (dv.getUint8(i) !== id[i]) throw new Error('not KTX2');
      var vk = dv.getUint32(12, true), W = dv.getUint32(20, true), H = dv.getUint32(24, true), lv = Math.max(1, dv.getUint32(40, true));
      if ((vk !== 171 && vk !== 172) || dv.getUint32(44, true) !== 0) throw new Error('not plain ASTC 8x8 (vk ' + vk + ')');
      var mips = [];
      for (i = 0; i < lv; i++) { var o = 80 + i * 24, off = dv.getUint32(o, true) + dv.getUint32(o + 4, true) * 4294967296, len = dv.getUint32(o + 8, true) + dv.getUint32(o + 12, true) * 4294967296;
        mips.push({ data: new Uint8Array(buf, off, len), width: Math.max(1, W >> i), height: Math.max(1, H >> i) }); }
      var t = new THREE.CompressedTexture(mips, W, H, THREE.RGBA_ASTC_8x8_Format);
      t.encoding = THREE.sRGBEncoding; t.flipY = false; t.generateMipmaps = false; t.minFilter = lv > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
      t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
      return t;
    }).catch(function (e) { if (root.console) console.warn('Spatial Home: ASTC atlas not used', e); return null; });
  }
  function astcSwap(model, t) {                       // every scan material whose map is the (capped) atlas takes the ASTC one
    var olds = [];
    model.traverse(function (o) {
      var mt = o.isMesh && o.material, om = mt && mt.map; if (!om || om === t || !om.image || Math.max(om.image.width || 0, om.image.height || 0) < 1024) return;
      if (olds.indexOf(om) < 0) olds.push(om); t.wrapS = om.wrapS; t.wrapT = om.wrapT; mt.map = t; mt.needsUpdate = true;
    });
    olds.forEach(function (x) { x.dispose(); }); return olds.length;
  }
  function capDecode(GL, CAP) {
    if (!CAP || !GL.register) return;
    GL.register(function (parser) {
      var L = parser.textureLoader;
      if (L && L.isImageBitmapLoader && L.setOptions) L.setOptions(Object.assign({}, L.options || {}, { resizeWidth: CAP, resizeHeight: CAP, resizeQuality: 'high' }));
      return { name: 'MINEST_texture_cap' };
    });
  }
  function capLoaded(model, CAP) {
    if (!CAP) return 0;
    var seen = [], n = 0, KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'lightMap', 'specularMap'];
    model.traverse(function (o) {
      if (!o.isMesh || !o.material) return;
      [].concat(o.material).forEach(function (mt) {
        KEYS.forEach(function (k) {
          var t = mt && mt[k], im = t && t.image; if (!im || seen.indexOf(t) >= 0) return; seen.push(t);
          var w = im.width || 0, h = im.height || 0; if (w <= CAP && h <= CAP) return;
          var sc = CAP / Math.max(w, h), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
          try { c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); } catch (e) { return; }
          if (im.close) try { im.close(); } catch (e2) {}
          t.image = c; t.needsUpdate = true; n++;
        });
      });
    });
    return n;
  }
  root.SpatialTexCap = { cap: function () { return TEXCAP; } };

  /* ───────── the Victorian Study, finished as the EC–6 room (2026-11-13) ───────── */
  function lin(h) { return new THREE.Color(h).convertSRGBToLinear(); }
  /* the study's movable rugs come with a blurry texture: a Persian rug, painted (field, medallion, spandrels, a border
     with guard stripes and a vine), mapped flat over the rug's top */
  function rugTexture() {
    var c = document.createElement('canvas'); c.width = 1536; c.height = 1024; var x = c.getContext('2d'), W = c.width, H = c.height, i;
    x.fillStyle = '#1c2340'; x.fillRect(0, 0, W, H);
    function frame(m, col, lw) { x.strokeStyle = col; x.lineWidth = lw; x.strokeRect(m, m, W - 2 * m, H - 2 * m); }
    frame(14, '#c99a4a', 10); frame(30, '#7a1c22', 8);
    x.strokeStyle = '#d9b46a'; x.lineWidth = 5; x.beginPath();
    var P = 2 * (W - 160) + 2 * (H - 160);
    for (i = 0; i <= 1200; i++) { var d = i / 1200 * P, w = Math.sin(i / 1200 * 260) * 16, px, py;
      if (d < W - 160) { px = 80 + d; py = 80 + w; } else if ((d -= W - 160) < H - 160) { px = W - 80 + w; py = 80 + d; } else if ((d -= H - 160) < W - 160) { px = W - 80 - d; py = H - 80 + w; } else { d -= W - 160; px = 80 + w; py = H - 80 - d; }
      if (i) x.lineTo(px, py); else x.moveTo(px, py); }
    x.stroke();
    for (i = 0; i < 260; i++) { var t = i / 260 * P, q = t, qx, qy; if (q < W - 160) { qx = 80 + q; qy = 80; } else if ((q -= W - 160) < H - 160) { qx = W - 80; qy = 80 + q; } else if ((q -= H - 160) < W - 160) { qx = W - 80 - q; qy = H - 80; } else { q -= W - 160; qx = 80; qy = H - 80 - q; }
      x.fillStyle = i % 2 ? '#a8323a' : '#f0e2c0'; x.beginPath(); x.arc(qx, qy, 6, 0, 6.3); x.fill(); }
    frame(124, '#c99a4a', 10); frame(140, '#f0e2c0', 4);
    x.fillStyle = '#7a1c22'; x.fillRect(146, 146, W - 292, H - 292);
    x.strokeStyle = 'rgba(217,180,106,.35)'; x.lineWidth = 3;          // the field's lattice of small flowers
    for (var gx = 190; gx < W - 160; gx += 64) for (var gy = 190; gy < H - 160; gy += 64) { x.beginPath(); x.moveTo(gx - 10, gy); x.lineTo(gx, gy - 10); x.lineTo(gx + 10, gy); x.lineTo(gx, gy + 10); x.closePath(); x.stroke(); x.fillStyle = (gx + gy) % 128 ? 'rgba(28,35,64,.6)' : 'rgba(240,226,192,.45)'; x.beginPath(); x.arc(gx, gy, 3.5, 0, 6.3); x.fill(); }
    function loz(rx, ry, col) { x.fillStyle = col; x.beginPath(); x.moveTo(W / 2 - rx, H / 2); x.quadraticCurveTo(W / 2 - rx * 0.3, H / 2 - ry * 0.35, W / 2, H / 2 - ry); x.quadraticCurveTo(W / 2 + rx * 0.3, H / 2 - ry * 0.35, W / 2 + rx, H / 2); x.quadraticCurveTo(W / 2 + rx * 0.3, H / 2 + ry * 0.35, W / 2, H / 2 + ry); x.quadraticCurveTo(W / 2 - rx * 0.3, H / 2 + ry * 0.35, W / 2 - rx, H / 2); x.fill(); }
    loz(470, 330, '#c99a4a'); loz(440, 300, '#1c2340'); loz(330, 220, '#a8323a'); loz(200, 135, '#f0e2c0'); loz(140, 92, '#2f5a3a'); loz(60, 40, '#d9b46a');
    for (i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2; x.fillStyle = i % 2 ? '#d9b46a' : '#f0e2c0'; x.beginPath(); x.arc(W / 2 + Math.cos(a) * 265, H / 2 + Math.sin(a) * 175, 12, 0, 6.3); x.fill(); }
    [[146, 146, 1, 1], [W - 146, 146, -1, 1], [146, H - 146, 1, -1], [W - 146, H - 146, -1, -1]].forEach(function (q) {
      x.fillStyle = '#1c2340'; x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(q[0] + q[2] * 260, q[1]); x.quadraticCurveTo(q[0] + q[2] * 120, q[1] + q[3] * 120, q[0], q[1] + q[3] * 180); x.fill();
      x.fillStyle = '#c99a4a'; x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(q[0] + q[2] * 160, q[1]); x.quadraticCurveTo(q[0] + q[2] * 70, q[1] + q[3] * 70, q[0], q[1] + q[3] * 110); x.fill(); });
    var im = x.getImageData(0, 0, W, H), D = im.data;                   // wool: a little noise and the pile's lines
    for (i = 0; i < D.length; i += 4) { var n = (Math.random() - 0.5) * 18 - ((i / 4 / W | 0) % 3 === 0 ? 6 : 0); D[i] += n; D[i + 1] += n; D[i + 2] += n; }
    x.putImageData(im, 0, 0);
    var tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 8; return tx;
  }
  /* flat UVs over a rug's top, from its own positions (the long side along u) */
  function rugUV(geo) {
    var p = geo.attributes.position, n = p.count, mn = [1e9, 1e9], mx = [-1e9, -1e9], i;
    for (i = 0; i < n; i++) { mn[0] = Math.min(mn[0], p.getX(i)); mx[0] = Math.max(mx[0], p.getX(i)); mn[1] = Math.min(mn[1], p.getZ(i)); mx[1] = Math.max(mx[1], p.getZ(i)); }
    var sw = (mx[0] - mn[0]) < (mx[1] - mn[1]), uv = new Float32Array(n * 2);
    for (i = 0; i < n; i++) { var u = (p.getX(i) - mn[0]) / (mx[0] - mn[0] || 1), v = (p.getZ(i) - mn[1]) / (mx[1] - mn[1] || 1); uv[2 * i] = sw ? v : u; uv[2 * i + 1] = sw ? u : v; }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  /* a Victorian coffered ceiling under the model's plain one: walnut beams on a 2.5 m grid (each chandelier hangs in the
     middle of a coffer), cream panels with a gilt fillet and a painted rosette, a stepped crown moulding, gilt medallions */
  function cofferTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'), S = 512, m = S / 2, i;
    var g = x.createRadialGradient(m, m, 20, m, m, 330); g.addColorStop(0, '#f4ead2'); g.addColorStop(1, '#d9c8a0'); x.fillStyle = g; x.fillRect(0, 0, S, S);
    x.strokeStyle = '#b8903a'; x.lineWidth = 10; x.strokeRect(34, 34, S - 68, S - 68);
    x.strokeStyle = '#7a5a24'; x.lineWidth = 2; x.strokeRect(48, 48, S - 96, S - 96);
    x.strokeStyle = '#c9a24a'; x.lineWidth = 3; x.strokeRect(70, 70, S - 140, S - 140);
    [[70, 70], [S - 70, 70], [70, S - 70], [S - 70, S - 70]].forEach(function (q) { x.fillStyle = '#c9a24a'; x.beginPath(); x.arc(q[0], q[1], 12, 0, 6.3); x.fill(); x.fillStyle = '#5a7a6a'; x.beginPath(); x.arc(q[0], q[1], 5, 0, 6.3); x.fill(); });
    for (i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; x.save(); x.translate(m, m); x.rotate(a); x.fillStyle = i % 2 ? '#8aa898' : '#6a8a7a';
      x.beginPath(); x.moveTo(0, 18); x.quadraticCurveTo(34, 70, 0, 118); x.quadraticCurveTo(-34, 70, 0, 18); x.fill();
      x.strokeStyle = '#c9a24a'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 26); x.lineTo(0, 108); x.stroke(); x.restore(); }
    x.strokeStyle = '#c9a24a'; x.lineWidth = 4; x.beginPath(); x.arc(m, m, 128, 0, 6.3); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.arc(m, m, 138, 0, 6.3); x.stroke();
    for (i = 0; i < 24; i++) { var b = i / 24 * Math.PI * 2; x.fillStyle = '#b8903a'; x.beginPath(); x.arc(m + Math.cos(b) * 133, m + Math.sin(b) * 133, 3, 0, 6.3); x.fill(); }
    x.fillStyle = '#c9a24a'; x.beginPath(); x.arc(m, m, 22, 0, 6.3); x.fill(); x.fillStyle = '#9a3a2a'; x.beginPath(); x.arc(m, m, 10, 0, 6.3); x.fill();
    var im = x.getImageData(0, 0, S, S), D = im.data; for (i = 0; i < D.length; i += 4) { var n = (Math.random() - 0.5) * 10; D[i] += n; D[i + 1] += n; D[i + 2] += n; } x.putImageData(im, 0, 0);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  function cofferedCeiling(holder) {
    var X0 = -8.45, X1 = 8.45, Z0 = -13.55, Z1 = 3.35, Y = 6.06, G = 2.5, gx0 = 1.25, gz0 = -0.65, g = new THREE.Group(); g.name = 'ceiling'; holder.add(g);
    var tex = cofferTexture(), geo = new THREE.BufferGeometry(), P = [X0, Y, Z0, X1, Y, Z0, X1, Y, Z1, X0, Y, Z1], U = [];
    for (var i = 0; i < 4; i++) U.push((P[3 * i] - gx0) / G, (P[3 * i + 2] - gz0) / G);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
    var panelM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0 }); g.add(new THREE.Mesh(geo, panelM));
    var wood = new THREE.MeshStandardMaterial({ color: lin(0x4a2a18), roughness: 0.45, metalness: 0.05 }), gilt = new THREE.MeshStandardMaterial({ color: lin(0xc9a24a), roughness: 0.3, metalness: 0.85 });
    var BW = 0.24, BD = 0.26, box = new THREE.BoxGeometry(1, 1, 1), beams = [], beads = [];
    function beam(x, z, w, d) { beams.push([x, Y - BD / 2, z, w, BD, d]); beads.push([x, Y - BD - 0.012, z, Math.max(w > d ? w : 0.06, 0.06), 0.024, Math.max(d > w ? d : 0.06, 0.06)]); }
    for (var bx = gx0 - G * 4; bx <= X1; bx += G) if (bx > X0 + 0.3 && bx < X1 - 0.3) beam(bx, (Z0 + Z1) / 2, BW, Z1 - Z0);
    for (var bz = gz0 - G * 6; bz <= Z1; bz += G) if (bz > Z0 + 0.3 && bz < Z1 - 0.3) beam(0, bz, X1 - X0, BW);
    function inst(list, mat) { var im = new THREE.InstancedMesh(box, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(); list.forEach(function (b, k) { M.compose(new THREE.Vector3(b[0], b[1], b[2]), q, new THREE.Vector3(b[3], b[4], b[5])); im.setMatrixAt(k, M); }); g.add(im); }
    inst(beams, wood); inst(beads, gilt);
    /* the crown moulding: three steps round the walls, a gilt fillet between */
    var crown = [], cg = [];
    [[0.34, 0.5, 0], [0.22, 0.3, 0.34], [0.12, 0.16, 0.56]].forEach(function (st) { var dpt = st[0], h = st[1], o = st[2];
      crown.push([(X0 + X1) / 2, Y - h / 2, Z0 + o + dpt / 2, X1 - X0, h, dpt], [(X0 + X1) / 2, Y - h / 2, Z1 - o - dpt / 2, X1 - X0, h, dpt], [X0 + o + dpt / 2, Y - h / 2, (Z0 + Z1) / 2, dpt, h, Z1 - Z0], [X1 - o - dpt / 2, Y - h / 2, (Z0 + Z1) / 2, dpt, h, Z1 - Z0]);
      cg.push([(X0 + X1) / 2, Y - h - 0.01, Z0 + o + dpt, X1 - X0, 0.02, 0.03], [(X0 + X1) / 2, Y - h - 0.01, Z1 - o - dpt, X1 - X0, 0.02, 0.03], [X0 + o + dpt, Y - h - 0.01, (Z0 + Z1) / 2, 0.03, 0.02, Z1 - Z0], [X1 - o - dpt, Y - h - 0.01, (Z0 + Z1) / 2, 0.03, 0.02, Z1 - Z0]); });
    inst(crown, wood); inst(cg, gilt);
    /* a gilt medallion over each chandelier: a turned rosette with a ring of leaves */
    var prof = [[0, 0], [0.62, 0], [0.62, -0.03], [0.55, -0.05], [0.5, -0.04], [0.42, -0.07], [0.3, -0.06], [0.22, -0.1], [0.12, -0.12], [0.08, -0.2], [0, -0.21]].map(function (q) { return new THREE.Vector2(q[0], q[1]); });
    var med = new THREE.LatheGeometry(prof, 40), leaf = new THREE.SphereGeometry(0.07, 10, 6), cream = new THREE.MeshStandardMaterial({ color: lin(0xf0e2c0), roughness: 0.6 });
    [[0, -9.4], [0, -1.9]].forEach(function (c) {
      var m = new THREE.Mesh(med, gilt); m.position.set(c[0], Y - 0.001, c[1]); g.add(m);
      var plate = new THREE.Mesh(new THREE.CircleGeometry(0.9, 40), cream); plate.rotation.x = Math.PI / 2; plate.position.set(c[0], Y - 0.003, c[1]); g.add(plate);
      for (var k = 0; k < 16; k++) { var a = k / 16 * Math.PI * 2, l = new THREE.Mesh(leaf, gilt); l.scale.set(0.6, 0.35, 1.6); l.position.set(c[0] + Math.cos(a) * 0.74, Y - 0.03, c[1] + Math.sin(a) * 0.74); l.rotation.y = -a + Math.PI / 2; g.add(l); }
    });
    return function () { tex.dispose(); panelM.dispose(); };
  }
  /* ───────── the study's own versions of Spatial Home's things: they stay the same things (same apps, same animation),
     the room dresses them — the EC–6 board stands in a carved three-leaf screen (no easel), Octo's tank sits in a mahogany
     cabinet under a Wardian glass roof */
  function damask(S) {
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d');
    x.fillStyle = S.silk; x.fillRect(0, 0, 256, 256);
    function motif(cx, cy, s) { x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = S.motif;
      x.beginPath(); x.moveTo(0, -46); x.bezierCurveTo(26, -30, 30, 0, 0, 46); x.bezierCurveTo(-30, 0, -26, -30, 0, -46); x.fill();
      x.fillStyle = S.silk; x.beginPath(); x.moveTo(0, -26); x.bezierCurveTo(12, -14, 14, 4, 0, 24); x.bezierCurveTo(-14, 4, -12, -14, 0, -26); x.fill();
      x.fillStyle = S.motif; x.beginPath(); x.arc(0, 0, 6, 0, 6.3); x.fill();
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { x.beginPath(); x.ellipse(q[0] * 22, q[1] * 30, 5, 11, q[0] * q[1] * 0.6, 0, 6.3); x.fill(); }); x.restore(); }
    motif(64, 64, 1); motif(192, 192, 1); motif(192, 64, 0.5); motif(64, 192, 0.5); motif(0, 128, 0.5); motif(256, 128, 0.5); motif(128, 0, 0.5); motif(128, 256, 0.5);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  function vicMats(S) {
    return { wood: new THREE.MeshStandardMaterial({ color: lin(S.wood), roughness: 0.38 }), woodL: new THREE.MeshStandardMaterial({ color: lin(S.woodL), roughness: 0.34 }),
      gilt: new THREE.MeshStandardMaterial({ color: lin(0xc9a24a), roughness: 0.28, metalness: 0.88 }), brass: new THREE.MeshStandardMaterial({ color: lin(0xb8903a), roughness: 0.22, metalness: 0.92 }) };
  }
  function bx(g, m, x, y, z, w, h, d) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; g.add(b); return b; }
  function finial(g, m, x, y, z) { var f = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.03, 0], [0.035, 0.02], [0.02, 0.04], [0.032, 0.07], [0.012, 0.1], [0.018, 0.12], [0, 0.14]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 12), m); f.position.set(x, y, z); g.add(f); }
  /* the casework's materials: the study's figured mahogany (vicMats below is the one that counts — it has no brass, which
     left the aquarium's frame and roof ribs untextured white); in the King's Hall the metal is ormolu */
  function caseMats(S) { var V = vicMats(S), au = S.ormolu ? (caseMats.au || (caseMats.au = new THREE.MeshStandardMaterial({ color: lin(0xd8ac54), roughness: 0.3, metalness: 1 }))) : V.gilt;
    return { wood: V.wood, woodL: V.woodL, gilt: au, brass: au }; }
  function dressBoardOf(S) { return function (o) {
    var g = new THREE.Group(), M = caseMats(S), dm = S.rich ? richDamask(S) : damask(S), silk = new THREE.MeshStandardMaterial({ map: dm, roughness: 0.7 }), F = -o.group.position.y, TOP = 0.74;   // the board's centre is the origin; F is the floor
    function leaf(par, x0, x1, withBoard) {                 // one leaf of the screen: posts, rails, silk, gilt fillets
      var w = x1 - x0, cx = (x0 + x1) / 2;
      [x0, x1].forEach(function (px) { bx(par, M.wood, px, (F + TOP) / 2, 0, 0.07, TOP - F, 0.07); finial(par, M.gilt, px, TOP, 0); var ft = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.wood); ft.scale.y = 0.6; ft.position.set(px, F + 0.03, 0); par.add(ft); });
      bx(par, M.wood, cx, TOP - 0.03, 0, w, 0.06, 0.06); bx(par, M.wood, cx, F + 0.16, 0, w, 0.06, 0.06);
      var lowT = withBoard ? -0.68 : TOP - 0.1, lowB = F + 0.2;
      var pl = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.07, lowT - lowB), silk.clone()); pl.material.map = dm.clone(); pl.material.map.needsUpdate = true; pl.material.map.repeat.set((w - 0.07) / (S.tile || 0.22), (lowT - lowB) / (S.tile || 0.22)); pl.position.set(cx, (lowT + lowB) / 2, -0.005); par.add(pl);
      var back = pl.clone(); back.rotation.y = Math.PI; back.position.z = -0.012; par.add(back);
      [[cx, lowT - 0.03, w - 0.16, 0.012], [cx, lowB + 0.03, w - 0.16, 0.012]].forEach(function (q) { bx(par, M.gilt, q[0], q[1], 0.004, q[2], q[3], 0.006); });
      [x0 + 0.08, x1 - 0.08].forEach(function (px) { bx(par, M.gilt, px, (lowT + lowB) / 2, 0.004, 0.012, lowT - lowB - 0.06, 0.006); });
      if (withBoard) bx(par, M.wood, cx, -0.66, 0, w, 0.06, 0.06);
    }
    leaf(g, -0.95, 0.95, true);
    [[-0.84, 0, 0.05, 1.22], [0.84, 0, 0.05, 1.22], [0, 0.59, 1.73, 0.05], [0, -0.59, 1.73, 0.05]].forEach(function (q) { bx(g, M.gilt, q[0], q[1], 0.03, q[2], q[3], 0.035); });   // a gilt frame round the board
    var crest = new THREE.Group(); crest.position.set(0, TOP, 0); g.add(crest);       // the crest: a scrolled pediment and a brass plaque
    var arch = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 28, Math.PI), M.wood); arch.scale.y = 0.45; crest.add(arch);
    bx(crest, M.wood, 0, 0.06, 0, 0.6, 0.12, 0.05);
    var pc = document.createElement('canvas'); pc.width = 512; pc.height = 96; var px = pc.getContext('2d'); px.fillStyle = '#c9a24a'; px.fillRect(0, 0, 512, 96); px.strokeStyle = '#7a5a24'; px.lineWidth = 6; px.strokeRect(6, 6, 500, 84);
    px.fillStyle = '#3a2410'; px.font = 'bold 44px Georgia, "Times New Roman", serif'; var fs = Math.min(44, 44 * 452 / px.measureText(S.plaque).width); px.font = 'bold ' + fs.toFixed(1) + 'px Georgia, "Times New Roman", serif'; px.textAlign = 'center'; px.textBaseline = 'middle'; px.fillText(S.plaque, 256, 50);
    var pt = new THREE.CanvasTexture(pc); pt.encoding = THREE.sRGBEncoding; var plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.094), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.3, metalness: 0.6 })); plaque.position.set(0, 0.06, 0.027); crest.add(plaque);
    if (S.crown) crown(crest, M, 0, 0.13, 0); else finial(crest, M.gilt, 0, 0.17, 0);
    [-1, 1].forEach(function (sd) { var h = new THREE.Group(); h.position.set(sd * 0.985, 0, 0); h.rotation.y = sd * -(S.fold || 0.55); g.add(h); leaf(h, sd > 0 ? 0 : -(S.leaf || 0.78), sd > 0 ? (S.leaf || 0.78) : 0, false);
      var bv = new THREE.Group(); bv.position.set(sd * 0.39, 0, 0); h.add(bv); });
    return { group: g };
  }; }
  function dressAquariumOf(S) { return function (o) {
    var g = new THREE.Group(), M = caseMats(S), X = 0.42, Z = 0.21, Y0 = 0.62, Y1 = 1.14, CX = X + 0.05, CZ = Z + 0.05;
    bx(g, M.wood, 0, 0.05, 0, 2 * CX + 0.06, 0.1, 2 * CZ + 0.06);                       // plinth
    bx(g, M.wood, 0, (0.1 + Y0 - 0.05) / 2, 0, 2 * CX, Y0 - 0.15, 2 * CZ);                // the cabinet round the old stand
    bx(g, M.woodL, 0, Y0 - 0.025, 0, 2 * CX + 0.06, 0.05, 2 * CZ + 0.06);                 // its top, moulded
    bx(g, M.gilt, 0, Y0 - 0.052, CZ + 0.031, 2 * CX + 0.06, 0.006, 0.004);
    [-1, 1].forEach(function (sd) { var cx = sd * CX / 2;                                // two panelled doors, brass knobs
      bx(g, M.woodL, cx, 0.34, CZ + 0.006, CX - 0.06, 0.38, 0.012); bx(g, M.wood, cx, 0.34, CZ + 0.014, CX - 0.14, 0.28, 0.008);
      [[0, 0.14], [0, -0.14]].forEach(function (q) { bx(g, M.gilt, cx, 0.34 + q[1], CZ + 0.019, CX - 0.14, 0.008, 0.004); });
      [-1, 1].forEach(function (k) { bx(g, M.gilt, cx + k * (CX - 0.14) / 2, 0.34, CZ + 0.019, 0.008, 0.28, 0.004); });
      var kb = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), M.brass); kb.position.set(sd * 0.04, 0.36, CZ + 0.025); g.add(kb); });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var ft = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), M.wood); ft.scale.y = 0.55; ft.position.set(q[0] * (CX - 0.03), 0.0, q[1] * (CZ - 0.03)); g.add(ft);
      var col = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, Y1 - Y0 + 0.02, 10), M.brass); col.position.set(q[0] * (X + 0.006), (Y0 + Y1) / 2, q[1] * (Z + 0.006)); g.add(col); });
    [[0, -Z - 0.006, 2 * X + 0.03, 0.02], [0, Z + 0.006, 2 * X + 0.03, 0.02]].forEach(function (q) { bx(g, M.brass, 0, Y1 + 0.02, q[1], q[2], 0.03, q[3]); bx(g, M.brass, 0, Y0 + 0.01, q[1], q[2], 0.02, q[3]); });
    [-1, 1].forEach(function (sd) { bx(g, M.brass, sd * (X + 0.006), Y1 + 0.02, 0, 0.02, 0.03, 2 * Z + 0.03); });
    /* the Wardian roof: two glass slopes on brass ribs, gable ends, a ridge with cresting and finials */
    var RH = 0.2, glassM = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
    var slope = Math.hypot(Z + 0.01, RH), ang = Math.atan2(RH, Z + 0.01);
    [-1, 1].forEach(function (sd) { var pl = new THREE.Mesh(new THREE.PlaneGeometry(2 * X + 0.02, slope), glassM); pl.position.set(0, Y1 + 0.035 + RH / 2, sd * (Z + 0.01) / 2); pl.rotation.x = -Math.PI / 2 + sd * (Math.PI / 2 - ang); g.add(pl);
      for (var r = -X; r <= X + 0.001; r += X / 3) { var rib = bx(g, M.brass, r, Y1 + 0.035 + RH / 2, sd * (Z + 0.01) / 2, 0.008, slope, 0.008); rib.rotation.x = sd * -(Math.PI / 2 - ang); } });
    [-1, 1].forEach(function (sd) { var sh = new THREE.Shape(); sh.moveTo(-Z - 0.01, 0); sh.lineTo(Z + 0.01, 0); sh.lineTo(0, RH); sh.closePath();
      var gb = new THREE.Mesh(new THREE.ShapeGeometry(sh), glassM); gb.rotation.y = Math.PI / 2; gb.position.set(sd * (X + 0.01), Y1 + 0.035, 0); g.add(gb); });
    bx(g, M.brass, 0, Y1 + 0.04 + RH, 0, 2 * X + 0.04, 0.016, 0.016);
    for (var c = -X + 0.06; c < X; c += 0.08) { var fl = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.045, 6), M.gilt); fl.position.set(c, Y1 + 0.07 + RH, 0); g.add(fl); }
    finial(g, M.gilt, -X - 0.01, Y1 + 0.04 + RH, 0); finial(g, M.gilt, X + 0.01, Y1 + 0.04 + RH, 0);
    if (S.crown) crown(g, M, 0, Y1 + 0.06 + RH, 0, 0.6);
    return { group: g };
  }; }
  /* a small royal crown: a gilt band, five points with pearls, a crimson cap, an orb and cross */
  function crown(par, M, x, y, z, sc) {
    var c = new THREE.Group(); c.position.set(x, y, z); c.scale.setScalar(sc || 1); par.add(c);
    var band = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.05, 24, 1, true), M.gilt); band.position.y = 0.025; c.add(band);
    var cap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: lin(0x8a1f2c), roughness: 0.8 })); cap.position.y = 0.04; c.add(cap);
    var pearl = new THREE.MeshStandardMaterial({ color: 0xf6f0e4, roughness: 0.25 });
    for (var i = 0; i < 5; i++) { var a = i / 5 * Math.PI * 2, pnt = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 6), M.gilt); pnt.position.set(Math.cos(a) * 0.105, 0.085, Math.sin(a) * 0.105); c.add(pnt);
      var pr = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), pearl); pr.position.set(Math.cos(a) * 0.105, 0.125, Math.sin(a) * 0.105); c.add(pr);
      var gem = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x1f5ad0 : 0xb0182a, roughness: 0.1, metalness: 0.3 })); gem.position.set(Math.cos(a + 0.63) * 0.108, 0.025, Math.sin(a + 0.63) * 0.108); c.add(gem); }
    var orb = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), M.gilt); orb.position.y = 0.15; c.add(orb);
    bx(c, M.gilt, 0, 0.19, 0, 0.01, 0.05, 0.01); bx(c, M.gilt, 0, 0.195, 0, 0.035, 0.01, 0.01);
  }
  var VIC_STYLE = { wood: 0x4a1f12, woodL: 0x6e3220, silk: '#1f4a34', motif: 'rgba(217,180,106,.38)', plaque: 'EC–6  STUDY BOARD' };
  /* round 4: the walls are crimson now, so the board's screen is navy silk with the walls' pomegranate in gold, and its metal is ormolu */
  var KH_STYLE = { wood: 0x2e1a10, woodL: 0x4a2a18, silk: '#141d44', motif: 'rgba(206,166,84,.62)', rich: true, tile: 0.36, ormolu: true, plaque: 'EC–6 · THE KING’S BOARD', crown: true, leaf: 0.55, fold: 1.0 };
  /* the King's Hall, finished the same way: warm reflections, the crystal chandelier lit with candles */
  /* 2026-12-03 (the user: the hall's wall colour is not beautiful — change its style outright): the scan's faded lilac
     wall cloth is re-hung, in the shader, with a crimson silk damask edged in gold galloon, and the faded blue curtains
     become antique-gold silk. Where the cloth and the curtains are was traced off orthographic elevations of the four
     walls (kings-hall-walls.png): pictures, doors, the stove and the dado keep their scan; the cloth's broad light and
     shade is kept on the new silk, with a little of its old weave. */
  /* a pomegranate damask after the Genoese silks: the fruit in its crown of leaves between two great acanthus, half-dropped, with a sprig between */
  function khDamaskCanvas() {
    if (khDamaskCanvas.c) return khDamaskCanvas.c;
    var N = 1024, c = document.createElement('canvas'); c.width = c.height = N; var x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, N, N);
    var W = '#fff', K = '#000';
    function mir(f) { x.save(); f(); x.scale(-1, 1); f(); x.restore(); }
    /* a lobed acanthus leaf along a bending midrib, from the origin along +y */
    function leaf(len, wid, bend, lobes, col) { var L = [], R = [], a = 0, px = 0, py = 0, n = 48;
      for (var i = 0; i <= n; i++) { var t = i / n; a = bend * t * t; var dx = Math.sin(a), dy = Math.cos(a); if (i) { px += dx * len / n; py += dy * len / n; }
        var w = wid * Math.sin(Math.PI * Math.pow(t, 0.75)) * (0.74 + 0.26 * Math.abs(Math.cos(lobes * Math.PI * t))) ;
        L.push([px - dy * w, py + dx * w]); R.push([px + dy * w * 0.8, py - dx * w * 0.8]); }
      x.fillStyle = col || W; x.beginPath(); x.moveTo(0, 0); L.forEach(function (p) { x.lineTo(p[0], p[1]); }); for (var j = R.length - 1; j >= 0; j--) x.lineTo(R[j][0], R[j][1]); x.closePath(); x.fill();
      /* its midrib, cut in */
      x.strokeStyle = K; x.lineWidth = Math.max(2, wid * 0.09); x.beginPath(); px = 0; py = 0; x.moveTo(0, 0);
      for (var k = 1; k <= n * 0.85; k++) { var t2 = k / n, a2 = bend * t2 * t2; px += Math.sin(a2) * len / n; py += Math.cos(a2) * len / n; x.lineTo(px, py); } x.stroke(); }
    function palmette() {
      /* the pomegranate: a full fruit, its seed-field cut in a net */
      x.fillStyle = W; x.beginPath(); x.ellipse(0, 0, 112, 140, 0, 0, 6.3); x.fill();
      x.fillStyle = K; x.beginPath(); x.ellipse(0, 6, 84, 108, 0, 0, 6.3); x.fill();
      x.fillStyle = W; for (var r = -6; r <= 6; r++) for (var q = -5; q <= 5; q++) { var sx = q * 24 + (r & 1) * 12, sy = r * 18 + 6; if (sx * sx / (74 * 74) + (sy - 6) * (sy - 6) / (98 * 98) < 1) { x.beginPath(); x.ellipse(sx, sy, 8, 6.5, 0, 0, 6.3); x.fill(); } }
      /* its calyx: a crown of five leaves */
      [[0, 0, 150], [0.42, 0.25, 130], [-0.42, -0.25, 130], [0.85, 0.45, 110], [-0.85, -0.45, 110]].forEach(function (L) { x.save(); x.translate(Math.sin(L[0]) * 70, -120); x.rotate(Math.PI - L[0]); leaf(L[2], 30, L[1], 3); x.restore(); });
      /* the two great acanthus, sweeping out from beneath and curling up */
      mir(function () { x.save(); x.translate(56, 112); x.rotate(-1.65); leaf(320, 66, -2.3, 5); x.restore();
        x.save(); x.translate(40, 140); x.rotate(-0.6); leaf(170, 44, 0.9, 4); x.restore(); });
      /* stem, a pair of buds */
      x.strokeStyle = W; x.lineWidth = 12; x.beginPath(); x.moveTo(0, 130); x.lineTo(0, 250); x.stroke();
      mir(function () { x.save(); x.translate(0, 230); x.rotate(-0.8); leaf(80, 22, 0.4, 2); x.restore(); });
      x.fillStyle = W; x.beginPath(); x.ellipse(0, 270, 18, 26, 0, 0, 6.3); x.fill(); }
    function sprig() { for (var k = 0; k < 4; k++) { x.save(); x.rotate(k * Math.PI / 2 + Math.PI / 4); x.translate(0, 18); leaf(80, 26, 0.5, 2); x.restore(); }
      for (var j = 0; j < 4; j++) { x.save(); x.rotate(j * Math.PI / 2); x.translate(0, 16); leaf(52, 16, -0.3, 1); x.restore(); }
      x.fillStyle = W; x.beginPath(); x.arc(0, 0, 20, 0, 6.3); x.fill(); x.fillStyle = K; x.beginPath(); x.arc(0, 0, 10, 0, 6.3); x.fill(); x.fillStyle = W; x.beginPath(); x.arc(0, 0, 5, 0, 6.3); x.fill(); }
    /* the ogee: a stem of little leaves that rings each pomegranate as a pointed oval */
    function ogee(cx, cy) { x.save(); x.translate(cx, cy); x.strokeStyle = W; x.lineWidth = 6;
      mir(function () { x.beginPath(); x.moveTo(0, -N / 2 + 40); x.bezierCurveTo(N * 0.36, -N * 0.34, N * 0.36, N * 0.34, 0, N / 2 - 40); x.stroke();
        for (var i = 1; i < 8; i++) { var t = i / 8, it = 1 - t, bx = 3 * it * it * t * N * 0.36 + 3 * it * t * t * N * 0.36, by = it * it * it * (-N / 2 + 40) + 3 * it * it * t * (-N * 0.34) + 3 * it * t * t * (N * 0.34) + t * t * t * (N / 2 - 40);
          x.save(); x.translate(bx, by); x.rotate(i % 2 ? 0.9 : 2.2); leaf(34, 11, 0.4, 1); x.restore(); } });
      x.restore(); }
    function at(list, f) { list.forEach(function (q) { x.save(); x.translate(q[0], q[1]); f(); x.restore(); }); }
    var S = 1.02;
    at([[N / 2, N / 2], [0, 0], [N, 0], [0, N], [N, N]], function () { x.scale(S, S); palmette(); });
    at([[0, N / 2], [N, N / 2], [N / 2, 0], [N / 2, N]], function () { x.scale(1.1, 1.1); sprig(); });
    return (khDamaskCanvas.c = c);
  }
  function khDamask() { var t = new THREE.CanvasTexture(khDamaskCanvas()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
  /* the same damask woven in two colours, for the board's screen */
  function richDamask(S) { var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'), m = document.createElement('canvas'); m.width = m.height = 512; var y = m.getContext('2d');
    y.drawImage(khDamaskCanvas(), 0, 0, 512, 512); var im = y.getImageData(0, 0, 512, 512), D = im.data; for (var i = 0; i < D.length; i += 4) { D[i + 3] = D[i]; D[i] = D[i + 1] = D[i + 2] = 255; } y.putImageData(im, 0, 0);
    y.globalCompositeOperation = 'source-in'; y.fillStyle = S.motif; y.fillRect(0, 0, 512, 512);
    x.fillStyle = S.silk; x.fillRect(0, 0, 512, 512); x.drawImage(m, 0, 0);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
  function khWalls(model, disp) {
    if (!model) return; var q = (root.location && root.location.search) || '', dbg = /khwdbg=1/.test(q);
    try { var mm = q.match(/khw=([^&]+)/); if (mm) { var o = JSON.parse(decodeURIComponent(mm[1])); for (var k in o) KHW[k] = o[k]; } } catch (e) {}
    if (KHW.OFF) return;
    var tex = khDamask(), km = new THREE.TextureLoader().load(siteBase() + 'spatial-home/art/kings-hall-walls.png'); km.anisotropy = 4; disp.push(tex, km);
    var U = { uDam: { value: tex }, uKM: { value: km } }, seen = [], ceil = !!KHW.CEIL, gl2 = !!(SR.renderer && SR.renderer.capabilities.isWebGL2);
    if (ceil) { var ct = new THREE.TextureLoader().load(siteBase() + 'spatial-home/art/kh-ceiling.jpg'); ct.anisotropy = 8; disp.push(ct);
      var V3 = function (a, i) { return new THREE.Vector3(a[i], a[i + 1], a[i + 2]); };
      U.uCeil = { value: ct }; U.uPX = { value: KH_CEIL.map(function (q) { return V3(q.R, 0); }) }; U.uPY = { value: KH_CEIL.map(function (q) { return V3(q.R, 3); }) };
      U.uPZ = { value: KH_CEIL.map(function (q) { return V3(q.R, 6); }) }; U.uPT = { value: KH_CEIL.map(function (q) { return V3(q.t, 0); }) };
      U.uPC = { value: KH_CEIL.map(function (q) { return V3(q.C, 0); }) }; U.uPF = { value: KH_CEIL.map(function (q) { return q.f; }) }; }
    model.traverse(function (o) { if (!o.isMesh || !o.material) return; [].concat(o.material).forEach(function (m) { if (seen.indexOf(m) >= 0) return; seen.push(m);
      m.onBeforeCompile = function (sh) { for (var u in U) sh.uniforms[u] = U[u];
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKW;').replace('#include <project_vertex>', '#include <project_vertex>\nvKW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKW; uniform sampler2D uDam; uniform sampler2D uKM;' + (ceil ? ' uniform sampler2D uCeil; uniform vec3 uPX[4], uPY[4], uPZ[4], uPT[4], uPC[4]; uniform float uPF[4];' : '')).replace('#include <map_fragment>', '#include <map_fragment>\n' + (ceil ? KHC_GLSL(gl2) : '') + KHW_GLSL(dbg)); };
      m.customProgramCacheKey = function () { return 'khw' + (dbg ? 'd' : '') + (gl2 ? '2' : '1') + JSON.stringify(KHW); }; m.needsUpdate = true; }); });
  }
  /* which wall a fragment is on, and where on that wall's elevation in kings-hall-walls.png (rows N, S, W, E from the
     top; red = silk, half red = its galloon, green = curtain, blue = the cloth's broad light and shade; the four rows
     below hold each wall's own depth, so only what lies on the wall itself is re-hung: frames, chairs and vases that
     stand off it keep their scan) */
  function KHW_GLSL(dbg) { return [
    '{ vec3 P = vKW; vec3 c = diffuseColor.rgb;',
    ' float dN = P.z - KHW_N, dS = KHW_S - P.z, dW = P.x - KHW_W, dE = KHW_E - P.x, best = 9.0, row = -1.0, u = 0.0, al = 0.0;',
    ' if (dN > -0.3 && dN < 0.44 && abs(dN) < best) { best = abs(dN); row = 0.0; u = (P.x + 4.6) / 9.2; al = P.x; }',
    ' if (dS > -0.3 && dS < 0.44 && abs(dS) < best) { best = abs(dS); row = 1.0; u = (4.6 - P.x) / 9.2; al = P.x; }',
    ' if (dW > -0.3 && dW < 0.44 && abs(dW) < best) { best = abs(dW); row = 2.0; u = (4.2 - P.z) / 12.1; al = P.z; }',
    ' if (dE > -0.3 && dE < 0.44 && abs(dE) < best) { best = abs(dE); row = 3.0; u = (P.z + 7.9) / 12.1; al = P.z; }',
    ' float v = (P.y - 0.9) / 2.95;',
    ' if (row >= 0.0 && u > 0.0 && u < 1.0 && v > 0.0 && v < 1.0) {',
    '  float tv = clamp(v, 0.004, 0.996); vec3 M = texture2D(uKM, vec2(u, (7.0 - row + tv) / 8.0)).rgb; float wd = texture2D(uKM, vec2(u, (3.0 - row + tv) / 8.0)).r * 0.75 - 0.3;',
    '  float dd = row < 0.5 ? dN : row < 1.5 ? dS : row < 2.5 ? dW : dE;',
    '  float onw = 1.0 - smoothstep(0.022, 0.04, dd - wd);',
    '  float cw = smoothstep(0.62, 0.9, M.r) * onw, gw = smoothstep(0.22, 0.42, M.r) * (1.0 - smoothstep(0.62, 0.9, M.r)) * onw, kw = smoothstep(0.35, 0.75, M.g);',
    '  vec3 sc = sqrt(max(c, 0.0)); float lo = dot(sc, vec3(0.3, 0.55, 0.15)) / 0.9;',
    '  float sh = clamp(mix(M.b, lo, 0.28) / KHW_LREF, 0.42, 1.3);',
    '  vec2 dv = vec2(al, P.y) / KHW_REP; float d = texture2D(uDam, dv).r, d2 = texture2D(uDam, vec2(al, P.y) / (KHW_REP * 0.55) + 0.37).r;',
    '  vec3 silk = mix(vec3(0.13, 0.0105, 0.0155), vec3(0.205, 0.02, 0.025), d) * sh;',
    '  silk += vec3(0.035, 0.010, 0.004) * d * smoothstep(0.85, 1.25, sh);',
    '  float tw = 0.72 + 0.28 * sin((al + P.y) * 340.0);',
    '  vec3 gal = vec3(0.55, 0.36, 0.10) * sh * tw;',
    '  float ks = clamp(M.b / KHW_LREF, 0.3, 1.45);',
    '  vec3 drape = mix(vec3(0.30, 0.19, 0.065), vec3(0.40, 0.27, 0.095), d2) * pow(ks, 1.6);',
    dbg ? '  diffuseColor.rgb = mix(c, vec3(1.0, 0.0, 0.0), cw * 0.7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 1.0, 0.0), gw); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0, 0.3, 1.0), kw * 0.7);' :
    '  c = mix(c, silk, cw); c = mix(c, gal, gw); c = mix(c, drape, kw); diffuseColor.rgb = c;',
    ' } }'].join('\n').replace(/KHW_([A-Z0-9]+)/g, function (_, k) { return (+KHW[k]).toFixed(4); }); }
  var KHW = { W: -4.5, E: 4.42, N: -7.78, S: 4.1, REP: 0.64, LREF: 0.5, CEIL: 1 };
  /* 2026-12-03: the four continents of the stucco ceiling, from the castle's own photographs (Skokloster Castle / SHM,
     public domain on Wikimedia Commons, "Web, Kungssalen. Interiör, detalj, tak, Asien / Amerika / Europa / Afrika",
     88019–88022). Each photograph was registered to the scan (SIFT against an orthographic render of the ceiling, then
     PnP with the scan's own depth: about 6 px error on a 3840 px frame), colour-matched to the scan and packed 2×2 into
     spatial-home/art/kh-ceiling.jpg; here every ceiling fragment the camera saw is re-coloured from it, projected back
     from where the photographer stood (R, t: world → camera; f in pixels of the 3840×2160 frame; C: the camera) */
  var KH_CEIL = [
    { n: 'asien', f: 8500.0, R: [-0.650933, 0.043559, 0.757885, 0.721929, -0.273197, 0.635753, 0.234744, 0.960971, 0.146387], t: [5.06416, 2.71298, -0.23708], C: [1.393, 0.748, -5.528] },
    { n: 'amerika', f: 6750.0, R: [-0.535526, -0.042337, -0.843457, -0.804964, -0.276485, 0.524965, -0.255429, 0.960085, 0.113986], t: [-5.27374, 1.71242, -1.0819], C: [-1.722, 1.289, -5.224] },
    { n: 'europa', f: 8750.0, R: [0.650915, 0.030203, 0.75855, 0.736674, -0.266472, -0.621533, 0.18336, 0.963369, -0.195701], t: [-2.43498, 0.06128, -0.54131], C: [1.639, 0.611, 1.779] },
    { n: 'afrika', f: 9500.0, R: [0.565584, 0.05129, -0.823094, -0.78868, -0.258069, -0.558018, -0.241036, 0.964764, -0.105508], t: [2.17994, 0.12956, -0.30516], C: [-1.204, 0.216, 1.834] }];
  function KHC_GLSL(gl2) { return [
    '{ vec3 P = vKW;',
    ' if (P.y > 3.5) {',
    gl2 ? '  vec3 nn = normalize(cross(dFdx(P), dFdy(P)));' : '',
    '  vec3 acc = vec3(0.0); float aw = 0.0;',
    '  for (int i = 0; i < 4; i++) {',
    '   vec3 q = vec3(dot(uPX[i], P), dot(uPY[i], P), dot(uPZ[i], P)) + uPT[i]; if (q.z <= 0.0) continue;',
    '   vec2 pp = uPF[i] * q.xy / q.z / vec2(3840.0, 2160.0) + 0.5; vec2 e2 = min(pp, 1.0 - pp); float e = min(e2.x, e2.y); if (e <= 0.0) continue;',
    '   float w = smoothstep(0.0, 0.07, e)' + (gl2 ? ' * smoothstep(0.12, 0.35, abs(dot(nn, normalize(uPC[i] - P))))' : '') + ';',
    '   float fi = float(i); vec2 a = vec2((mod(fi, 2.0) + pp.x) * 0.5, 1.0 - (floor(fi * 0.5) + pp.y) * 0.5);',
    '   acc += w * sRGBToLinear(texture2D(uCeil, a)).rgb; aw += w; }',
    '  if (aw > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, acc / aw, min(aw, 1.0));',
    ' } }\n'].join('\n'); }
  /* 2026-12-03 (round 5, the user: portraits too blurred to recover are replaced, in the hall's style): eight of the scan's
     smallest and darkest portraits are hung over with public-domain royal portraits (Wikimedia Commons; spatial-home/art/kh-*.jpg)
     in new carved gilt frames, set where the old ones hang (traced off the walls' elevations) and closed behind to the wall:
     Charles XI and Carl Gustaf Wrangel (Ehrenstrahl), Christina (Bourdon), Elizabeth I (Armada portrait), Louis XIV (Rigaud),
     Charles I (van Dyck), Gustav II Adolf (Merian), Philip IV (Velázquez) */
  var KH_PORTRAITS = [
    { img: 'charles11', p: [4.319, 2.533, -7.458], r: [0.0141, 0.0, 0.9999], w: 0.795, h: 1.065, fw: 0.075, back: 0.095 },
    { img: 'christina', p: [4.318, 1.388, -7.683], r: [0.0018, 0.0, 1.0], w: 0.485, h: 0.525, fw: 0.06, back: 0.095 },
    { img: 'wrangel', p: [4.319, 1.265, -7.0], r: [-0.0145, 0.0, 0.9999], w: 0.56, h: 0.64, fw: 0.05, back: 0.095 },
    { img: 'elizabeth', p: [4.334, 1.265, -6.30], r: [0.0165, 0.0, 0.9999], w: 0.54, h: 0.64, fw: 0.05, back: 0.095 },
    { img: 'louis', p: [4.578, 2.803, 3.26], r: [-0.0003, 0.0, 1.0], w: 1.1, h: 1.645, fw: 0.103, back: 0.062 },
    { img: 'charles1', p: [-1.697, 1.442, -7.65], r: [0.9996, 0.0, -0.0289], w: 0.655, h: 0.795, fw: 0.063, back: 0.095 },
    { img: 'gustav', p: [-4.579, 2.895, -6.665], r: [-0.0388, 0.0, -0.9992], w: 0.91, h: 1.08, fw: 0.086, back: 0.065 },
    { img: 'philip', p: [-4.563, 1.683, -6.677], r: [-0.0378, 0.0, -0.9993], w: 1.005, h: 1.215, fw: 0.094, back: 0.078 }
  ];
  function khPortraits(holder, disp) {
    /* carved gilding: a tileable pattern of acanthus and beading, burnished highs and toned hollows, its own bump */
    var cc = document.createElement('canvas'); cc.width = cc.height = 256; var cx = cc.getContext('2d'); cx.fillStyle = '#c2a052'; cx.fillRect(0, 0, 256, 256);
    function lf(x, y, a, sz, col) { cx.save(); cx.translate(x, y); cx.rotate(a); cx.fillStyle = col; cx.beginPath(); cx.moveTo(0, -sz); cx.bezierCurveTo(sz * 0.7, -sz * 0.5, sz * 0.6, sz * 0.5, 0, sz); cx.bezierCurveTo(-sz * 0.6, sz * 0.5, -sz * 0.7, -sz * 0.5, 0, -sz); cx.fill(); cx.restore(); }
    for (var yy = 0; yy < 4; yy++) for (var xx = 0; xx < 4; xx++) { var px = xx * 64 + 32 + (yy % 2) * 32, py = yy * 64 + 32; [0, 1.57, 3.14, 4.71].forEach(function (a) { lf(px + Math.cos(a) * 14, py + Math.sin(a) * 14, a + 1.57, 15, '#76602e'); lf(px + Math.cos(a) * 13, py + Math.sin(a) * 13 - 1, a + 1.57, 11, '#f4e2a4'); });
      cx.fillStyle = '#5a4a22'; cx.beginPath(); cx.arc(px, py, 6, 0, 6.3); cx.fill(); cx.fillStyle = '#fff2c4'; cx.beginPath(); cx.arc(px - 1.5, py - 1.5, 3.5, 0, 6.3); cx.fill(); }
    var ct = new THREE.CanvasTexture(cc); ct.encoding = THREE.sRGBEncoding; ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(9, 9); ct.anisotropy = 8;
    var cb = new THREE.CanvasTexture(cc); cb.wrapS = cb.wrapT = THREE.RepeatWrapping; cb.repeat.set(9, 9); disp.push(ct, cb);
    var gilt = new THREE.MeshStandardMaterial({ color: lin(0xfff6e2), map: ct, bumpMap: cb, bumpScale: 0.004, roughness: 0.3, metalness: 1, emissive: lin(0x58482a), emissiveMap: ct, envMapIntensity: 2.0 }),
      giltD = new THREE.MeshStandardMaterial({ color: lin(0xc4a35c), roughness: 0.32, metalness: 0.9, emissive: lin(0x352a14), envMapIntensity: 1.6 }),
      back = new THREE.MeshStandardMaterial({ color: lin(0x1a120c), roughness: 0.9 }), up = new THREE.Vector3(0, 1, 0), TL = new THREE.TextureLoader();
    disp.push(gilt, giltD, back);
    function ring(ow, oh, iw, ih) { var s = new THREE.Shape(); s.moveTo(-ow / 2, -oh / 2); s.lineTo(ow / 2, -oh / 2); s.lineTo(ow / 2, oh / 2); s.lineTo(-ow / 2, oh / 2); s.closePath();
      var hl = new THREE.Path(); hl.moveTo(-iw / 2, -ih / 2); hl.lineTo(-iw / 2, ih / 2); hl.lineTo(iw / 2, ih / 2); hl.lineTo(iw / 2, -ih / 2); hl.closePath(); s.holes.push(hl); return s; }
    function shell(sc) { var s = new THREE.Shape(); s.moveTo(-1, 0); for (var i = 0; i <= 10; i++) { var a = Math.PI * i / 10, r = i % 2 ? 0.78 : 1; s.lineTo(-Math.cos(a) * r, Math.sin(a) * r * 1.1); } s.lineTo(1, 0); s.quadraticCurveTo(0.5, -0.5, 0, -0.35); s.quadraticCurveTo(-0.5, -0.5, -1, 0);
      var g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 6 }); g.scale(sc, sc, sc); return g; }
    KH_PORTRAITS.forEach(function (q) {
      var g = new THREE.Group(), r = new THREE.Vector3().fromArray(q.r).normalize(), n = new THREE.Vector3().crossVectors(r, up).normalize();
      g.matrixAutoUpdate = true; g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, up, n)); g.position.fromArray(q.p); holder.add(g);
      var ow = q.w + 0.04, oh = q.h + 0.04, fw = q.fw, cw = ow - 2 * fw, ch = oh - 2 * fw;
      /* the canvas, varnished */
      var t = TL.load(siteBase() + 'spatial-home/art/kh-' + q.img + '.jpg'); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; disp.push(t);
      var cm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 }); disp.push(cm);
      var cv = new THREE.Mesh(new THREE.PlaneGeometry(cw + 0.004, ch + 0.004), cm); cv.position.z = 0.002; g.add(cv);
      /* the frame: a deep cushion moulding, a sight-edge bead, an outer bead and a hollow, carved shells at the corners and a cresting */
      var fr = new THREE.Mesh(new THREE.ExtrudeGeometry(ring(ow - 0.03, oh - 0.03, cw + 0.03, ch + 0.03), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.014, bevelSegments: 4 }), gilt); fr.position.z = 0.0; g.add(fr);
      var sight = new THREE.Mesh(new THREE.ExtrudeGeometry(ring(cw + 0.026, ch + 0.026, cw, ch), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 }), giltD); sight.position.z = 0.006; g.add(sight);
      var ob = new THREE.Mesh(new THREE.ExtrudeGeometry(ring(ow, oh, ow - 0.022, oh - 0.022), { depth: 0.016, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2 }), gilt); ob.position.z = -0.006; g.add(ob);
      var sc = Math.min(0.05, fw * 0.55);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { var m = new THREE.Mesh(shell(sc), gilt); m.position.set(c[0] * (ow / 2 - fw * 0.5), c[1] * (oh / 2 - fw * 0.5), 0.03); m.rotation.z = Math.atan2(c[1], c[0]) - Math.PI / 2; g.add(m); });
      [-1, 1].forEach(function (c) { var m = new THREE.Mesh(shell(sc * 0.8), gilt); m.position.set(0, c * (oh / 2 - fw * 0.5), 0.03); m.rotation.z = c > 0 ? 0 : Math.PI; g.add(m); });
      var cr = new THREE.Mesh(shell(sc * 1.9), gilt); cr.position.set(0, oh / 2 + sc * 0.2, 0.006); g.add(cr);
      /* closed behind to the wall, so the old picture never shows at a slant */
      var bk = new THREE.Mesh(new THREE.BoxGeometry(ow - 0.01, oh - 0.01, q.back), back); bk.position.z = -q.back / 2 - 0.004; g.add(bk);
      g.traverse(function (m) { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; if (m.geometry !== cv.geometry) disp.push(m.geometry); } });
      mergeStatic(g); g.traverse(function (m) { if (m.isMesh && m.name === 'merged') disp.push(m.geometry); });
    });
    /* the east wall's row of three hangs on one crimson velvet mount with a gilt fillet, as a court hang would: the gaps
       between the frames no longer show the scan's old canvases behind them */
    var vel = new THREE.MeshStandardMaterial({ color: lin(0x4a0c14), roughness: 0.92, metalness: 0 }); disp.push(vel);
    KH_MOUNTS.forEach(function (q) {
      var g = new THREE.Group(), r = new THREE.Vector3().fromArray(q.r).normalize(), n = new THREE.Vector3().crossVectors(r, up).normalize();
      g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, up, n)); g.position.fromArray(q.p); holder.add(g);
      var pn = new THREE.Mesh(new THREE.BoxGeometry(q.w, q.h, 0.012), vel); g.add(pn);
      [[0, q.h / 2, q.w, 0.02], [0, -q.h / 2, q.w, 0.02], [q.w / 2, 0, 0.02, q.h + 0.02], [-q.w / 2, 0, 0.02, q.h + 0.02]].forEach(function (s) {
        var m = new THREE.Mesh(new THREE.BoxGeometry(s[2], s[3], 0.022), gilt); m.position.set(s[0], s[1], 0.004); g.add(m); });
      g.traverse(function (m) { if (m.isMesh) { m.receiveShadow = true; disp.push(m.geometry); } });
      mergeStatic(g); g.traverse(function (m) { if (m.isMesh && m.name === 'merged') disp.push(m.geometry); });
    });
  }
  var KH_MOUNTS = [{ p: [4.41, 1.31, -7.0], r: [0, 0, 1], w: 1.98, h: 0.9 }];
  /* behind each pier console: the wall there was never photographed (the scan's own table stood in front of it), so a
     painted wainscot panel in the dado's colours, a gilt rail on top, closes it */
  var KH_PIERS = [{ x0: -2.52, x1: -1.08, z: -7.645 }, { x0: 0.73, x1: 2.15, z: -7.765 }];
  function khPiers(holder, disp) {
    /* unlit like the scan around it, so it reads at the scan's own brightness; painted with the dado's blue-grey panel
       lines and one tulip spray, as the painted wainscot either side of it */
    function paintTex(w) {
      var W = 1024, H = Math.round(W * 0.84 / w), c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), k = W / w;
      x.fillStyle = '#cbc8c0'; x.fillRect(0, 0, W, H);
      var gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(90,80,60,0.10)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      function pnl(x0, y0, x1, y1) { x.strokeStyle = '#8796ab'; x.lineWidth = 0.016 * k; x.strokeRect(x0, y0, x1 - x0, y1 - y0); x.strokeStyle = 'rgba(184,150,80,0.8)'; x.lineWidth = 0.004 * k; x.strokeRect(x0 + 0.016 * k, y0 + 0.016 * k, x1 - x0 - 0.032 * k, y1 - y0 - 0.032 * k); }
      pnl(0.07 * k, 0.05 * k, W - 0.07 * k, 0.2 * k); pnl(0.07 * k, 0.27 * k, W - 0.07 * k, H - 0.06 * k);
      function spray(cx, cy, s) {
        x.strokeStyle = '#4c6a3c'; x.lineWidth = 0.006 * k * s; x.lineCap = 'round';
        x.beginPath(); x.moveTo(cx, cy + 0.2 * k * s); x.bezierCurveTo(cx - 0.02 * k * s, cy + 0.05 * k * s, cx + 0.02 * k * s, cy - 0.05 * k * s, cx, cy - 0.14 * k * s); x.stroke();
        [[-1, 0.08], [1, 0.03], [-1, -0.03], [1, -0.08]].forEach(function (l) { x.fillStyle = l[1] > 0 ? '#3f5e34' : '#55764a'; x.save(); x.translate(cx, cy + l[1] * k * s); x.rotate(l[0] * 0.9); x.beginPath(); x.ellipse(l[0] * 0.045 * k * s, 0, 0.05 * k * s, 0.016 * k * s, 0, 0, 6.3); x.fill(); x.restore(); });
        x.fillStyle = '#b3363a'; x.beginPath(); x.moveTo(cx - 0.03 * k * s, cy - 0.15 * k * s); x.quadraticCurveTo(cx - 0.035 * k * s, cy - 0.2 * k * s, cx - 0.015 * k * s, cy - 0.215 * k * s); x.lineTo(cx, cy - 0.19 * k * s); x.lineTo(cx + 0.015 * k * s, cy - 0.215 * k * s);
        x.quadraticCurveTo(cx + 0.035 * k * s, cy - 0.2 * k * s, cx + 0.03 * k * s, cy - 0.15 * k * s); x.quadraticCurveTo(cx, cy - 0.12 * k * s, cx - 0.03 * k * s, cy - 0.15 * k * s); x.fill();
        x.fillStyle = 'rgba(255,220,200,0.35)'; x.beginPath(); x.ellipse(cx - 0.008 * k * s, cy - 0.175 * k * s, 0.007 * k * s, 0.02 * k * s, 0, 0, 6.3); x.fill();
      }
      spray(W * 0.5, 0.56 * k, 1.1); spray(W * 0.2, 0.58 * k, 0.8); spray(W * 0.8, 0.58 * k, 0.8);
      x.strokeStyle = '#7a8aa0'; x.lineWidth = 0.004 * k; x.beginPath(); x.moveTo(0.2 * k, 0.125 * k); x.lineTo(W - 0.2 * k, 0.125 * k); x.stroke();
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
    }
    var rail = new THREE.MeshStandardMaterial({ color: lin(0xd2b064), roughness: 0.32, metalness: 1 }), stone = new THREE.MeshStandardMaterial({ color: lin(0x3c3833), roughness: 0.35, metalness: 0 });
    disp.push(rail, stone);
    KH_PIERS.forEach(function (q) {
      var w = q.x1 - q.x0, cx = (q.x0 + q.x1) / 2, H = 0.84, g = new THREE.Group(); g.position.set(cx, 0, q.z); holder.add(g);
      var t = paintTex(w), pm = new THREE.MeshBasicMaterial({ map: t }); disp.push(t, pm);
      var b = new THREE.Mesh(new THREE.BoxGeometry(w, H, 0.02), pm); b.position.set(0, H / 2, 0); g.add(b);
      var r = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.035, 0.04), rail); r.position.set(0, H, 0.01); g.add(r);
      var st = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.035, 0.62), stone); st.position.set(0, 0.0175, 0.31); g.add(st);   // a low stone step under the console closes the floor the table hid
      g.traverse(function (m) { if (m.isMesh) { m.receiveShadow = true; disp.push(m.geometry); } });
      mergeStatic(g); g.traverse(function (m) { if (m.isMesh && m.name === 'merged') disp.push(m.geometry); });
    });
  }
  function kingsFinish(ctx) {
    var phDispW = [];
    var R = SR.renderer, scene = ctx.scene, envTex = null;
    if (R && THREE.PMREMGenerator) {
      var es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.BoxGeometry(12, 5, 12), new THREE.MeshBasicMaterial({ color: lin(0x6a5a4a), side: THREE.BackSide })));
      [[0, 2.4, -6, 0xfff4e0, 4], [-6, 2, -2, 0xe8e4ff, 3], [6, 2, -2, 0xe8e4ff, 3], [0, 3.4, 0, 0xffe0b0, 2]].forEach(function (q) { var p = new THREE.Mesh(new THREE.PlaneGeometry(q[4], q[4] * 0.6), new THREE.MeshBasicMaterial({ color: lin(q[3]), side: THREE.DoubleSide })); p.position.set(q[0], q[1], q[2]); p.lookAt(0, 1.5, 0); es.add(p); });
      var pm = new THREE.PMREMGenerator(R); envTex = pm.fromScene(es, 0.04).texture; pm.dispose(); scene.environment = envTex;
    }
    var cl = new THREE.PointLight(0xffd29a, 0.9, 9, 2); cl.position.set(0.01, 2.55, -1.765); ctx.holder.add(cl);
    /* a clean painted sash in each opening: it hides the scan's ragged edge and gives the glass its glazing bars */
    var paint = new THREE.MeshStandardMaterial({ color: lin(0xf1ece2), roughness: 0.5 }), pane = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, roughness: 0.05, metalness: 0.2, depthWrite: false });
    (KINGS.panes || []).forEach(function (q) { var x0 = q[0], x1 = q[1], z = q[2], y0 = 1.0, y1 = 3.38, cx = (x0 + x1) / 2, w = x1 - x0, h = y1 - y0, fw = 0.13, d = 0.12, n = z < 0 ? 1 : -1;
      var fg = new THREE.Group(); ctx.holder.add(fg);
      function b(x, y, bw, bh) { var m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, d), paint); m.position.set(x, y, z); fg.add(m); }
      b(cx, y1 - fw / 2, w + 0.04, fw); b(cx, y0 + fw / 2, w + 0.04, fw); b(x0 + fw / 2, (y0 + y1) / 2, fw, h); b(x1 - fw / 2, (y0 + y1) / 2, fw, h);
      b(cx, (y0 + y1) / 2, 0.05, h - fw); for (var k = 1; k < 4; k++) b(cx, y0 + h * k / 4, w - fw, 0.04);
      var gl = new THREE.Mesh(new THREE.PlaneGeometry(w - fw, h - fw), pane); gl.position.set(cx, (y0 + y1) / 2, z - n * 0.01); fg.add(gl); });
    khWalls(ctx.model, phDispW); khPortraits(ctx.holder, phDispW); khPiers(ctx.holder, phDispW);
    var garden = royalGarden(ctx.holder), mode = 'auto';
    /* 2026-12-03 (the user: the garden read as a cartoon): through the north windows — the desk's side, the one you face —
       the Royal Garden photograph on its depth mesh (scenic-environments/outdoor/royal-garden), seen as from this upper
       floor: argon's hero eye (0, 5.5, 26) put near the home view (0, 1.6, 1.0), so all three north windows fall inside the
       picture; whatever of it would lie in the room (its nearest leaves) is cut away at the wall, and the parterre opens below. A little less colour, a little air, and the day's light on it; the drawn garden
       there stands down once it is in. The south windows keep the drawn garden. */
    var photo = null, phDisp = [];
    try { if (THREE.GLTFLoader) (function () {
      var dir = siteBase() + 'scenic-environments/outdoor/royal-garden/', tex = new THREE.TextureLoader().load(dir + 'albedo.jpg'); tex.flipY = false; tex.anisotropy = 8;
      var U = { uMap: { value: tex }, uK: { value: 1 }, uS: { value: 1 }, uC: { value: 0 } }, pm = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; varying float vZ; varying float vX; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position,1.0); vZ = wp.z; vX = wp.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform sampler2D uMap; uniform float uK; uniform float uS; uniform float uC; varying vec2 vUv; varying float vZ; varying float vX; void main(){ if (uS > 0.0 ? vZ > -8.95 : (vZ < 4.98 || abs(cameraPosition.x + (vX - cameraPosition.x) * (4.9 - cameraPosition.z) / (vZ - cameraPosition.z) - uC) > 0.72)) discard; vec2 m = clamp(1.0 - abs(1.0 - abs(vUv)), 0.001, 0.999); vec3 c = texture2D(uMap, m).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 0.84); c = mix(c, vec3(0.84, 0.88, 0.93), 0.1); gl_FragColor = vec4(c * uK, 1.0); }' });
      phDisp.push(tex, pm);
      var GL = new THREE.GLTFLoader(); if (root.MeshoptDecoder && GL.setMeshoptDecoder) GL.setMeshoptDecoder(root.MeshoptDecoder);
      GL.load(dir + 'scene_mesh.glb', function (gl) { if (!ctx.holder.parent) return; var mdl = gl.scene; mdl.position.set(0, 1.6 - 5.5, 1.0 - 26);
        mdl.traverse(function (q) { if (q.isMesh) { q.material = pm; q.frustumCulled = false; q.castShadow = q.receiveShadow = false; phDisp.push(q.geometry); } });
        ctx.holder.add(mdl); garden.north.visible = false;
        /* round 5: the south windows too (their drawn garden read as a cartoon): the same photograph turned about, its eye
           near the far end of the carpet looking south, cut away at the south wall — one for each window, its eye on that window's axis, each seen only through its own window */
        [-2.865, 0.24, 3.23].forEach(function (cx) { var pm2 = pm.clone(); pm2.uniforms = { uMap: U.uMap, uK: U.uK, uS: { value: -1 }, uC: { value: cx } }; phDisp.push(pm2);
          var md2 = gl.scene.clone(); md2.rotation.y = Math.PI; md2.position.set(cx, 1.6 - 5.5, -1.0 + 26); md2.traverse(function (q) { if (q.isMesh) q.material = pm2; }); ctx.holder.add(md2); });
        photo = U;   // the drawn south garden stays behind it, for the slanting views the photograph does not reach
        apply(); }, undefined, function () {});
    })(); } catch (e) {}
    function apply() { var T = SR.timeOfDay(mode), N = T.night; cl.intensity = 0.6 + 0.7 * N; garden.set(T.light, T.dusk); if (photo) photo.uK.value = 0.1 + 0.9 * T.light; }
    apply();
    return { tick: function (t) { cl.intensity = (0.6 + 0.7 * SR.timeOfDay(mode).night) * (0.95 + 0.05 * Math.sin(t * 6.3) * Math.sin(t * 2.9)); garden.jet.scale.set(1 + 0.06 * Math.sin(t * 7), 1 + 0.08 * Math.sin(t * 5.3), 1 + 0.06 * Math.sin(t * 7)); },
      setTime: function (m) { mode = m || 'auto'; apply(); },
      dispose: function () { photo = null; phDispW.forEach(function (d) { try { d.dispose(); } catch (er) {} }); phDisp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); if (scene.environment === envTex) scene.environment = null; if (envTex) envTex.dispose(); } };
  }
  /* the study's new French window (east wall, beside the desk, after the user's reference): the bookcase there is cut
     away, a walnut casement with glazing bars, reveals, a sill, green velvet drapes under a pelmet; outside, an English
     garden — lawn, a gravel walk, borders of roses, a yew hedge, a sundial, trees and soft hills under the sky */
  function studyWindow(holder) {
    var X = 8.38, Z0 = -4.6, Z1 = -2.6, Y0 = 0.25, Y1 = 3.3, ZC = (Z0 + Z1) / 2, g = new THREE.Group(), mats = []; holder.add(g);
    var wal = new THREE.MeshStandardMaterial({ color: lin(0x3a2214), roughness: 0.4 }), brass = new THREE.MeshStandardMaterial({ color: lin(0xb8903a), roughness: 0.25, metalness: 0.9 });
    function b(m, x, y, z, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); g.add(k); return k; }
    b(wal, 7.95, (Y0 + Y1) / 2, Z0 - 0.06, 1.0, Y1 - Y0 + 0.12, 0.14); b(wal, 7.95, (Y0 + Y1) / 2, Z1 + 0.06, 1.0, Y1 - Y0 + 0.12, 0.14);   // reveals over the cut bookcase
    b(wal, 7.95, Y1 + 0.08, ZC, 1.0, 0.18, Z1 - Z0 + 0.26); b(wal, 7.95, Y0 - 0.05, ZC, 1.06, 0.1, Z1 - Z0 + 0.26);                        // head, sill
    var fw = 0.09, W = Z1 - Z0, H = Y1 - Y0;
    b(wal, X, Y1 - fw / 2, ZC, 0.08, fw, W); b(wal, X, Y0 + fw / 2, ZC, 0.08, fw, W); b(wal, X, (Y0 + Y1) / 2, Z0 + fw / 2, 0.08, H, fw); b(wal, X, (Y0 + Y1) / 2, Z1 - fw / 2, 0.08, H, fw);
    b(wal, X, (Y0 + Y1) / 2, ZC, 0.08, H, 0.07); var TR = Y1 - 0.75; b(wal, X, TR, ZC, 0.08, 0.07, W);                                    // the meeting stiles, the transom
    for (var r = 1; r < 4; r++) b(wal, X, Y0 + (TR - Y0) * r / 4, ZC, 0.05, 0.03, W - 0.1);
    [Z0 + W / 6, Z0 + W / 3 + 0.02, ZC + W / 6 - 0.02, Z1 - W / 6].forEach(function (z) { b(wal, X, (Y0 + TR) / 2, z, 0.05, TR - Y0, 0.03); });
    for (var t = 1; t < 4; t++) b(wal, X, (TR + Y1) / 2, Z0 + W * t / 4, 0.05, Y1 - TR, 0.03);
    [ZC - 0.07, ZC + 0.07].forEach(function (z) { b(brass, X - 0.06, (Y0 + TR) / 2, z, 0.03, 0.18, 0.02); });
    var glassM = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, roughness: 0.05, metalness: 0.2, depthWrite: false });
    var pane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), glassM); pane.rotation.y = -Math.PI / 2; pane.position.set(X + 0.01, (Y0 + Y1) / 2, ZC); g.add(pane);
    /* drapes and a pelmet */
    var velC = document.createElement('canvas'); velC.width = 64; velC.height = 256; var vx = velC.getContext('2d'), vg = vx.createLinearGradient(0, 0, 64, 0);
    vg.addColorStop(0, '#173a26'); vg.addColorStop(0.5, '#2a5a3c'); vg.addColorStop(1, '#173a26'); vx.fillStyle = vg; vx.fillRect(0, 0, 64, 256);
    var velT = new THREE.CanvasTexture(velC); velT.encoding = THREE.sRGBEncoding; velT.wrapS = THREE.RepeatWrapping; velT.repeat.x = 6;
    var vel = new THREE.MeshStandardMaterial({ map: velT, roughness: 0.85, side: THREE.DoubleSide });
    [[Z0 - 0.45, 1], [Z1 + 0.45, -1]].forEach(function (q) { var geo = new THREE.PlaneGeometry(0.75, Y1 - 0.05 + 0.4, 18, 1), pp = geo.attributes.position;
      for (var i = 0; i < pp.count; i++) pp.setZ(i, Math.sin((pp.getX(i) + 0.375) * 26) * 0.05); geo.computeVertexNormals();
      var d = new THREE.Mesh(geo, vel); d.rotation.y = -Math.PI / 2; d.position.set(7.72, (Y1 + 0.4) / 2, q[0]); g.add(d);
      var tie = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 16), brass); tie.rotation.y = Math.PI / 2; tie.scale.set(1, 0.4, 1); tie.position.set(7.66, 1.05, q[0]); g.add(tie); });
    b(wal, 7.68, Y1 + 0.35, ZC, 0.2, 0.32, W + 1.8); b(brass, 7.57, Y1 + 0.22, ZC, 0.01, 0.02, W + 1.8);
    var day = new THREE.PointLight(0xfff2dc, 0.7, 9, 2); day.position.set(7.0, 2.4, ZC); g.add(day);
    /* the garden */
    var out = new THREE.Group(), GY = -0.25; g.add(out);
    function L2(h) { return new THREE.Color(h).convertSRGBToLinear(); }
    function lam(h, o) { var m = new THREE.MeshLambertMaterial(Object.assign({ color: L2(h) }, o || {})); m.userData.base = m.color.clone(); mats.push(m); return m; }
    var skyC = document.createElement('canvas'); skyC.width = 8; skyC.height = 512; var sx = skyC.getContext('2d'), sg = sx.createLinearGradient(0, 0, 0, 512);
    sg.addColorStop(0, '#4a82c4'); sg.addColorStop(0.42, '#9cc2e2'); sg.addColorStop(0.5, '#e8eef0'); sg.addColorStop(1, '#c8d4c0'); sx.fillStyle = sg; sx.fillRect(0, 0, 8, 512);
    var skyT = new THREE.CanvasTexture(skyC); skyT.encoding = THREE.sRGBEncoding; var skyM = new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, depthWrite: false }); skyM.userData.base = new THREE.Color(1, 1, 1); mats.push(skyM);
    var sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16, Math.PI * 0.6, Math.PI * 0.8, 0, Math.PI * 0.5), skyM); sky.renderOrder = -10; sky.position.set(8.4, 0, ZC); out.add(sky);   // only the window's side: the room's own seams stay dark
    var lawn = new THREE.Mesh(new THREE.PlaneGeometry(300, 600), lam(0x6c9a46)); lawn.rotation.x = -Math.PI / 2; lawn.position.set(8.6 + 150, GY, ZC); out.add(lawn);
    var path = new THREE.Mesh(new THREE.PlaneGeometry(40, 2.2), lam(0xd2c6a8)); path.rotation.x = -Math.PI / 2; path.position.set(30, GY + 0.01, ZC); out.add(path);
    var hedge = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 60), lam(0x2c5426)); hedge.position.set(34, GY + 0.9, ZC); out.add(hedge);
    var sd = new THREE.Group(); sd.position.set(16, GY, ZC); out.add(sd);
    var col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.0, 12), lam(0xd8d0bf)); col.position.y = 0.5; sd.add(col);
    var dial = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), lam(0x9a7a3a)); dial.position.y = 1.03; sd.add(dial);
    var rose = [], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), C = new THREE.Color();
    for (var i = 0; i < 70; i++) { var side = i % 2 ? 1 : -1; rose.push([12 + (i >> 1) * 0.75, ZC + side * (1.6 + Math.random() * 0.4)]); }
    var bush = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 10, 8), lam(0xffffff), rose.length);
    rose.forEach(function (q, k) { P3.set(q[0], GY + 0.35, q[1]); S3.set(1, 0.8, 1); M4.compose(P3, Q, S3); bush.setMatrixAt(k, M4); C.set(k % 3 ? 0x3a6a2e : (k % 2 ? 0xc0304a : 0xe890a8)).convertSRGBToLinear(); bush.setColorAt(k, C); }); out.add(bush);
    var trees = []; for (var j = 0; j < 160; j++) { var tx = 14 + Math.random() * 150, tz = ZC + (Math.random() * 2 - 1) * (20 + tx * 0.9); if (Math.abs(tz - ZC) < 4 && tx < 40) continue; trees.push([tx, tz, 0.7 + Math.random() * 0.9]); }
    var crowns = new THREE.InstancedMesh(new THREE.SphereGeometry(3, 12, 8), lam(0xffffff), trees.length), trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.4, 4, 6), lam(0x4a3626), trees.length);
    trees.forEach(function (q, k) { var sc = q[2]; P3.set(q[0], GY + 6 * sc, q[1]); S3.set(sc, sc * 1.15, sc); M4.compose(P3, Q, S3); crowns.setMatrixAt(k, M4); C.setHSL(0.26 + Math.random() * 0.07, 0.42, 0.2 + Math.random() * 0.12).convertSRGBToLinear(); crowns.setColorAt(k, C);
      P3.set(q[0], GY + 2 * sc, q[1]); S3.set(sc, sc, sc); M4.compose(P3, Q, S3); trunks.setMatrixAt(k, M4); }); out.add(crowns); out.add(trunks);
    var hills = new THREE.Mesh(new THREE.CylinderGeometry(240, 240, 30, 48, 1, true, 0, Math.PI), lam(0x7a9a6a, { side: THREE.BackSide })); hills.position.set(8.4, GY + 5, ZC); hills.scale.y = 0.4; out.add(hills);
    out.traverse(function (o) { o.castShadow = false; o.receiveShadow = false; });
    return { set: function (light, dusk) { var k = 0.12 + 0.88 * light; mats.forEach(function (m) { m.color.copy(m.userData.base).multiplyScalar(k); if (dusk > 0.05) m.color.lerp(new THREE.Color(1, 0.62, 0.42).multiply(m.userData.base), dusk * 0.35); }); day.intensity = 0.15 + 0.6 * light; } };
  }
  /* an antique globe for the desk: a brass meridian on a turned stand, a sepia map of blobs for land */
  /* the desk globe (2026-12-02): an antique terrestrial map (parchment land, sea-green water, a graticule, rhumb lines and
     a compass rose), a brass meridian ring with degree ticks, a mahogany horizon ring on three turned legs and a stretcher */
  function globe() {
    var g = new THREE.Group(), brass = new THREE.MeshStandardMaterial({ color: lin(0xc49a44), roughness: 0.24, metalness: 0.92 }), wood = new THREE.MeshStandardMaterial({ color: lin(0x3a1a0e), roughness: 0.32 });
    var c = document.createElement('canvas'); c.width = 1024; c.height = 512; var x = c.getContext('2d'), i;
    var sea = x.createLinearGradient(0, 0, 0, 512); sea.addColorStop(0, '#9fa883'); sea.addColorStop(0.5, '#b2b48e'); sea.addColorStop(1, '#9fa883'); x.fillStyle = sea; x.fillRect(0, 0, 1024, 512);
    function P(lon, lat) { return [(lon + 180) / 360 * 1024, (90 - lat) / 180 * 512]; }
    var land = [[[-168, 66], [-140, 70], [-95, 72], [-75, 62], [-60, 50], [-80, 25], [-97, 18], [-105, 22], [-117, 32], [-125, 48], [-140, 60]],
      [[-80, 10], [-60, 8], [-35, -7], [-40, -22], [-58, -38], [-70, -55], [-75, -40], [-70, -15], [-81, -5]],
      [[-17, 15], [-5, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -15], [32, -29], [20, -35], [12, -18], [9, 4], [-8, 5]],
      [[-10, 36], [-9, 44], [0, 50], [5, 58], [20, 70], [60, 70], [100, 77], [140, 72], [170, 66], [160, 58], [140, 50], [130, 35], [120, 22], [105, 10], [100, 2], [95, 15], [80, 8], [72, 20], [57, 25], [48, 30], [35, 36], [26, 40], [15, 45], [5, 43]],
      [[114, -22], [130, -12], [142, -11], [153, -27], [146, -39], [135, -34], [115, -34]], [[-55, 60], [-20, 70], [-30, 83], [-60, 80]], [[-6, 50], [2, 51], [-3, 58], [-6, 56]], [[130, 31], [141, 36], [142, 44], [136, 35]], [[44, -12], [50, -15], [48, -25], [43, -22]]];
    x.strokeStyle = 'rgba(60,70,50,.25)'; x.lineWidth = 0.8;                                         // rhumb lines from two roses
    [[P(-40, 20), 16], [P(150, -20), 16]].forEach(function (r) { for (i = 0; i < r[1]; i++) { var a = i / r[1] * Math.PI * 2; x.beginPath(); x.moveTo(r[0][0], r[0][1]); x.lineTo(r[0][0] + Math.cos(a) * 600, r[0][1] + Math.sin(a) * 600); x.stroke(); } });
    land.forEach(function (poly) { x.beginPath(); poly.forEach(function (q, k) { var p = P(q[0], q[1]); if (k) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath();
      x.fillStyle = '#d9c391'; x.fill(); x.strokeStyle = 'rgba(120,80,40,.35)'; x.lineWidth = 6; x.stroke(); x.strokeStyle = '#7a5a30'; x.lineWidth = 1.4; x.stroke(); });
    x.strokeStyle = 'rgba(90,70,40,.35)'; x.lineWidth = 0.8; for (i = 1; i < 24; i++) { x.beginPath(); x.moveTo(i * 1024 / 24, 0); x.lineTo(i * 1024 / 24, 512); x.stroke(); } for (i = 1; i < 12; i++) { x.beginPath(); x.moveTo(0, i * 512 / 12); x.lineTo(1024, i * 512 / 12); x.stroke(); }
    x.strokeStyle = 'rgba(140,40,30,.6)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 256); x.lineTo(1024, 256); x.stroke();   // the equator
    var rp = P(-40, 20); x.fillStyle = '#7a3020'; x.beginPath(); for (i = 0; i < 16; i++) { var a2 = i / 16 * Math.PI * 2, rr = i % 2 ? 7 : 22; x.lineTo(rp[0] + Math.cos(a2) * rr, rp[1] + Math.sin(a2) * rr); } x.closePath(); x.fill();
    x.fillStyle = 'rgba(70,50,30,.8)'; x.font = 'italic 15px Georgia, serif'; x.fillText('Mare Atlanticum', 300, 210); x.fillText('Mare Pacificum', 830, 300); x.font = 'italic 11px Georgia, serif'; x.fillText('Oceanus Indicus', 640, 330);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    var Y = 0.27;
    var foot = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.075, 0], [0.078, 0.008], [0.06, 0.016], [0.03, 0.02], [0, 0.02]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 24), wood); g.add(foot);
    var col = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.02], [0.016, 0.02], [0.022, 0.04], [0.012, 0.07], [0.018, 0.1], [0.01, 0.13], [0.012, 0.145], [0, 0.145]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 16), wood); g.add(col);
    var hr = new THREE.Mesh(new THREE.RingGeometry(0.122, 0.142, 48), new THREE.MeshStandardMaterial({ color: lin(0xd8c69a), roughness: 0.6, side: THREE.DoubleSide })); hr.rotation.x = -Math.PI / 2; hr.position.y = Y; g.add(hr);   // the horizon ring, papered
    var hre = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.004, 6, 48), wood); hre.rotation.x = Math.PI / 2; hre.position.y = Y; g.add(hre);
    for (i = 0; i < 3; i++) { var la = i / 3 * Math.PI * 2 + 0.5, leg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, Y - 0.15, 8), wood); leg.position.set(Math.cos(la) * 0.13, (Y + 0.15) / 2, Math.sin(la) * 0.13); g.add(leg);
      var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.13, 6), wood); arm.position.set(Math.cos(la) * 0.065, 0.142, Math.sin(la) * 0.065); arm.rotation.z = Math.PI / 2; arm.rotation.y = -la; g.add(arm); }
    var tilt = new THREE.Group(); tilt.position.y = Y; tilt.rotation.z = 0.41; g.add(tilt);
    var ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 40, 28), new THREE.MeshStandardMaterial({ map: t, roughness: 0.38, metalness: 0 })); ball.rotation.y = 1.9; tilt.add(ball);
    var mer = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.0045, 8, 64), brass); mer.rotation.y = Math.PI / 2; tilt.add(mer);
    var mr2 = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.007, 4, 64), brass); mr2.rotation.y = Math.PI / 2; mr2.scale.set(1, 1, 0.25); tilt.add(mr2);
    [1, -1].forEach(function (sd) { var pin = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), brass); pin.position.y = sd * 0.122; tilt.add(pin); });
    return { group: g, ball: ball };
  }
  /* 2026-12-03: the floor. An oak parquet in point de Hongrie (chevron) over the whole room — each plank its own tone,
     with grain and fine joints, waxed to a satin sheen — framed along the walls by a band of long planks and a walnut
     fillet. On it one large Persian carpet with a real thickness: a madder field with a close herati and abrash bands,
     a navy medallion with a scalloped edge, palmettes and two pendants, quarter medallions in the corners, a mitred
     border (an ivory-cartouche main band between two guards) and an ivory fringe at the ends. Built in pieces so it
     stays sharp underfoot. hw, hd: the room's half size round (cx, cz). */
  function roomCarpet(holder, cx, cz, hw, hd) {
    var g = new THREE.Group(); g.position.set(cx, 0, cz); holder.add(g); var tex = [], mats = [], i, j, k;
    var C = { navy: '#131b33', navyL: '#223052', red: '#4e1115', madder: '#6c1a20', rose: '#8e3436', gold: '#a27a3c', goldL: '#c29c5e', ivory: '#d4c6a2', green: '#2c4838', sky: '#4e6c80' };
    var seed = 1877; function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    /* arabesque tracery: short scrolling stems with a leaf and a blossom, scattered inside the current path */
    function tracery(cx, w0, h0, n, stem, bl) { cx.save(); cx.clip(); for (var q = 0; q < n; q++) { var x0 = rnd() * w0, y0 = rnd() * h0, an = rnd() * 6.283, L0 = 18 + rnd() * 26;
        cx.strokeStyle = stem; cx.lineWidth = 2.2; cx.beginPath(); cx.moveTo(x0, y0); cx.bezierCurveTo(x0 + Math.cos(an) * L0, y0 + Math.sin(an) * L0, x0 + Math.cos(an + 1.6) * L0, y0 + Math.sin(an + 1.6) * L0, x0 + Math.cos(an + 0.8) * L0 * 1.3, y0 + Math.sin(an + 0.8) * L0 * 1.3); cx.stroke();
        var bx = x0 + Math.cos(an + 0.8) * L0 * 1.3, by = y0 + Math.sin(an + 0.8) * L0 * 1.3, c0 = bl[q % bl.length]; for (var a = 0; a < 5; a++) { var aa = a / 5 * 6.283; cx.fillStyle = c0; cx.beginPath(); cx.arc(bx + Math.cos(aa) * 4.5, by + Math.sin(aa) * 4.5, 3.4, 0, 6.3); cx.fill(); }
        cx.fillStyle = stem; cx.beginPath(); cx.ellipse(x0 + Math.cos(an) * L0 * 0.6, y0 + Math.sin(an) * L0 * 0.6, 7, 2.6, an + 0.6, 0, 6.3); cx.fill(); } cx.restore(); }
    function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function wool(x, w, h, amt) { var im = x.getImageData(0, 0, w, h), D = im.data, a = amt || 16; for (var q = 0; q < D.length; q += 4) { if (D[q + 3] < 8) continue; var p = q / 4, n = (Math.random() - 0.5) * a - ((p % w) % 3 === 0 ? 4 : 0) - (((p / w) | 0) % 3 === 0 ? 4 : 0); D[q] += n; D[q + 1] += n; D[q + 2] += n; } x.putImageData(im, 0, 0); }
    function texOf(c, rx, ry) { var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); tex.push(t); return t; }
    function mat(t, layer, o) { var m = new THREE.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1 - layer * 2, polygonOffsetUnits: -1 - layer * 2 }, o || {})); mats.push(m); return m; }
    function lay(geo, m, y, ox, oz) { var me = new THREE.Mesh(geo, m); me.position.set(ox || 0, y, oz || 0); me.receiveShadow = true; g.add(me); return me; }
    function flatPlane(w, d, segX) { var p = new THREE.PlaneGeometry(w, d, segX || 1, 1); p.rotateX(-Math.PI / 2); return p; }
    /* a mitred band: outer edge (length L) at z = 0, inner edge at z = W; u runs along it in repeats of rep, v = 1 outside */
    function side(L, W, rep) {
      var geo = new THREE.BufferGeometry(), P = [-L / 2, 0, 0, L / 2, 0, 0, L / 2 - W, 0, W, -L / 2 + W, 0, W];
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, L / rep, 1, (L - W) / rep, 0, W / rep, 0], 2));
      geo.setIndex([0, 2, 1, 0, 3, 2]); return geo;
    }
    function frame(w, d, W, m, y, ox, oz, rep) {                   // four mitred sides round a w × d rectangle
      [[0, -d / 2, w, 0], [0, d / 2, w, Math.PI], [-w / 2, 0, d, Math.PI / 2], [w / 2, 0, d, -Math.PI / 2]].forEach(function (q) {
        var r = rep ? q[2] / Math.max(1, Math.round(q[2] / rep)) : 1, me = lay(side(q[2], W, r), m, y, (ox || 0) + q[0], (oz || 0) + q[1]); me.rotation.y = q[3]; });
    }
    function hh(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }

    /* ── the parquet: 2 m × 2 m per tile, columns 0.5 m wide, planks 88 mm, alternate columns leaning the other way */
    var PS = 1024, pc = cv(PS, PS), pctx = pc.getContext('2d'), im = pctx.createImageData(PS, PS), D = im.data, COL = 0.5, N = 16, WV = 2 / N, PPM = PS / 2;
    for (j = 0; j < PS; j++) for (i = 0; i < PS; i++) {
      var X = (i + 0.5) / PPM, Y = (j + 0.5) / PPM, col = Math.floor(X / COL), xl = X - col * COL, up = col % 2 === 0;
      var q0 = (Y + (up ? xl : COL - xl)) / WV, p0 = Math.floor(q0), u0 = q0 - p0, pk = ((p0 % N) + N) % N;
      var r0 = hh(col + 1, pk + 1), r1 = hh(pk + 7, col + 3), along = xl / COL;
      var gv = u0 * (7 + r1 * 5) + Math.sin(along * (3 + r0 * 4) + r1 * 20) * (0.35 + r0 * 0.5) + r1 * 13;
      var gr = Math.pow(0.5 + 0.5 * Math.sin(gv * 6.2832), 5) * 0.16 + Math.pow(0.5 + 0.5 * Math.sin(gv * 21 + along * 2), 8) * 0.06;
      var f = (0.84 + r0 * 0.24) * (1 - gr) * (0.97 + hh(i, j) * 0.06);
      if (u0 < 0.025 || u0 > 0.975) f *= 0.45; else if (u0 < 0.05 || u0 > 0.95) f *= 0.85;
      var ex = Math.min(xl, COL - xl) * PPM; if (ex < 1.2) f *= 0.45; else if (ex < 2.4) f *= 0.85;
      var o = (j * PS + i) * 4; D[o] = Math.min(255, (86 + r1 * 12) * f); D[o + 1] = Math.min(255, (54 + r1 * 5) * f); D[o + 2] = Math.min(255, (30 + r1 * 2) * f); D[o + 3] = 255;
    }
    pctx.putImageData(im, 0, 0);
    var MB = 0.34;                                                    // the wall band and its fillet
    lay(flatPlane(2 * hw - 2 * MB + 0.02, 2 * hd - 2 * MB + 0.02), mat(texOf(pc, (2 * hw - 2 * MB) / 2, (2 * hd - 2 * MB) / 2), 0, { roughness: 0.36, envMapIntensity: 0.9 }), 0.004);
    var bc = cv(1024, 128), b = bc.getContext('2d');                 // long planks, 2 m per repeat, three courses, a walnut fillet inside
    for (k = 0; k < 3; k++) { var off = k * 341; for (var s = -1; s < 3; s++) { var x0 = s * 512 + off % 512, t0 = hh(k + 2, s + 5); b.fillStyle = 'rgb(' + ((82 + t0 * 18) | 0) + ',' + ((52 + t0 * 10) | 0) + ',' + ((29 + t0 * 5) | 0) + ')'; b.fillRect(x0, k * 34, 512, 34);
      for (var gl = 0; gl < 7; gl++) { b.fillStyle = 'rgba(40,22,10,' + (0.05 + hh(gl, s + k) * 0.1) + ')'; b.fillRect(x0, k * 34 + 3 + gl * 4.4 + Math.sin(gl + s) * 1.5, 512, 1.2); }
      b.fillStyle = 'rgba(20,10,4,.6)'; b.fillRect(x0, k * 34, 2, 34); } b.fillStyle = 'rgba(20,10,4,.6)'; b.fillRect(0, k * 34 + 33, 1024, 1.5); }
    b.fillStyle = '#c69a52'; b.fillRect(0, 102, 1024, 3); b.fillStyle = '#2c180e'; b.fillRect(0, 105, 1024, 20); b.fillStyle = '#c69a52'; b.fillRect(0, 125, 1024, 3);
    frame(2 * hw, 2 * hd, MB, mat(texOf(bc, 1, 1), 0, { roughness: 0.36, envMapIntensity: 0.9 }), 0.0042, 0, 0, 2);

    /* ── the carpet: RW × RD, its centre at (RX, RZ) in the room */
    var RW = 11.4, RD = 10.2, RX = 0, RZ = -0.5, RY = 0.0125, BW = 0.9, FW = RW - 2 * BW, FD = RD - 2 * BW;
    var body = new THREE.Mesh(new THREE.BoxGeometry(RW, RY - 0.001, RD), new THREE.MeshStandardMaterial({ color: 0x2a1418, roughness: 1 })); mats.push(body.material);
    body.position.set(RX, (RY - 0.001) / 2, RZ); body.receiveShadow = true; g.add(body);
    /* the field: a 0.6 m tile of four herati (a rosette in a lozenge, four curled leaves, small blossoms between) */
    var T = 512, fc = cv(T, T), x = fc.getContext('2d');
    x.fillStyle = C.red; x.fillRect(0, 0, T, T); x.beginPath(); x.rect(0, 0, T, T); tracery(x, T, T, 70, 'rgba(160,112,60,.42)', ['rgba(212,198,162,.4)', 'rgba(142,52,54,.85)', 'rgba(34,48,82,.7)']);
    function dia(px, py, r, colr, lw) { x.strokeStyle = colr; x.lineWidth = lw; x.beginPath(); x.moveTo(px - r, py); x.lineTo(px, py - r); x.lineTo(px + r, py); x.lineTo(px, py + r); x.closePath(); x.stroke(); }
    function herati(px, py, alt) {
      dia(px, py, 62, 'rgba(160,52,56,.9)', 5); dia(px, py, 62, 'rgba(206,168,100,.5)', 1.5);
      for (var a = 0; a < 4; a++) { x.save(); x.translate(px, py); x.rotate(a * Math.PI / 2 + Math.PI / 4);
        x.fillStyle = alt ? 'rgba(46,76,60,.9)' : 'rgba(24,34,64,.92)'; x.beginPath(); x.moveTo(16, 0); x.bezierCurveTo(30, -20, 58, -12, 58, 6); x.bezierCurveTo(46, -2, 32, 6, 16, 0); x.fill();
        x.fillStyle = 'rgba(210,180,120,.55)'; x.beginPath(); x.arc(52, 2, 3, 0, 6.3); x.fill(); x.restore(); }
      for (a = 0; a < 6; a++) { var an = a / 6 * 6.283; x.fillStyle = alt ? 'rgba(222,209,174,.85)' : 'rgba(207,169,104,.9)'; x.beginPath(); x.ellipse(px + Math.cos(an) * 9, py + Math.sin(an) * 9, 7, 4, an, 0, 6.3); x.fill(); }
      x.fillStyle = alt ? C.navy : C.rose; x.beginPath(); x.arc(px, py, 5.5, 0, 6.3); x.fill();
    }
    [[0, 0, 0], [T, 0, 0], [0, T, 0], [T, T, 0], [T / 2, T / 2, 0], [T / 2, 0, 1], [0, T / 2, 1], [T, T / 2, 1], [T / 2, T, 1]].forEach(function (q) { herati(q[0], q[1], q[2]); });
    [[T / 4, T / 4], [3 * T / 4, T / 4], [T / 4, 3 * T / 4], [3 * T / 4, 3 * T / 4]].forEach(function (q) {        // small blossoms
      for (var a = 0; a < 5; a++) { var an = a / 5 * 6.283; x.fillStyle = 'rgba(222,209,174,.7)'; x.beginPath(); x.arc(q[0] + Math.cos(an) * 6, q[1] + Math.sin(an) * 6, 3.6, 0, 6.3); x.fill(); }
      x.fillStyle = C.gold; x.beginPath(); x.arc(q[0], q[1], 3, 0, 6.3); x.fill(); });
    wool(x, T, T);
    var fieldG = flatPlane(FW + 0.04, FD + 0.04, 36), cols = [], pos = fieldG.attributes.position;
    for (i = 0; i < pos.count; i++) { var vx = pos.getX(i), ab = 0.93 + 0.045 * Math.sin(vx * 0.83 + 1.2) + 0.03 * Math.sin(vx * 2.1 + 0.4) + 0.02 * Math.sin(vx * 4.7); cols.push(ab, ab * 0.985, ab * 0.97); }   // abrash: the dye lots, in bands across the warp
    fieldG.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    lay(fieldG, mat(texOf(fc, FW / 0.48, FD / 0.48), 1, { vertexColors: true }), RY, RX, RZ);
    /* over the herati, at a larger scale: an ogee lattice of rose stems with a gold heart, palmettes where they cross,
       a navy rosette in each cell (2.4 m per repeat) — the field reads in two scales, as a fine carpet does */
    var OG = 1024, oc = cv(OG, OG), w3 = oc.getContext('2d'), P2 = OG / 2, AMP = 120; w3.clearRect(0, 0, OG, OG);
    for (var fam = -1; fam <= 1; fam += 2) for (k = -1; k <= 2; k++) { [[14, 'rgba(104,32,36,.95)'], [3, 'rgba(194,156,94,.6)']].forEach(function (st) { w3.strokeStyle = st[1]; w3.lineWidth = st[0]; w3.beginPath();
      for (var q = 0; q <= 128; q++) { var yy2 = q / 128 * OG, xx2 = k * P2 + fam * AMP * Math.sin(yy2 / OG * 6.2832 * 2); if (q) w3.lineTo(xx2, yy2); else w3.moveTo(xx2, yy2); } w3.stroke(); }); }
    function opalm(px, py, rot) { w3.save(); w3.translate(px, py); w3.rotate(rot); w3.fillStyle = C.goldL; w3.beginPath(); w3.ellipse(0, 0, 30, 20, 0, 0, 6.3); w3.fill(); w3.fillStyle = C.navy; w3.beginPath(); w3.ellipse(0, 0, 24, 14, 0, 0, 6.3); w3.fill(); w3.fillStyle = C.ivory; w3.beginPath(); w3.arc(0, 0, 6, 0, 6.3); w3.fill(); w3.restore(); }
    for (k = 0; k <= 2; k++) for (j = 0; j <= 4; j++) opalm(k * P2, j * OG / 4, j % 2 ? Math.PI / 2 : 0);
    function orose(px, py) { for (var a = 0; a < 8; a++) { var an = a / 8 * 6.283; w3.fillStyle = 'rgba(19,27,51,.92)'; w3.beginPath(); w3.ellipse(px + Math.cos(an) * 30, py + Math.sin(an) * 30, 26, 12, an, 0, 6.3); w3.fill(); }
      w3.fillStyle = C.goldL; w3.beginPath(); w3.arc(px, py, 17, 0, 6.3); w3.fill(); w3.fillStyle = C.madder; w3.beginPath(); w3.arc(px, py, 8, 0, 6.3); w3.fill(); }
    for (k = 0; k <= 2; k++) for (j = 0; j <= 2; j++) orose(k * P2 + P2 / 2, j * OG / 2);
    wool(w3, OG, OG, 10);
    lay(flatPlane(FW + 0.04, FD + 0.04), mat(texOf(oc, FW / 2.4, FD / 2.4), 2, { transparent: true, depthWrite: false }), RY, RX, RZ);

    /* the border: 1 m per repeat, outer edge at the top of the canvas */
    var bw = 1024, bh = 922, bdc = cv(bw, bh), y = bdc.getContext('2d');
    function band(y0, y1, colr) { y.fillStyle = colr; y.fillRect(0, y0, bw, y1 - y0); }
    band(0, 22, '#1a1426'); band(22, 30, C.goldL); band(30, 120, C.madder); band(120, 127, C.ivory); band(127, 769, C.navy); band(769, 776, C.ivory); band(776, 866, C.madder); band(866, 874, C.goldL); band(874, bh, C.red);
    for (i = 0; i <= 16; i++) { var gx = i * 64; y.strokeStyle = C.goldL; y.lineWidth = 3; y.beginPath(); y.moveTo(gx, 46); y.lineTo(gx + 22, 75); y.lineTo(gx, 104); y.lineTo(gx - 22, 75); y.closePath(); y.stroke();   // outer guard: lozenges and stars
      y.fillStyle = i % 2 ? C.ivory : C.navyL; y.beginPath(); y.arc(gx, 75, 7, 0, 6.3); y.fill(); y.fillStyle = 'rgba(212,198,162,.7)'; y.beginPath(); y.arc(gx + 32, 75, 4, 0, 6.3); y.fill(); }
    for (i = 0; i <= 21; i++) { var hx = i * 48.76; y.fillStyle = i % 2 ? C.ivory : C.goldL; for (var a = 0; a < 4; a++) { var an2 = a / 4 * 6.283 + 0.785; y.beginPath(); y.arc(hx + Math.cos(an2) * 8, 821 + Math.sin(an2) * 8, 6, 0, 6.3); y.fill(); }   // inner guard: rosettes
      y.fillStyle = C.navy; y.beginPath(); y.arc(hx, 821, 4, 0, 6.3); y.fill(); }
    y.beginPath(); y.rect(0, 127, bw, 642); tracery(y, bw, bh, 120, 'rgba(194,156,94,.4)', ['rgba(212,198,162,.55)', 'rgba(142,52,54,.9)', 'rgba(78,108,128,.8)']);
    var BC = 448;                                                    // the main band: a gold vine through cartouches and rosettes
    y.strokeStyle = C.goldL; y.lineWidth = 4; y.beginPath(); for (j = 0; j <= 256; j++) { var tv = j / 256, vxx = tv * bw, vyy = BC + Math.sin(tv * 6.2832 * 2) * 190; if (j) y.lineTo(vxx, vyy); else y.moveTo(vxx, vyy); } y.stroke();
    function pdrop(L, Wd) { y.beginPath(); y.moveTo(0, -L); y.bezierCurveTo(Wd, -L * 0.55, Wd * 0.9, L * 0.35, 0, L * 0.45); y.bezierCurveTo(-Wd * 0.9, L * 0.35, -Wd, -L * 0.55, 0, -L); y.fill(); }
    for (j = 0; j < 4; j++) { var lx = 128 + j * 256, ly = BC + (j % 2 ? -1 : 1) * 190; y.save(); y.translate(lx, ly); y.scale(1, j % 2 ? -1 : 1);       // palmettes at the vine's crests
      y.fillStyle = C.goldL; pdrop(52, 36); y.fillStyle = C.rose; pdrop(46, 30); y.fillStyle = C.ivory; pdrop(22, 12); y.restore(); }
    function cartouche(cx0) { y.save(); y.translate(cx0, BC); y.beginPath(); for (var q = 0; q <= 120; q++) { var th = q / 120 * 6.2832, r = 1 + 0.07 * Math.sqrt(Math.abs(Math.cos(7 * th))); y.lineTo(Math.cos(th) * 92 * r, Math.sin(th) * 168 * r); } y.closePath();
      y.fillStyle = C.goldL; y.fill(); y.scale(0.93, 0.95); y.fillStyle = C.madder; y.fill(); y.strokeStyle = C.ivory; y.lineWidth = 2.5; y.scale(0.88, 0.9); y.stroke(); y.restore();
      for (var a = 0; a < 6; a++) { var an = a / 6 * 6.283; y.save(); y.translate(cx0, BC); y.rotate(an); y.fillStyle = a % 2 ? C.green : C.navyL; y.beginPath(); y.ellipse(0, -62, 11, 30, 0, 0, 6.3); y.fill(); y.restore(); }
      for (a = 0; a < 8; a++) { var an3 = a / 8 * 6.283; y.fillStyle = C.ivory; y.beginPath(); y.ellipse(cx0 + Math.cos(an3) * 22, BC + Math.sin(an3) * 22, 13, 6, an3, 0, 6.3); y.fill(); }
      y.fillStyle = C.goldL; y.beginPath(); y.arc(cx0, BC, 11, 0, 6.3); y.fill(); }
    function rosette(cx0) { for (var a = 0; a < 8; a++) { var an = a / 8 * 6.283; y.fillStyle = C.goldL; y.beginPath(); y.ellipse(cx0 + Math.cos(an) * 46, BC + Math.sin(an) * 46, 38, 19, an, 0, 6.3); y.fill();
        y.fillStyle = C.madder; y.beginPath(); y.ellipse(cx0 + Math.cos(an) * 46, BC + Math.sin(an) * 46, 33, 15, an, 0, 6.3); y.fill(); }
      y.fillStyle = C.ivory; y.beginPath(); y.arc(cx0, BC, 24, 0, 6.3); y.fill(); y.fillStyle = C.rose; y.beginPath(); y.arc(cx0, BC, 12, 0, 6.3); y.fill(); }
    cartouche(0); cartouche(512); cartouche(1024); rosette(256); rosette(768);
    wool(y, bw, bh);
    frame(RW, RD, BW, mat(texOf(bdc, 1, 1), 2), RY, RX, RZ, 1.0);

    /* the medallion (and its pendants) on a transparent sheet, 6.4 × 4 m */
    var MW = 2048, MH = 1280, md = cv(MW, MH), z = md.getContext('2d'), mx = MW / 2, my = MH / 2, SX = 1.2;
    function blob(R, amp, lobes, sx, cx0, cy0, a0, a1) { z.beginPath(); if (a1 !== undefined) z.moveTo(cx0, cy0); var n = 480;
      for (var q = 0; q <= n; q++) { var th = a0 === undefined ? q / n * 6.2832 : a0 + (a1 - a0) * q / n, r = R * (1 + amp * Math.sqrt(Math.abs(Math.cos(lobes * th / 2)))), px = cx0 + Math.cos(th) * r * sx, py = cy0 + Math.sin(th) * r;
        if (q || a1 !== undefined) z.lineTo(px, py); else z.moveTo(px, py); } z.closePath(); }
    function drop(L, Wd) { z.beginPath(); z.moveTo(0, -L); z.bezierCurveTo(Wd, -L * 0.55, Wd * 0.9, L * 0.35, 0, L * 0.45); z.bezierCurveTo(-Wd * 0.9, L * 0.35, -Wd, -L * 0.55, 0, -L); z.fill(); }
    [-1, 1].forEach(function (sd) {                                   // pendants: a stem, a cartouche, a palmette finial
      z.fillStyle = C.goldL; z.fillRect(Math.min(mx + sd * 560, mx + sd * 880), my - 10, 320, 20);
      var pxx = mx + sd * 735; z.fillStyle = C.goldL; z.beginPath(); z.moveTo(pxx - 118, my); z.lineTo(pxx, my - 132); z.lineTo(pxx + 118, my); z.lineTo(pxx, my + 132); z.closePath(); z.fill();
      z.fillStyle = C.navy; z.beginPath(); z.moveTo(pxx - 104, my); z.lineTo(pxx, my - 118); z.lineTo(pxx + 104, my); z.lineTo(pxx, my + 118); z.closePath(); z.fill();
      z.fillStyle = C.ivory; z.beginPath(); z.moveTo(pxx - 56, my); z.lineTo(pxx, my - 64); z.lineTo(pxx + 56, my); z.lineTo(pxx, my + 64); z.closePath(); z.fill();
      z.fillStyle = C.madder; z.beginPath(); z.arc(pxx, my, 22, 0, 6.3); z.fill();
      z.save(); z.translate(mx + sd * 900, my); z.rotate(sd * Math.PI / 2); z.fillStyle = C.goldL; drop(64, 44); z.fillStyle = C.navy; drop(52, 34); z.fillStyle = C.rose; drop(26, 16); z.restore();
    });
    blob(560, 0.075, 24, SX, mx, my); z.fillStyle = C.goldL; z.fill();
    blob(546, 0.075, 24, SX, mx, my); z.fillStyle = C.navy; z.fill(); z.beginPath(); z.rect(0, 0, MW, MH); blob(546, 0.075, 24, SX, mx, my); tracery(z, MW, MH, 260, 'rgba(194,156,94,.45)', ['rgba(212,198,162,.6)', 'rgba(142,52,54,.95)', 'rgba(78,108,128,.85)']);
    blob(522, 0.075, 24, SX, mx, my); z.strokeStyle = 'rgba(212,198,162,.75)'; z.lineWidth = 3; z.stroke();
    for (k = 0; k < 24; k++) { var ang = k / 24 * 6.2832; z.save(); z.translate(mx, my); z.scale(SX, 1); z.rotate(ang);     // sixteen palmettes, with leaves between
      z.translate(0, -420); z.fillStyle = C.goldL; drop(50, 30); z.fillStyle = k % 3 === 1 ? C.sky : C.madder; drop(44, 25); z.fillStyle = C.ivory; drop(18, 9);
      z.rotate(Math.PI / 24); z.translate(0, -20); z.fillStyle = C.green; z.beginPath(); z.ellipse(80, 40, 14, 40, 0.5, 0, 6.3); z.fill(); z.restore(); }
    z.save(); z.translate(mx, my); z.scale(SX, 1); z.strokeStyle = C.goldL; z.lineWidth = 5; z.beginPath(); z.arc(0, 0, 330, 0, 6.3); z.stroke();
    for (k = 0; k < 40; k++) { var a4 = k / 40 * 6.2832; z.fillStyle = k % 2 ? C.rose : C.ivory; z.beginPath(); z.arc(Math.cos(a4) * 330, Math.sin(a4) * 330, 8, 0, 6.3); z.fill(); } z.restore();
    blob(300, 0.11, 12, SX, mx, my); z.fillStyle = C.goldL; z.fill();
    blob(286, 0.11, 12, SX, mx, my); z.fillStyle = C.madder; z.fill(); tracery(z, MW, MH, 90, 'rgba(194,156,94,.5)', ['rgba(212,198,162,.6)', 'rgba(19,27,51,.8)']);
    for (k = 0; k < 8; k++) { var a5 = k / 8 * 6.2832 + 0.39; z.save(); z.translate(mx, my); z.scale(SX, 1); z.rotate(a5); z.translate(0, -190); z.fillStyle = k % 2 ? C.green : C.navyL; drop(70, 40); z.fillStyle = C.goldL; z.beginPath(); z.arc(0, -10, 8, 0, 6.3); z.fill(); z.restore(); }
    z.save(); z.translate(mx, my); z.scale(SX, 1); z.beginPath(); for (k = 0; k <= 16; k++) { var a6 = k / 16 * 6.2832 - Math.PI / 2, rr = k % 2 ? 84 : 150; if (k) z.lineTo(Math.cos(a6) * rr, Math.sin(a6) * rr); else z.moveTo(Math.cos(a6) * rr, Math.sin(a6) * rr); }
    z.closePath(); z.fillStyle = C.goldL; z.fill(); z.scale(0.88, 0.88); z.fill(); z.fillStyle = C.navy; z.fill();
    for (k = 0; k < 12; k++) { var a7 = k / 12 * 6.2832; z.fillStyle = C.ivory; z.beginPath(); z.ellipse(Math.cos(a7) * 52, Math.sin(a7) * 52, 26, 12, a7, 0, 6.3); z.fill(); }
    z.fillStyle = C.goldL; z.beginPath(); z.arc(0, 0, 34, 0, 6.3); z.fill(); z.fillStyle = C.madder; z.beginPath(); z.arc(0, 0, 16, 0, 6.3); z.fill(); z.restore();
    wool(z, MW, MH);
    lay(flatPlane(6.4, 4.0), mat(texOf(md, 1, 1), 3, { transparent: true, depthWrite: false }), RY, RX, RZ);

    /* the corners: a quarter medallion in each, 2.64 × 2.2 m (mirrored by scale) */
    var SW = 2.64, SH = 2.2, scv = cv(768, 640); z = scv.getContext('2d');
    blob(600, 0.07, 20, 1.2, 0, 0, 0, Math.PI / 2); z.fillStyle = C.goldL; z.fill();
    blob(588, 0.07, 20, 1.2, 0, 0, 0, Math.PI / 2); z.fillStyle = C.navy; z.fill(); tracery(z, 768, 640, 110, 'rgba(194,156,94,.45)', ['rgba(212,198,162,.6)', 'rgba(142,52,54,.95)', 'rgba(78,108,128,.85)']);
    blob(566, 0.07, 20, 1.2, 0, 0, 0, Math.PI / 2); z.strokeStyle = 'rgba(212,198,162,.75)'; z.lineWidth = 3; z.stroke();
    for (k = 0; k < 5; k++) { var a8 = (k + 0.5) / 5 * Math.PI / 2; z.save(); z.scale(1.2, 1); z.rotate(a8 + Math.PI / 2); z.translate(0, -440);
      z.fillStyle = C.goldL; drop(60, 38); z.fillStyle = k % 2 ? C.sky : C.madder; drop(53, 32); z.fillStyle = C.ivory; drop(24, 12); z.restore(); }
    blob(300, 0.1, 10, 1.2, 0, 0, 0, Math.PI / 2); z.fillStyle = C.goldL; z.fill();
    blob(282, 0.1, 10, 1.2, 0, 0, 0, Math.PI / 2); z.fillStyle = C.madder; z.fill();
    for (k = 0; k < 3; k++) { var a9 = (k + 0.5) / 3 * Math.PI / 2; z.save(); z.scale(1.2, 1); z.rotate(a9 + Math.PI / 2); z.translate(0, -170); z.fillStyle = C.green; drop(62, 34); z.restore(); }
    z.fillStyle = C.goldL; z.beginPath(); z.ellipse(0, 0, 86, 72, 0, 0, 6.3); z.fill(); z.fillStyle = C.navy; z.beginPath(); z.ellipse(0, 0, 52, 44, 0, 0, 6.3); z.fill();
    wool(z, 768, 640);
    var spM = mat(texOf(scv, 1, 1), 3, { transparent: true, depthWrite: false });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var me = lay(flatPlane(SW, SH), spM, RY, RX + q[0] * (FW / 2 - SW / 2), RZ + q[1] * (FD / 2 - SH / 2)); me.scale.set(-q[0], 1, -q[1]); });

    /* the fringe at the two ends (the short sides, along z): ivory warp threads, knotted, a little uneven */
    var frc = cv(64, 512); z = frc.getContext('2d'); z.clearRect(0, 0, 64, 512);
    for (j = 0; j < 512; j += 4) { var len = 44 + hh(j, 3) * 18, sh = 0.78 + hh(j, 9) * 0.22; z.fillStyle = 'rgb(' + (222 * sh | 0) + ',' + (210 * sh | 0) + ',' + (176 * sh | 0) + ')'; z.fillRect(64 - len, j + 0.5, len, 2.4); }
    for (j = 0; j < 512; j += 16) { z.fillStyle = 'rgb(200,186,150)'; z.fillRect(52, j, 8, 14); }
    var frM = mat(texOf(frc, 1, RD / 0.5), 1, { alphaTest: 0.5, side: THREE.DoubleSide });
    [-1, 1].forEach(function (sd) { var me = lay(flatPlane(0.14, RD), frM, 0.003, RX + sd * (RW / 2 + 0.07), RZ); me.scale.x = -sd; });

    return function () { tex.forEach(function (t) { t.dispose(); }); mats.forEach(function (m) { m.dispose(); }); g.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); holder.remove(g); };
  }

  /* ───────── book spines (2026-12-01): an atlas of BOOK_N spines, 64 × 448 px each, in three bindings — full leather with
     raised bands, gilt rules, a morocco title label and small gilt tools in the panels; cloth with a gilt title block;
     vellum with a black label. Below the spines: a strip of plain leather (the boards) and of cream (the page block). */
  var BOOK_N = 32, BOOK_TX = null;
  function bookAtlas() {
    if (BOOK_TX) return BOOK_TX;
    var CW = 64, H = 512, c = document.createElement('canvas'); c.width = CW * BOOK_N; c.height = H; var x = c.getContext('2d'), seed = 1871;
    function r() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    /* 2026-12-02: sixteen bindings, each in two variants (column = set × 2 + variant), all of a piece with the room:
       morocco and calf in claret, bottle green, navy, tan and black, gilt-tooled; a few in cloth. No pale vellum. */
    var SETS = [['#5a1716', 'bands'], ['#1d3a2a', 'bands'], ['#1a2440', 'panel'], ['#5c3a20', 'bands'], ['#1a1614', 'panel'], ['#4a1220', 'panel'], ['#24402c', 'cloth'], ['#5e3420', 'bands'],
      ['#3e3a22', 'cloth'], ['#64202a', 'bands'], ['#2a3448', 'cloth'], ['#4a2c1a', 'panel'], ['#3c1e2e', 'bands'], ['#5a3a22', 'panel'], ['#1c3436', 'bands'], ['#2e1a14', 'cloth']];
    var GOLD = '#d2ac5c';
    for (var k = 0; k < BOOK_N; k++) {
      var x0 = k * CW, set = SETS[(k >> 1) % SETS.length], vr = k & 1, style = set[1], base = set[0];
      x.save(); x.beginPath(); x.rect(x0, 0, CW, H); x.clip();
      x.fillStyle = base; x.fillRect(x0, 0, CW, H);
      var g = x.createLinearGradient(x0, 0, x0 + CW, 0); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(0.28, 'rgba(255,240,220,.05)'); g.addColorStop(0.5, 'rgba(255,240,220,.13)'); g.addColorStop(0.74, 'rgba(0,0,0,.04)'); g.addColorStop(1, 'rgba(0,0,0,.5)');
      x.fillStyle = g; x.fillRect(x0, 0, CW, 448);                                                // the rounded spine
      for (var i = 0; i < 320; i++) { x.fillStyle = r() < 0.55 ? 'rgba(0,0,0,' + (0.04 + r() * 0.09) + ')' : 'rgba(255,235,210,' + r() * 0.05 + ')'; x.fillRect(x0 + r() * CW, r() * 448, 1 + r() * 2, 1 + r() * 2); }   // grain, wear
      var hd = x.createLinearGradient(0, 0, 0, 448); hd.addColorStop(0, 'rgba(0,0,0,.25)'); hd.addColorStop(0.06, 'rgba(0,0,0,0)'); hd.addColorStop(0.94, 'rgba(0,0,0,0)'); hd.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = hd; x.fillRect(x0, 0, CW, 448);   // rubbed head and tail
      if (style === 'cloth') { x.strokeStyle = 'rgba(0,0,0,.07)'; x.lineWidth = 1; for (var cy = 0; cy < 448; cy += 3) { x.beginPath(); x.moveTo(x0, cy); x.lineTo(x0 + CW, cy); x.stroke(); } }
      var ink = GOLD;
      function rule(y, w) { x.fillStyle = ink; x.fillRect(x0 + 5, y, CW - 10, w || 2); }
      function dots(y) { x.fillStyle = ink; for (var d = 9; d < CW - 6; d += 6) { x.beginPath(); x.arc(x0 + d, y, 1.1, 0, 6.3); x.fill(); } }
      function fleuron(cy) { x.fillStyle = ink; x.beginPath(); x.moveTo(x0 + CW / 2, cy - 10); x.quadraticCurveTo(x0 + CW / 2 + 8, cy, x0 + CW / 2, cy + 10); x.quadraticCurveTo(x0 + CW / 2 - 8, cy, x0 + CW / 2, cy - 10); x.fill();
        [[-12, 0], [12, 0]].forEach(function (q) { x.beginPath(); x.ellipse(x0 + CW / 2 + q[0], cy, 4, 1.6, 0, 0, 6.3); x.fill(); }); }
      function label(y0, y1, col, lines) { x.fillStyle = col; x.fillRect(x0 + 6, y0, CW - 12, y1 - y0); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(x0 + 6, y1 - 3, CW - 12, 3);
        x.strokeStyle = ink; x.lineWidth = 1; x.strokeRect(x0 + 8.5, y0 + 2.5, CW - 17, y1 - y0 - 5);
        x.fillStyle = ink; for (var l = 0; l < lines; l++) { var ly = y0 + (y1 - y0) * (l + 1) / (lines + 1) - 1.5, lw = l === 0 ? 34 : 22 + (k * 7 + l * 5) % 14; x.fillRect(x0 + (CW - lw) / 2, ly, lw, l === 0 ? 3 : 2); } }
      if (style === 'bands') {
        rule(8, 2); dots(16); dots(430); rule(436, 2);
        [72, 150, 228, 306, 384].forEach(function (by) { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(x0, by + 4, CW, 4); x.fillStyle = 'rgba(255,230,200,.22)'; x.fillRect(x0, by - 3, CW, 3); rule(by - 7, 1.5); rule(by + 9, 1.5); });
        label(82, 140, vr ? '#141210' : '#6a1614', 2);
        label(160, 218, vr ? '#6a1614' : '#141210', 1);
        fleuron(267); fleuron(345); fleuron(420 - 6);
      } else if (style === 'panel') {
        rule(10, 2); rule(15, 1); rule(431, 1); rule(436, 2);
        x.strokeStyle = ink; x.lineWidth = 1.5; x.strokeRect(x0 + 7, 24, CW - 14, 400); x.lineWidth = 1; x.strokeRect(x0 + 11, 28, CW - 22, 392);
        x.fillStyle = ink; for (var t = 0; t < 3; t++) { var tw = t === 0 ? 34 : 20 + (k * 5 + t * 9) % 16; x.fillRect(x0 + (CW - tw) / 2, 64 + t * 16, tw, t === 0 ? 3 : 2); }
        x.beginPath(); x.moveTo(x0 + CW / 2, 220); x.lineTo(x0 + CW / 2 + 12, 248); x.lineTo(x0 + CW / 2, 276); x.lineTo(x0 + CW / 2 - 12, 248); x.closePath(); x.fill();   // the centre lozenge
        x.fillStyle = base; x.beginPath(); x.moveTo(x0 + CW / 2, 230); x.lineTo(x0 + CW / 2 + 7, 248); x.lineTo(x0 + CW / 2, 266); x.lineTo(x0 + CW / 2 - 7, 248); x.closePath(); x.fill();
        x.fillStyle = ink; x.beginPath(); x.arc(x0 + CW / 2, 248, 2.5, 0, 6.3); x.fill(); fleuron(vr ? 150 : 360);
      } else {
        rule(12, 3); rule(19, 1); rule(429, 1); rule(434, 3);
        x.fillStyle = vr ? '#141210' : 'rgba(0,0,0,.25)'; x.fillRect(x0 + 6, 40, CW - 12, 96); x.strokeStyle = ink; x.lineWidth = 1.5; x.strokeRect(x0 + 8, 42, CW - 16, 92);
        x.fillStyle = ink; for (t = 0; t < 3; t++) { var tw2 = t === 0 ? 34 : 18 + (k * 3 + t * 11) % 18; x.fillRect(x0 + (CW - tw2) / 2, 62 + t * 20, tw2, t === 0 ? 4 : 3); }
        x.beginPath(); x.arc(x0 + CW / 2, 392, 6, 0, 6.3); x.fill(); x.fillRect(x0 + 22, 405, CW - 44, 2);
      }
      x.fillStyle = base; x.fillRect(x0, 450, CW, 30);                                             // boards
      x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(x0, 450, CW, 30);
      x.fillStyle = '#a8946e'; x.fillRect(x0, 482, CW, 30);                                        // page block, aged and a little foxed
      for (i = 0; i < 6; i++) { x.fillStyle = 'rgba(120,90,50,.12)'; x.fillRect(x0, 484 + i * 4, CW, 1); }
      x.restore();
    }
    BOOK_TX = new THREE.CanvasTexture(c); BOOK_TX.encoding = THREE.sRGBEncoding; BOOK_TX.anisotropy = 8; return BOOK_TX;
  }

  /* ───────── the bookcases, filled (2026-11-13) ─────────
     The scan puts books (Books_* groups) on only part of its shelves. Every empty stretch of a bookcase row gets books:
     the rows are the scan's own (the bottoms of its books: 0.35 / 1.20 / 2.05 / 2.95 m), the bays are the bookcase
     boards (the horizontal faces at ~1.0 m that lie within half a metre of a wall), the spines stand flush with the
     scan's own books. Skipped: what already has books, the fireplace, the east wall behind the Scenic Window and the
     cut-away bookcase. Leather-bound volumes in a few deep colours, some with gilt bands, now and then a gap or a small
     stack lying flat. Two instanced meshes (the books, the gilt), no shadows. */
  function fillShelves(model, holder, opts) {
    opts = opts || {}; model.updateMatrixWorld(true);
    /* the scan's books stand 0.205 m above their shelf boards (the boards' tops are at 1.00 / 1.86 / 2.73 m, the books'
       bottoms at 1.21 / 2.07 / 2.94): they are set down onto the boards first, and the new books stand on the same rows */
    var DROP = 0.205, CX = 0, CZ = -5.1, ROWS = [0.34 - DROP, 1.21 - DROP, 2.07 - DROP, 2.94 - DROP], WALLS = ['W', 'E', 'N', 'S'], i;
    var _v = new THREE.Vector3(), _w = new THREE.Vector3();
    model.traverse(function (o) {
      if (!/^Books_\d+$/.test(o.name) || !o.parent) return;
      o.getWorldPosition(_v); if (_v.x < -7.3 && VSTORE.some(function (r) { return _v.z > r[0] && _v.z < r[1]; })) { o.visible = false; return; }
      if (_v.z < -11 && VNICHE.some(function (r) { return _v.x > r[0] && _v.x < r[1]; })) { o.visible = false; return; }
      _w.copy(_v); _w.y -= DROP; o.parent.worldToLocal(_v); o.parent.worldToLocal(_w); o.position.add(_w.sub(_v));
    });
    model.updateMatrixWorld(true);
    // Books are lowered onto their shelves above; trim them in their final pose as well.
    model.traverse(function(o) { if (/^Books_\d+$/.test(o.name) && o.visible) carveNiches(o, VICT.niches); });
    // Scanned book clusters have pivots outside their visible span. Clear by their final bounds.
    model.traverse(function(o) {
      if (!o.isMesh || !/Books_/.test(o.name + ' ' + (o.parent ? o.parent.name : ''))) return;
      var b = new THREE.Box3().setFromObject(o);
      if (b.min.x < -7.3 && [[-12.25,-9.85],[-7.65,-5.55]].some(function(z) { return b.max.z > z[0] && b.min.z < z[1]; })) o.visible=false;
    });
    /* 2026-12-01: the rows are read from the scan's own books (the bottoms of their groups, clustered): the CC0 rebuild's
       bookcases have a shelf every ~0.43 m, not the four rows this was first written for, so nothing matched and no
       book was added */
    var MIDROWS = [];
    (function () { var ys = [];
      model.traverse(function (o) { if (!/^Books_\d+$/.test(o.name) || !o.visible) return; var b = new THREE.Box3().setFromObject(o); if (isFinite(b.min.y) && b.max.y - b.min.y < 0.6) ys.push(b.min.y); });
      ys.sort(function (p, q) { return p - q; }); var cl = [];
      ys.forEach(function (y) { var c = cl[cl.length - 1]; if (c && y - c.hi < 0.05) { c.hi = y; c.s += y; c.n++; } else cl.push({ hi: y, s: y, n: 1 }); });
      var found = []; cl.forEach(function (c) { var y = c.s / c.n; if (!found.length || y - found[found.length - 1] > 0.3) found.push(y); });
      if (found.length < 3) return;
      var step = 9; for (var k = 1; k < found.length; k++) if (found[k] - found[k - 1] > 0.3) step = Math.min(step, found[k] - found[k - 1]);
      if (step > 0.7) step /= 2;                                                     // the bookcases have a shelf every ~0.43 m: rows found 0.86 apart have one between
      function near(y) { var best = null; cl.forEach(function (c) { var v = c.s / c.n; if (Math.abs(v - y) < 0.09 && (!best || Math.abs(v - y) < Math.abs(best - y))) best = v; }); return best === null ? y : best; }
      var rows = [found[0]]; for (k = 1; k < found.length; k++) { var n = Math.round((found[k] - found[k - 1]) / step); for (var j = 1; j < n; j++) rows.push(near(found[k - 1] + (found[k] - found[k - 1]) * j / n)); rows.push(found[k]); }   // a shelf with too few of the scan's books to be seen still gets its row
      MIDROWS = rows.filter(function (y) { return found.indexOf(y) < 0; }); ROWS = rows;
    })();
    var GAP = 9; for (i = 1; i < ROWS.length; i++) GAP = Math.min(GAP, ROWS[i] - ROWS[i - 1]); if (GAP > 2) GAP = 0.5;
    var seed = 20261113; function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    function wallOf(x, z) { var dx = x - CX, dz = z - CZ; if (Math.abs(dx) >= Math.abs(dz)) return Math.abs(dx) > 7.0 ? (dx < 0 ? 'W' : 'E') : null; return Math.abs(dz) > 7.0 ? (dz < 0 ? 'N' : 'S') : null; }
    function along(w, x, z) { return (w === 'W' || w === 'E') ? z : x; }
    function depthOf(w, x, z) { return (w === 'W' || w === 'E') ? Math.abs(x - CX) : Math.abs(z - CZ); }   // distance from the room's centre line
    /* 1. the scan's books. Each Books_ group is a few books spread along a shelf, so what is taken is read from the books
       themselves (each small face's span along the wall), not from the group's box; the groups' spans, all rows together,
       say where the bookcases run; their depth says where the spines stand */
    var A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
    function tris(m, fn) {
      var pos = m.geometry.attributes.position, idx = m.geometry.index, cnt = idx ? idx.count : pos.count, M = m.matrixWorld;
      var get = function (k, v) { var j = idx ? idx.getX(k) : k; return v.set(raw(pos, j, 0), raw(pos, j, 1), raw(pos, j, 2)).applyMatrix4(M); };
      for (var k = 0; k + 2 < cnt; k += 3) { get(k, A); get(k + 1, B); get(k + 2, C); fn(A, B, C); }
    }
    var occ = {}, runs = {}, front = {}, back = {}, posts = {}; WALLS.forEach(function (w) { occ[w] = ROWS.map(function () { return []; }); runs[w] = []; front[w] = []; back[w] = []; posts[w] = []; });
    model.traverse(function (o) {
      if (!/^Books_\d+$/.test(o.name)) return;
      var b = new THREE.Box3().setFromObject(o); if (!isFinite(b.min.x)) return;
      var w = wallOf((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2); if (!w) return;
      var r = -1; ROWS.forEach(function (y, k) { if (Math.abs(b.min.y - y) < 0.1) r = k; }); if (r < 0) return;
      var a0 = along(w, b.min.x, b.min.z), a1 = along(w, b.max.x, b.max.z); runs[w].push([Math.min(a0, a1), Math.max(a0, a1)]);
      var d0 = depthOf(w, b.min.x, b.min.z), d1 = depthOf(w, b.max.x, b.max.z); front[w].push(Math.min(d0, d1)); back[w].push(Math.max(d0, d1));
      o.traverse(function (m) { if (m.isMesh) tris(m, function (P, Q, R) {
        var as = [along(w, P.x, P.z), along(w, Q.x, Q.z), along(w, R.x, R.z)], lo = Math.min.apply(null, as), hi = Math.max.apply(null, as);
        if (hi - lo < 0.2) occ[w][r].push([lo, hi]);
      }); });
    });
    /* 2026-12-02: the scan's own books (photographed spines, bright and of every period) are retired once they have told us
       where the rows, bays and spines are: the whole library is one binding scheme now, shelved in sets */
    model.traverse(function (o) { if (/^Books_\d+$/.test(o.name)) o.visible = false; });
    WALLS.forEach(function (w) { occ[w] = ROWS.map(function () { return []; }); });
    function median(a, f) { if (!a.length) return f; a = a.slice().sort(function (p, q) { return p - q; }); return a[a.length >> 1]; }
    var F0 = median([].concat(front.W, front.E, front.N, front.S), 7.98), B0 = median([].concat(back.W, back.E, back.N, back.S), 8.33);
    var FR = {}, BK = {}; WALLS.forEach(function (w) { FR[w] = median(front[w].filter(function (v) { return v > 7.7; }), F0); BK[w] = median(back[w].filter(function (v) { return v > 7.9; }), B0); });
    /* 2. the posts between bookcases (tall faces that come forward to the spines) — no books in front of those */
    model.traverse(function (m) {
      if (!m.isMesh || /Books_|Chandelier|candle|Fireplace|fireplace/.test(m.name + ' ' + (m.parent ? m.parent.name : ''))) return;
      tris(m, function (P, Q, R) {
        var ylo = Math.min(P.y, Q.y, R.y), yhi = Math.max(P.y, Q.y, R.y); if (yhi < 0.4 || ylo > 3.3) return;
        var w = wallOf((P.x + Q.x + R.x) / 3, (P.z + Q.z + R.z) / 3); if (!w) return;
        var dd = (depthOf(w, P.x, P.z) + depthOf(w, Q.x, Q.z) + depthOf(w, R.x, R.z)) / 3; if (dd > FR[w] + 0.06 || dd < FR[w] - 0.25) return;
        e1.subVectors(Q, P); e2.subVectors(R, P); n.crossVectors(e1, e2); var L = n.length(); if (L < 1e-7) return;
        if (Math.abs(n.y / L) > 0.5) return;                                                            // upright faces only
        var as = [along(w, P.x, P.z), along(w, Q.x, Q.z), along(w, R.x, R.z)], lo = Math.min.apply(null, as), hi = Math.max.apply(null, as);
        if (yhi - ylo > 0.25 && hi - lo < 0.45) posts[w].push([lo - 0.015, hi + 0.015, ylo, yhi]);
      });
    });
    function merge(list, gap) { list = list.slice().sort(function (p, q) { return p[0] - q[0]; }); var out = []; list.forEach(function (r) { var l = out[out.length - 1]; if (l && r[0] <= l[1] + gap) l[1] = Math.max(l[1], r[1]); else out.push([r[0], r[1]]); }); return out; }
    function minus(base, cut) { var out = base.slice(); cut.forEach(function (c) { var nx = []; out.forEach(function (r) { if (c[1] <= r[0] || c[0] >= r[1]) { nx.push(r); return; } if (c[0] > r[0]) nx.push([r[0], c[0]]); if (c[1] < r[1]) nx.push([c[1], r[1]]); }); out = nx; }); return out; }
    /* 2026-12-02: a post runs the bookcase's height. Short upright faces that happen to sit at the spines' depth (a
       moulding, a ladder hook) once made a false post that cut a recessed bay in two and left it nearly bookless: a merged
       post is kept only if its faces cover 1.2 m of height */
    WALLS.forEach(function (w) {
      var raw0 = posts[w], m0 = merge(raw0, 0.02);
      posts[w] = m0.filter(function (iv) {
        var ys = raw0.filter(function (f) { return f[0] < iv[1] && f[1] > iv[0]; }).map(function (f) { return [f[2], f[3]]; }).sort(function (a, b) { return a[0] - b[0]; }), cov = 0, cur = null;
        ys.forEach(function (y) { if (cur && y[0] <= cur[1]) cur[1] = Math.max(cur[1], y[1]); else { if (cur) cov += cur[1] - cur[0]; cur = [y[0], y[1]]; } }); if (cur) cov += cur[1] - cur[0];
        return cov > 1.2;
      });
    });
    var PS = opts.skip || {}, SKIP = { N: [[-1.95, 1.95]].concat(PS.N || []), E: (opts.skipE || []), W: (PS.W || []), S: (PS.S || []) }, bays = {};
    WALLS.forEach(function (w) { bays[w] = minus(merge(runs[w], 0.35), SKIP[w].concat(merge(posts[w], 0.02))); });
    /* 3. the books */
    var PAL = ['#4e1712', '#62201a', '#3a130f', '#1f3427', '#1b2e23', '#19253a', '#262a42', '#45291a', '#5a3b22', '#6e5430', '#2a1f18', '#1e1d1b', '#521f30', '#34342a', '#664420'];   // 2026-12-01: old leather, a shade quieter
    var books = [], gilt = [];
    function add(w, a, y, t, h, d, col, lay, v, tint) {
      var dir = (w === 'W' || w === 'N') ? -1 : 1, f = FR[w], c = dir * (f + d / 2);                                 // flush with the spines, back towards the wall
      var p = (w === 'W' || w === 'E') ? [CX + c, y, a] : [a, y, CZ + c];
      books.push({ p: p, s: [d, h, t], w: w, v: v === undefined ? Math.floor(rnd() * BOOK_N) : v, lay: lay, tint: tint || 1 });   // local size: depth, height, thickness (the spine is the local +x face)
    }
    var filled = 0, shelves = [];
    WALLS.forEach(function (w) {
      var bayList = bays[w], pm = merge(posts[w], 0.02);
      ROWS.forEach(function (yb, r) {
        /* 2026-12-01: the CC0 bookcases have a shelf only every 0.86 m; a row of books between two shelves gets its own
           board (run out to the uprights either side), so the bays read as properly divided, not as books in mid-air */
        var isMid = MIDROWS.indexOf(yb) >= 0, rowBays = bayList;
        if (isMid) { rowBays = []; bayList.forEach(function (iv) {
          var lo = null, hi = null; pm.forEach(function (q) { if (q[1] <= iv[0] + 0.01 && iv[0] - q[1] < 0.45) lo = q[1]; if (hi === null && q[0] >= iv[1] - 0.01 && q[0] - iv[1] < 0.45) hi = q[0]; });
          if (lo === null) lo = iv[0] - 0.02; if (hi === null) hi = iv[1] + 0.02;
          if (hi - lo < 0.9) return;                                                      // a narrow stretch stays as it is: a board there would read as a floating ledge
          rowBays.push([lo, hi]);
          var dir = (w === 'W' || w === 'N') ? -1 : 1, dd = BK[w] - FR[w] + 0.04, c = dir * (FR[w] - 0.02 + dd / 2), mid = (lo + hi) / 2, len = hi - lo;
          shelves.push({ p: (w === 'W' || w === 'E') ? [CX + c, yb - 0.013, mid] : [mid, yb - 0.013, CZ + c], s: (w === 'W' || w === 'E') ? [dd, 0.026, len] : [len, 0.026, dd] });
          var lip = dir * (FR[w] - 0.025);
          shelves.push({ p: (w === 'W' || w === 'E') ? [CX + lip, yb - 0.02, mid] : [mid, yb - 0.02, CZ + lip], s: (w === 'W' || w === 'E') ? [0.012, 0.045, len] : [len, 0.045, 0.012] });
        }); }
        var free = minus(rowBays, merge(occ[w][r].map(function (q) { return [q[0] - 0.006, q[1] + 0.006]; }), 0.01)).filter(function (q) { return q[1] - q[0] > 0.05; });
        free.forEach(function (iv) {
          var a = iv[0] + 0.015, end = iv[1] - 0.015, depth = Math.min(0.3, Math.max(0.18, (BK[w] - FR[w]) - 0.03)), folio = r === 0;
          while (a < end - 0.02) {
            var roll = rnd();
            if (roll < 0.05 && end - a > 0.34) {                                                                       // a small stack lying flat
              var L = 0.24 + rnd() * 0.06, k = 2 + Math.floor(rnd() * 3), yy = yb, sc = Math.floor(rnd() * BOOK_N);
              for (var j = 0; j < k; j++) { var th = 0.032 + rnd() * 0.02; add(w, a + L / 2, yy + th / 2, L, th, depth * (0.86 + rnd() * 0.08), null, true, (sc + j * 2) % BOOK_N, 0.95); yy += th; }
              a += L + 0.025; continue;
            }
            /* a set: one binding, one height, one thickness — four to fourteen volumes; now and then one or two odd books */
            var odd = roll < 0.22, n = odd ? 1 + Math.floor(rnd() * 2) : 4 + Math.floor(rnd() * 11), col = Math.floor(rnd() * BOOK_N), tint = 0.92 + rnd() * 0.12;
            /* 2026-12-03 (the user: the books looked too short): heights follow the shelf gap — a set fills 72–92 % of it,
               a folio row nearly all of it — and a taller volume is a little thicker */
            var hr = folio ? 0.86 + rnd() * 0.06 : 0.72 + rnd() * 0.2, h = Math.min(GAP * hr, GAP - 0.035), t = (folio ? 0.042 + rnd() * 0.02 : 0.028 + rnd() * 0.018) * (0.85 + 0.5 * (hr - 0.72)), dp = depth * (folio ? 1 : 0.84 + rnd() * 0.12);
            for (var v = 0; v < n; v++) {
              var tv = odd ? t * (0.8 + rnd() * 0.6) : t * (0.97 + rnd() * 0.06), hv = odd ? Math.min(GAP - 0.035, h * (0.9 + rnd() * 0.16)) : h;
              if (a + tv > end) break;
              add(w, a + tv / 2, yb + hv / 2, tv, hv, dp, null, false, odd ? Math.floor(rnd() * BOOK_N) : col, tint);
              a += tv + 0.0015; filled++;
            }
            if (rnd() < 0.08) a += 0.015 + rnd() * 0.03;                                                                // a book out on loan
          }
        });
      });
    });
    if (!books.length) return { count: 0 };
    var M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sx = new THREE.Vector3(), col = new THREE.Color();
    /* 2026-12-01: each book wears one of BOOK_N spines from an atlas (bookAtlas): the spine on the face to the room, plain
       leather on the boards, a cream page block on top; an instance attribute picks the column */
    var bg = new THREE.BoxGeometry(1, 1, 1), buv = bg.attributes.uv, U0 = 0.06, U1 = 0.94;
    for (var fi = 0; fi < 6; fi++) for (var vi = 0; vi < 4; vi++) { var ix = fi * 4 + vi, u = buv.getX(ix), vv = buv.getY(ix);
      var v0 = fi === 0 ? 0.125 : (fi === 2 || fi === 3) ? 0.01 : 0.07, v1 = fi === 0 ? 1 : (fi === 2 || fi === 3) ? 0.05 : 0.115;
      buv.setXY(ix, U0 + u * (U1 - U0), v0 + vv * (v1 - v0)); }
    var bcol = new Float32Array(books.length); books.forEach(function (b, k) { bcol[k] = b.v; });
    bg.setAttribute('aCol', new THREE.InstancedBufferAttribute(bcol, 1));
    var bookM = new THREE.MeshStandardMaterial({ map: bookAtlas(), color: 0xffffff, roughness: 0.62, metalness: 0.04 });
    bookM.onBeforeCompile = function (sh) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCol;').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_UV\nvUv.x = (vUv.x + aCol) / ' + BOOK_N.toFixed(1) + ';\n#endif');
    };
    var bm = new THREE.InstancedMesh(bg, bookM, books.length), RY = { W: 0, E: Math.PI, N: -Math.PI / 2, S: Math.PI / 2 }, YA = new THREE.Vector3(0, 1, 0);
    books.forEach(function (b, k) {
      Q.setFromAxisAngle(YA, RY[b.w]); M4.compose(V.fromArray(b.p), Q, Sx.fromArray(b.s)); bm.setMatrixAt(k, M4);
      col.setScalar(b.tint * (0.97 + rnd() * 0.05)); bm.setColorAt(k, col);
    });
    Q.set(0, 0, 0, 1);
    bm.instanceMatrix.needsUpdate = true; if (bm.instanceColor) bm.instanceColor.needsUpdate = true; bm.receiveShadow = true; bm.name = 'shelf-books'; holder.add(bm);
    if (shelves.length) {
      var sm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: new THREE.Color(0x4a2414).convertSRGBToLinear(), roughness: 0.45 }), shelves.length);
      shelves.forEach(function (b, k) { M4.compose(V.fromArray(b.p), Q, Sx.fromArray(b.s)); sm.setMatrixAt(k, M4); });
      sm.instanceMatrix.needsUpdate = true; sm.receiveShadow = true; sm.name = 'shelf-boards'; holder.add(sm);
    }
    if (gilt.length) {
      var gm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: new THREE.Color(0xc9a24a).convertSRGBToLinear(), roughness: 0.3, metalness: 0.85 }), gilt.length);
      gilt.forEach(function (b, k) { M4.compose(V.fromArray(b.p), Q, Sx.fromArray(b.s)); gm.setMatrixAt(k, M4); });
      gm.instanceMatrix.needsUpdate = true; gm.name = 'shelf-gilt'; holder.add(gm);
    }
    var info = { count: books.length, gilt: gilt.length, rows: ROWS.map(function (y) { return +y.toFixed(2); }), bays: {}, posts: {} }; WALLS.forEach(function (w) { info.bays[w] = bays[w].length; info.posts[w] = merge(posts[w], 0.02).length; }); info.spans = { bays: bays, posts: WALLS.reduce(function (o, w) { o[w] = merge(posts[w], 0.02); return o; }, {}), front: FR, back: BK };
    root.SpatialShelfBooks = info; return info;
  }

  /* ───────── over the mantel: Seurat, "A Sunday on La Grande Jatte" (1884; public domain, Wikimedia Commons) ─────────
     The scan's mirror over the fireplace makes way for the painting: the canvas 1.25 × 0.83 m in a deep gilt frame with
     a small inner fillet; 1.25 m wide, clear of the viola on the mantel; no picture light. */
  /* 2026-12-02: the masterpieces it can show instead — all public domain, from Wikimedia Commons, 1280 px on the long side.
     A tap on the painting hangs the next one (kept in minest.study.painting); the frame refits to each canvas's proportions. */
  var MASTERPIECES = [
    { id: 'grande-jatte', w: 1280, h: 852, t: '《大碗岛的星期天下午》', a: '修拉 · 1884' },
    { id: 'athens', w: 1280, h: 993, t: '《雅典学院》', a: '拉斐尔 · 1511' },
    { id: 'mona-lisa', w: 859, h: 1280, t: '《蒙娜丽莎》', a: '达·芬奇 · 约 1503' },
    { id: 'starry-night', w: 1280, h: 1013, t: '《星月夜》', a: '梵高 · 1889' },
    { id: 'pearl-earring', w: 1080, h: 1280, t: '《戴珍珠耳环的少女》', a: '维米尔 · 约 1665' },
    { id: 'great-wave', w: 1280, h: 860, t: '《神奈川冲浪里》', a: '葛饰北斋 · 约 1831' },
    { id: 'water-lilies', w: 1280, h: 1230, t: '《睡莲》', a: '莫奈 · 1906' },
    { id: 'wanderer', w: 999, h: 1280, t: '《雾海上的旅人》', a: '弗里德里希 · 约 1818' },
    { id: 'venus', w: 1280, h: 804, t: '《维纳斯的诞生》', a: '波提切利 · 约 1485' },
    { id: 'night-watch', w: 1280, h: 1072, t: '《夜巡》', a: '伦勃朗 · 1642' },
    { id: 'impression', w: 1280, h: 992, t: '《日出·印象》', a: '莫奈 · 1872' }];
  /* things in the room's own dressing that answer a tap (the app asks before its objects): [{ hit: mesh, press: fn → toast }] */
  root.SpatialEnvTaps = root.SpatialEnvTaps || [];
  function mantelPainting(model, holder) {
    var mir = null; model.traverse(function (o) { if (!mir && o.name === 'Fireplace_Mirror') mir = o; });
    var cx = 0, cy = 2.92, z = -11.93;
    if (mir) { var b = new THREE.Box3().setFromObject(mir); if (isFinite(b.min.x)) { cx = (b.min.x + b.max.x) / 2; cy = (b.min.y + b.max.y) / 2; z = b.max.z + 0.005; } mir.visible = false; }
    var F = 0.11, g = new THREE.Group(); g.position.set(cx, cy, z); g.name = 'mantel-painting'; holder.add(g);
    var gilt = new THREE.MeshStandardMaterial({ color: lin(0xc89b45), roughness: 0.32, metalness: 0.85 }), giltD = new THREE.MeshStandardMaterial({ color: lin(0x8a6326), roughness: 0.45, metalness: 0.8 });
    var slip = new THREE.MeshStandardMaterial({ color: lin(0x2a1a10), roughness: 0.9 });
    var canvasM = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0.22 });
    var cur = 0; try { var sv = localStorage.getItem('minest.study.painting'); MASTERPIECES.forEach(function (m, i) { if (m.id === sv) cur = i; }); } catch (e) {}
    var fr = null, tex = null, hit = null;
    function build(W, H) {
      if (fr) { g.remove(fr); fr.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); }
      fr = new THREE.Group(); g.add(fr);
      var cv = new THREE.Mesh(new THREE.PlaneGeometry(W, H), canvasM); cv.position.z = 0.02; fr.add(cv);
      function bar(x, y, w, h, d, zz, m) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, zz); fr.add(k); }
      [[0, (H + F) / 2, W + 2 * F, F], [0, -(H + F) / 2, W + 2 * F, F], [-(W + F) / 2, 0, F, H], [(W + F) / 2, 0, F, H]].forEach(function (q) {
        bar(q[0], q[1], q[2], q[3], 0.07, 0.035, gilt);                                                               // the frame
        var o = q[0] ? Math.sign(q[0]) : 0, v = q[1] ? Math.sign(q[1]) : 0;                                             // its outer bead, a step proud
        bar(q[0] + o * F * 0.38, q[1] + v * F * 0.38, q[2] === F ? F * 0.24 : q[2], q[3] === F ? F * 0.24 : q[3], 0.09, 0.045, gilt);
      });
      [[0, H / 2 + 0.012, W + 0.05, 0.024], [0, -H / 2 - 0.012, W + 0.05, 0.024], [-W / 2 - 0.012, 0, 0.024, H], [W / 2 + 0.012, 0, 0.024, H]].forEach(function (q) { bar(q[0], q[1], q[2], q[3], 0.035, 0.03, giltD); });   // the inner fillet
      /* a carved frame — a pearl bead round the sight edge and the outer edge, an acanthus cartouche at each corner and at
         the middle of the top rail, a dark slip between the fillet and the frame */
      var beads = [], M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
      function ring(hw, hh, step, zz) { var nx = Math.round(2 * hw / step), ny = Math.round(2 * hh / step), k;
        for (k = 0; k <= nx; k++) { beads.push([-hw + k * 2 * hw / nx, hh, zz], [-hw + k * 2 * hw / nx, -hh, zz]); }
        for (k = 1; k < ny; k++) { beads.push([-hw, -hh + k * 2 * hh / ny, zz], [hw, -hh + k * 2 * hh / ny, zz]); } }
      ring(W / 2 + 0.032, H / 2 + 0.032, 0.026, 0.074); ring(W / 2 + F - 0.006, H / 2 + F - 0.006, 0.032, 0.094);
      var bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0085, 8, 6), gilt, beads.length);
      beads.forEach(function (b, k) { M4.compose(new THREE.Vector3(b[0], b[1], b[2]), Q0, one); bm.setMatrixAt(k, M4); }); fr.add(bm);
      function cartouche(x, y, rot, sc) { var c = new THREE.Group(); c.position.set(x, y, 0.1); c.rotation.z = rot; c.scale.setScalar(sc); fr.add(c);
        [[0, 0, 1.1, 1.1, 0], [-0.04, -0.02, 0.6, 1.5, 0.7], [0.04, -0.02, 0.6, 1.5, -0.7], [-0.03, 0.035, 0.5, 1.2, -0.5], [0.03, 0.035, 0.5, 1.2, 0.5]].forEach(function (q) {
          var l = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), gilt); l.position.set(q[0], q[1], 0); l.scale.set(q[2], q[3], 0.5); l.rotation.z = q[4]; c.add(l); }); }
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { cartouche(q[0] * (W / 2 + F * 0.55), q[1] * (H / 2 + F * 0.55), Math.atan2(q[1], q[0]) - Math.PI / 2, 0.9); });
      cartouche(0, H / 2 + F * 0.6, 0, 1.2);
      [[0, H / 2 + 0.006, W + 0.02, 0.012], [0, -H / 2 - 0.006, W + 0.02, 0.012], [-W / 2 - 0.006, 0, 0.012, H], [W / 2 + 0.006, 0, 0.012, H]].forEach(function (q) { bar(q[0], q[1], q[2], q[3], 0.03, 0.03, slip); });
      hit = cv;
    }
    function hang(i, said) {
      var m = MASTERPIECES[(i + MASTERPIECES.length) % MASTERPIECES.length]; cur = MASTERPIECES.indexOf(m);
      var k = Math.min(1.25 / m.w, 1.15 / m.h), W = m.w * k, H = m.h * k;                                     // fits 1.25 × 1.15 m over the mantel shelf
      g.position.y = cy + Math.max(0, H - 0.84) * 0.35;                                                       // a tall canvas rises a little, clear of the garniture
      var t = new THREE.TextureLoader().load(siteBase() + 'spatial-home/art/' + m.id + '.jpg', function () {
        if (SR.renderer) t.anisotropy = Math.min(8, SR.renderer.capabilities.getMaxAnisotropy());
        var old = tex; tex = t; canvasM.map = t; canvasM.emissiveMap = t; canvasM.needsUpdate = true; build(W, H); if (old) old.dispose();
      });
      t.encoding = THREE.sRGBEncoding;
      try { localStorage.setItem('minest.study.painting', m.id); } catch (e) {}
      return said ? m.t + ' ' + m.a + ' · 再点一下换下一幅' : null;
    }
    var m0 = MASTERPIECES[cur], k0 = Math.min(1.25 / m0.w, 1.15 / m0.h); build(m0.w * k0, m0.h * k0); hang(cur);
    var tap = { mesh: function () { return hit; }, press: function () { return hang(cur + 1, true); }, painting: { list: MASTERPIECES, current: function () { return MASTERPIECES[cur].id; }, hang: function (id) { var i = -1; MASTERPIECES.forEach(function (m, j) { if (m.id === id) i = j; }); return i < 0 ? null : hang(i, true); } } };
    root.SpatialEnvTaps.push(tap);
    g.userData.dispose = function () { var i = root.SpatialEnvTaps.indexOf(tap); if (i >= 0) root.SpatialEnvTaps.splice(i, 1); if (tex) tex.dispose(); };
    return g;
  }
  /* 2026-12-02: the study's two chandeliers, cut crystal on gilt bronze, in place of the scan's plain ones (which are hidden):
     a canopy and knopped rod, a corona hung with drops, a cut-glass urn on a baluster column, ten S-scroll arms below and five
     above (their candles stand where the lit flames are drawn: CAND), each with a glass bobeche and prisms, festoons of beads
     from the corona to every arm and swagged between them, a ring of long pendalogues and a crystal ball at the foot. */
  function crystalChandeliers(model, holder) {
    model.traverse(function (o) { if (/^Chandelier_02/.test(o.name)) o.visible = false; });
    var made = [], root3 = new THREE.Group(); root3.name = 'crystal-chandeliers'; holder.add(root3);
    function keep(x) { made.push(x); return x; }
    var brass = keep(new THREE.MeshStandardMaterial({ color: lin(0xc9a04a), roughness: 0.24, metalness: 1, envMapIntensity: 1.4 }));
    var cut = keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0.92, flatShading: true, envMapIntensity: 3.4, emissive: 0x1c1a18 }));
    var glass = keep(new THREE.MeshStandardMaterial({ color: lin(0xf4f0ea), roughness: 0.04, metalness: 0.6, transparent: true, opacity: 0.55, depthWrite: false, flatShading: true, envMapIntensity: 2 }));
    var wax = keep(new THREE.MeshStandardMaterial({ color: lin(0xf3ead6), roughness: 0.55, emissive: lin(0x2a2010) }));
    var beads = [], drops = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
    function bead(p, s) { beads.push(M.compose(V.copy(p), Q.identity(), S.set(s, s * 1.15, s)).clone()); }
    function drop(p, s) { drops.push(M.compose(V.set(p.x, p.y - s * 2.2, p.z), Q.identity(), S.set(s, s * 2.4, s)).clone()); bead(p, s * 0.45); }
    function swag(a, b, sag, step) { var n = Math.max(3, Math.round(a.distanceTo(b) / step)), k; for (k = 0; k <= n; k++) { var t = k / n, p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); bead(p, 0.012); } }
    function lathe(pts, m, seg) { var g = keep(new THREE.LatheGeometry(pts.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), seg || 20)); return new THREE.Mesh(g, m); }
    var colP = [[0, 3.56], [0.03, 3.58], [0.05, 3.66], [0.03, 3.74], [0.022, 3.82], [0.045, 3.9], [0.06, 3.98], [0.04, 4.04], [0.03, 4.1], [0.05, 4.3], [0.075, 4.36], [0.05, 4.42], [0.026, 4.5],
      [0.024, 4.7], [0.06, 4.75], [0.06, 4.8], [0.026, 4.85], [0.02, 5.0], [0.035, 5.1], [0.02, 5.2], [0, 5.2]];
    var urnP = [[0, 4.1], [0.12, 4.14], [0.19, 4.2], [0.21, 4.26], [0.18, 4.31], [0.1, 4.34], [0.06, 4.38], [0, 4.38]];
    var rodP = [[0, 5.2], [0.012, 5.2], [0.012, 5.5], [0.03, 5.56], [0.012, 5.62], [0.012, 5.9], [0.028, 5.95], [0.012, 6.0], [0.012, 6.12], [0.1, 6.16], [0.19, 6.22], [0.2, 6.26], [0, 6.26]];
    var bobP = [[0, -0.012], [0.03, -0.01], [0.058, 0.004], [0.06, 0.01], [0.022, 0.012], [0.02, 0.04], [0.026, 0.06], [0, 0.06]];
    var LOW = [], UP = [];
    for (var k = 0; k < 10; k++) LOW.push(k / 10 * Math.PI * 2);
    for (k = 0; k < 5; k++) UP.push(Math.atan2(0.22, 0.71) + k / 5 * Math.PI * 2);
    function arm(g, a, r0, y0, r1, y1, w) {                                                    // an S-scroll arm in its own vertical plane
      var c = Math.cos(a), sn = Math.sin(a), P = function (r, y) { return new THREE.Vector3(r * c, y, r * sn); };
      var pts = [P(r0, y0), P(r0 + (r1 - r0) * 0.3, y0 - 0.1 * w), P(r0 + (r1 - r0) * 0.68, y0 - 0.04 * w), P(r1 - 0.06, y1 - 0.1), P(r1, y1 - 0.02)];
      var tb = new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.015, 8, false)), brass); g.add(tb);
      var curl = []; for (var j = 0; j <= 14; j++) { var u = j / 14 * Math.PI * 1.6; curl.push(P(r0 + 0.07 + 0.05 * Math.sin(u) * (1 - j / 20), y0 - 0.02 - 0.05 * (1 - Math.cos(u)) * (1 - j / 20))); }   // a C-scroll under it
      g.add(new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curl), 16, 0.006, 6, false)), brass));
      var lf = new THREE.Mesh(keep(new THREE.SphereGeometry(1, 10, 6)), brass); lf.position.copy(pts[2]); lf.scale.set(0.022, 0.012, 0.022); g.add(lf);
      var bb = lathe(bobP, glass, 16); bb.position.copy(P(r1, y1)); g.add(bb);                // the bobeche and the candle in its sleeve
      var cn = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.014, 0.015, 0.1, 12)), wax); cn.position.copy(P(r1, y1 + 0.065 + 0.03)); g.add(cn);
      for (j = 0; j < 8; j++) { var ba = j / 8 * Math.PI * 2; drop(P(r1, y1).add(new THREE.Vector3(Math.cos(ba) * 0.056, -0.004, Math.sin(ba) * 0.056)), j % 2 ? 0.012 : 0.016); }
      drop(P(r1, y1 - 0.02), 0.02);
      return P(r1, y1 - 0.01);
    }
    [-9.4, -1.9].forEach(function (cz) {
      var g = new THREE.Group(); g.position.set(0, 0, cz); root3.add(g);
      g.add(lathe(colP, brass, 24)); g.add(lathe(rodP, brass, 24));
      var urn = lathe(urnP, glass, 12); g.add(urn);
      var tips = LOW.map(function (a) { return arm(g, a, 0.06, 4.3, 1.18, 4.51, 1); });
      var tops = UP.map(function (a) { return arm(g, a, 0.05, 4.78, 0.75, 4.865, 0.6); });
      var cor = new THREE.Mesh(keep(new THREE.TorusGeometry(0.42, 0.01, 8, 48)), brass); cor.rotation.x = Math.PI / 2; cor.position.y = 5.38; g.add(cor);
      var cor2 = new THREE.Mesh(keep(new THREE.TorusGeometry(0.24, 0.008, 8, 40)), brass); cor2.rotation.x = Math.PI / 2; cor2.position.y = 5.5; g.add(cor2);
      for (k = 0; k < 10; k++) { var a = LOW[k], c = new THREE.Vector3(Math.cos(a) * 0.42, 5.38, Math.sin(a) * 0.42);
        var sp = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6)), brass); sp.position.set(Math.cos(a) * 0.33, 5.44, Math.sin(a) * 0.33); sp.lookAt(0, 5.5, 0); sp.rotateX(Math.PI / 2); g.add(sp);
        swag(c, tips[k].clone().add(new THREE.Vector3(0, 0.02, 0)), 0.22, 0.026);                                 // corona → arm
        swag(tips[k], tips[(k + 1) % 10], 0.14, 0.022); swag(tips[k], tips[(k + 1) % 10], 0.3, 0.022);       // arm → arm, in two loops
        drop(tips[k].clone().lerp(tips[(k + 1) % 10], 0.5).setY(tips[k].y - 0.3), 0.024);
        swag(new THREE.Vector3(Math.cos(a) * 0.09, 6.1, Math.sin(a) * 0.09), c.clone().setY(5.4), 0.01, 0.022); swag(new THREE.Vector3(Math.cos(a + 0.31) * 0.09, 6.1, Math.sin(a + 0.31) * 0.09), new THREE.Vector3(Math.cos(a + 0.31) * 0.42, 5.4, Math.sin(a + 0.31) * 0.42), 0.01, 0.022);   // the tent over it
        drop(new THREE.Vector3(Math.cos(a + 0.31) * 0.42, 5.37, Math.sin(a + 0.31) * 0.42), 0.012); drop(c.clone().setY(5.37), 0.014); }
      for (k = 0; k < 5; k++) swag(new THREE.Vector3(Math.cos(UP[k]) * 0.24, 5.5, Math.sin(UP[k]) * 0.24), tops[k], 0.12, 0.024);
      for (k = 0; k < 16; k++) { var b2 = k / 16 * Math.PI * 2; drop(new THREE.Vector3(Math.cos(b2) * 0.2, 4.12, Math.sin(b2) * 0.2), k % 2 ? 0.016 : 0.022); }
      for (k = 0; k < 8; k++) { var b3 = k / 8 * Math.PI * 2; swag(new THREE.Vector3(Math.cos(b3) * 0.2, 4.13, Math.sin(b3) * 0.2), new THREE.Vector3(Math.cos(b3 + Math.PI / 4) * 0.2, 4.13, Math.sin(b3 + Math.PI / 4) * 0.2), 0.05, 0.022); }
      var bsk = new THREE.Mesh(keep(new THREE.TorusGeometry(0.3, 0.008, 6, 40)), brass); bsk.rotation.x = Math.PI / 2; bsk.position.y = 4.02; g.add(bsk);   // the basket of drops under the urn
      for (k = 0; k < 24; k++) { var b4 = k / 24 * Math.PI * 2; drop(new THREE.Vector3(Math.cos(b4) * 0.3, 4.01, Math.sin(b4) * 0.3), k % 2 ? 0.016 : 0.024); if (k % 2 === 0) swag(new THREE.Vector3(Math.cos(b4) * 0.3, 4.02, Math.sin(b4) * 0.3), new THREE.Vector3(Math.cos(b4) * 0.03, 3.58, Math.sin(b4) * 0.03), 0.04, 0.022); }
      for (k = 0; k < 12; k++) swag(new THREE.Vector3(Math.cos(k / 12 * Math.PI * 2) * 0.12, 4.12, Math.sin(k / 12 * Math.PI * 2) * 0.12), new THREE.Vector3(Math.cos(k / 12 * Math.PI * 2) * 0.3, 4.02, Math.sin(k / 12 * Math.PI * 2) * 0.3), 0.02, 0.022);
      var ball = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(0.065, 1)), cut); ball.position.y = 3.5; g.add(ball);
      drops.push(M.compose(V.set(0, 3.36, 0), Q.identity(), S.set(0.026, 0.07, 0.026)).clone());
      g.updateMatrixWorld(true);
      var off = new THREE.Matrix4().makeTranslation(0, 0, cz);                                    // beads and drops so far were placed in g's frame
      [beads, drops].forEach(function (L) { L.forEach(function (m) { if (!m.placed) { m.premultiply(off); m.placed = 1; } }); });
    });
    var bI = new THREE.InstancedMesh(keep(new THREE.OctahedronGeometry(1, 0)), cut, beads.length), dI = new THREE.InstancedMesh(keep(new THREE.OctahedronGeometry(1, 0)), cut, drops.length);
    beads.forEach(function (m, i) { bI.setMatrixAt(i, m); }); drops.forEach(function (m, i) { dI.setMatrixAt(i, m); });
    root3.add(bI, dI); bI.instanceMatrix.needsUpdate = dI.instanceMatrix.needsUpdate = true;
    root3.traverse(function (o) { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    return { lit: function (on) { cut.emissive.set(on ? 0x2a1c0c : 0x000000); wax.emissive.set(on ? lin(0x6a5030) : lin(0x2a2010)); },
      dispose: function () { holder.remove(root3); made.forEach(function (x) { x.dispose(); }); } };
  }
  /* 2026-12-01: a garniture on the chimneypiece shelf (top 1.94 m, front z −11.6): brass candlesticks with beeswax candles,
     blue-and-white ginger jars at the ends, a gilt carriage clock in the middle */
  function mantelGarniture(holder) {
    var g = new THREE.Group(); g.name = 'mantel-garniture'; g.position.set(0, 1.94, -11.8); holder.add(g);
    var brass = new THREE.MeshStandardMaterial({ color: lin(0xc9a24a), roughness: 0.25, metalness: 0.9 }), wax = new THREE.MeshStandardMaterial({ color: lin(0xf0e4c4), roughness: 0.6 });
    function V2(a) { return a.map(function (q) { return new THREE.Vector2(q[0], q[1]); }); }
    var stickG = new THREE.LatheGeometry(V2([[0, 0], [0.055, 0], [0.055, 0.01], [0.04, 0.02], [0.018, 0.04], [0.014, 0.08], [0.022, 0.1], [0.012, 0.13], [0.012, 0.18], [0.02, 0.2], [0.028, 0.205], [0.016, 0.215], [0, 0.215]]), 24);
    [-0.6, 0.6].forEach(function (x) { var st = new THREE.Mesh(stickG, brass); st.position.x = x; g.add(st);
      var cd = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 12), wax); cd.position.set(x, 0.295, 0); g.add(cd);
      var wick = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.012, 4), new THREE.MeshBasicMaterial({ color: 0x111111 })); wick.position.set(x, 0.38, 0); g.add(wick); });
    /* the jars: a painted canvas (cobalt prunus on white) round a lathe body, a domed lid */
    var jc = document.createElement('canvas'); jc.width = 512; jc.height = 256; var jx = jc.getContext('2d'); jx.fillStyle = '#eef0f2'; jx.fillRect(0, 0, 512, 256);
    jx.fillStyle = '#1c3a8a'; jx.fillRect(0, 0, 512, 22); jx.fillRect(0, 234, 512, 22);
    jx.strokeStyle = '#1c3a8a'; jx.lineWidth = 4; for (var i = 0; i < 6; i++) { jx.beginPath(); var bx = i * 86 + 20; jx.moveTo(bx, 220); jx.bezierCurveTo(bx + 30, 160, bx - 20, 110, bx + 40, 50); jx.stroke();
      for (var k = 0; k < 5; k++) { var fx = bx + 10 + k * 7, fy = 190 - k * 30; jx.fillStyle = '#2a4aa0'; for (var pt = 0; pt < 5; pt++) { var an = pt / 5 * 6.283; jx.beginPath(); jx.arc(fx + Math.cos(an) * 6, fy + Math.sin(an) * 6, 4, 0, 6.3); jx.fill(); } } }
    var jt = new THREE.CanvasTexture(jc); jt.encoding = THREE.sRGBEncoding;
    var porc = new THREE.MeshStandardMaterial({ map: jt, roughness: 0.12, metalness: 0 }), porcL = new THREE.MeshStandardMaterial({ color: lin(0x1c3a8a), roughness: 0.12 });
    var jarG = new THREE.LatheGeometry(V2([[0, 0], [0.05, 0], [0.07, 0.03], [0.085, 0.09], [0.082, 0.15], [0.06, 0.2], [0.045, 0.215], [0.045, 0.225]]), 32), lidG = new THREE.SphereGeometry(0.05, 20, 10, 0, 6.3, 0, Math.PI / 2);
    [-1.08, 1.08].forEach(function (x) { var j = new THREE.Mesh(jarG, porc); j.position.x = x; g.add(j); var l = new THREE.Mesh(lidG, porcL); l.scale.y = 0.7; l.position.set(x, 0.224, 0); g.add(l);
      var kn = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), brass); kn.position.set(x, 0.262, 0); g.add(kn); });
    /* the carriage clock: a gilt case, glass sides, an enamel dial, a swing handle */
    var ck = new THREE.Group(); g.add(ck);
    function b(m, x, y, z, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); ck.add(k); return k; }
    b(brass, 0, 0.008, 0, 0.13, 0.016, 0.1); b(brass, 0, 0.165, 0, 0.13, 0.014, 0.1);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { b(brass, q[0] * 0.058, 0.086, q[1] * 0.042, 0.012, 0.15, 0.012); });
    b(new THREE.MeshStandardMaterial({ color: lin(0x3a2a18), roughness: 0.5, metalness: 0.4 }), 0, 0.086, -0.01, 0.1, 0.14, 0.06);
    var dc = document.createElement('canvas'); dc.width = dc.height = 128; var dx = dc.getContext('2d'); dx.fillStyle = '#f6efde'; dx.fillRect(0, 0, 128, 128); dx.strokeStyle = '#222'; dx.fillStyle = '#222'; dx.lineWidth = 2;
    dx.beginPath(); dx.arc(64, 64, 54, 0, 6.3); dx.stroke(); dx.font = '13px Georgia, serif'; dx.textAlign = 'center'; dx.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach(function (t, k) { var an = k / 12 * 6.283 - Math.PI / 2; dx.fillText(t, 64 + Math.cos(an) * 42, 64 + Math.sin(an) * 42); });
    dx.lineWidth = 3; dx.beginPath(); dx.moveTo(64, 64); dx.lineTo(64 + 22, 64 - 12); dx.moveTo(64, 64); dx.lineTo(64 - 6, 64 - 34); dx.stroke();
    var dt = new THREE.CanvasTexture(dc); dt.encoding = THREE.sRGBEncoding;
    var dial = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), new THREE.MeshStandardMaterial({ map: dt, roughness: 0.3 })); dial.position.set(0, 0.09, 0.0505); ck.add(dial);
    var handle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.004, 6, 20, Math.PI), brass); handle.position.set(0, 0.172, 0); ck.add(handle);
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return function () { holder.remove(g); g.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); jt.dispose(); dt.dispose(); };
  }

  /* ───────── 2026-11-13 (the user's marked-up screenshot): the window built into the bookcases, curtains, a study door ─────────
     Shared: a walnut with the bookcases' grain and tone, a deep green velvet with a gold fringe. */
  var VW = { z: -8.9, w: 6.8, h: 4.5, x: 8.45, face: 7.62 };            // the window: centre z, glass width / height, glass plane x, the bookcases' face x
  var VDOOR = { z: -3.6, x: 8.3 };
  var VNICHE = [[-6.7, -5.3], [5.3, 6.7]];
  var VSTORE = [[-4.85, -2.55], [-12.98, -9.27], [-7.06, -5.33]];   // west bookcases left bare: the shelf bay, bay C (the board), bay A (the rotating bookcase)   // two bays of the north bookcases left bare for the viola and vases
  function vicMats() {
    if (vicMats.m) return vicMats.m;
    var c = document.createElement('canvas'); c.width = 256; c.height = 512; var x = c.getContext('2d');
    x.fillStyle = '#4a2a17'; x.fillRect(0, 0, 256, 512);
    for (var i = 0; i < 140; i++) { var px = Math.random() * 256, w = 1 + Math.random() * 3; x.strokeStyle = 'rgba(' + (Math.random() < 0.5 ? '30,14,6' : '110,64,34') + ',' + (0.12 + Math.random() * 0.25) + ')'; x.lineWidth = w;
      x.beginPath(); x.moveTo(px, 0); for (var y = 0; y <= 512; y += 32) x.lineTo(px + Math.sin(y / 70 + i) * 4, y); x.stroke(); }
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    var v = document.createElement('canvas'); v.width = 128; v.height = 32; var y2 = v.getContext('2d'), gr = y2.createLinearGradient(0, 0, 128, 0);
    for (var k = 0; k <= 8; k++) gr.addColorStop(k / 8, k % 2 ? '#2c5a3e' : '#12301f'); y2.fillStyle = gr; y2.fillRect(0, 0, 128, 32);
    var vt = new THREE.CanvasTexture(v); vt.encoding = THREE.sRGBEncoding; vt.wrapS = THREE.RepeatWrapping;
    vicMats.m = {
      wood: new THREE.MeshStandardMaterial({ map: t, color: 0xffffff, roughness: 0.48, metalness: 0.02 }),
      woodD: new THREE.MeshStandardMaterial({ map: t, color: lin(0x9a8070), roughness: 0.5 }),
      woodL: new THREE.MeshStandardMaterial({ map: t, color: lin(0xffe2c8), roughness: 0.45 }),
      gilt: new THREE.MeshStandardMaterial({ color: lin(0xc8a050), roughness: 0.3, metalness: 0.85 }),
      velvet: new THREE.MeshStandardMaterial({ color: lin(0xffffff), map: vt, roughness: 0.82, side: THREE.DoubleSide }),
      fringe: new THREE.MeshStandardMaterial({ color: lin(0xb8913e), roughness: 0.6, metalness: 0.4 }),
      dark: new THREE.MeshStandardMaterial({ color: lin(0x0c0907), roughness: 0.9 })
    };
    vicWoodMats();
    return vicMats.m;
  }
  /* the casework (board, door, cases) takes the study's figured mahogany once it exists (vicSurfaces makes it) */
  function vicWoodMats() {
    var W = vicSurfaces.wood, m = vicMats.m; if (!W || !m || m.wood.map === W.light) return;
    m.wood.map = W.light; m.wood.color.set(0xd8c8c0); m.woodD.map = W.dark; m.woodD.color.set(0xffffff); m.woodL.map = W.light; m.woodL.color.set(0xffffff);
    [m.wood, m.woodD, m.woodL].forEach(function (x) { x.bumpMap = W.bump; x.bumpScale = 0.001; x.roughness = 0.34; x.needsUpdate = true; });
  }
  function bxv(g, m, x, y, z, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; g.add(k); return k; }
  /* a raised panel on a face facing +z (a frame, a sunk field, a raised centre) */
  function vpanel(g, M, x, y, z, w, h) { bxv(g, M.woodD, x, y, z + 0.004, w, h, 0.008); bxv(g, M.wood, x, y, z + 0.012, w - 0.07, h - 0.07, 0.012); bxv(g, M.woodL, x, y, z + 0.02, w - 0.16, h - 0.16, 0.008); }
  /* curtains: a pleated velvet drape gathered at a tie-back, hung from the pelmet. side -1: its outer edge on the left */
  function vdrape(g, M, xOuter, side, z, top, w0, w1) {
    var tie = 1.15, geo = new THREE.PlaneGeometry(1, top, 40, 24), P = geo.attributes.position, U = [], Y = [], i;
    for (i = 0; i < P.count; i++) { U.push(P.getX(i) + 0.5); Y.push(P.getY(i) + top / 2); }
    var tb = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 20), M.fringe); tb.scale.set(1, 0.45, 1); tb.rotation.x = Math.PI / 2; g.add(tb);
    var tas = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 10), M.fringe); g.add(tas);
    /* t = 0: drawn back and held at the tie-back; t = 1: drawn across the window */
    function set(t) {
      for (var i = 0; i < P.count; i++) {
        var u = U[i], y = Y[i];
        var wo = y < tie ? w0 * (0.42 + 0.3 * Math.pow((tie - y) / tie, 1.4)) : w0 * (0.42 + 0.58 * Math.pow((y - tie) / (top - tie), 0.8));
        var wd = wo + (w1 - wo) * t, ff = 13 * (1 + (w1 / 1.05 - 1) * t);
        var fold = Math.sin(u * Math.PI * ff) * 0.055 * (0.55 + wd / w0 * 0.6 * (1 - t) + 0.6 * t) + (y < 0.06 ? 0.02 : 0);
        P.setXYZ(i, xOuter + side * u * wd, y, z + fold + (1 - u) * 0.03);
      }
      P.needsUpdate = true; geo.computeVertexNormals();
      tb.position.set(xOuter + side * w0 * 0.2, tie, z + 0.05); tas.position.set(xOuter + side * w0 * 0.4, tie - 0.12, z + 0.09); tb.visible = tas.visible = t < 0.5;
    }
    var d = new THREE.Mesh(geo, M.velvet); d.castShadow = true; g.add(d);
    set(0);
    return { set: set };
  }
  /* ───────── the study's own typewriter, planner and quill (2026-12-03). The things keep what they are (their tap, hit box,
     close-up, anchor and o.k); in the study each is drawn as a period piece of its own instead of the block model, and its
     moving parts follow o.k exactly as the block parts do (keys, carriage and paper; the cover; the quill writing). The
     glowing words the quill writes stay the thing's own. */
  function vSeg(k, a, b) { return Math.max(0, Math.min(1, (k - a) / (b - a))); }
  function vEase(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function vCanvas(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }
  function vGrain(x, w, h, a) { var im = x.getImageData(0, 0, w, h), D = im.data; for (var i = 0; i < D.length; i += 4) { if (D[i + 3] < 8) continue; var n = (Math.random() - 0.5) * a; D[i] += n; D[i + 1] += n; D[i + 2] += n; } x.putImageData(im, 0, 0); }
  function vDeskMats() {
    var S = function (o) { return new THREE.MeshStandardMaterial(o); };
    return {
      enamel: S({ color: lin(0x0b0b0d), roughness: 0.16, metalness: 0.35, envMapIntensity: 1.5 }),
      nickel: S({ color: lin(0xd2d4d8), roughness: 0.14, metalness: 1, envMapIntensity: 1.6 }),
      gilt: S({ color: lin(0xcaa24e), roughness: 0.24, metalness: 1, envMapIntensity: 1.5 }),
      rubber: S({ color: lin(0x121212), roughness: 0.7 }),
      keycap: S({ color: lin(0x08080a), roughness: 0.06, metalness: 0.2, envMapIntensity: 1.6 }),
      mahog: S({ color: lin(0x3a180c), roughness: 0.3, metalness: 0.02, envMapIntensity: 1.1 }),
      ink: S({ color: lin(0x05060c), roughness: 0.04, metalness: 0.3 }),
      crystal: S({ color: lin(0xeef3f6), roughness: 0.02, metalness: 0.6, transparent: true, opacity: 0.5, flatShading: true, envMapIntensity: 2.6, depthWrite: false }),
      wax: S({ color: lin(0x8a1414), roughness: 0.45 }),
      giltDS: S({ color: lin(0xcaa24e), roughness: 0.24, metalness: 1, envMapIntensity: 1.5, side: THREE.DoubleSide })
    };
  }
  function vMerge(items) {                                             // [{ g, m: Matrix4, uv?: fn(u, v) → [u, v] }] → one geometry
    var P = [], N = [], U = [];
    items.forEach(function (it) { var g = it.g.index ? it.g.toNonIndexed() : it.g.clone(); g.applyMatrix4(it.m); var p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (var i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); var q = it.uv ? it.uv(u.getX(i), u.getY(i)) : [u.getX(i), u.getY(i)]; U.push(q[0], q[1]); } g.dispose(); });
    var out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return out;
  }
  function vMesh(g, geo, m, x, y, z) { var me = new THREE.Mesh(geo, m); me.position.set(x || 0, y || 0, z || 0); me.castShadow = true; me.receiveShadow = true; g.add(me); return me; }
  function vLathe(pts, seg) { return new THREE.LatheGeometry(pts.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), seg || 24); }

  /* the typewriter: an upright of about 1900 in black enamel with gilt lines — an open frame on a moulded base, four stepped
     rows of round glass-topped keys in nickel rims, lettered, a nickel space bar; on top the two ribbon spools and the
     makers' gilt transfer; the carriage with a black platen, knurled knobs, the paper bail with its rollers, the margin
     scale, the return lever, and a typed sheet in it */
  function dressVicTypewriter(o) {
    var M = vDeskMats(), g = new THREE.Group(), i, j;
    /* the frame, as a side profile (z forward, y up) taken across the machine */
    var prof = [[0.168, 0], [0.168, 0.016], [0.13, 0.026], [0.0, 0.062], [-0.03, 0.086], [-0.058, 0.118], [-0.13, 0.124], [-0.152, 0.098], [-0.152, 0]];
    function shapeOf(pts, s, cz, cy) { var sh = new THREE.Shape(); pts.forEach(function (q, k) { var zz = cz + (q[0] - cz) * s, yy = cy + (q[1] - cy) * s; if (k) sh.lineTo(-zz, yy); else sh.moveTo(-zz, yy); }); sh.closePath(); return sh; }
    var bodyG = new THREE.ExtrudeGeometry(shapeOf(prof, 1, 0, 0), { depth: 0.3, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 3 });
    bodyG.rotateY(Math.PI / 2); bodyG.translate(-0.15, 0.002, 0); vMesh(g, bodyG, M.enamel);
    var giltDS = M.gilt.clone(); giltDS.side = THREE.DoubleSide;
    var ring = shapeOf(prof, 0.86, 0.0, 0.06); ring.holes.push(new THREE.Path(shapeOf(prof, 0.83, 0.0, 0.06).getPoints()));   // a gilt line round each side plate
    var lineG = new THREE.ShapeGeometry(ring); lineG.rotateY(Math.PI / 2); [-1, 1].forEach(function (sd) { vMesh(g, lineG, giltDS, sd * 0.1575, 0.002, 0); });
    var plinth = vMesh(g, new THREE.BoxGeometry(0.33, 0.012, 0.33), M.enamel, 0, 0.006, 0.008);
    vMesh(g, new THREE.BoxGeometry(0.334, 0.003, 0.334), M.gilt, 0, 0.0125, 0.008);
    [[-0.15, -0.14], [0.15, -0.14], [-0.15, 0.155], [0.15, 0.155]].forEach(function (q) { vMesh(g, new THREE.CylinderGeometry(0.012, 0.014, 0.006, 14), M.rubber, q[0], -0.001, q[1]); });
    /* the makers' transfer on the sloping front of the top plate */
    var dec = vCanvas(512, 96, function (x, w, h) { x.clearRect(0, 0, w, h); x.fillStyle = '#d9b260'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 600 54px "Snell Roundhand", "Apple Chancery", Georgia, serif'; x.fillText('Minest', w / 2, h / 2 - 4);
      x.fillRect(40, h / 2 + 30, w - 80, 3); x.fillRect(90, h / 2 - 36, w - 180, 2); [[60, 1], [w - 60, -1]].forEach(function (q) { x.beginPath(); x.ellipse(q[0], h / 2, 18, 7, q[1] * 0.4, 0, 6.3); x.fill(); }); });
    var dm = new THREE.MeshStandardMaterial({ map: dec, transparent: true, metalness: 0.8, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2 });
    var decal = vMesh(g, new THREE.PlaneGeometry(0.15, 0.028), dm, 0, 0.081, -0.011); decal.rotation.x = -0.9;
    /* the keys: four stepped rows, each row one mesh of rims, one of caps, one of lettered faces (so a row dips as one) */
    var GL = ['ZXCVBNM,./', 'ASDFGHJKL;', 'QWERTYUIOP', '1234567890'];
    var atlas = vCanvas(512, 512, function (x, w, h) { x.fillStyle = '#0a0a0c'; x.fillRect(0, 0, w, h); x.fillStyle = '#efe6d0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 34px "Iowan Old Style", Georgia, serif';
      GL.join('').split('').forEach(function (ch, k) { var cx = (k % 8) * 64 + 32, cy = Math.floor(k / 8) * 64 + 32; x.strokeStyle = 'rgba(239,230,208,.55)'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, 27, 0, 6.3); x.stroke(); x.fillText(ch, cx, cy + 1); }); });
    var faceM = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.08, metalness: 0.1, envMapIntensity: 1.4 });
    var rows = [], rimT = new THREE.TorusGeometry(0.0098, 0.0017, 6, 18), stemT = new THREE.CylinderGeometry(0.0018, 0.0018, 1, 6), capT = new THREE.CylinderGeometry(0.0092, 0.0092, 0.003, 18), faceT = new THREE.CircleGeometry(0.0084, 18), kidx = 0;
    var mt = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
    function mat(x, y, z, rx, sy) { e3.set(rx || 0, 0, 0); q4.setFromEuler(e3); return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q4, new THREE.Vector3(1, sy || 1, 1)); }
    for (j = 0; j < 4; j++) {
      var rg = new THREE.Group(); g.add(rg); rows.push(rg);
      var zz = 0.135 - j * 0.034, top = 0.046 + j * 0.016, slope = 0.016 + (0.168 - zz) / 0.168 * 0.046, rims = [], caps = [], faces = [];
      GL[j].split('').forEach(function (ch, k) { var x = -0.117 + k * 0.026 + (j % 2) * 0.008 - (j === 3 ? 0.004 : 0), cell = kidx++;
        rims.push({ g: stemT, m: mat(x, (slope + top) / 2, zz, 0, top - slope) }); rims.push({ g: rimT, m: mat(x, top, zz, Math.PI / 2) });
        caps.push({ g: capT, m: mat(x, top - 0.0005, zz) });
        faces.push({ g: faceT, m: mat(x, top + 0.0012, zz, -Math.PI / 2), uv: function (u, v) { return [((cell % 8) + u) / 8, 1 - (Math.floor(cell / 8) + 1 - v) / 8]; } }); });
      vMesh(rg, vMerge(rims), M.nickel); vMesh(rg, vMerge(caps), M.keycap); vMesh(rg, vMerge(faces), faceM);
    }
    [rimT, stemT, capT, faceT].forEach(function (t) { t.dispose(); });
    vMesh(g, new THREE.BoxGeometry(0.17, 0.007, 0.014), M.nickel, 0, 0.034, 0.16);                          // the space bar on its two arms
    [-0.07, 0.07].forEach(function (x) { var a = vMesh(g, new THREE.BoxGeometry(0.004, 0.004, 0.05), M.nickel, x, 0.028, 0.14); a.rotation.x = 0.35; });
    /* the ribbon spools under domed nickel covers */
    [-0.105, 0.105].forEach(function (x) { vMesh(g, vLathe([[0, 0], [0.032, 0], [0.033, 0.004], [0.03, 0.012], [0.02, 0.016], [0, 0.017]], 28), M.nickel, x, 0.122, -0.09);
      vMesh(g, new THREE.CylinderGeometry(0.004, 0.004, 0.008, 10), M.gilt, x, 0.141, -0.09); });
    /* the carriage */
    var car = new THREE.Group(); g.add(car);
    var plat = vMesh(car, new THREE.CylinderGeometry(0.025, 0.025, 0.4, 28), M.rubber, 0, 0.152, -0.1); plat.rotation.z = Math.PI / 2;
    [-1, 1].forEach(function (sd) { var kn = vMesh(car, new THREE.CylinderGeometry(0.023, 0.023, 0.022, 24), M.enamel, sd * 0.212, 0.152, -0.1); kn.rotation.z = Math.PI / 2;
      for (var r = 0; r < 2; r++) { var kr = vMesh(car, new THREE.TorusGeometry(0.023, 0.0022, 6, 24), M.nickel, sd * (0.203 + r * 0.018), 0.152, -0.1); kr.rotation.y = Math.PI / 2; }
      vMesh(car, new THREE.SphereGeometry(0.006, 10, 8), M.nickel, sd * 0.226, 0.152, -0.1); });
    [[0.132, -0.135], [0.132, -0.066]].forEach(function (q) { vMesh(car, new THREE.BoxGeometry(0.42, 0.007, 0.009), M.nickel, 0, q[0], q[1]); });
    var scale = vCanvas(512, 32, function (x, w, h) { x.fillStyle = '#d6d8dc'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a1a1a'; for (var t = 0; t <= 80; t++) { var xx = 8 + t * (w - 16) / 80; x.fillRect(xx, 0, 1.5, t % 10 ? (t % 5 ? 8 : 13) : 18); if (!(t % 10)) { x.font = '10px Georgia'; x.fillText(String(t), xx + 2, 28); } } });
    vMesh(car, new THREE.PlaneGeometry(0.36, 0.012), new THREE.MeshStandardMaterial({ map: scale, roughness: 0.3, metalness: 0.6 }), 0, 0.14, -0.0605);
    var bail = vMesh(car, new THREE.CylinderGeometry(0.0022, 0.0022, 0.36, 8), M.nickel, 0, 0.17, -0.074); bail.rotation.z = Math.PI / 2;
    [-0.06, 0.06].forEach(function (x) { var rl = vMesh(car, new THREE.CylinderGeometry(0.006, 0.006, 0.014, 12), M.rubber, x, 0.17, -0.074); rl.rotation.z = Math.PI / 2; });
    var table = vMesh(car, new THREE.BoxGeometry(0.34, 0.003, 0.1), M.enamel, 0, 0.19, -0.14); table.rotation.x = 1.12;
    var lev = vMesh(car, new THREE.TorusGeometry(0.05, 0.0035, 8, 24, 1.3), M.nickel, -0.215, 0.16, -0.045); lev.rotation.set(0, Math.PI / 2, 0.2);
    vMesh(car, new THREE.SphereGeometry(0.008, 12, 8), M.nickel, -0.215, 0.2, 0.0);
    var paper = new THREE.Group(); car.add(paper);
    var sheet = vCanvas(256, 300, function (x, w, h) { x.fillStyle = '#f1e9d6'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(30,28,36,.8)'; x.font = '13px "Courier New", monospace';
      ['Dear Reader,', '', 'The study is quiet and', 'the fire is lit. Today', 'we read, we write, and', 'we remember.'].forEach(function (l, k) { x.fillText(l, 22, 170 + k * 17); }); vGrain(x, w, h, 6); });
    var sm = vMesh(paper, new THREE.PlaneGeometry(0.21, 0.25), new THREE.MeshStandardMaterial({ map: sheet, roughness: 0.85, side: THREE.DoubleSide }), 0, 0.27, -0.112); sm.rotation.x = -0.2; sm.castShadow = false;
    return { group: g, alone: true, hideVox: true, tick: function () {
      var k = o.k || 0, t = vSeg(k, 0, 0.62), n = Math.floor(t * 6), f = t * 6 - n;
      for (var r = 0; r < 4; r++) rows[r].position.y = (t < 1 && n % 4 === r) ? -0.006 * Math.sin(f * Math.PI) : 0;
      car.position.x = t < 1 ? -0.012 * Math.min(6, n + (f > 0.5 ? 1 : 0)) : -0.072 * (1 - vEase(vSeg(k, 0.62, 0.85)));
      paper.position.y = 0.012 * Math.min(6, t * 6) * 0.5 + 0.03 * vEase(vSeg(k, 0.8, 1));
    } };
  }

  /* the planner: a journal bound in full oxblood morocco, gilt-tooled (a double fillet, a roll, corner fleurons, a lettered
     oval), raised bands on the spine, brass corners, gilt edges, two silk markers; inside a marbled endpaper and the day
     ruled by the hour. A fountain pen in black and gold beside it. The cover opens on its spine as the block one does. */
  function dressVicPlanner(o) {
    var M = vDeskMats(), g = new THREE.Group();
    function tooled(x, w, h) { x.fillStyle = '#4c1418'; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 2600; i++) { x.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '0,0,0' : '120,50,50') + ',' + (0.05 + Math.random() * 0.1) + ')'; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
      x.strokeStyle = '#cfa75a'; x.lineWidth = 3; x.strokeRect(16, 16, w - 32, h - 32); x.lineWidth = 1.5; x.strokeRect(24, 24, w - 48, h - 48);
      x.fillStyle = '#cfa75a'; for (var d = 40; d < w - 40; d += 10) { x.beginPath(); x.arc(d, 34, 1.6, 0, 6.3); x.fill(); x.beginPath(); x.arc(d, h - 34, 1.6, 0, 6.3); x.fill(); }
      for (d = 44; d < h - 40; d += 10) { x.beginPath(); x.arc(34, d, 1.6, 0, 6.3); x.fill(); x.beginPath(); x.arc(w - 34, d, 1.6, 0, 6.3); x.fill(); }
      [[52, 52, 0], [w - 52, 52, 1], [52, h - 52, 3], [w - 52, h - 52, 2]].forEach(function (q) { x.save(); x.translate(q[0], q[1]); x.rotate(q[2] * Math.PI / 2 + Math.PI / 4);
        for (var a = -1; a <= 1; a++) { x.save(); x.rotate(a * 0.6); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(7, 9, 0, 20); x.quadraticCurveTo(-7, 9, 0, 0); x.fill(); x.restore(); } x.restore(); });
      x.lineWidth = 2; x.beginPath(); x.ellipse(w / 2, h / 2, 92, 120, 0, 0, 6.3); x.stroke(); x.lineWidth = 1; x.beginPath(); x.ellipse(w / 2, h / 2, 84, 112, 0, 0, 6.3); x.stroke();
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 30px "Iowan Old Style", Georgia, serif'; x.fillText('JOURNAL', w / 2, h / 2 - 22);
      x.font = 'italic 20px "Iowan Old Style", Georgia, serif'; x.fillText('of the Study', w / 2, h / 2 + 10); x.font = '15px Georgia, serif'; x.fillText('M · DCCCC', w / 2, h / 2 + 44); }
    var coverT = vCanvas(352, 472, tooled), leatherT = vCanvas(128, 128, function (x, w, h) { x.fillStyle = '#4c1418'; x.fillRect(0, 0, w, h); vGrain(x, w, h, 18); });
    var marble = vCanvas(256, 344, function (x, w, h) { x.fillStyle = '#e6dcc4'; x.fillRect(0, 0, w, h); var cols = ['#27406a', '#9a2e2a', '#c79a44', '#3e6a5a'];
      for (var yy = 0; yy < h; yy += 6) { x.strokeStyle = cols[(yy / 6) % 4 | 0]; x.globalAlpha = 0.55; x.lineWidth = 4; x.beginPath(); for (var xx = 0; xx <= w; xx += 4) { var v = yy + Math.sin(xx * 0.07 + yy * 0.05) * 8 + Math.sin(xx * 0.21) * 3; if (xx) x.lineTo(xx, v); else x.moveTo(xx, v); } x.stroke(); } x.globalAlpha = 1; });
    var day = vCanvas(352, 472, function (x, w, h) { x.fillStyle = '#f0e6cf'; x.fillRect(0, 0, w, h); x.fillStyle = '#5a2a1a'; x.font = 'italic 600 26px "Iowan Old Style", Georgia, serif'; x.fillText('To-day', 34, 52);
      x.fillStyle = 'rgba(120,40,30,.7)'; x.fillRect(34, 64, w - 68, 1.5);
      for (var hr = 0; hr < 10; hr++) { var yy = 96 + hr * 36; x.fillStyle = 'rgba(80,60,40,.35)'; x.fillRect(70, yy, w - 104, 1); x.fillStyle = 'rgba(90,50,30,.75)'; x.font = '15px Georgia, serif'; x.fillText(String(8 + hr), 34, yy + 5); }
      x.strokeStyle = 'rgba(30,40,90,.75)'; x.lineWidth = 1.4; [[1, 150], [2, 110], [4, 180], [6, 90], [7, 140]].forEach(function (q) { var yy = 96 + q[0] * 36 - 10; x.beginPath(); x.moveTo(78, yy); for (var s = 0; s < q[1]; s += 6) x.lineTo(78 + s, yy + Math.sin(s * 0.7 + q[0]) * 3); x.stroke(); }); vGrain(x, w, h, 6); });
    var leather = new THREE.MeshStandardMaterial({ map: leatherT, roughness: 0.5, metalness: 0.02 }), coverM = new THREE.MeshStandardMaterial({ map: coverT, roughness: 0.48, metalness: 0.08 });
    var endM = new THREE.MeshStandardMaterial({ map: marble, roughness: 0.8 }), pageTop = new THREE.MeshStandardMaterial({ map: day, roughness: 0.85 }), pageSide = new THREE.MeshStandardMaterial({ color: lin(0xeadfc6), roughness: 0.9 });
    vMesh(g, new THREE.BoxGeometry(0.238, 0.004, 0.318), leather, 0, 0.002, 0);                                            // the back board
    vMesh(g, new THREE.BoxGeometry(0.226, 0.023, 0.306), [M.gilt, pageSide, pageTop, pageSide, M.gilt, M.gilt], 0.004, 0.0155, 0);   // the text block, gilt on three edges
    var spine = vMesh(g, new THREE.CylinderGeometry(0.0158, 0.0158, 0.318, 20, 1, false, Math.PI, Math.PI), leather, -0.118, 0.0158, 0); spine.rotation.x = Math.PI / 2;
    [-0.1, -0.035, 0.035, 0.1].forEach(function (z) { var bd = vMesh(g, new THREE.CylinderGeometry(0.0172, 0.0172, 0.006, 20, 1, false, Math.PI, Math.PI), leather, -0.118, 0.0158, z); bd.rotation.x = Math.PI / 2;
      var gl = vMesh(g, new THREE.CylinderGeometry(0.0174, 0.0174, 0.0012, 20, 1, false, Math.PI, Math.PI), M.gilt, -0.118, 0.0158, z + 0.005); gl.rotation.x = Math.PI / 2; });
    function corner(parent, x, y, z, sx, sz) { var sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.026, 0); sh.lineTo(0, 0.026); sh.closePath(); var cg = new THREE.ExtrudeGeometry(sh, { depth: 0.0012, bevelEnabled: false }); cg.rotateX(-Math.PI / 2);
      var c = vMesh(parent, cg, M.giltDS, x, y, z); c.scale.set(sx, 1, sz); return c; }
    [[1, 1], [1, -1]].forEach(function (q) { corner(g, 0.119 * q[0], 0.0042, 0.159 * q[1], -q[0], q[1]); });
    /* the cover, hinged at the spine */
    var piv = new THREE.Group(); piv.position.set(-0.118, 0.029, 0); g.add(piv);
    vMesh(piv, new THREE.BoxGeometry(0.238, 0.004, 0.318), [leather, leather, coverM, endM, leather, leather], 0.119, 0, 0);
    [[1], [-1]].forEach(function (q) { corner(piv, 0.237, 0.0021, 0.159 * q[0], -1, q[0]); });
    [[0.05, 0x7a1418], [0.07, 0x1f4a34]].forEach(function (q, k) {                                     // two silk markers out at the foot
      var rb = vMesh(g, new THREE.BoxGeometry(0.008, 0.0008, 0.05 + k * 0.012), new THREE.MeshStandardMaterial({ color: lin(q[1]), roughness: 0.4, metalness: 0.1 }), q[0], 0.0006, 0.178 + k * 0.006); rb.rotation.y = (k ? -0.15 : 0.1); });
    /* the fountain pen: black lacquer, gilt bands, a clip, a gilt nib */
    var pen = new THREE.Group(); pen.position.set(0.168, 0.0075, 0.0); pen.rotation.set(Math.PI / 2, 0, 0.08); g.add(pen);
    vMesh(pen, vLathe([[0, -0.075], [0.003, -0.072], [0.0065, -0.06], [0.0072, -0.02], [0.0072, 0.03], [0.0068, 0.068], [0.004, 0.075], [0, 0.076]], 20), M.enamel);
    [-0.02, 0.026, 0.03].forEach(function (y) { vMesh(pen, new THREE.CylinderGeometry(0.0074, 0.0074, 0.0025, 20), M.gilt, 0, y, 0); });
    vMesh(pen, new THREE.BoxGeometry(0.002, 0.04, 0.0015), M.gilt, 0, 0.05, -0.0078);
    vMesh(pen, new THREE.ConeGeometry(0.003, 0.014, 12), M.gilt, 0, -0.082, 0).rotation.x = Math.PI;
    return { group: g, alone: true, hideVox: true, tick: function () { var e = vEase(o.k || 0); piv.rotation.z = e * 3.02; piv.position.y = 0.029 + Math.sin(e * Math.PI) * 0.012; } };
  }

  /* the quill: a goose quill with a gilt nib and ferrule, its vane curved and barbed, standing in a gilt holder on a
     mahogany standish with a brass gallery and ball feet; an octagonal cut-crystal inkwell with its gilt lid thrown back;
     a stick of sealing wax. The quill rises and writes as the block one does; the glowing words are the thing's own. */
  function dressVicQuill(o) {
    var M = vDeskMats(), g = new THREE.Group(), i;
    var ts = new THREE.Shape(); (function (w, d, r) { ts.moveTo(-w + r, -d); ts.lineTo(w - r, -d); ts.quadraticCurveTo(w, -d, w, -d + r); ts.lineTo(w, d - r); ts.quadraticCurveTo(w, d, w - r, d); ts.lineTo(-w + r, d); ts.quadraticCurveTo(-w, d, -w, d - r); ts.lineTo(-w, -d + r); ts.quadraticCurveTo(-w, -d, -w + r, -d); })(0.105, 0.062, 0.018);
    var tg = new THREE.ExtrudeGeometry(ts, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3 }); tg.rotateX(-Math.PI / 2); vMesh(g, tg, M.mahog, 0, 0.008, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { vMesh(g, new THREE.SphereGeometry(0.0065, 12, 8), M.gilt, q[0] * 0.092, 0.005, q[1] * 0.05); });
    var rail = vMesh(g, new THREE.CylinderGeometry(0.0015, 0.0015, 0.19, 6), M.gilt, 0, 0.04, -0.06); rail.rotation.z = Math.PI / 2;
    for (i = -4; i <= 4; i++) vMesh(g, new THREE.CylinderGeometry(0.0013, 0.0013, 0.014, 6), M.gilt, i * 0.022, 0.033, -0.06);
    /* the inkwell */
    var well = new THREE.Group(); well.position.set(0.05, 0.026, 0); g.add(well);
    vMesh(well, new THREE.CylinderGeometry(0.032, 0.037, 0.046, 8), M.crystal, 0, 0.023, 0);
    vMesh(well, new THREE.CylinderGeometry(0.018, 0.02, 0.03, 16), M.ink, 0, 0.02, 0);
    vMesh(well, vLathe([[0.018, 0.046], [0.024, 0.046], [0.025, 0.052], [0.021, 0.056], [0.017, 0.056]], 24), M.gilt);
    var lid = new THREE.Group(); lid.position.set(0, 0.056, -0.022); lid.rotation.x = -1.95; well.add(lid);
    vMesh(lid, vLathe([[0, 0.006], [0.012, 0.0055], [0.02, 0.003], [0.023, 0], [0.0225, -0.002], [0, -0.002]], 24), M.gilt, 0, 0, 0.022);
    vMesh(lid, new THREE.SphereGeometry(0.004, 10, 8), M.gilt, 0, 0.009, 0.022);
    vMesh(well, new THREE.CylinderGeometry(0.003, 0.003, 0.012, 8), M.gilt, 0, 0.056, -0.022).rotation.z = Math.PI / 2;
    /* the holder the quill stands in */
    vMesh(g, vLathe([[0, 0], [0.017, 0], [0.018, 0.004], [0.011, 0.01], [0.008, 0.03], [0.011, 0.04], [0.012, 0.046], [0.006, 0.047], [0.005, 0.04], [0, 0.04]], 24), M.gilt, -0.05, 0.026, 0);
    var wax = vMesh(g, new THREE.CylinderGeometry(0.0055, 0.0055, 0.075, 10), M.wax, -0.005, 0.0315, 0.04); wax.rotation.z = Math.PI / 2; wax.rotation.y = 0.15;
    /* the quill */
    var qg = new THREE.Group(); g.add(qg);
    vMesh(qg, new THREE.ConeGeometry(0.0028, 0.016, 12), M.gilt, 0, -0.008, 0).rotation.x = Math.PI;
    vMesh(qg, vLathe([[0, 0], [0.0032, 0], [0.0036, 0.006], [0.0034, 0.024], [0.0028, 0.03], [0, 0.03]], 16), M.gilt);
    [0.008, 0.022].forEach(function (y) { var b = vMesh(qg, new THREE.TorusGeometry(0.0036, 0.0008, 6, 16), M.gilt, 0, y, 0); b.rotation.x = Math.PI / 2; });
    vMesh(qg, new THREE.CylinderGeometry(0.0009, 0.0028, 0.25, 8), new THREE.MeshStandardMaterial({ color: lin(0xe9e0cc), roughness: 0.35, transparent: true, opacity: 0.92 }), 0, 0.155, 0);
    var fT = vCanvas(128, 512, function (x, w, h) { x.clearRect(0, 0, w, h); var cx = w / 2;
      for (var yy = 18; yy < h - 6; yy += 2) { var t = yy / h, half = (t < 0.15 ? t / 0.15 : 1) * (t > 0.82 ? (1 - t) / 0.18 * 0.6 + 0.4 : 1), L0 = 50 * half, R0 = 30 * half, gap = (yy % 97 < 4) || (yy % 151 < 3);
        if (gap) continue; var tone = 236 - t * 30 + (Math.random() - 0.5) * 14, tip = t < 0.12 ? 0.35 : 1;
        x.strokeStyle = 'rgba(' + (tone | 0) + ',' + (tone - 6 | 0) + ',' + (tone - 18 | 0) + ',' + (0.85 * tip) + ')'; x.lineWidth = 1.6;
        x.beginPath(); x.moveTo(cx, yy); x.quadraticCurveTo(cx - L0 * 0.6, yy + 10, cx - L0, yy + 22); x.stroke();
        x.beginPath(); x.moveTo(cx, yy); x.quadraticCurveTo(cx + R0 * 0.6, yy + 10, cx + R0, yy + 20); x.stroke(); }
      for (var d = 0; d < 26; d++) { x.strokeStyle = 'rgba(240,236,226,.5)'; x.lineWidth = 1; x.beginPath(); var by = h - 30 - d * 3; x.moveTo(cx, by); x.quadraticCurveTo(cx + (d % 2 ? 22 : -22), by - 6, cx + (d % 2 ? 34 : -40) * Math.random(), by + 14); x.stroke(); }
      x.strokeStyle = 'rgba(214,204,182,1)'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, 4); x.lineTo(cx, h); x.stroke(); });
    fT.encoding = THREE.sRGBEncoding;
    var vg = new THREE.PlaneGeometry(0.06, 0.22, 4, 16), vp = vg.attributes.position;
    for (i = 0; i < vp.count; i++) { var vy = vp.getY(i) / 0.22 + 0.5, vx = vp.getX(i); vp.setZ(i, 0.006 * Math.sin(vy * Math.PI) + Math.abs(vx) * 0.12 * vx); vp.setX(i, vx + 0.008 * vy * vy); }
    vg.computeVertexNormals();
    var vane = vMesh(qg, vg, new THREE.MeshStandardMaterial({ map: fT, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.8 }), 0, 0.16, 0); vane.castShadow = true; vane.rotation.y = 0.25;
    return { group: g, alone: true, hideVox: true, tick: function () {
      var k = o.k || 0, up = vEase(vSeg(k, 0, 0.3)), w = vSeg(k, 0.25, 0.95), writing = w > 0 && w < 1 ? 1 : 0;
      qg.position.set(-0.05 + up * (-0.07 + 0.36 * w), 0.066 + 0.17 * up + Math.sin(w * Math.PI * 7) * 0.012 * writing, 0.2 * up);
      qg.rotation.set(-0.35 * up, 0.4 * (1 - up), 0.22 + up * 0.35 + Math.sin(w * Math.PI * 9) * 0.08 * writing);
    } };
  }

  /* the Scenic Window, built into the east bookcases: the glass sits back in a deep panelled reveal (soffit, jambs,
     threshold), French casements with glazing bars in front of it, a moulded architrave with plinth blocks and a corniced
     head on the bookcases' face, a velvet pelmet and two drapes. Local: x along the window, +z into the room, y up. */
  function dressVicWindow(o) {
    var M = vicMats(), g = new THREE.Group(), W = VW.w, H = VW.h, D = VW.x - VW.face, i;
    /* the reveal */
    [-1, 1].forEach(function (s) {
      bxv(g, M.wood, s * (W / 2 + 0.04), H / 2, D / 2, 0.08, H + 0.04, D);
      var g2 = new THREE.Group(); g2.position.set(s * (W / 2), 0, D / 2); g2.rotation.y = -s * Math.PI / 2; g.add(g2);
      vpanel(g2, M, 0, 0.75, 0, D - 0.16, 1.2); vpanel(g2, M, 0, 2.55, 0, D - 0.16, 2.1); vpanel(g2, M, 0, H - 0.42, 0, D - 0.16, 0.5);
    });
    bxv(g, M.wood, 0, H + 0.04, D / 2, W + 0.16, 0.08, D); bxv(g, M.woodD, 0, 0.015, D / 2, W, 0.03, D);
    /* the frame: an outer frame, two mullions, a transom — big clear panes */
    var FZ = 0.045, TR = H * 0.76;
    bxv(g, M.wood, 0, H - 0.05, FZ, W, 0.1, 0.09); bxv(g, M.wood, 0, 0.06, FZ, W, 0.12, 0.09);
    [-1, 1].forEach(function (s) { bxv(g, M.wood, s * (W / 2 - 0.05), H / 2, FZ, 0.1, H, 0.09); bxv(g, M.wood, s * W / 6, H / 2, FZ + 0.01, 0.11, H, 0.11); });
    bxv(g, M.wood, 0, TR, FZ + 0.01, W, 0.11, 0.11);
    /* clear glass: no glazing bars, no meeting stiles, no bottom panels (the user's mark-up) */
    /* the architrave on the bookcases' face */
    var AW = 0.24, AZ = D + 0.03;
    [-1, 1].forEach(function (s) {
      var ax = s * (W / 2 + 0.08 + AW / 2);
      bxv(g, M.wood, ax, (H + 0.3) / 2, AZ, AW, H + 0.3, 0.07); bxv(g, M.woodL, ax, (H + 0.3) / 2, AZ + 0.04, AW - 0.08, H + 0.1, 0.03);
      bxv(g, M.gilt, ax - s * (AW / 2 - 0.02), (H + 0.3) / 2, AZ + 0.04, 0.012, H + 0.3, 0.01);
      bxv(g, M.wood, ax, 0.18, AZ + 0.02, AW + 0.06, 0.36, 0.12);                                     // a plinth block
      bxv(g, M.wood, ax, H + 0.42, AZ + 0.02, AW + 0.08, 0.24, 0.12); bxv(g, M.gilt, ax, H + 0.42, AZ + 0.085, 0.09, 0.09, 0.01);   // a corner block, a rosette
    });
    bxv(g, M.wood, 0, H + 0.42, AZ, W + 0.16, 0.24, 0.07); bxv(g, M.woodL, 0, H + 0.42, AZ + 0.04, W + 0.04, 0.12, 0.03);
    bxv(g, M.wood, 0, H + 0.6, AZ + 0.05, W + 2 * AW + 0.5, 0.1, 0.2); bxv(g, M.woodD, 0, H + 0.68, AZ + 0.08, W + 2 * AW + 0.6, 0.06, 0.26);   // the cornice
    for (i = 0; i < 46; i++) bxv(g, M.woodL, -(W / 2 + AW + 0.2) + i * (W + 2 * AW + 0.4) / 45, H + 0.535, AZ + 0.12, 0.04, 0.04, 0.05);   // dentils
    /* the pelmet and the drapes, in front of the architrave */
    var PW = W + 2 * AW + 0.9, PZ = D + 0.24, PT = H + 0.62;
    bxv(g, M.velvet, 0, PT - 0.22, PZ, PW, 0.46, 0.05); bxv(g, M.fringe, 0, PT - 0.46, PZ + 0.01, PW, 0.05, 0.06); bxv(g, M.gilt, 0, PT + 0.02, PZ, PW + 0.04, 0.04, 0.07);
    [-1, 1].forEach(function (s) { bxv(g, M.velvet, s * PW / 2, PT - 0.22, PZ - 0.12, 0.04, 0.46, 0.24); });
    var dr = [-1, 1].map(function (s) { return vdrape(g, M, s * (PW / 2 - 0.02), -s, PZ - 0.08 + (s > 0 ? 0.03 : 0), PT - 0.2, 1.05, PW / 2 + 0.08); });
    /* 2026-12-03: a window seat built into the reveal — a panelled mahogany box with a moulded top and a gilt line, a deep
       buttoned velvet squab with a corded edge, bolsters at the ends, three cushions. It also keeps the photograph's near
       ground out of the glass: what shows over it is the valley, as from a first floor. */
    var SH = 0.46, SZ0 = 0.1, SZ1 = D + 0.06, SD = SZ1 - SZ0, SW = W - 0.01, SC = (SZ0 + SZ1) / 2;
    bxv(g, M.woodD, 0, SH / 2, SC, SW, SH, SD); bxv(g, M.woodD, 0, 0.04, SZ1 + 0.012, SW, 0.08, 0.04);
    for (i = 0; i < 8; i++) vpanel(g, M, -SW / 2 + SW / 8 * (i + 0.5), 0.27, SZ1, SW / 8 - 0.06, 0.3);
    bxv(g, M.wood, 0, SH + 0.015, SC + 0.02, SW, 0.03, SD + 0.05); bxv(g, M.gilt, 0, SH - 0.004, SZ1 + 0.046, SW, 0.007, 0.006);
    var tuft = (function () { var c = document.createElement('canvas'); c.width = 256; c.height = 128; var x = c.getContext('2d'), gx, gy;
      x.fillStyle = '#c8c8c4'; x.fillRect(0, 0, 256, 128);
      for (gy = 0; gy <= 2; gy++) for (gx = 0; gx <= 4; gx++) { var px = gx * 64 + (gy % 2 ? 32 : 0), py = gy * 64, gr = x.createRadialGradient(px, py, 2, px, py, 40); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(0.22, 'rgba(0,0,0,.12)'); gr.addColorStop(1, 'rgba(255,255,255,.03)'); x.fillStyle = gr; x.fillRect(px - 40, py - 40, 80, 80); }
      x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 1.2; for (gx = -2; gx <= 6; gx++) { x.beginPath(); x.moveTo(gx * 64, 0); x.lineTo(gx * 64 + 128, 128); x.stroke(); x.beginPath(); x.moveTo(gx * 64 + 128, 0); x.lineTo(gx * 64, 128); x.stroke(); }
      for (gy = 0; gy <= 2; gy++) for (gx = 0; gx <= 4; gx++) { x.fillStyle = '#c9a24a'; x.beginPath(); x.arc(gx * 64 + (gy % 2 ? 32 : 0), gy * 64, 2.4, 0, 6.3); x.fill(); }
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(SW / 0.5, 1); t.anisotropy = 8; return t; })();
    var squabM = new THREE.MeshStandardMaterial({ map: tuft, color: lin(0x2f6a40), roughness: 0.95 });
    var sq = bxv(g, [M.velvet, M.velvet, squabM, M.velvet, M.velvet, M.velvet], 0, SH + 0.08, SC + 0.005, SW - 0.04, 0.1, SD - 0.02);
    var cord = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, SW - 0.04, 10), M.fringe); cord.rotation.z = Math.PI / 2; cord.position.set(0, SH + 0.13, SZ1 - 0.01); g.add(cord);
    [-1, 1].forEach(function (sd) { var bol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, SD - 0.1, 24), M.velvet); bol.rotation.x = Math.PI / 2; bol.position.set(sd * (SW / 2 - 0.15), SH + 0.24, SC); bol.castShadow = true; g.add(bol);
      [-1, 1].forEach(function (e) { var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.012, 20), M.gilt); cap.rotation.x = Math.PI / 2; cap.position.set(sd * (SW / 2 - 0.15), SH + 0.24, SC + e * (SD / 2 - 0.045)); g.add(cap);
        var tas = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 10), M.fringe); tas.position.set(sd * (SW / 2 - 0.15), SH + 0.19, SC + e * (SD / 2 - 0.035)); g.add(tas); }); });
    var cdm = damask(VIC_STYLE).clone(); cdm.needsUpdate = true; cdm.wrapS = cdm.wrapT = THREE.RepeatWrapping; cdm.repeat.set(2.5, 2.5);
    var cushM = [new THREE.MeshStandardMaterial({ map: cdm, color: lin(0xff8a84), roughness: 0.62 }), new THREE.MeshStandardMaterial({ map: cdm, color: lin(0xf0d090), roughness: 0.55 })];
    /* a window board along the glass behind the squab, moulded, for the cushions to lean on (and the glass starts above it) */
    bxv(g, M.woodD, 0, 0.41, 0.06, SW, 0.82, 0.1); bxv(g, M.wood, 0, 0.835, 0.075, SW, 0.035, 0.15); bxv(g, M.gilt, 0, 0.814, 0.151, SW, 0.006, 0.006);
    /* cushions: a square pillow, full in the middle and pinched to a piped seam at the edges, leaning on the glass */
    var pilG = new THREE.BoxGeometry(1, 1, 1, 14, 14, 4), pp = pilG.attributes.position;
    for (i = 0; i < pp.count; i++) { var px = pp.getX(i), py = pp.getY(i), pz = pp.getZ(i), f = Math.sqrt(Math.max(0, (1 - 4 * px * px) * (1 - 4 * py * py))), ce = 1 - 0.12 * Math.pow(2 * Math.max(Math.abs(px), Math.abs(py)), 4) * (1 - f);
      pp.setXYZ(i, px * (1 - 0.06 * Math.abs(2 * py) * Math.abs(2 * py)) * ce, py * (1 - 0.06 * Math.abs(2 * px) * Math.abs(2 * px)) * ce, pz * (0.08 + 0.92 * Math.pow(f, 0.6))); }
    pilG.computeVertexNormals();
    [[-1.6, 0, 0.12], [-1.12, 1, -0.1], [1.78, 0, -0.06]].forEach(function (q) { var cu = new THREE.Mesh(pilG, cushM[q[1]]); cu.scale.set(0.44, 0.42, 0.15); cu.position.set(q[0], SH + 0.33, SZ0 + 0.17); cu.rotation.set(-0.26, 0, q[2]); cu.castShadow = true; cu.receiveShadow = true; g.add(cu); });
    /* daylight through the glass when the curtains are open: a cool fill into the room and the window's light lying on
       the floor beyond the seat, the bars' shadows in it */
    var dayT = (function () { var c = document.createElement('canvas'); c.width = 256; c.height = 256; var x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.8)'; [0.5 - 0.194, 0.5 + 0.194].forEach(function (u) { x.fillRect(u * 256 - 4, 0, 8, 256); }); x.fillRect(0, 150, 256, 9);
      var eg = x.createLinearGradient(0, 0, 256, 0); eg.addColorStop(0, 'rgba(0,0,0,1)'); eg.addColorStop(0.08, 'rgba(0,0,0,0)'); eg.addColorStop(0.92, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = eg; x.fillRect(0, 0, 256, 256);
      var t = new THREE.CanvasTexture(c); return t; })();
    var dayM = new THREE.MeshBasicMaterial({ map: dayT, color: 0xfff1da, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6 });
    var pool = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.86, 2.8), dayM); pool.rotation.x = -Math.PI / 2; pool.position.set(0.3, 0.02, SZ1 + 1.45); g.add(pool);
    var dayL = new THREE.PointLight(0xe9efff, 0, 10, 2); dayL.position.set(0, 2.7, 1.8); g.add(dayL);
    function daylight(open) { dayM.opacity = 0.14 * open; dayL.intensity = 1.2 * open; pool.visible = open > 0.01; }
    if (o.setLook) { o.setLook(1); o.undress = function () { o.setLook(0); }; }
    /* the curtains: drawn across by default, a brass-and-silk cord by the window (vic-curtaincord) draws them back */
    var cur = 1, tgt = 1, run = 0;
    try { if (localStorage.getItem('minest.study.curtains') === '1') cur = tgt = 0; } catch (e) {}
    function drawn() { dr.forEach(function (d) { d.set(cur); }); daylight(1 - cur); }
    function step() { cur += Math.sign(tgt - cur) * Math.min(Math.abs(tgt - cur), 0.03); drawn(); if (cur !== tgt) run = requestAnimationFrame(step); else run = 0; }
    drawn();
    root.addEventListener('spatial:curtains', function (e) { tgt = e.detail && e.detail.on ? 0 : 1; if (!run) run = requestAnimationFrame(step); });
    return { group: g, alone: true };
  }
  /* the study board, built into the wall: a shallow gilt-and-walnut frame with a damask panel, flush with the bookcases */
  /* the study board (v22, after the user): a lecture-hall sliding board set into the west bookcases, bays C + D (the
     upright between them and the frieze above cut away, a carved header in its place). Brass rails carry three full
     panels, front to back: the live EC–6 board, blackboard 1, blackboard 2. Each slides down into the opening or up
     into the wall behind the panelling — a hand's breadth and its brass pull still showing under the header. A tap on
     the opening goes to the front panel that is down: the EC–6 board, or that blackboard's chalk. Drawn at half size and
     shown at twice (o.baseScale 2: the live picture keeps its shape). */
  var BS = 2.0;
  var CHALK = { W: 1824, H: 1216, boards: {} };
  function chalkBoard(n) {
    var b = CHALK.boards[n]; if (b) return b;
    b = CHALK.boards[n] = { key: 'minest.study.chalk.v' + n, canvas: document.createElement('canvas'), tex: null };
    b.canvas.width = CHALK.W; b.canvas.height = CHALK.H; slate(b.canvas.getContext('2d'));
    try { var d = localStorage.getItem(b.key); if (d) { var im = new Image(); im.onload = function () { b.canvas.getContext('2d').drawImage(im, 0, 0, CHALK.W, CHALK.H); if (b.tex) b.tex.needsUpdate = true; }; im.src = d; } } catch (e) {}
    return b;
  }
  function slate(x) {   // the bare board: dark green-black slate, a little grain, the ghost of old wiping
    var W = CHALK.W, H = CHALK.H, i; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#1f2a25'; x.fillRect(0, 0, W, H);
    for (i = 0; i < 9000; i++) { x.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.025) + ')'; x.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    for (i = 0; i < 14; i++) { var gx = Math.random() * W, gy = Math.random() * H, r = 120 + Math.random() * 260, gr = x.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, 'rgba(230,236,230,.045)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); }
  }
  function chalkLine(x, a, b, col, w) {   // a stroke of chalk: dry, broken at the edges
    var dx = b[0] - a[0], dy = b[1] - a[1], n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 2));
    x.fillStyle = col;
    for (var i = 0; i <= n; i++) { var t = i / n, px = a[0] + dx * t, py = a[1] + dy * t;
      for (var k = 0; k < 5; k++) { x.globalAlpha = 0.35 + Math.random() * 0.5; var rr = w * (0.25 + Math.random() * 0.35); x.fillRect(px + (Math.random() - 0.5) * w, py + (Math.random() - 0.5) * w, rr, rr); } }
    x.globalAlpha = 1;
  }
  /* the chalk panel: one blackboard full screen; chalk in four colours, the duster, clear, done. Kept on this device. */
  function chalkPanel(n) {
    return new Promise(function (done) {
      var B = chalkBoard(n), c = B.canvas, wrap = document.createElement('div'); wrap.id = 'vic-chalk';
      wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(10,8,6,.86);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font:500 14px -apple-system,"PingFang SC",sans-serif;color:#f3eee4';
      var title = document.createElement('div'); title.textContent = '黑板 ' + n; title.style.cssText = 'opacity:.7;letter-spacing:.1em';
      var board = document.createElement('canvas'); board.width = CHALK.W; board.height = CHALK.H;
      board.style.cssText = 'max-width:calc(100vw - 32px);max-height:calc(100vh - 140px);aspect-ratio:3/2;border:14px solid #5a3a22;border-radius:6px;box-shadow:0 20px 60px rgba(0,0,0,.6),inset 0 0 40px rgba(0,0,0,.5);touch-action:none;cursor:crosshair;background:#1f2a25';
      var bx2 = board.getContext('2d'); bx2.drawImage(c, 0, 0);
      var bar = document.createElement('div'); bar.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center';
      var tool = { col: '#f4f1e8', w: 9, erase: false }, keys = [];
      function btn(label, fn, sw) { var b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = 'all:unset;cursor:pointer;padding:8px 14px;border-radius:10px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2)' + (sw ? ';box-shadow:inset 0 -4px 0 ' + sw : ''); b.addEventListener('click', function (e) { e.stopPropagation(); fn(b); }); bar.appendChild(b); return b; }
      function pick(b, t) { keys.forEach(function (k) { k.style.background = 'rgba(255,255,255,.12)'; }); b.style.background = 'rgba(255,255,255,.3)'; tool = t; }
      [['白粉笔', '#f4f1e8'], ['黄', '#f6dd6a'], ['粉', '#f3a6b8'], ['蓝', '#9fd0f2']].forEach(function (q, i) { var b = btn(q[0], function (b) { pick(b, { col: q[1], w: 9, erase: false }); }, q[1]); keys.push(b); if (!i) b.style.background = 'rgba(255,255,255,.3)'; });
      keys.push(btn('黑板擦', function (b) { pick(b, { col: null, w: 70, erase: true }); }));
      btn('清空', function () { slate(bx2); });
      btn('完成', function () { finish(); });
      wrap.appendChild(title); wrap.appendChild(board); wrap.appendChild(bar); document.body.appendChild(wrap);
      var last = null;
      function at(e) { var r = board.getBoundingClientRect(), bw = parseFloat(getComputedStyle(board).borderLeftWidth) || 0; return [(e.clientX - r.left - bw) / (r.width - 2 * bw) * CHALK.W, (e.clientY - r.top - bw) / (r.height - 2 * bw) * CHALK.H]; }
      function wipe(p) { var gr = bx2.createRadialGradient(p[0], p[1], 0, p[0], p[1], tool.w); gr.addColorStop(0, 'rgba(31,42,37,.9)'); gr.addColorStop(1, 'rgba(31,42,37,0)'); bx2.fillStyle = gr; bx2.fillRect(p[0] - tool.w, p[1] - tool.w, tool.w * 2, tool.w * 2); }
      board.addEventListener('pointerdown', function (e) { e.preventDefault(); board.setPointerCapture(e.pointerId); last = at(e); if (tool.erase) wipe(last); else chalkLine(bx2, last, last, tool.col, tool.w); });
      board.addEventListener('pointermove', function (e) { if (!last) return; var p = at(e); if (tool.erase) wipe(p); else chalkLine(bx2, last, p, tool.col, tool.w); last = p; });
      ['pointerup', 'pointercancel'].forEach(function (t) { board.addEventListener(t, function () { last = null; }); });
      function key(e) { if (e.key === 'Escape') finish(); }
      document.addEventListener('keydown', key, true);
      function finish() {
        document.removeEventListener('keydown', key, true);
        c.getContext('2d').drawImage(board, 0, 0); if (B.tex) B.tex.needsUpdate = true;
        try { localStorage.setItem(B.key, c.toDataURL('image/jpeg', 0.85)); } catch (e) {}
        wrap.remove(); done(null);
      }
    });
  }
  /* the rails' sounds, made in the browser: a felt-lined run and the counterweight settling */
  var SLIDE_AC = null;
  function slideSound(len) {
    try { SLIDE_AC = SLIDE_AC || new (root.AudioContext || root.webkitAudioContext)(); var a = SLIDE_AC; if (a.state === 'suspended') a.resume();
      var b = a.createBuffer(1, Math.floor(a.sampleRate * (len + 0.4)), a.sampleRate), d = b.getChannelData(0), l = 0; for (var i = 0; i < d.length; i++) { l = (l + 0.05 * (Math.random() * 2 - 1)) / 1.05; d[i] = l * 3; }
      var n = a.createBufferSource(); n.buffer = b; var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.7; var g = a.createGain(), t0 = a.currentTime;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.12); g.gain.setValueAtTime(0.16, t0 + len - 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      n.connect(f); f.connect(g); g.connect(a.destination); n.start();
      var o = a.createOscillator(), og = a.createGain(); o.frequency.setValueAtTime(110, t0 + len - 0.08); o.frequency.exponentialRampToValueAtTime(55, t0 + len + 0.2);
      og.gain.setValueAtTime(0.0001, t0 + len - 0.08); og.gain.exponentialRampToValueAtTime(0.16, t0 + len - 0.06); og.gain.exponentialRampToValueAtTime(0.0001, t0 + len + 0.3); o.connect(og); og.connect(a.destination); o.start(t0 + len - 0.08); o.stop(t0 + len + 0.35);
    } catch (e) {}
    try { if (root.MinestNative && root.MinestNative.haptic) root.MinestNative.haptic('light'); } catch (e) {}
  }
  function dressVicBoard(o) {
    var S = VIC_STYLE, g = new THREE.Group(), M = vicMats(S), dm = damask(S), OW = 1.84, OH = 1.12, F = 0.055, DEP = 0.05;
    if (o.baseScale0 === undefined) o.baseScale0 = o.baseScale || 1; o.baseScale = BS;
    var UP = 1.06;   // local; the panel's bottom then shows 14 cm under the header (world 2.90 against 3.04)
    // the fixed parts: rails on the outer uprights, the carved header where the frieze was
    [-1, 1].forEach(function (sd) { var r = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 12), M.gilt); r.position.set(sd * (OW / 2 + 0.012), 0.02, 0.07); g.add(r); });
    bx(g, M.woodD || M.wood, 0, 0.73, 0.055, OW + 0.06, 0.34, 0.04);
    bx(g, M.wood || M.woodD, 0, 0.575, 0.08, OW + 0.06, 0.03, 0.03);
    bx(g, M.gilt, 0, 0.6, 0.077, OW - 0.2, 0.008, 0.006);
    bx(g, M.woodD || M.wood, 0, 0.73, -0.16, OW, 0.34, 0.01);   // a dark back behind the header (where the panels go up)
    bx(g, M.woodD || M.wood, 0, 0, -0.155, OW, OH, 0.01);       // and behind the opening: walnut, when every panel is up
    // a panel: frame on its face, a hairline of gilt, a brass pull at its bottom edge
    function panel(z, face) {
      var p = new THREE.Group(); p.position.z = z; g.add(p);
      bx(p, M.woodD || M.wood, 0, 0, -DEP / 2, OW, OH, DEP - 0.01);
      [-1, 1].forEach(function (sd) { bx(p, M.wood || M.woodD, sd * (OW / 2 - F / 2), 0, 0.002, F, OH, 0.012); bx(p, M.wood || M.woodD, 0, sd * (OH / 2 - F / 2), 0.002, OW, F, 0.012);
        bx(p, M.gilt, sd * (OW / 2 - F - 0.004), 0, 0.006, 0.006, OH - 2 * F, 0.004); bx(p, M.gilt, 0, sd * (OH / 2 - F - 0.004), 0.006, OW - 2 * F, 0.006, 0.004); });
      var pull = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.006, 8, 20, Math.PI), M.gilt); pull.rotation.z = Math.PI; pull.position.set(0, -OH / 2 + 0.03, 0.02); p.add(pull);
      if (face) p.add(face);
      return p;
    }
    function slateFace(n) {
      var B = chalkBoard(n); B.tex = new THREE.CanvasTexture(B.canvas); B.tex.encoding = THREE.sRGBEncoding; B.tex.anisotropy = 8;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(OW - 2 * F - 0.01, OH - 2 * F - 0.01), new THREE.MeshStandardMaterial({ map: B.tex, roughness: 0.92 })); m.position.z = 0.004;
      var f = new THREE.Group(); f.add(m);
      var ly = -OH / 2 + F + 0.02; bx(f, M.woodL || M.wood, 0, ly, 0.02, OW - 2 * F, 0.016, 0.035);   // the chalk ledge
      [[-0.55, '#f4f1e8'], [-0.47, '#f6dd6a'], [0.35, '#f3a6b8']].forEach(function (q) { var st = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 8), new THREE.MeshStandardMaterial({ color: q[1], roughness: 0.9 })); st.rotation.z = Math.PI / 2; st.position.set(q[0], ly + 0.014, 0.026); f.add(st); });
      return f;
    }
    var back2 = panel(-0.115, slateFace(2)), back1 = panel(-0.06, slateFace(1));
    var silk = new THREE.Mesh(new THREE.PlaneGeometry(OW - 2 * F - 0.01, OH - 2 * F - 0.01), new THREE.MeshStandardMaterial({ map: dm.clone(), roughness: 0.7 }));
    silk.material.map.needsUpdate = true; silk.material.map.repeat.set(1.7 / 0.22, 1.0 / 0.22); silk.position.z = 0.0;
    var front = panel(0, silk);
    // the live EC–6 board (and the thing's own frame) ride on the front panel; given back when the room changes
    var moved = [];
    o.group.children.slice().forEach(function (c) { if (c === o.hit || c === g || /^(dress-|switch-)/.test(c.name || '')) return; moved.push({ c: c, y: c.position.y }); front.add(c); });
    /* the notices sit in a frame of their own: fluted mahogany stiles either side, a gilt fillet round the sheet, carved rosettes */
    (function () {
      var PW = 1.52, IW = OW - 2 * F - 0.01, IH = OH - 2 * F - 0.01, sw = (IW - PW) / 2, WD = M.woodD || M.wood;
      function rosette(par, x, y, z, r) { bx(par, WD, x, y, z, r * 2.2, r * 2.2, 0.014);
        var d = new THREE.Mesh(new THREE.SphereGeometry(r * 0.45, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.gilt); d.rotation.x = Math.PI / 2; d.position.set(x, y, z + 0.007); par.add(d);
        for (var k = 0; k < 8; k++) { var a = k / 8 * Math.PI * 2, pt = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), M.wood || WD); pt.scale.set(r * 0.42, r * 0.17, r * 0.12); pt.rotation.z = a; pt.position.set(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78, z + 0.008); par.add(pt); } }
      [-1, 1].forEach(function (sd) {
        var cx = sd * (PW / 2 + sw / 2);
        bx(front, WD, cx, 0, 0.03, sw, IH, 0.05);
        for (var i = -1; i <= 1; i++) bx(front, M.wood || WD, cx + i * sw * 0.24, 0, 0.056, sw * 0.12, IH - sw * 2.6, 0.006);
        rosette(front, cx, IH / 2 - sw * 0.62, 0.056, sw * 0.36); rosette(front, cx, -IH / 2 + sw * 0.62, 0.056, sw * 0.36);
        bx(front, M.gilt, sd * (PW / 2 + 0.003), 0, 0.058, 0.007, IH, 0.006);
        bx(front, M.gilt, 0, sd * (IH / 2 - 0.003), 0.058, PW, 0.007, 0.006);
      });
      /* the header: an engraved gilt plaque */
      var c = document.createElement('canvas'); c.width = 768; c.height = 160; var x = c.getContext('2d');
      var gg = x.createLinearGradient(0, 0, 768, 160); gg.addColorStop(0, '#d9b86c'); gg.addColorStop(0.5, '#a8843c'); gg.addColorStop(1, '#cfae62'); x.fillStyle = gg; x.fillRect(0, 0, 768, 160);
      x.strokeStyle = 'rgba(60,38,10,.8)'; x.lineWidth = 5; x.strokeRect(12, 12, 744, 136); x.lineWidth = 1.5; x.strokeRect(22, 22, 724, 116);
      x.fillStyle = 'rgba(55,34,8,.88)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 52px "Iowan Old Style", Palatino, Georgia, serif';
      x.fillText('N O T I C E S', 384, 74); x.font = 'italic 26px "Iowan Old Style", Palatino, Georgia, serif'; x.fillText('EC–6 · Study', 384, 120);
      [-1, 1].forEach(function (sd) { for (var li = 0; li < 6; li++) { x.save(); x.translate(384 + sd * (200 + li * 18), 80 - Math.sin(li / 5 * 2.2) * 14); x.rotate(sd * (0.4 + li * 0.2)); x.beginPath(); x.ellipse(0, 0, 5, 13, 0, 0, 6.3); x.fill(); x.restore(); } });
      var pt = new THREE.CanvasTexture(c); pt.encoding = THREE.sRGBEncoding; pt.anisotropy = 8;
      var pm = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.125), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.32, metalness: 0.85 })); pm.position.set(0, 0.74, 0.077); g.add(pm);
      [-1, 1].forEach(function (sd) { rosette(g, sd * 0.42, 0.74, 0.077, 0.03); });
    })();
    var PANELS = [front, back1, back2], st = window.MinestStudyBoard = window.MinestStudyBoard || {};
    st.up = st.up || [false, true, true];   // the EC–6 board down, the blackboards up
    var ph = st.up.map(function (u) { return u ? 1 : 0; }), last = null, ec6 = o.panel;
    function sm(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }
    st.slide = function (i) { st.up[i] = !st.up[i]; slideSound(1.3); return st.up[i]; };
    st.flip = null;
    o.undress = function () { moved.forEach(function (m) { o.group.add(m.c); m.c.position.y = m.y; }); o.panel = ec6; };
    function tap(n) { return function () { return chalkPanel(n); }; }
    var none = function () { return Promise.resolve(null); };
    return { group: g, alone: true, tick: function (T) {
      var dt = last === null ? 0 : Math.min(0.1, T - last); last = T;
      PANELS.forEach(function (p, i) {
        var target = st.up[i] ? 1 : 0;
        if (ph[i] !== target) ph[i] = Math.max(0, Math.min(1, ph[i] + Math.sign(target - ph[i]) * dt / 1.3));
        var k = sm(ph[i]), settle = Math.sin(Math.PI * Math.max(0, Math.min(1, (ph[i] - (target ? 0.86 : 0)) / 0.14))) * 0.012 * (ph[i] !== target ? 1 : 0);
        p.position.y = UP * k + (target ? -settle : settle);
        p.visible = !(target && ph[i] >= 1);                                    // a panel slid right up is put away behind the cornice, not left hanging above the board
      });
      /* a tap on the opening: the front panel that is down */
      var tapTo = ph[0] < 0.02 ? ec6 : ph[1] < 0.02 ? tap(1) : ph[2] < 0.02 ? tap(2) : none;
      if (o.panel !== tapTo && !(tapTo === ec6 && o.panel === ec6)) o.panel = tapTo;
    } };
  }
  /* the study door, which is also the portal: an arched doorway the portal's opening fits, in a panelled walnut surround
     flush with the bookcases (pilasters, an entablature, a keystone), the door itself closed, its handle the one new, bright thing */
  function dressVicDoor(o) {
    var M = vicMats(), g = new THREE.Group(), R = 0.45, OH = 1.81, FZ = VDOOR.x - VW.face - 0.33, BZ = -0.45, i;   // FZ: the face (flush with the bookcases)
    function arch(sh, r, oh, w) { sh.moveTo(-w, 0); sh.lineTo(w, 0); sh.lineTo(w, oh); sh.absarc(0, oh, r, 0, Math.PI, false); sh.lineTo(-w, 0); return sh; }
    var wall = new THREE.Shape(); wall.moveTo(-1.0, 0); wall.lineTo(1.0, 0); wall.lineTo(1.0, 3.3); wall.lineTo(-1.0, 3.3); wall.lineTo(-1.0, 0);
    wall.holes.push(arch(new THREE.Path(), R, OH, R));
    var wg = new THREE.ExtrudeGeometry(wall, { depth: FZ - BZ, bevelEnabled: false, curveSegments: 24 }); var wm = new THREE.Mesh(wg, M.wood); wm.position.z = BZ; wm.receiveShadow = true; g.add(wm);
    var ring = new THREE.Shape(); arch(ring, R + 0.13, OH, R + 0.13); ring.holes.push(arch(new THREE.Path(), R, OH, R));
    var rm = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 24 }), M.wood); rm.position.z = FZ; g.add(rm);
    var gl = new THREE.Shape(); arch(gl, R + 0.075, OH, R + 0.075); gl.holes.push(arch(new THREE.Path(), R + 0.06, OH, R + 0.06));
    var gm = new THREE.Mesh(new THREE.ExtrudeGeometry(gl, { depth: 0.064, bevelEnabled: false, curveSegments: 24 }), M.gilt); gm.position.z = FZ; g.add(gm);
    bxv(g, M.wood, 0, OH + R + 0.1, FZ + 0.06, 0.18, 0.28, 0.1); bxv(g, M.gilt, 0, OH + R + 0.1, FZ + 0.115, 0.07, 0.12, 0.01);   // the keystone
    [-1, 1].forEach(function (s) {
      var px = s * 0.82; bxv(g, M.wood, px, 1.45, FZ + 0.04, 0.2, 2.6, 0.08);                        // the pilasters, fluted
      for (i = -1; i <= 1; i++) bxv(g, M.woodD, px + i * 0.05, 1.45, FZ + 0.085, 0.02, 2.3, 0.01);
      bxv(g, M.wood, px, 0.12, FZ + 0.05, 0.26, 0.24, 0.1); bxv(g, M.wood, px, 2.8, FZ + 0.05, 0.26, 0.12, 0.1); bxv(g, M.gilt, px, 2.73, FZ + 0.1, 0.24, 0.02, 0.01);
      vpanel(g, M, s * 0.82, 3.06, FZ, 0.3, 0.32);
    });
    bxv(g, M.wood, 0, 2.95, FZ + 0.06, 2.0, 0.14, 0.12); bxv(g, M.woodD, 0, 3.05, FZ + 0.09, 2.04, 0.05, 0.18); vpanel(g, M, 0, 3.17, FZ, 1.2, 0.2);
    bxv(g, M.woodD, 0, 0.012, (FZ + BZ) / 2, 2 * R + 0.02, 0.024, FZ - BZ);                          // the threshold
    /* the door: arched, two raised panels a side, a brass knob, standing open into the room on its right-hand hinges */
    var leaf = new THREE.Shape(); arch(leaf, R - 0.01, OH, R - 0.01);
    var lg = new THREE.ExtrudeGeometry(leaf, { depth: 0.05, bevelEnabled: false, curveSegments: 20 }); lg.translate(-(R - 0.01), 0, -0.025);
    var hinge = new THREE.Group(); hinge.position.set(R - 0.01, 0.0, FZ - 0.045); g.add(hinge);   // closed: an elegant door, no glow — the portal is behind it
    var lm = new THREE.Mesh(lg, M.wood); lm.position.x = -(R - 0.01); lm.castShadow = true; hinge.add(lm);
    [[-0.44, 0.7, 1.0], [-0.44, 1.72, 0.7]].forEach(function (q) { [1, -1].forEach(function (f) { var pg = new THREE.Group(); pg.position.set(q[0], 0, f * 0.025); if (f < 0) pg.rotation.y = Math.PI; hinge.add(pg); vpanel(pg, M, f < 0 ? 0 : 0, q[1], 0, 0.62, q[2]); }); });
    /* the one bright thing: a brand-new polished brass lever handle on a backplate, a keyhole below */
    var shine = new THREE.MeshStandardMaterial({ color: lin(0xf6d27a), roughness: 0.08, metalness: 1.0, envMapIntensity: 1.6 });
    [1, -1].forEach(function (f) {
      var hg = new THREE.Group(); hg.position.set(-0.78, 1.02, f * 0.026); if (f < 0) hg.rotation.y = Math.PI; hinge.add(hg);
      var plate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.008), shine); plate.position.set(0, -0.03, 0.004); hg.add(plate);
      var pb = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.226, 0.004), shine); pb.position.set(0, -0.03, 0.01); hg.add(pb);
      var rose = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.02, 24), shine); rose.rotation.x = Math.PI / 2; rose.position.z = 0.02; hg.add(rose);
      var lev = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.13, 16), shine); lev.rotation.z = Math.PI / 2; lev.position.set(0.06, 0, 0.045); hg.add(lev);
      var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.035, 12), shine); neck.rotation.x = Math.PI / 2; neck.position.set(0, 0, 0.032); hg.add(neck);
      var end = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), shine); end.position.set(0.125, 0, 0.045); hg.add(end);
      var key = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.004), M.dark); key.position.set(0, -0.1, 0.0135); hg.add(key);
    });
    [0.35, 1.7].forEach(function (y) { bxv(hinge, M.woodD, 0.0, y, 0, 0.02, 0.12, 0.06); });
    o.houseDoor = { hinge: hinge };
    return { group: g, alone: true, hideAll: true, tick: function () { hinge.rotation.y += ((o.houseOpening ? -1.65 : 0) - hinge.rotation.y) * 0.12; } };
  }
  /* the pale pilasters between the bookcases take the bookcases' walnut, and nothing is shelved over them */
  function vicPilasters(model) {
    var skip = { W: [], E: [], N: [], S: [] };
    model.traverse(function (o) {
      if (!/^Wall_Pilaster/.test(o.name)) return;
      var b = new THREE.Box3().setFromObject(o), cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2 + 5.1;
      if (Math.abs(cx) > Math.abs(cz)) skip[cx < 0 ? 'W' : 'E'].push([b.min.z - 0.03, b.max.z + 0.03]); else skip[cz < 0 ? 'N' : 'S'].push([b.min.x - 0.03, b.max.x + 0.03]);
      o.traverse(function (m) { if (m.isMesh) { m.material = m.material.clone(); m.material.color = lin(0x6b4329); } });
    });
    return skip;
  }
  /* ───────── the hearth's mouth (2026-12-01) ─────────
     The fireplace wall's panelling is one quad (3.4 × 6.3 m at z −11.99) that ran straight across the firebox, so the fire
     (at z −12.3, in the firebox) burned behind a plank: the room showed a flat orange board. The quad goes, and the same
     panel comes back with the mouth left open (x ±0.49, y 0.06…0.98, measured on the model), its UVs carried on from the
     old ones so the grain does not jump; the skirting's small pieces inside the mouth go too. */
  /* ───────── the study's surfaces, re-made (2026-12-01): the scan's own textures are placeholders — a sparse leaf on the
     wallpaper (and it lay on its side: the wall's UVs run u up the wall), a pale even grain on the panelling, scribbles for
     marble. In their place: a silk ogee damask, tone on tone with a fine gilt line; a figured mahogany with a cathedral
     grain; a verde antico marble with soft clouds and white veins. Same UVs, same materials: only the maps change. */
  function vicSurfaces(model, holder) {
    var seed = 77; function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    var made = [];
    function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function tex(c) { var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; made.push(t); return t; }
    function grainNoise(x, w, h, amt) { var im = x.getImageData(0, 0, w, h), D = im.data; for (var k = 0; k < D.length; k += 4) { var n = (rnd() - 0.5) * amt; D[k] += n; D[k + 1] += n; D[k + 2] += n; } x.putImageData(im, 0, 0); }
    /* the wallpaper: an upright tile (0.47 m repeat, 3 × 3 to a tile), then turned a quarter so it stands up on the wall */
    function wallpaper() {
      /* 2026-12-01 (v3): a claret silk damask, tone on tone — a classic candelabra damask in a half-drop, a shade lighter
         and glossier than the ground, no lines: it reads as woven silk, quiet behind the gilt and the books */
      var S = 1024, up = cv(S, S), x = up.getContext('2d'), i, j;
      x.fillStyle = '#3e1116'; x.fillRect(0, 0, S, S);
      for (i = 0; i < S; i += 2) { x.fillStyle = 'rgba(255,220,220,' + (0.012 + 0.012 * Math.sin(i * 0.9)) + ')'; x.fillRect(i, 0, 1, S); }   // the silk's warp
      function damaskMotif(cx, cy, k) { x.save(); x.translate(cx, cy); x.scale(k, k);
        var fill = 'rgba(78,22,28,.62)', cut = '#3e1116';
        [1, -1].forEach(function (sd) { x.save(); x.scale(sd, 1); x.fillStyle = fill;
          x.beginPath(); x.moveTo(0, -200); x.bezierCurveTo(30, -170, 40, -120, 14, -90); x.bezierCurveTo(60, -110, 110, -90, 104, -40); x.bezierCurveTo(98, 0, 60, 4, 46, -20); x.bezierCurveTo(70, -30, 64, -70, 40, -60);
          x.bezierCurveTo(20, -50, 30, -10, 60, 20); x.bezierCurveTo(110, 70, 120, 130, 80, 170); x.bezierCurveTo(60, 190, 30, 180, 30, 160); x.bezierCurveTo(60, 160, 70, 120, 40, 90);
          x.bezierCurveTo(20, 70, 0, 80, 0, 100); x.lineTo(0, -200); x.fill();
          x.beginPath(); x.moveTo(0, 150); x.bezierCurveTo(20, 170, 26, 196, 0, 214); x.lineTo(0, 150); x.fill();           // the foot
          x.strokeStyle = cut; x.lineWidth = 4; x.beginPath(); x.moveTo(6, -150); x.bezierCurveTo(22, -130, 22, -110, 8, -96); x.stroke();
          x.beginPath(); x.moveTo(70, -60); x.bezierCurveTo(84, -50, 84, -30, 70, -24); x.stroke();
          x.beginPath(); x.moveTo(70, 40); x.bezierCurveTo(96, 80, 96, 120, 70, 150); x.stroke();
          x.fillStyle = cut; for (var d = 0; d < 4; d++) { x.beginPath(); x.ellipse(16, -30 + d * 26, 3, 7, 0.3, 0, 6.3); x.fill(); }
          x.restore(); });
        x.fillStyle = cut; x.beginPath(); x.ellipse(0, -40, 9, 26, 0, 0, 6.3); x.fill(); x.beginPath(); x.ellipse(0, 40, 6, 16, 0, 0, 6.3); x.fill();
        x.restore(); }
      var cw = S / 2;
      for (i = 0; i < 3; i++) for (j = -1; j < 3; j++) { damaskMotif(i * cw, j * cw + (i % 2 ? cw / 2 : 0) + cw / 2, 0.85); }   // two across, half-drop
      for (i = 0; i < 2; i++) for (j = -1; j < 3; j++) { x.save(); x.globalAlpha = 0.7; x.fillStyle = 'rgba(78,22,28,.35)'; var px = i * cw + cw / 2, py = j * cw + (i % 2 ? 0 : cw / 2) + cw / 2;   // a small sprig between
        for (var a = 0; a < 4; a++) { x.beginPath(); x.ellipse(px + Math.cos(a * 1.571) * 18, py + Math.sin(a * 1.571) * 18, 8, 16, a * 1.571, 0, 6.3); x.fill(); } x.restore(); }
      grainNoise(x, S, S, 5);
      var c = cv(S, S), y = c.getContext('2d'); y.translate(S / 2, S / 2); y.rotate(Math.PI / 2); y.drawImage(up, -S / 2, -S / 2); return tex(c);
    }
    /* figured mahogany, made pixel by pixel (2026-12-02 v2): flat-sawn cathedral arches between straight quarter-sawn grain,
       sharp latewood lines, a soft ribbon sheen, open pores; tiles both ways. One growth field gives the light and the dark
       wood their colour and gives a bump map (the lines and pores sit a hair lower), so the grain catches the lamp light. */
    var WOOD = null;
    function woodField() {
      if (WOOD) return WOOD;
      var W = 512, H = 1024, PX = 8, PY = 16, lat = [], i, j;
      for (i = 0; i < PX * PY; i++) lat.push(rnd());
      function vn(x, y, px, py) {                                       // periodic value noise on a px × py lattice
        var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
        function L(a, b) { return lat[(((a % px) + px) % px) + (((b % py) + py) % py) * PX]; }
        return (L(xi, yi) * (1 - ux) + L(xi + 1, yi) * ux) * (1 - uy) + (L(xi, yi + 1) * (1 - ux) + L(xi + 1, yi + 1) * ux) * uy;
      }
      function fbm(x, y) { return vn(x * 4, y * 8, 4, 8) * 0.55 + vn(x * 8, y * 16, 8, 16) * 0.3 + vn(x * 8 + 3.7, y * 16 + 1.3, 8, 16) * 0.15; }
      var line = new Float32Array(W * H), ring = new Float32Array(W * H), tone = new Float32Array(W * H);
      for (j = 0; j < H; j++) for (i = 0; i < W; i++) {
        var u = i / W, v = j / H, n = fbm(u, v), dx = Math.abs(((u + 1 / 6) % (1 / 3)) - 1 / 6);      // three arch centres across the board
        var ph = 2 * Math.PI * (24 * v + 520 * dx * dx + 1.7 * n + 0.35 * Math.sin(2 * Math.PI * (v * 4 + u * 3)));
        var s = 0.5 + 0.5 * Math.sin(ph), hair = 0.5 + 0.5 * Math.sin(2 * Math.PI * (64 * u + 4 * n)), k = j * W + i;
        ring[k] = s; line[k] = Math.min(1, Math.pow(s, 12) * 0.8 + Math.pow(hair, 16) * 0.35); tone[k] = n;
      }
      var pores = new Uint8Array(W * H);
      for (i = 0; i < 14000; i++) { var px = (rnd() * W) | 0, py = (rnd() * H) | 0, len = 2 + (rnd() * 5) | 0; for (j = 0; j < len; j++) pores[((py + j) % H) * W + px] = 1; }
      var bc = cv(W, H), bx = bc.getContext('2d'), bim = bx.createImageData(W, H), B = bim.data;
      for (i = 0; i < W * H; i++) { var hgt = 200 - line[i] * 60 - ring[i] * 10 - pores[i] * 30; B[i * 4] = B[i * 4 + 1] = B[i * 4 + 2] = hgt; B[i * 4 + 3] = 255; }
      bx.putImageData(bim, 0, 0);
      var bump = new THREE.CanvasTexture(bc); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.anisotropy = 8; made.push(bump);
      WOOD = { W: W, H: H, line: line, ring: ring, tone: tone, pores: pores, bump: bump };
      return WOOD;
    }
    function mahogany(r, g, b, figure) {
      var F = woodField(), W = F.W, H = F.H, c = cv(W, H), x = c.getContext('2d'), im = x.createImageData(W, H), D = im.data, i;
      var e = [r * 1.1, g * 1.08, b * 1.06], l = [r * 0.62, g * 0.56, b * 0.54];                      // earlywood · latewood
      for (i = 0; i < W * H; i++) {
        var u = (i % W) / W, t = F.line[i] * 0.42 + F.ring[i] * (figure ? 0.1 : 0.07), sheen = 1 + (figure ? 0.06 : 0.035) * Math.sin(2 * Math.PI * (6 * u + F.tone[i] * 0.8)) + (F.tone[i] - 0.5) * 0.14;
        if (F.pores[i]) t = Math.min(1, t + 0.4);
        D[i * 4] = (e[0] + (l[0] - e[0]) * t) * sheen; D[i * 4 + 1] = (e[1] + (l[1] - e[1]) * t) * sheen; D[i * 4 + 2] = (e[2] + (l[2] - e[2]) * t) * sheen; D[i * 4 + 3] = 255;
      }
      x.putImageData(im, 0, 0); return tex(c);
    }
    /* verde antico: deep green with soft clouds, dark serpentine patches and white veins */
    function marble() {
      var S = 1024, c = cv(S, S), x = c.getContext('2d'), i, k;
      x.fillStyle = '#163029'; x.fillRect(0, 0, S, S);
      for (i = 0; i < 140; i++) { var px = rnd() * S, py = rnd() * S, rr = 30 + rnd() * 160, g = x.createRadialGradient(px, py, 0, px, py, rr), light = rnd() < 0.45;
        g.addColorStop(0, light ? 'rgba(70,118,96,.22)' : 'rgba(4,14,10,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - rr, py - rr, 2 * rr, 2 * rr); }
      function vein(w, a, n) { var px = rnd() * S, py = rnd() * S, ang = rnd() * 6.3, pts = [[px, py]];
        for (k = 0; k < n; k++) { ang += (rnd() - 0.5) * 0.45; px += Math.cos(ang) * 9; py += Math.sin(ang) * 9; pts.push([px, py]); }
        [[w * 5, a * 0.12], [w * 2, a * 0.3], [w, a]].forEach(function (s) { x.strokeStyle = 'rgba(226,236,226,' + s[1] + ')'; x.lineWidth = s[0]; x.lineJoin = 'round'; x.beginPath(); pts.forEach(function (q, j) { if (j) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.stroke(); }); }
      for (i = 0; i < 6; i++) vein(1.0 + rnd() * 0.8, 0.32, 40 + (rnd() * 50 | 0));
      for (i = 0; i < 26; i++) vein(0.5 + rnd() * 0.4, 0.18, 8 + (rnd() * 24 | 0));
      grainNoise(x, S, S, 5); return tex(c);
    }
    var wp = null, ml = null, md = null, mb = null, done = {};
    model.traverse(function (o) {
      if (!o.isMesh || !o.material || done[o.material.uuid]) return; var m = o.material;
      if (m.name === 'MinestVic_Wallpaper') { m.map = wp = wp || wallpaper(); m.roughness = 0.55; m.color.setRGB(1, 1, 1); }
      else if (m.name === 'MinestVic_WoodLight') { m.map = ml = ml || mahogany(84, 41, 28, true); m.bumpMap = WOOD.bump; m.bumpScale = 0.0012; m.roughness = 0.32; m.color.setRGB(1, 1, 1); }
      else if (m.name === 'MinestVic_Wood') { m.map = md = md || mahogany(55, 27, 18, false); m.bumpMap = WOOD.bump; m.bumpScale = 0.001; m.roughness = 0.34; m.color.setRGB(1, 1, 1); }
      else if (m.name === 'MinestVic_Books') { m.color.setRGB(0.72, 0.66, 0.6); }   // the scan's spines: calmer, old-leather tones
      else if (m.name === 'MinestVic_GreenMarble') { m.map = mb = mb || marble(); m.roughness = 0.12; m.metalness = 0.05; }
      else return;
      done[m.uuid] = 1; m.needsUpdate = true;
    });
    /* the blank brass plate on the chimneypiece frieze becomes an engraved cartouche: a gilt oval with a bead edge,
       a laurel and the study's name cut into it */
    if (holder) { var plate = null; model.traverse(function (o) { if (plate || !o.isMesh || o.name !== 'Brass') return; for (var q = o.parent; q; q = q.parent) if (/Fireplace_Base/.test(q.name)) { plate = o; return; } });
      if (plate) { var pb = new THREE.Box3().setFromObject(plate); if (isFinite(pb.min.x) && pb.max.x - pb.min.x < 0.8) {
        var pw = pb.max.x - pb.min.x, ph = pb.max.y - pb.min.y, pc = cv(512, Math.round(512 * ph / pw)), px = pc.getContext('2d'), PW = pc.width, PH = pc.height;
        var gg = px.createLinearGradient(0, 0, PW, PH); gg.addColorStop(0, '#e2c27a'); gg.addColorStop(0.45, '#b88c3e'); gg.addColorStop(1, '#d8b468'); px.fillStyle = gg; px.fillRect(0, 0, PW, PH);
        px.strokeStyle = 'rgba(70,44,12,.75)'; px.lineWidth = 6; px.beginPath(); px.ellipse(PW / 2, PH / 2, PW / 2 - 22, PH / 2 - 22, 0, 0, 6.3); px.stroke();
        px.lineWidth = 2; px.beginPath(); px.ellipse(PW / 2, PH / 2, PW / 2 - 34, PH / 2 - 34, 0, 0, 6.3); px.stroke();
        for (var bi = 0; bi < 48; bi++) { var ba = bi / 48 * 6.283; px.fillStyle = 'rgba(70,44,12,.55)'; px.beginPath(); px.arc(PW / 2 + Math.cos(ba) * (PW / 2 - 11), PH / 2 + Math.sin(ba) * (PH / 2 - 11), 3, 0, 6.3); px.fill(); }
        px.fillStyle = 'rgba(58,36,10,.85)'; px.textAlign = 'center'; px.textBaseline = 'middle';
        px.font = 'italic ' + Math.round(PH * 0.3) + 'px "Iowan Old Style", Georgia, "Times New Roman", serif'; px.fillText('M', PW / 2, PH * 0.42);
        px.font = Math.round(PH * 0.075) + 'px "Iowan Old Style", Georgia, serif'; px.fillText('L U X   ·   E T   ·   L I B R I', PW / 2, PH * 0.7);
        [-1, 1].forEach(function (sd) { for (var li = 0; li < 7; li++) { px.save(); px.translate(PW / 2 + sd * (PW * 0.12 + li * PW * 0.022), PH * 0.46 - Math.sin(li / 6 * 2.4) * PH * 0.12); px.rotate(sd * (0.5 + li * 0.18)); px.beginPath(); px.ellipse(0, 0, PW * 0.012, PH * 0.045, 0, 0, 6.3); px.fill(); px.restore(); } });
        var pm = new THREE.MeshStandardMaterial({ map: tex(pc), color: 0xffffff, roughness: 0.32, metalness: 0.85 }); made.push(pm);
        var cart = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), pm); cart.position.set((pb.min.x + pb.max.x) / 2, (pb.min.y + pb.max.y) / 2, pb.max.z + 0.003); cart.name = 'mantel-cartouche'; holder.add(cart); plate.visible = false;
        made.push({ dispose: function () { holder.remove(cart); cart.geometry.dispose(); } });
      } } }
    vicSurfaces.wood = { light: ml || mahogany(84, 41, 28, true), dark: md || mahogany(55, 27, 18, false), bump: woodField().bump }; vicWoodMats();
    return function () { made.forEach(function (t) { t.dispose(); }); };
  }
  /* ───────── raised-and-fielded panelling (2026-12-02) ─────────
     The chimney breast, its returns and the wall pilasters were single flat boards, so the mahogany read as a picture of wood.
     On them now: moulded frames (an ovolo with a fine gilt bead inside it), raised fields with bevelled edges, and at every
     corner a square block carved with a rosette. Placed from the scan's own surfaces (measured by ray): chimney front
     z −11.99 (stiles x ±1.42…1.70, overmantel field x ±1.33, y 4.36…5.75), returns x ±1.71 (z −13.0…−12.02), pilasters
     W x −7.95 / E x 7.95 (z −5.30…−4.85), S z 2.85 (x −0.25…0.25). */
  function vicPanelling(holder) {
    var Wd = vicSurfaces.wood; if (!Wd) return function () {};
    var root3 = new THREE.Group(); root3.name = 'wood-panelling'; holder.add(root3);
    var made = [];
    function mat(map, rough, col) { var m = new THREE.MeshStandardMaterial({ map: map, bumpMap: Wd.bump, bumpScale: 0.0012, roughness: rough, color: col || 0xffffff }); made.push(m); return m; }
    var mFrame = mat(Wd.dark, 0.3), mField = mat(Wd.light, 0.28), mBlock = mat(Wd.dark, 0.32, 0xe8ddd4);
    var mGilt = new THREE.MeshStandardMaterial({ color: 0xa88440, metalness: 0.85, roughness: 0.34 }); made.push(mGilt);
    var blocks = [], domes = [], petals = [], dentils = [], beads = [], reels = [], brackets = [], plinths = [];
    var silkM = null;
    function silkMat() {                                                                         // tone-on-tone claret damask woven in satin: the pattern only shows as the sheen turns
      if (silkM) return silkM;
      var W = 256, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
      var gr = x.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#4c151a'); gr.addColorStop(0.5, '#561a20'); gr.addColorStop(1, '#4c151a'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      function ogee(cx, cy, rx, ry) { x.beginPath(); x.moveTo(cx, cy - ry); x.bezierCurveTo(cx + rx * 0.15, cy - ry * 0.6, cx + rx, cy - ry * 0.45, cx + rx, cy); x.bezierCurveTo(cx + rx, cy + ry * 0.45, cx + rx * 0.15, cy + ry * 0.6, cx, cy + ry);
        x.bezierCurveTo(cx - rx * 0.15, cy + ry * 0.6, cx - rx, cy + ry * 0.45, cx - rx, cy); x.bezierCurveTo(cx - rx, cy - ry * 0.45, cx - rx * 0.15, cy - ry * 0.6, cx, cy - ry); }
      function palmette(cx, cy, s) {
        for (var k = -3; k <= 3; k++) { var a = k * 0.32; x.beginPath(); x.moveTo(cx, cy + s * 0.5); x.quadraticCurveTo(cx + Math.sin(a) * s * 0.9, cy - Math.cos(a) * s * 0.2, cx + Math.sin(a) * s * 0.75, cy - Math.cos(a) * s * 0.85);
          x.quadraticCurveTo(cx + Math.sin(a) * s * 0.35, cy - Math.cos(a) * s * 0.2, cx, cy + s * 0.5); x.fill(); }
        x.beginPath(); x.ellipse(cx, cy + s * 0.55, s * 0.22, s * 0.14, 0, 0, Math.PI * 2); x.fill();
        x.beginPath(); x.moveTo(cx, cy + s * 0.65); x.quadraticCurveTo(cx - s * 0.5, cy + s * 1.1, cx - s * 0.9, cy + s * 0.9); x.quadraticCurveTo(cx - s * 0.5, cy + s * 0.95, cx, cy + s * 0.65);
        x.moveTo(cx, cy + s * 0.65); x.quadraticCurveTo(cx + s * 0.5, cy + s * 1.1, cx + s * 0.9, cy + s * 0.9); x.quadraticCurveTo(cx + s * 0.5, cy + s * 0.95, cx, cy + s * 0.65); x.fill();
      }
      [[W / 2, H / 2], [0, 0], [W, 0], [0, H], [W, H]].forEach(function (c) {             // the satin figure: medallions on the half-drop
        x.fillStyle = 'rgba(104,34,40,0.5)'; ogee(c[0], c[1], W * 0.34, H * 0.36); x.fill();
        x.fillStyle = 'rgba(78,22,27,0.92)'; ogee(c[0], c[1], W * 0.3, H * 0.32); x.fill();
        x.fillStyle = 'rgba(112,38,44,0.42)'; palmette(c[0], c[1] - H * 0.06, W * 0.2);
      });
      [[0, H / 2], [W, H / 2], [W / 2, 0], [W / 2, H]].forEach(function (c) { x.fillStyle = 'rgba(104,34,40,0.3)'; palmette(c[0], c[1] - H * 0.04, W * 0.1); });
      for (var i = 0; i < W; i += 2) { x.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,220,210' : '0,0,0') + ',' + (Math.random() * 0.05).toFixed(3) + ')'; x.fillRect(i, 0, 1, H); }   // the warp
      for (var j = 0; j < H; j += 3) { x.fillStyle = 'rgba(0,0,0,0.035)'; x.fillRect(0, j, W, 1); }                                                                                       // the weft
      var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; made.push(t);
      silkM = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.05, color: 0xd6c6c2 }); made.push(silkM); return silkM;
    }
    function ring(w, h, inset, depth, bevel) {
      var s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(-w / 2, -h / 2);
      var hole = new THREE.Path(), a = w / 2 - inset, b = h / 2 - inset; hole.moveTo(-a, -b); hole.lineTo(-a, b); hole.lineTo(a, b); hole.lineTo(a, -b); hole.lineTo(-a, -b); s.holes.push(hole);
      var g = new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 1 }); made.push(g); return g;
    }
    function slab(w, h, depth, bevel) {
      var s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(-w / 2, -h / 2);
      var g = new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: true, bevelThickness: bevel * 0.45, bevelSize: bevel, bevelSegments: 2, curveSegments: 1 }); made.push(g); return g;
    }
    /* one panel on a face: centre c, the face's right vector U and outward normal N, size w × h */
    function panel(c, U, N, w, h, opt) {
      opt = opt || {};
      var g = new THREE.Group(), Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4().makeBasis(U, Y, N);
      g.quaternion.setFromRotationMatrix(M); g.position.set(c[0], c[1], c[2]).addScaledVector(N, 0.002); root3.add(g);
      var fw = Math.min(0.06, Math.min(w, h) * 0.14);                                            // frame width
      var fr = new THREE.Mesh(ring(w, h, fw, 0.006, 0.007), mFrame); g.add(fr);
      var bd = new THREE.Mesh(ring(w - fw * 2 + 0.004, h - fw * 2 + 0.004, 0.006, 0.004, 0.0025), mGilt); bd.position.z = 0.001; g.add(bd);
      var fwid = w - fw * 2 - 0.03, fhgt = h - fw * 2 - 0.03, bev = Math.min(0.035, Math.min(fwid, fhgt) * 0.2);
      if (!opt.silk && fwid > 0.04 && fhgt > 0.04) { var fd = new THREE.Mesh(slab(fwid - bev * 2, fhgt - bev * 2, 0.004, bev), mField); g.add(fd); }
      if (opt.silk) {                                                                            // a satin insert stretched in the frame, and a cove stepping out to the stiles
        var sg = new THREE.PlaneGeometry(w - fw * 2 + 0.01, h - fw * 2 + 0.01), uvs = sg.attributes.uv; made.push(sg);
        for (var ui = 0; ui < uvs.count; ui++) uvs.setXY(ui, uvs.getX(ui) * (w - fw * 2) / 0.36, uvs.getY(ui) * (h - fw * 2) / 0.72);
        var si = new THREE.Mesh(sg, silkMat()); si.position.z = 0.0012; g.add(si);
        var cv = new THREE.Mesh(ring(w + 0.05, h + 0.05, 0.03, 0.003, 0.005), mFrame); cv.position.z = -0.002; g.add(cv);
        var gl = new THREE.Mesh(ring(w + 0.012, h + 0.012, 0.004, 0.003, 0.0015), mGilt); gl.position.z = 0.0005; g.add(gl);
      }
      if (opt.boss) { var bo = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mFrame); made.push(bo.geometry); bo.rotation.x = Math.PI / 2; bo.scale.set(opt.boss[0], 0.03, opt.boss[1]); bo.position.z = 0.008; g.add(bo);
        var br = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 48), mGilt); made.push(br.geometry); br.scale.set(opt.boss[0] + 0.012, opt.boss[1] + 0.012, 1); br.position.z = 0.01; g.add(br); }
      var bs = Math.min(0.12, Math.max(0.07, Math.min(w, h) * 0.3));                                             // the corner blocks with rosettes
      g.updateMatrixWorld(true);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) {
        var p = new THREE.Vector3(q[0] * (w / 2 - bs / 2 + 0.004), q[1] * (h / 2 - bs / 2 + 0.004), 0).applyMatrix4(g.matrixWorld);
        blocks.push({ p: p, q: g.quaternion.clone(), s: bs }); domes.push({ p: p, q: g.quaternion.clone(), s: bs });
        for (var k = 0; k < 8; k++) petals.push({ p: p, q: g.quaternion.clone(), s: bs, a: k / 8 * Math.PI * 2 });
      });
    }
    var X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), nX = new THREE.Vector3(-1, 0, 0), nZ = new THREE.Vector3(0, 0, -1);
    var fz = -11.99;
    /* chimney breast: the overmantel field, with an oval boss at its heart */
    panel([0, 5.055, fz], X, Z, 2.56, 1.3, { boss: [0.2, 0.13] });
    /* the stiles either side, three panels each: beside the mantel, beside the marble, beside the overmantel */
    [-1, 1].forEach(function (sd) { var cx = sd * 1.56; [[0.12, 1.98], [2.14, 3.76], [4.08, 5.72]].forEach(function (yy) { panel([cx, (yy[0] + yy[1]) / 2, fz], X, Z, 0.25, yy[1] - yy[0]); }); });
    /* the chimney breast's returns (left faces −x, right faces +x) */
    [-1, 1].forEach(function (sd) { var N = sd < 0 ? nX : X, U = sd < 0 ? Z : nZ; [[1.98, 3.74], [3.98, 5.68]].forEach(function (yy) { panel([sd * 1.71, (yy[0] + yy[1]) / 2, -12.52], U, N, 0.9, yy[1] - yy[0]); }); });
    /* the pilasters */
    panel([-7.95, 3.78, -5.075], nZ, X, 0.4, 3.66);
    panel([7.95, 3.78, -5.105], Z, nX, 0.4, 3.66);
    panel([0, 3.78, 2.85], nX, nZ, 0.44, 3.66);
    /* the frieze above the bookcases (y 3.9…5.5 on every wall, measured): it was bare damask, flat as paper. Now a mahogany rail
       under it and over it, fluted stiles dividing each wall into bays, and in every bay a moulded frame with a gilt bead and
       carved corner blocks — the damask shows inside, as silk panels framed in the woodwork. */
    var FY0 = 3.9, FY1 = 5.51, FH = FY1 - FY0, SW = 0.13;
    var mRail = mFrame;
    function frieze(U, N, at, a0, a1) {                                                           // at(t) → [x, z] on the wall face at t along U
      var len = a1 - a0, n = Math.max(1, Math.round(len / 1.85)), bay = (len - (n + 1) * SW) / n, Y = new THREE.Vector3(0, 1, 0);
      var g = new THREE.Group(), M = new THREE.Matrix4().makeBasis(U, Y, N), c0 = at((a0 + a1) / 2);
      g.quaternion.setFromRotationMatrix(M); g.position.set(c0[0], 0, c0[1]); root3.add(g);
      function box(m, x, y, z, w, h, d) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); made.push(b.geometry); b.position.set(x, y, z); g.add(b); return b; }
      var GW = new THREE.Matrix4().compose(g.position, g.quaternion, g.scale), q0 = g.quaternion.clone();
      function put(list, x, y, z, sx, sy, sz) { list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz)).premultiply(GW)); }
      var gb = box(mFrame, 0, (FY0 + FY1) / 2, 0.003, len, FH, 0.006), guv = gb.geometry.attributes.uv; for (var gi = 0; gi < guv.count; gi++) guv.setXY(gi, guv.getX(gi) * len / 1.4, guv.getY(gi) * FH / 1.4);   // a mahogany ground behind the bays: no paper shows between the frames
      box(mRail, 0, FY0 + 0.035, 0.02, len, 0.07, 0.04);                                         // the lower rail, a torus moulding along its top, and the bead-and-reel on that
      box(mRail, 0, FY0 + 0.074, 0.03, len, 0.016, 0.05);
      box(mRail, 0, FY1 + 0.1, 0.02, len, 0.34, 0.04);                                           // the top rail runs on up behind the ceiling cornice: no strip of bare paper
      /* the cornice ledge the brackets carry: a fascia, a cyma under it, a gilt fillet on its nose, dentils below */
      var LY = FY1 - 0.005;
      box(mRail, 0, LY, 0.075, len, 0.05, 0.15); box(mGilt, 0, LY + 0.018, 0.151, len, 0.007, 0.004); box(mGilt, 0, LY - 0.016, 0.151, len, 0.004, 0.003);
      box(mRail, 0, LY - 0.04, 0.06, len, 0.03, 0.12); box(mRail, 0, LY - 0.062, 0.05, len, 0.014, 0.1);
      box(mRail, 0, LY - 0.122, 0.024, len, 0.11, 0.048); box(mGilt, 0, LY - 0.178, 0.045, len, 0.006, 0.01);
      var stx = [];
      for (var i = 0; i <= n; i++) stx.push(-len / 2 + SW / 2 + i * (bay + SW));
      for (var dx = -len / 2 + 0.03; dx < len / 2 - 0.02; dx += 0.052) {                        // dentils, stopped short of each bracket
        var clear = stx.every(function (sx) { return Math.abs(dx - sx) > SW * 0.5 + 0.03; }); if (clear) put(dentils, dx, LY - 0.11, 0.06, 0.03, 0.05, 0.05);
      }
      for (dx = -len / 2 + 0.02; dx < len / 2 - 0.01; dx += 0.06) { put(beads, dx, FY0 + 0.074, 0.057, 0.019, 0.009, 0.007); put(reels, dx + 0.03, FY0 + 0.074, 0.056, 0.0045, 0.0085, 0.0085); put(reels, dx + 0.036, FY0 + 0.074, 0.056, 0.0045, 0.0085, 0.0085); }
      for (i = 0; i <= n; i++) {                                                                   // the stiles, fluted, on plinths and under scrolled console brackets
        var sx = stx[i], sy0 = FY0 + 0.082, sy1 = LY - 0.18;
        box(mRail, sx, (sy0 + sy1) / 2, 0.018, SW, sy1 - sy0, 0.036);
        box(mField, sx, (sy0 + sy1) / 2, 0.038, SW - 0.03, sy1 - sy0 - 0.1, 0.006);
        for (var f = -1; f <= 1; f++) put(dentils, sx + f * SW * 0.24, (sy0 + 0.27 + sy1 - 0.42) / 2, 0.042, SW * 0.07, sy1 - sy0 - 0.69, 0.006);
        put(plinths, sx, sy0 + 0.1, 0.027, SW + 0.026, 0.2, 0.054); put(plinths, sx, sy0 + 0.205, 0.03, SW + 0.04, 0.014, 0.06);
        brackets.push(new THREE.Matrix4().compose(new THREE.Vector3(sx, LY - 0.025, 0.004), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)).premultiply(GW));
        var bot = new THREE.Vector3(sx, sy0 + 0.1, 0.054).applyMatrix4(GW);
        blocks.push({ p: bot, q: q0, s: SW * 0.75 }); domes.push({ p: bot, q: q0, s: SW * 0.75 }); for (var k = 0; k < 8; k++) petals.push({ p: bot, q: q0, s: SW * 0.75, a: k / 8 * Math.PI * 2 });
      }
      for (i = 0; i < n; i++) {                                                                    // the silk panels
        var cx = -len / 2 + SW + bay / 2 + i * (bay + SW), w3 = new THREE.Vector3(cx, 0, 0).applyQuaternion(g.quaternion);
        panel([g.position.x + w3.x + N.x * 0.006, (FY0 + 0.1 + FY1 - 0.19) / 2, g.position.z + w3.z + N.z * 0.006], U, N, bay - 0.2, FH - 0.5, { silk: true });
      }
    }
    var PX = new THREE.Vector3(1, 0, 0), PZ = new THREE.Vector3(0, 0, 1), MX = new THREE.Vector3(-1, 0, 0), MZ = new THREE.Vector3(0, 0, -1);
    frieze(PX, PZ, function (t) { return [t, -13.59]; }, -8.6, -1.76);                          // north, either side of the chimney breast
    frieze(PX, PZ, function (t) { return [t, -13.92]; }, 1.76, 8.6);
    frieze(MX, MZ, function (t) { return [-t, 3.72]; }, 0.3, 7.9);                               // south, either side of the pilaster (U runs −x)
    frieze(MX, MZ, function (t) { return [-t, 3.39]; }, -8.0, -0.3);
    frieze(MZ, PX, function (t) { return [-8.82, -t]; }, 5.3, 9.2);                              // west, beside the board and beyond the pilaster
    frieze(MZ, PX, function (t) { return [-8.49, -t]; }, -2.9, 4.8);
    frieze(PZ, MX, function (t) { return [8.82, t]; }, -4.7, 2.9);                               // east, beyond the window
    /* instanced carving: blocks, rosette domes and their petals */
    var bg = new THREE.BoxGeometry(1, 1, 0.22), dg = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), pg = new THREE.SphereGeometry(1, 10, 6); made.push(bg, dg, pg);
    var bI = new THREE.InstancedMesh(bg, mBlock, blocks.length), dI = new THREE.InstancedMesh(dg, mGilt, domes.length), pI = new THREE.InstancedMesh(pg, mFrame, petals.length);
    var m4 = new THREE.Matrix4(), off = new THREE.Vector3(), sc = new THREE.Vector3(), qq = new THREE.Quaternion(), rq = new THREE.Quaternion(), tx = new THREE.Quaternion().setFromAxisAngle(X, Math.PI / 2);
    blocks.forEach(function (b, i) { off.set(0, 0, b.s * 0.11 + 0.004).applyQuaternion(b.q); m4.compose(b.p.clone().add(off), b.q, sc.set(b.s, b.s, b.s)); bI.setMatrixAt(i, m4); });
    domes.forEach(function (b, i) { off.set(0, 0, b.s * 0.22 + 0.004).applyQuaternion(b.q); qq.copy(b.q).multiply(tx); m4.compose(b.p.clone().add(off), qq, sc.set(b.s * 0.16, b.s * 0.12, b.s * 0.16)); dI.setMatrixAt(i, m4); });
    petals.forEach(function (b, i) { var r = b.s * 0.28; off.set(Math.cos(b.a) * r, Math.sin(b.a) * r, b.s * 0.22 + 0.004).applyQuaternion(b.q);
      rq.setFromAxisAngle(Z, b.a); qq.copy(b.q).multiply(rq); m4.compose(b.p.clone().add(off), qq, sc.set(b.s * 0.15, b.s * 0.075, b.s * 0.07)); pI.setMatrixAt(i, m4); });
    var brS = new THREE.Shape(); brS.moveTo(0, 0); brS.lineTo(0.135, 0); brS.lineTo(0.135, -0.022); brS.bezierCurveTo(0.135, -0.075, 0.1, -0.085, 0.07, -0.085);   // the console bracket's scroll, drawn as projection × drop
    brS.bezierCurveTo(0.03, -0.085, 0.02, -0.14, 0.03, -0.19); brS.bezierCurveTo(0.04, -0.235, 0.075, -0.235, 0.075, -0.265); brS.bezierCurveTo(0.075, -0.295, 0.035, -0.305, 0.022, -0.285);
    brS.lineTo(0, -0.285); brS.lineTo(0, 0);
    var brW = SW * 0.78, brG = new THREE.ExtrudeGeometry(brS, { depth: brW, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 10 }); brG.translate(0, 0, -brW / 2); brG.rotateY(-Math.PI / 2); made.push(brG);
    var inst = [[brG, mFrame, brackets], [new THREE.BoxGeometry(1, 1, 1), mFrame, dentils], [new THREE.SphereGeometry(1, 10, 6), mGilt, beads], [new THREE.CylinderGeometry(1, 1, 1, 10).rotateZ(Math.PI / 2), mGilt, reels], [new THREE.BoxGeometry(1, 1, 1), mRail, plinths]];
    inst.forEach(function (e) { if (e[0] !== brG) made.push(e[0]); if (!e[2].length) return; var im = new THREE.InstancedMesh(e[0], e[1], e[2].length); e[2].forEach(function (m, i) { im.setMatrixAt(i, m); }); im.instanceMatrix.needsUpdate = true; root3.add(im); });
    /* each bracket's volute eye: a gilt button either side of the lower scroll, and one on its face */
    var eyes = []; brackets.forEach(function (m) { [[-brW / 2 - 0.002, 0.052, -0.262], [brW / 2 + 0.002, 0.052, -0.262], [0, 0.138, -0.03]].forEach(function (o, j) {
      var mm = new THREE.Matrix4().compose(new THREE.Vector3(o[0], o[2], o[1]), new THREE.Quaternion(), j < 2 ? new THREE.Vector3(0.004, 0.016, 0.016) : new THREE.Vector3(0.012, 0.012, 0.004)); eyes.push(mm.premultiply(m)); }); });
    var eI = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), mGilt, eyes.length); made.push(eI.geometry); eyes.forEach(function (m, i) { eI.setMatrixAt(i, m); }); eI.instanceMatrix.needsUpdate = true; root3.add(eI);
    [bI, dI, pI].forEach(function (m) { m.instanceMatrix.needsUpdate = true; root3.add(m); });
    root3.traverse(function (o) { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
    return function () { holder.remove(root3); made.forEach(function (t) { t.dispose(); }); };
  }
  var HEARTH = { z: -11.99, x0: -0.49, x1: 0.49, y0: 0.06, y1: 0.98 };
  function openHearth(model, holder) {
    model.updateMatrixWorld(true);
    var A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), made = [], H = HEARTH;
    model.traverse(function (m) {
      if (!m.isMesh || made.length) return;
      var g = m.geometry, pos = g.attributes.position, uv = g.attributes.uv; if (!pos || !uv) return;
      var idx = g.index, n = idx ? idx.count : pos.count, M = m.matrixWorld, keep = [], hit = null;
      function vi(k) { return idx ? idx.getX(k) : k; }
      function get(i, v) { return v.set(raw(pos, i, 0), raw(pos, i, 1), raw(pos, i, 2)).applyMatrix4(M); }
      for (var k = 0; k + 2 < n; k += 3) {
        var a = vi(k), b = vi(k + 1), c = vi(k + 2); get(a, A); get(b, B); get(c, C);
        var flat = Math.abs(A.z - H.z) < 0.01 && Math.abs(B.z - H.z) < 0.01 && Math.abs(C.z - H.z) < 0.01;
        var spans = Math.min(A.x, B.x, C.x) < H.x0 - 0.5 && Math.max(A.x, B.x, C.x) > H.x1 + 0.5 && Math.min(A.y, B.y, C.y) < H.y0 + 0.01 && Math.max(A.y, B.y, C.y) > H.y1 + 1;
        if (flat && spans) { if (!hit) hit = { p: [A.clone(), B.clone(), C.clone()], t: [[raw(uv, a, 0), raw(uv, a, 1)], [raw(uv, b, 0), raw(uv, b, 1)], [raw(uv, c, 0), raw(uv, c, 1)]], box: new THREE.Box3() }; hit.box.expandByPoint(A).expandByPoint(B).expandByPoint(C); continue; }
        keep.push(a, b, c);
      }
      if (!hit) return;
      g = m.geometry = g.clone(); g.setIndex(keep);
      /* the old quad's UVs as a plane map: u = au·x + bu·y + cu (and v), from one of its triangles */
      var P = hit.p, T = hit.t, x1 = P[1].x - P[0].x, y1 = P[1].y - P[0].y, x2 = P[2].x - P[0].x, y2 = P[2].y - P[0].y, det = x1 * y2 - x2 * y1;
      function plane(j) { var d1 = T[1][j] - T[0][j], d2 = T[2][j] - T[0][j], ax = (d1 * y2 - d2 * y1) / det, by = (x1 * d2 - x2 * d1) / det; return [ax, by, T[0][j] - ax * P[0].x - by * P[0].y]; }
      var U = plane(0), V = plane(1), bx = hit.box;
      var sh = new THREE.Shape(); sh.moveTo(bx.min.x, bx.min.y); sh.lineTo(bx.max.x, bx.min.y); sh.lineTo(bx.max.x, bx.max.y); sh.lineTo(bx.min.x, bx.max.y); sh.lineTo(bx.min.x, bx.min.y);
      var hole = new THREE.Path(); hole.moveTo(H.x0, H.y0); hole.lineTo(H.x0, H.y1); hole.lineTo(H.x1, H.y1); hole.lineTo(H.x1, H.y0); hole.lineTo(H.x0, H.y0); sh.holes.push(hole);
      var sg = new THREE.ShapeGeometry(sh), sp = sg.attributes.position, su = sg.attributes.uv;
      for (var i = 0; i < sp.count; i++) { var x = sp.getX(i), y = sp.getY(i); sp.setZ(i, H.z); su.setXY(i, U[0] * x + U[1] * y + U[2], V[0] * x + V[1] * y + V[2]); }
      sg.computeVertexNormals();
      var panel = new THREE.Mesh(sg, m.material); panel.name = 'hearth-panel'; panel.receiveShadow = true; holder.add(panel); made.push(panel);
    });
    cut(model, [[H.x0 + 0.005, 0.0, -12.02, H.x1 - 0.005, H.y1, -11.93, 1.2]]);   // the skirting and trims across the mouth (small pieces only)
    return function () { made.forEach(function (m) { m.geometry.dispose(); if (m.parent) m.parent.remove(m); }); };
  }
  function victorianFinish(ctx) {
    var holder = ctx.holder, model = ctx.model, scene = ctx.scene, R = SR.renderer, parts = [], lights = [];
    var rug = rugTexture(), rugM = new THREE.MeshStandardMaterial({ map: rug, roughness: 0.95, metalness: 0 });
    ctx.templates.forEach(function (t) { if (!/Rug/.test(t.node || '')) return; t.group.traverse(function (o) { if (o.isMesh) { o.geometry = o.geometry.clone(); rugUV(o.geometry); o.material = rugM; } }); });
    var ceilDispose = cofferedCeiling(holder), carpetDispose = roomCarpet(holder, 0, -5.1, 7.75, 7.7);
    model.traverse(function (o) { if (/Line002/.test(o.name)) o.visible = false; });   // the scan's four floor strips came through the carpet as black lines
    var surfDispose = function () {}; try { surfDispose = vicSurfaces(model, holder); } catch (e) { if (root.console) console.warn('Spatial Home: surfaces', e); }
    var panelDispose = function () {}; try { panelDispose = vicPanelling(holder); } catch (e) { if (root.console) console.warn('Spatial Home: panelling', e); }
    var hearthDispose = function () {}; try { hearthDispose = openHearth(model, holder); } catch (e) { if (root.console) console.warn('Spatial Home: hearth', e); }
    var pilSkip = { W: [], E: [], N: [], S: [] }; try { pilSkip = vicPilasters(model); } catch (e) {}
    var paintingG = null; try { paintingG = mantelPainting(model, holder); } catch (e) { if (root.console) console.warn('Spatial Home: painting', e); }
    var crystal = null; try { crystal = crystalChandeliers(model, holder); } catch (e) { if (root.console) console.warn('Spatial Home: chandeliers', e); }
    var garnDispose = function () {}; try { garnDispose = mantelGarniture(holder); } catch (e) { if (root.console) console.warn('Spatial Home: garniture', e); }
    try { fillShelves(model, holder, { skipE: [[VW.z - VW.w / 2 - 0.6, VW.z + VW.w / 2 + 0.6], [-4.7, -2.5]].concat(pilSkip.E), skip: { W: pilSkip.W.concat(VSTORE), E: pilSkip.E, S: pilSkip.S, N: (pilSkip.N || []).concat(VNICHE) } }); } catch (e) { if (root.console) console.warn('Spatial Home: shelves', e); }   // the empty shelves get books (not behind the Scenic Window or the cut)
    /* the rotating bookcase in bay A wears bay B's books and shelves (mirrored): shut, it is just another bay */
    try { var st = root.MinestStudySecret = root.MinestStudySecret || { open: false, progress: 0 }; st.twin = liftBay(holder, [-9.2, 0.03, -9.01, -7.6, 3.02, -7.32], 1.97); st.twinZ = [-9.01, -7.32, -7.04, -5.35]; st.twinId = (st.twinId | 0) + 1; } catch (e) { if (root.console) console.warn('Spatial Home: bookcase twin', e); }
    /* reflections: a small warm room rendered once into an environment map */
    var envTex = null;
    if (R && THREE.PMREMGenerator) {
      var es = new THREE.Scene(), bx = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 12), new THREE.MeshBasicMaterial({ color: lin(0x3a2416), side: THREE.BackSide })); es.add(bx);
      [[0, 2.5, -5, 0xffc27a, 3], [0, 2.9, 0, 0xffe0b0, 2], [-5, 1.5, 0, 0x8a5a3a, 1.2], [5, 1.5, 2, 0x8a5a3a, 1.2]].forEach(function (q) { var p = new THREE.Mesh(new THREE.PlaneGeometry(q[4], q[4] * 0.6), new THREE.MeshBasicMaterial({ color: lin(q[3]), side: THREE.DoubleSide })); p.position.set(q[0], q[1], q[2]); p.lookAt(0, 1.5, 0); es.add(p); });
      var pm = new THREE.PMREMGenerator(R); envTex = pm.fromScene(es, 0.04).texture; pm.dispose(); scene.environment = envTex;
    }
    /* the chandeliers' candles: 10 below (r 1.18, tips at 4.65) and 5 above (r 0.75, at 5.01) on each; lit by the wall
       switch (vic-lightswitch → 'spatial:chandeliers', kept in minest.study.chandeliers). Lit: a flame and a soft halo on
       every candle, and the chandeliers' light comes up warm. */
    var CAND = [[1.18, 4.65, 0], [0.95, 4.65, 0.69], [0.36, 4.65, 1.12], [-0.36, 4.65, 1.12], [-0.95, 4.65, 0.69], [-1.18, 4.65, 0], [-0.95, 4.65, -0.69], [-0.36, 4.65, -1.12], [0.36, 4.65, -1.12], [0.95, 4.65, -0.69],
      [0.71, 5.01, 0.22], [0.01, 5.01, 0.73], [-0.71, 5.01, 0.23], [-0.44, 5.01, -0.61], [0.43, 5.01, -0.62]];
    var fc = document.createElement('canvas'); fc.width = 64; fc.height = 128; var fx = fc.getContext('2d'), fg = fx.createRadialGradient(32, 92, 2, 32, 78, 54);
    fg.addColorStop(0, 'rgba(255,255,235,1)'); fg.addColorStop(0.25, 'rgba(255,214,120,.95)'); fg.addColorStop(0.6, 'rgba(255,140,40,.45)'); fg.addColorStop(1, 'rgba(255,90,10,0)');
    fx.fillStyle = fg; fx.beginPath(); fx.moveTo(32, 4); fx.bezierCurveTo(50, 50, 54, 92, 32, 124); fx.bezierCurveTo(10, 92, 14, 50, 32, 4); fx.fill();
    var hc = document.createElement('canvas'); hc.width = hc.height = 64; var hx = hc.getContext('2d'), hg = hx.createRadialGradient(32, 32, 0, 32, 32, 32);
    hg.addColorStop(0, 'rgba(255,214,140,.9)'); hg.addColorStop(0.35, 'rgba(255,190,110,.35)'); hg.addColorStop(1, 'rgba(255,170,80,0)'); hx.fillStyle = hg; hx.fillRect(0, 0, 64, 64);
    var flameM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fc), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });   // normal blending: the flame reads against the pale ceiling
    var haloM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(hc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.8, side: THREE.DoubleSide }), cardG = new THREE.PlaneGeometry(1, 1);   // camera-facing cards (as the hearth's flames)
    var candleFlames = [], candleG = new THREE.Group(); candleG.name = 'chandelier-flames'; holder.add(candleG);
    [-9.4, -1.9].forEach(function (cz) { CAND.forEach(function (q) {
      var f = new THREE.Mesh(cardG, flameM); f.scale.set(0.075, 0.17, 1); f.position.set(q[0], q[1] + 0.09, cz + q[2]); candleG.add(f);
      var hl = new THREE.Mesh(cardG, haloM); hl.scale.set(0.6, 0.6, 1); hl.position.copy(f.position); candleG.add(hl);
      candleFlames.push({ f: f, h: hl, ph: Math.random() * 9 });
    }); });
    var LIT = false; try { LIT = localStorage.getItem('minest.study.chandeliers') === '1'; } catch (e) {}
    candleG.visible = LIT; if (crystal) crystal.lit(LIT);
    function onLights(e) { LIT = !!(e.detail && e.detail.on); candleG.visible = LIT; if (crystal) crystal.lit(LIT); }
    root.addEventListener('spatial:chandeliers', onLights);
    /* the chandeliers light the room: candle-warm, a slight flicker */
    [[0, 4.7, -9.4], [0, 4.7, -1.9]].forEach(function (p) { var l = new THREE.PointLight(0xffc98a, 1.1, 12, 2); l.position.fromArray(p); holder.add(l); lights.push({ l: l, base: 0.9, f: Math.random() * 9 }); });
    /* the fire in the hearth (2026-12-01, now that the mouth is open: openHearth): a soot-black brick firebox that the fire
       reddens from below, a cast-iron basket, three charred logs with a glow in their cracks, flames of different heights
       that lick at their own pace over a soft glow, and a cast-iron fret with a brass rail across the mouth */
    var fire = new THREE.Group(); fire.position.set(0, 0.17, -12.3); holder.add(fire);
    var brickTex = (function () { var c = document.createElement('canvas'); c.width = 256; c.height = 256; var x = c.getContext('2d'), r, k;
      x.fillStyle = '#120a07'; x.fillRect(0, 0, 256, 256);
      for (r = 0; r < 16; r++) for (k = -1; k < 5; k++) { var bx0 = k * 64 + (r % 2 ? 32 : 0), l = 18 + Math.random() * 16; x.fillStyle = 'rgb(' + (l + 14 | 0) + ',' + (l * 0.6 | 0) + ',' + (l * 0.45 | 0) + ')'; x.fillRect(bx0 + 2, r * 16 + 2, 60, 12); }
      var g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(0.6, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);   // soot, thickest at the top
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })();
    var glowTex = (function () { var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), g = x.createRadialGradient(64, 128, 4, 64, 120, 120);
      g.addColorStop(0, '#ff9a48'); g.addColorStop(0.3, '#6a2008'); g.addColorStop(0.7, '#120402'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })();
    var boxM = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 1, metalness: 0, emissive: 0xffffff, emissiveMap: glowTex, emissiveIntensity: 0.4, side: THREE.DoubleSide });
    var FB = { y0: -0.11, y1: 0.82, zb: -0.36, zf: 0.29, xb: 0.36, xf: 0.47 };
    (function () {                                                     // back, two splayed cheeks, the floor
      var back = new THREE.Mesh(new THREE.PlaneGeometry(2 * FB.xb, FB.y1 - FB.y0), boxM); back.position.set(0, (FB.y0 + FB.y1) / 2, FB.zb); fire.add(back);
      [-1, 1].forEach(function (sd) { var L = Math.hypot(FB.zf - FB.zb, FB.xf - FB.xb), ch = new THREE.Mesh(new THREE.PlaneGeometry(L, FB.y1 - FB.y0), boxM);
        ch.position.set(sd * (FB.xb + FB.xf) / 2, (FB.y0 + FB.y1) / 2, (FB.zb + FB.zf) / 2); ch.rotation.y = sd * (Math.PI / 2 - Math.atan2(FB.zf - FB.zb, FB.xf - FB.xb)); fire.add(ch); });
      var fl = new THREE.Mesh(new THREE.PlaneGeometry(2 * FB.xf, FB.zf - FB.zb), new THREE.MeshStandardMaterial({ color: lin(0x1a1410), roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, FB.y0 + 0.002, (FB.zb + FB.zf) / 2); fire.add(fl);
    })();
    var iron = new THREE.MeshStandardMaterial({ color: lin(0x141516), roughness: 0.5, metalness: 0.8 }), brassF = new THREE.MeshStandardMaterial({ color: lin(0xc9a24a), roughness: 0.25, metalness: 0.9 });
    (function () {                                                     // the basket: bars, a front rail with knobs, short legs
      for (var b = -3; b <= 3; b++) { var bar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.34), iron); bar.position.set(b * 0.07, -0.005, -0.03); fire.add(bar); }
      var rail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.56, 8), iron); rail.rotation.z = Math.PI / 2; rail.position.set(0, 0.06, 0.14); fire.add(rail);
      [-0.27, 0.27].forEach(function (x) { var leg = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.13, 0.025), iron); leg.position.set(x, -0.05, 0.13); fire.add(leg);
        var leg2 = leg.clone(); leg2.position.z = -0.18; fire.add(leg2); var kn = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), brassF); kn.position.set(x, 0.075, 0.14); fire.add(kn); });
    })();
    /* 2026-12-02: the fire, made again (the flat flame cards read as fake). Logs: split, uneven billets in charred bark, the
       cracks between the char glowing and breathing (an emissive map); a bed of coals; flames drawn by a shader — flowing
       noise, hot white-gold at the root, orange tongues that break up as they rise — on crossed sheets so they hold their
       shape from any side; a few sparks */
    var barkTex = (function () { var c = document.createElement('canvas'); c.width = 256; c.height = 128; var x = c.getContext('2d'), i;
      x.fillStyle = '#16100c'; x.fillRect(0, 0, 256, 128);
      for (i = 0; i < 90; i++) { x.fillStyle = 'rgba(' + (40 + Math.random() * 30 | 0) + ',' + (28 + Math.random() * 16 | 0) + ',20,' + (0.3 + Math.random() * 0.4) + ')'; x.fillRect(Math.random() * 256, Math.random() * 128, 20 + Math.random() * 60, 2 + Math.random() * 5); }
      for (i = 0; i < 400; i++) { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(Math.random() * 256, Math.random() * 128, 1 + Math.random() * 3, 1); }
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
    var crackTex = (function () { var c = document.createElement('canvas'); c.width = 256; c.height = 128; var x = c.getContext('2d'), i;
      x.fillStyle = '#000'; x.fillRect(0, 0, 256, 128);
      for (i = 0; i < 46; i++) { var y = Math.random() * 128, x0 = Math.random() * 256, L = 20 + Math.random() * 70; x.strokeStyle = Math.random() < 0.5 ? '#ff7a1a' : '#ffb040'; x.lineWidth = 1 + Math.random() * 2.2; x.beginPath(); x.moveTo(x0, y);
        for (var k = 1; k < 6; k++) x.lineTo(x0 + L * k / 5, y + (Math.random() - 0.5) * 8); x.stroke(); }
      var g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(0.55, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128);   // the undersides glow most
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
    var logM = new THREE.MeshStandardMaterial({ map: barkTex, color: 0xffffff, roughness: 0.95, emissive: 0xffffff, emissiveMap: crackTex, emissiveIntensity: 1.2 });
    function billet(len, r) { var g = new THREE.CylinderGeometry(r, r * 1.08, len, 9, 6), p = g.attributes.position;   // an uneven split log
      for (var i = 0; i < p.count; i++) { var y = p.getY(i), x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), j = 1 + 0.16 * Math.sin(a * 3 + y * 7) + 0.08 * Math.sin(a * 7 - y * 13);
        if (Math.abs(y) < len / 2 - 0.001) { p.setX(i, x * j); p.setZ(i, z * j * (a > 2.2 && a < 3.2 ? 0.72 : 1)); } }   // one flat split face
      g.computeVertexNormals(); return g; }
    [[-0.04, 0.06, 0.03, 0.26, 0.6, 0.062, 0.1], [0.03, -0.07, 0.035, -0.32, 0.58, 0.056, -0.15], [0.0, 0.0, 0.13, 0.08, 0.52, 0.05, 0.5], [0.12, 0.08, 0.08, 1.2, 0.36, 0.04, 0.2]].forEach(function (q) {
      var lg = new THREE.Mesh(billet(q[4], q[5]), logM); lg.rotation.z = Math.PI / 2; lg.rotation.y = q[3]; lg.rotation.x = q[6]; lg.position.set(q[0], q[2], q[1]); fire.add(lg); });
    var coalM = new THREE.MeshStandardMaterial({ color: lin(0x1a0e08), roughness: 1, emissive: lin(0xff5a10), emissiveIntensity: 0.9 }), coals = [];
    var coalG = new THREE.DodecahedronGeometry(1, 0);
    for (var e = 0; e < 46; e++) { var cm = coalM.clone(), cb = new THREE.Mesh(coalG, cm), ea = Math.random() * 6.3, er = Math.sqrt(Math.random()) * 0.27, sc = 0.012 + Math.random() * 0.022;
      cb.scale.set(sc, sc * 0.7, sc * 1.2); cb.rotation.set(Math.random() * 3, Math.random() * 3, 0); cb.position.set(Math.cos(ea) * er, FB.y0 + sc * 0.6, Math.sin(ea) * er * 0.55 - 0.02); fire.add(cb); coals.push({ m: cm, ph: Math.random() * 9, k: 0.4 + Math.random() * 0.8 }); }
    var ash = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshStandardMaterial({ color: lin(0x2a2420), roughness: 1, emissive: lin(0x401004), emissiveIntensity: 0.6 })); ash.rotation.x = -Math.PI / 2; ash.position.y = FB.y0 + 0.004; ash.scale.y = 0.55; fire.add(ash);
    var flameU = { uT: { value: 0 } };
    var flameVS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
    var flameFS = [
      'uniform float uT; uniform float uSeed; uniform float uGain; varying vec2 vUv;',
      'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }',
      'float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }',
      'float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * n(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }',
      'void main(){',
      '  vec2 uv = vUv; float y = uv.y;',
      '  float sway = (fbm(vec2(y*2.0 + uSeed, uT*0.7)) - 0.5) * 0.18 * y;',
      '  float x = abs(uv.x - 0.5 + sway) * 2.0;',
      '  float q = fbm(vec2(uv.x*5.0 + uSeed, y*3.2 - uT*2.4));',
      '  float r = fbm(vec2(uv.x*9.0 - uSeed, y*6.0 - uT*3.6));',
      '  float body = (1.0 - pow(x, 1.6)) * (1.15 - y);',
      '  float f = body * 1.75 - (q*0.95 + r*0.45) * (0.4 + y*1.5);',
      '  f = clamp(f * 2.4, 0.0, 1.0) * smoothstep(0.0, 0.08, y);',
      '  vec3 c = mix(vec3(0.55,0.06,0.0), vec3(1.0,0.38,0.04), smoothstep(0.05,0.45,f));',
      '  c = mix(c, vec3(1.0,0.78,0.32), smoothstep(0.45,0.8,f)); c = mix(c, vec3(1.0,0.95,0.8), smoothstep(0.85,1.0,f) * (1.0 - y));',
      '  float a = smoothstep(0.02, 0.35, f);',
      '  gl_FragColor = vec4(c * a * uGain, a);',
      '}'].join('\n');
    var flames = [];
    [[0, 0.6, 0.62, 0.0, 0.62, 0.02], [0.55, 0.48, 0.5, 1.0, 0.5, -0.02], [-0.6, 0.48, 0.46, 2.3, 0.5, 0.0], [0.15, 0.3, 0.3, 4.1, 0.7, 0.09], [-0.2, 0.28, 0.26, 5.7, 0.7, -0.06]].forEach(function (q) {
      var mat = new THREE.ShaderMaterial({ uniforms: { uT: flameU.uT, uSeed: { value: q[3] }, uGain: { value: q[4] } }, vertexShader: flameVS, fragmentShader: flameFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      var fm = new THREE.Mesh(new THREE.PlaneGeometry(q[1], q[2]), mat); fm.rotation.y = q[0]; fm.position.set(q[5], 0.02 + q[2] / 2, 0.02); fire.add(fm); flames.push(fm); });
    var glowCard = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.55), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.5 }));
    glowCard.position.set(0, 0.2, -0.14); fire.add(glowCard);
    var SPK = 18, spkPos = new Float32Array(SPK * 3), spk = []; for (var si = 0; si < SPK; si++) spk.push({ t0: Math.random() * 3, x: (Math.random() - 0.5) * 0.3, z: (Math.random() - 0.5) * 0.12, v: 0.25 + Math.random() * 0.35, w: Math.random() * 9 });
    var spkG = new THREE.BufferGeometry(); spkG.setAttribute('position', new THREE.BufferAttribute(spkPos, 3));
    var sparks = new THREE.Points(spkG, new THREE.PointsMaterial({ color: 0xffb050, size: 0.012, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); fire.add(sparks);
    /* the chimneypiece, Victorian: a cast-iron arched register insert with a brass bead round the arch, a column of hand-
       painted glazed tiles each side (in the marble slips, x 0.49–0.72), a tiled hearth, a pierced brass fender, fire irons */
    var surround = new THREE.Group(); surround.name = 'hearth-surround'; holder.add(surround);
    (function () {
      var Z = -11.905, R = 0.42, sh = new THREE.Shape(); sh.moveTo(-0.5, 0.055); sh.lineTo(0.5, 0.055); sh.lineTo(0.5, 1.19); sh.lineTo(-0.5, 1.19); sh.lineTo(-0.5, 0.055);
      var hole = new THREE.Path(); hole.moveTo(-R, 0.06); hole.lineTo(R, 0.06); hole.lineTo(R, 0.98 - R); hole.absarc(0, 0.98 - R, R, 0, Math.PI, false); hole.lineTo(-R, 0.06); sh.holes.push(hole);
      var plate = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 32 }), iron); plate.position.z = Z - 0.01; surround.add(plate);
      var arcPts = []; for (var i = 0; i <= 40; i++) { var a = Math.PI * i / 40; arcPts.push(new THREE.Vector3(Math.cos(a) * (R + 0.018), 0.98 - R + Math.sin(a) * (R + 0.018), Z + 0.018)); }
      var path = new THREE.CurvePath(); path.add(new THREE.LineCurve3(new THREE.Vector3(R + 0.018, 0.07, Z + 0.018), arcPts[0]));
      path.add(new THREE.CatmullRomCurve3(arcPts)); path.add(new THREE.LineCurve3(arcPts[40], new THREE.Vector3(-R - 0.018, 0.07, Z + 0.018)));
      surround.add(new THREE.Mesh(new THREE.TubeGeometry(path, 120, 0.009, 8, false), brassF));
      /* a cast fan over the arch and a keystone, in relief */
      for (var k = 0; k < 9; k++) { var fa = Math.PI * (k + 0.5) / 9, rib = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.07, 0.008), iron); rib.position.set(Math.cos(fa) * (R + 0.07), 0.98 - R + Math.sin(fa) * (R + 0.07), Z + 0.02); rib.rotation.z = fa - Math.PI / 2; surround.add(rib); }
      var key = new THREE.Mesh(new THREE.SphereGeometry(0.04, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), brassF); key.rotation.x = Math.PI / 2; key.scale.set(1, 0.4, 1.1); key.position.set(0, 1.0, Z + 0.016); surround.add(key);
      for (var fl = 0; fl < 7; fl++) { var fa2 = Math.PI * (fl + 1) / 8, flu = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 5), brassF); flu.rotation.z = fa2 - Math.PI / 2; flu.position.set(Math.cos(fa2) * 0.026, 1.0 + Math.sin(fa2) * 0.026 - 0.004, Z + 0.03); surround.add(flu); }
      /* the tiles: five a side, 0.2 m square, a De Morgan-style flower on a deep teal glaze */
      var tc = document.createElement('canvas'); tc.width = 256; tc.height = 1280; var tx = tc.getContext('2d');
      for (var tI = 0; tI < 5; tI++) { var y0 = tI * 256;
        var tg = tx.createRadialGradient(128, y0 + 128, 10, 128, y0 + 128, 180); tg.addColorStop(0, '#2a5a56'); tg.addColorStop(1, '#14302f'); tx.fillStyle = tg; tx.fillRect(0, y0, 256, 256);
        tx.strokeStyle = '#d9c48a'; tx.lineWidth = 4; tx.strokeRect(10, y0 + 10, 236, 236);
        tx.save(); tx.translate(128, y0 + 128);
        tx.strokeStyle = '#3a6438'; tx.lineWidth = 5; tx.beginPath(); tx.moveTo(0, 100); tx.bezierCurveTo(-20, 50, 20, 20, 0, -10); tx.stroke();
        [[-1, 60], [1, 35]].forEach(function (lf) { tx.fillStyle = '#41703c'; tx.beginPath(); tx.ellipse(lf[0] * 26, lf[1], 12, 30, lf[0] * 0.9, 0, 6.3); tx.fill(); });
        for (var pI = 0; pI < 7; pI++) { var pa = pI / 7 * 6.283; tx.fillStyle = tI % 2 ? '#a8463a' : '#c4904a'; tx.beginPath(); tx.ellipse(Math.cos(pa) * 26, -40 + Math.sin(pa) * 26, 14, 24, pa + 1.571, 0, 6.3); tx.fill(); }
        tx.fillStyle = '#d8c080'; tx.beginPath(); tx.arc(0, -40, 13, 0, 6.3); tx.fill(); tx.restore();
        tx.strokeStyle = 'rgba(20,30,28,.35)'; tx.lineWidth = 1; for (var cr = 0; cr < 14; cr++) { tx.beginPath(); var cx0 = Math.random() * 256, cy0 = y0 + Math.random() * 256; tx.moveTo(cx0, cy0); tx.lineTo(cx0 + (Math.random() - 0.5) * 60, cy0 + (Math.random() - 0.5) * 60); tx.stroke(); }   // crazing in the glaze
        tx.fillStyle = 'rgba(255,255,255,.08)'; tx.fillRect(18, y0 + 18, 220, 40); }
      var tt = new THREE.CanvasTexture(tc); tt.encoding = THREE.sRGBEncoding; tt.anisotropy = 8;
      var tileM = new THREE.MeshStandardMaterial({ map: tt, roughness: 0.12, metalness: 0.02 });
      [-1, 1].forEach(function (sd) { var tp = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 1.05), tileM); tp.position.set(sd * 0.605, 0.055 + 1.05 / 2, -11.912); surround.add(tp);
        var edge = new THREE.Mesh(new THREE.BoxGeometry(0.008, 1.06, 0.012), brassF); edge.position.set(sd * 0.712, 0.58, -11.91); surround.add(edge); });
      /* the hearth: small encaustic tiles in a border */
      var hc = document.createElement('canvas'); hc.width = 1280; hc.height = 256; var hx = hc.getContext('2d'); hx.fillStyle = '#4a2018'; hx.fillRect(0, 0, 1280, 256);
      for (var hxI = 0; hxI < 20; hxI++) for (var hyI = 0; hyI < 4; hyI++) { var px = hxI * 64, py = hyI * 64; hx.fillStyle = (hxI + hyI) % 2 ? '#6a2c20' : '#24242a'; hx.fillRect(px + 2, py + 2, 60, 60);
        hx.fillStyle = 'rgba(160,140,100,.75)'; hx.beginPath(); hx.moveTo(px + 32, py + 18); hx.lineTo(px + 46, py + 32); hx.lineTo(px + 32, py + 46); hx.lineTo(px + 18, py + 32); hx.fill();
        hx.fillStyle = (hxI + hyI) % 2 ? '#24242a' : '#6a2c20'; hx.beginPath(); hx.arc(px + 32, py + 32, 9, 0, 6.3); hx.fill(); }
      hx.strokeStyle = '#b8a47a'; hx.lineWidth = 6; hx.strokeRect(3, 3, 1274, 250);
      var ht = new THREE.CanvasTexture(hc); ht.encoding = THREE.sRGBEncoding; ht.anisotropy = 8;
      var hearthT = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.48), new THREE.MeshStandardMaterial({ map: ht, roughness: 0.3 })); hearthT.rotation.x = -Math.PI / 2; hearthT.position.set(0, 0.0618, -11.715); surround.add(hearthT);
      /* the fender: a low brass rail with pierced ogee panels, returned to the wall */
      var FZ = -11.36, FW = 1.62, fender = new THREE.Group(); surround.add(fender);
      var pc = document.createElement('canvas'); pc.width = 512; pc.height = 64; var px2 = pc.getContext('2d'); px2.fillStyle = '#fff'; px2.fillRect(0, 0, 512, 64); px2.fillStyle = '#000';
      for (var oI = 0; oI < 16; oI++) { px2.beginPath(); px2.ellipse(16 + oI * 32, 32, 9, 20, 0, 0, 6.3); px2.fill(); }
      var at = new THREE.CanvasTexture(pc); at.wrapS = THREE.RepeatWrapping;
      var pierced = new THREE.MeshStandardMaterial({ color: lin(0xc9a24a), roughness: 0.28, metalness: 0.9, alphaMap: at, alphaTest: 0.5, side: THREE.DoubleSide });
      function fside(len, x, z, ry) { var pm = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.09), pierced.clone()); pm.material.alphaMap = at.clone(); pm.material.alphaMap.repeat.x = len / 0.8; pm.material.alphaMap.needsUpdate = true; pm.position.set(x, 0.065, z); pm.rotation.y = ry; fender.add(pm);
        var top = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len, 12), brassF); top.rotation.z = Math.PI / 2; top.rotation.y = ry; top.position.set(x, 0.12, z); fender.add(top);
        var plinth = new THREE.Mesh(new THREE.BoxGeometry(len, 0.02, 0.05), brassF); plinth.rotation.y = ry; plinth.position.set(x, 0.016, z); fender.add(plinth); }
      fside(FW, 0, FZ, 0); fside(0.5, -FW / 2, FZ - 0.25, Math.PI / 2); fside(0.5, FW / 2, FZ - 0.25, Math.PI / 2);
      [-1, 1].forEach(function (sd) { var b = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), brassF); b.position.set(sd * FW / 2, 0.135, FZ); fender.add(b); });
      /* fire irons on a stand: poker, shovel, tongs, brush */
      var irons = new THREE.Group(); irons.position.set(1.12, 0.006, -11.45); surround.add(irons);
      var bs = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.03, 20), brassF); bs.position.y = 0.015; irons.add(bs);
      var post = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.62, 10), brassF); post.position.y = 0.33; irons.add(post);
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.007, 8, 24), brassF); ring.rotation.x = Math.PI / 2; ring.position.y = 0.6; irons.add(ring);
      var fin = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), brassF); fin.position.y = 0.66; irons.add(fin);
      [0, 1.571, 3.142, 4.712].forEach(function (a, k) { var tool = new THREE.Group(); tool.position.set(Math.cos(a) * 0.055, 0.04, Math.sin(a) * 0.055); irons.add(tool);
        var sh2 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 6), iron); sh2.position.y = 0.33; tool.add(sh2);
        var hd = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), brassF); hd.position.y = 0.65; tool.add(hd);
        var end = k === 1 ? new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.006, 0.08), iron) : k === 3 ? new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.08, 10), new THREE.MeshStandardMaterial({ color: lin(0x2a2018), roughness: 1 })) : new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.06, 6), iron);
        end.position.y = 0.04; tool.add(end); });
      surround.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    })();
    var fireL = new THREE.PointLight(0xff8a3a, 1.4, 7, 2); fireL.position.set(0, 0.6, 0.62); fire.add(fireL);   // just out of the mouth: it lights the room, not the firebox walls
    /* the desk: a green banker's lamp and the EC–6 study books */
    /* the desk's lamp, books and globe were laid out on the old desk (0, −1.9, turned π): they follow the desk to VD */
    var deskAt = new THREE.Group(); deskAt.position.set(VD.p[0], 0, VD.p[1]); deskAt.rotation.y = VD.ry - Math.PI; holder.add(deskAt);
    var desk = new THREE.Group(); desk.position.z = 1.9; deskAt.add(desk);
    var brass = new THREE.MeshStandardMaterial({ color: lin(0xc9a24a), roughness: 0.28, metalness: 0.9 });
    /* 2026-12-01: the banker's lamp in cased emerald glass (dark outside, a warm white lining lit from the bulb), a ribbed
       brass stem on a stepped foot, a pull chain */
    var shadeM = new THREE.MeshStandardMaterial({ color: lin(0x0c4424), roughness: 0.08, metalness: 0.15, envMapIntensity: 1.4 }), liningM = new THREE.MeshBasicMaterial({ color: 0xfff1d2, toneMapped: false, side: THREE.DoubleSide });
    var lamp = new THREE.Group(); lamp.position.set(-0.8, 0.78, -1.6); lamp.rotation.y = Math.PI; desk.add(lamp);
    var base = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.105, 0], [0.105, 0.012], [0.09, 0.02], [0.085, 0.03], [0.05, 0.036], [0.03, 0.05], [0, 0.05]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 32), brass); lamp.add(base);
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.3, 12), brass); stem.position.y = 0.2; lamp.add(stem);
    [0.08, 0.2, 0.32].forEach(function (y) { var r = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.004, 6, 16), brass); r.rotation.x = Math.PI / 2; r.position.y = y; lamp.add(r); });
    /* 2026-12-03: the shade as a banker's lamp really has it — a half-oval trough of cased glass 27 cm wide, closed at both
       ends, emerald outside and opal white within, with a brass lip; a curved arm from the stem to its crown */
    var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.075, 10), brass); arm.rotation.x = 0.98; arm.position.set(0, 0.37, 0.03); lamp.add(arm);
    var sg = new THREE.Group(); sg.position.set(0, 0.318, 0.06); lamp.add(sg);
    function arcShape(rx0, ry0, rx1, ry1) { var sh = new THREE.Shape(), n = 32, i; sh.moveTo(rx0, 0); for (i = 1; i <= n; i++) { var a = i / n * Math.PI; sh.lineTo(rx0 * Math.cos(a), ry0 * Math.sin(a)); }
      if (rx1) for (i = n; i >= 0; i--) { var b = i / n * Math.PI; sh.lineTo(rx1 * Math.cos(b), ry1 * Math.sin(b)); } else sh.lineTo(rx0, 0); return sh; }
    var SWD = 0.27;
    function shell(sh, depth, m, z0) { var gg = new THREE.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: false, curveSegments: 32 }); gg.translate(0, 0, z0); gg.rotateY(Math.PI / 2); var me = new THREE.Mesh(gg, m); me.castShadow = true; sg.add(me); return me; }
    shell(arcShape(0.088, 0.072, 0.084, 0.068), SWD, shadeM, -SWD / 2);                                    // the emerald case
    shell(arcShape(0.0835, 0.0675, 0.0805, 0.0645), SWD - 0.012, liningM, -(SWD - 0.012) / 2);            // the opal lining
    [-1, 1].forEach(function (sd) { shell(arcShape(0.088, 0.072), 0.005, shadeM, sd > 0 ? SWD / 2 - 0.005 : -SWD / 2);
      shell(arcShape(0.083, 0.067), 0.001, liningM, sd > 0 ? SWD / 2 - 0.0065 : -SWD / 2 + 0.0055); });
    [-1, 1].forEach(function (sd) { var lip = new THREE.Mesh(new THREE.BoxGeometry(SWD + 0.004, 0.005, 0.007), brass); lip.position.set(0, 0.0015, sd * 0.086); sg.add(lip); });
    var crown = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.01, 16), brass); crown.position.y = 0.074; sg.add(crown);
    var fin = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), brass); fin.position.y = 0.083; sg.add(fin);
    var chain = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.09, 4), brass); chain.position.set(0.07, 0.29, 0.04); lamp.add(chain);
    var bead = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), brass); bead.position.set(0.07, 0.24, 0.04); lamp.add(bead);
    var pool = (function () { var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,226,170,.16)'); g.addColorStop(0.5, 'rgba(255,200,130,.05)'); g.addColorStop(1, 'rgba(255,190,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
    var poolM = new THREE.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 });
    var poolMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.55), poolM); poolMesh.rotation.x = -Math.PI / 2; poolMesh.position.set(0, 0.003, 0.18); lamp.add(poolMesh);   // the lamp's warm pool on the desk
    var lampL = new THREE.PointLight(0xffe2b0, 0.55, 2.6, 2); lampL.position.set(0.0, 0.28, 0.06); lamp.add(lampL);
    /* 2026-12-02: the desk furnished properly. Books bound like the shelves' (the same spine atlas, page edges on three
       sides): a stack of three lying by the right hand with a brass reading glass on top, and along the back edge a row of
       six between brass bookends; a partners' inkstand in mahogany and brass with two cut-glass wells and the quill; a
       letter rack with envelopes; a turned desk globe (globe()). */
    var bookAtM = new THREE.MeshStandardMaterial({ map: bookAtlas(), roughness: 0.55, metalness: 0.03 });
    /* the desk's books are gilt on all three edges: a fine leaf with the pages' lines showing through */
    var edgeM = (function () { var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d'); x.fillStyle = '#9c7c44'; x.fillRect(0, 0, 64, 64);
      for (var i = 0; i < 64; i += 2) { x.fillStyle = 'rgba(60,40,14,' + (0.12 + ((i * 37) % 7) / 40) + ')'; x.fillRect(0, i, 64, 1); x.fillRect(i, 0, 1, 64); }
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.48, metalness: 0.45, envMapIntensity: 0.9 }); })();
    function deskBook(col, d, h, t) {                                                                      // spine on local +x, height y, thickness z
      var g = new THREE.BoxGeometry(1, 1, 1), uv = g.attributes.uv, U0 = 0.06, U1 = 0.94;
      for (var fi = 0; fi < 6; fi++) for (var vi = 0; vi < 4; vi++) { var ix = fi * 4 + vi, u = uv.getX(ix), vv = uv.getY(ix), pg = fi >= 1 && fi <= 3;
        var v0 = fi === 0 ? 0.125 : pg ? 0.01 : 0.07, v1 = fi === 0 ? 1 : pg ? 0.05 : 0.115; uv.setXY(ix, (U0 + u * (U1 - U0) + col) / BOOK_N, v0 + vv * (v1 - v0)); }
      var m = new THREE.Mesh(g, [bookAtM, edgeM, edgeM, edgeM, bookAtM, bookAtM]); m.scale.set(d, h, t); m.castShadow = true; return m;
    }
    var bk = new THREE.Group(); bk.position.set(0.72, 0.78, -2.1); bk.rotation.y = 0.22; desk.add(bk);
    [[18, 0.19, 0.27, 0.045, 0.0], [4, 0.175, 0.25, 0.038, 0.12], [2, 0.16, 0.23, 0.034, -0.1]].reduce(function (y, q) {   // lying: height runs along z
      var m = deskBook(q[0], q[1], q[2], q[3]); m.rotation.x = Math.PI / 2; m.rotation.z = q[4]; m.position.y = y + q[3] / 2; m.scale.set(q[1], q[2], q[3]); bk.add(m); return y + q[3]; }, 0);
    var giltB = new THREE.MeshStandardMaterial({ color: lin(0xc9a24a), roughness: 0.28, metalness: 0.9 });
    /* the reading glass: a turned brass handle, a beaded rim, a lens */
    var mg = new THREE.Group(); mg.position.set(0.0, 0.122, 0.0); mg.rotation.set(-Math.PI / 2, 0, 0.6); bk.add(mg);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.005, 10, 40), giltB); mg.add(rim);
    var lens = new THREE.Mesh(new THREE.CircleGeometry(0.044, 40), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0.5, transparent: true, opacity: 0.25, envMapIntensity: 2, side: THREE.DoubleSide })); mg.add(lens);
    var hdl = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.006, 0], [0.008, 0.01], [0.006, 0.02], [0.009, 0.05], [0.008, 0.075], [0.005, 0.085], [0, 0.088]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 12),
      new THREE.MeshStandardMaterial({ color: lin(0x2a140a), roughness: 0.35 })); hdl.position.y = -0.135; mg.add(hdl);
    var fer = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.02, 10), giltB); fer.position.y = -0.04; mg.add(fer);
    /* a row of six between brass bookends along the back edge, spines to the chair */
    var row = new THREE.Group(); row.position.set(0.36, 0.78, -1.52); desk.add(row);
    var rx = -0.13; [[10, 0.15, 0.23, 0.032], [10, 0.15, 0.23, 0.032], [10, 0.15, 0.23, 0.032], [26, 0.14, 0.205, 0.028], [6, 0.14, 0.195, 0.036], [16, 0.15, 0.215, 0.026]].forEach(function (q) {
      var m = deskBook(q[0], q[1], q[2], q[3]); m.rotation.y = Math.PI / 2; m.position.set(rx + q[3] / 2, q[2] / 2, 0); row.add(m); rx += q[3] + 0.002; });
    [-0.135, rx + 0.004].forEach(function (x, k) {                                                         // the bookends: an arched brass plate with a beaded edge on a foot
      var sh = new THREE.Shape(); sh.moveTo(-0.06, 0); sh.lineTo(0.06, 0); sh.lineTo(0.06, 0.13); sh.quadraticCurveTo(0.06, 0.19, 0, 0.2); sh.quadraticCurveTo(-0.06, 0.19, -0.06, 0.13); sh.lineTo(-0.06, 0);
      var pl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 }), giltB); pl.rotation.y = Math.PI / 2; pl.position.set(x + (k ? 0.004 : -0.004), 0, 0); row.add(pl);
      var ft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.004, 0.11), giltB); ft.position.set(x + (k ? -0.05 : 0.05), 0.002, 0); row.add(ft);
      var md = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 10), giltB); md.scale.set(0.35, 1, 1); md.position.set(x + (k ? 0.012 : -0.012), 0.11, 0); row.add(md);
    });
    /* the partners' inkstand: a mahogany tray with a brass gallery and a pen groove, two octagonal cut-glass wells with
       domed hinged lids, a stamp box between them (no quill: the magic quill stands beside it) */
    var mah = new THREE.MeshStandardMaterial({ color: lin(0x3a1a0e), roughness: 0.32, metalness: 0.02 });
    var ink = new THREE.Group(); ink.position.set(-0.1, 0.78, -1.58); desk.add(ink);
    var trayS = new THREE.Shape(); (function (w, d, r) { trayS.moveTo(-w + r, -d); trayS.lineTo(w - r, -d); trayS.quadraticCurveTo(w, -d, w, -d + r); trayS.lineTo(w, d - r); trayS.quadraticCurveTo(w, d, w - r, d); trayS.lineTo(-w + r, d); trayS.quadraticCurveTo(-w, d, -w, d - r); trayS.lineTo(-w, -d + r); trayS.quadraticCurveTo(-w, -d, -w + r, -d); })(0.16, 0.085, 0.02);
    var tray = new THREE.Mesh(new THREE.ExtrudeGeometry(trayS, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3 }), mah); tray.rotation.x = -Math.PI / 2; tray.position.y = 0.004; ink.add(tray);
    var groove = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.006, 0.028), new THREE.MeshStandardMaterial({ color: lin(0x1e0c06), roughness: 0.5 })); groove.position.set(0, 0.02, -0.05); ink.add(groove);
    [[-1, 0], [1, 0]].forEach(function (q) { var rl = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.3, 6), giltB); rl.rotation.z = Math.PI / 2; rl.position.set(0, 0.036, 0.083 * q[0] * -1 + 0.002); if (q[0] > 0) { rl.position.z = 0.083; } else { rl.position.z = -0.083; } ink.add(rl); });
    for (var gi = -7; gi <= 7; gi++) { var post = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.018, 6), giltB); post.position.set(gi * 0.02, 0.027, 0.083); ink.add(post); }
    var glassM = new THREE.MeshStandardMaterial({ color: lin(0xe8eef0), roughness: 0.03, metalness: 0.55, flatShading: true, transparent: true, opacity: 0.6, envMapIntensity: 2.2 });
    var inkM = new THREE.MeshStandardMaterial({ color: lin(0x07080c), roughness: 0.05, metalness: 0.2 });
    [-0.09, 0.09].forEach(function (x) {
      var w = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.05, 8), glassM); w.position.set(x, 0.047, 0.018); ink.add(w);
      var iv = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.035, 12), inkM); iv.position.set(x, 0.045, 0.018); ink.add(iv);
      var cl = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.01, 16), giltB); cl.position.set(x, 0.077, 0.018); ink.add(cl);
      var lid = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), giltB); lid.scale.y = 0.7; lid.position.set(x, 0.082, 0.018); ink.add(lid);
      var fn = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), giltB); fn.position.set(x, 0.1, 0.018); ink.add(fn);
    });
    var stamp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.05), giltB); stamp.position.set(0, 0.038, 0.018); ink.add(stamp);
    var stLid = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 16, 1, false, 0, Math.PI), giltB); stLid.rotation.z = Math.PI / 2; stLid.scale.set(1, 1, 0.35); stLid.position.set(0, 0.056, 0.018); ink.add(stLid);
    var pen = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.004, 0.16, 8), new THREE.MeshStandardMaterial({ color: lin(0x140a06), roughness: 0.3 })); pen.rotation.z = Math.PI / 2; pen.position.set(0.01, 0.027, -0.05); ink.add(pen);
    var nib = new THREE.Mesh(new THREE.ConeGeometry(0.0035, 0.02, 8), giltB); nib.rotation.z = -Math.PI / 2; nib.position.set(0.1, 0.027, -0.05); ink.add(nib);
    /* the letter rack: three arched mahogany leaves on a moulded foot, envelopes and a folded letter, one sealed in red */
    var rack = new THREE.Group(); rack.position.set(-0.48, 0.78, -1.5); rack.rotation.y = 0.0; desk.add(rack);
    var rf = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.016, 0.09), mah); rf.position.y = 0.008; rack.add(rf);
    var rf2 = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.006, 0.1), mah); rf2.position.y = 0.003; rack.add(rf2);
    [[-0.032, 0.13], [0, 0.165], [0.032, 0.11]].forEach(function (q) {
      var sh = new THREE.Shape(); sh.moveTo(-0.095, 0); sh.lineTo(0.095, 0); sh.lineTo(0.095, q[1] * 0.6); sh.bezierCurveTo(0.095, q[1], 0.03, q[1] * 0.92, 0, q[1]); sh.bezierCurveTo(-0.03, q[1] * 0.92, -0.095, q[1], -0.095, q[1] * 0.6); sh.lineTo(-0.095, 0);
      var lf = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 2 }), mah); lf.position.set(0, 0.014, q[0] - 0.0025); rack.add(lf);
      var gl2 = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0018, 6, 20), giltB); gl2.position.set(0, 0.014 + q[1] * 0.62, q[0] + 0.004); rack.add(gl2);
    });
    var paper = new THREE.MeshStandardMaterial({ color: lin(0xe6dcc4), roughness: 0.85 }), paper2 = new THREE.MeshStandardMaterial({ color: lin(0xd8c9a6), roughness: 0.85 });
    [[-0.016, 0.16, 0.1, paper, -0.06], [-0.014, 0.14, 0.09, paper2, 0.05], [0.016, 0.17, 0.11, paper, 0.03], [0.018, 0.12, 0.08, paper2, -0.08]].forEach(function (q) {
      var e = new THREE.Mesh(new THREE.BoxGeometry(q[1], q[2], 0.002), q[3]); e.position.set(0, 0.016 + q[2] / 2, q[0]); e.rotation.z = q[4]; rack.add(e); });
    var seal = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.002, 12), new THREE.MeshStandardMaterial({ color: lin(0x7a1010), roughness: 0.45 })); seal.rotation.x = Math.PI / 2; seal.position.set(0.0, 0.06, 0.0185); rack.add(seal);
    var gl = globe(); gl.group.position.set(0.8, 0.78, -1.6); desk.add(gl.group);
    if (ctx.hemi) { ctx.hemi.color.set(0xffe2bc); ctx.hemi.groundColor.set(0x2a1810); }   // a candle-warm fill, a dark-wood bounce
    var win = { set: function () {} };                                    // the east wall's small window is the study door now (dressVicDoor)
    var mode = 'auto';
    function apply() { var T = SR.timeOfDay(mode), N = T.night; win.set(T.light, T.dusk); lights.forEach(function (q) { q.base = 0.95 + 0.5 * N; }); lampL.intensity = 0.45 + 0.45 * N; ctx.hemi.intensity = 0.4 + 0.16 * (1 - N); }   // 2026-12-01: less flat fill, warmer lamps: the room gets depth
    apply();
    return {
      tick: function (t) {
        var f = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 3.7) + 0.08 * Math.sin(t * 23);
        fireL.intensity = 1.2 * f; boxM.emissiveIntensity = 0.3 + 0.16 * f; logM.emissiveIntensity = 0.8 + 0.6 * f; glowCard.material.opacity = 0.32 + 0.16 * f; flameU.uT.value = t;
        coals.forEach(function (c) { c.m.emissiveIntensity = c.k * (0.7 + 0.3 * Math.sin(t * 1.3 + c.ph) + 0.15 * Math.sin(t * 4.1 + c.ph * 2)); });
        spk.forEach(function (q, i) { var a = ((t + q.t0) % 3) / 3, y = 0.1 + a * 0.9 * q.v / 0.4; spkPos[3 * i] = q.x + 0.04 * Math.sin(t * 3 + q.w) * a; spkPos[3 * i + 1] = a < 0.92 ? y : -9; spkPos[3 * i + 2] = q.z + a * 0.1; }); spkG.attributes.position.needsUpdate = true;
        lights.forEach(function (q) { q.l.intensity = q.base * (LIT ? 1.75 : 1) * (0.94 + (LIT ? 0.1 : 0.06) * Math.sin(t * 7 + q.f)); });
        if (LIT) candleFlames.forEach(function (c) { var k = 0.85 + 0.15 * Math.sin(t * 13 + c.ph) * Math.sin(t * 5.3 + c.ph * 2); c.f.scale.set(0.075 * (0.9 + 0.1 * k), 0.17 * k, 1); if (SR.camera) { c.f.quaternion.copy(SR.camera.quaternion); c.h.quaternion.copy(SR.camera.quaternion); } });
      },
      setTime: function (m) { mode = m || 'auto'; apply(); },
      dispose: function () { if (paintingG && paintingG.userData.dispose) paintingG.userData.dispose(); if (crystal) crystal.dispose(); root.removeEventListener('spatial:chandeliers', onLights); if (scene.environment === envTex) scene.environment = null; if (envTex) envTex.dispose(); ceilDispose(); carpetDispose(); panelDispose(); hearthDispose(); surfDispose(); garnDispose(); rug.dispose(); rugM.dispose(); }
    };
  }
  function makeEnv(def) {
    registerMovable(def); GLB_DEFS[def.id] = def;
    return function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-' + def.id; scene.add(holder);
      var g = new THREE.Group(); holder.add(g);
      PT.theme(null);
      if (!def.showroom) { PT.desk(g); PT.chair(g); PT.bookshelf(g); PT.cabinet(g); easel(g, -1.9, -2.42, 0); }   // the office corner: Spatial Home's own furniture
      else if (def.easel) easel(g, def.easel[0], def.easel[1], def.easel[2]);
      var hemi = new THREE.HemisphereLight(0xfff3e0, 0x3a2e24, def.lit ? 0.75 : 0.9); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xffe9c8, 0.8); sun.position.set(-2, 5, 3); sun.target.position.set(0, 0.6, -1.2);
      sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); var sc = sun.shadow.camera; sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -4; sc.near = 0.5; sc.far = 14; sun.shadow.bias = -0.0006;
      holder.add(sun); holder.add(sun.target);
      if (def.lit) [[0, 3.6, 0], [-3.5, 3, 4], [3.5, 3, 4], [0, 3.4, 8]].forEach(function (p) { var l = new THREE.PointLight(0xffd9a6, 0.55, 12, 2); l.position.fromArray(p); holder.add(l); });
      scene.fog = null; scene.background = new THREE.Color(def.bg || 0x0e0b09);

      var A = PT.anchors(0.95), PI = Math.PI;
      A['sill.left'] = { p: [-0.85, 0.78, -2.3], ry: 0 };               // no window sill here: the ornament stands at the back of the desk
      A['wall.left'] = { p: [-1.9, 1.62, -2.4], ry: 0 };                // the EC–6 board, on the easel
      A['wall.right'] = { p: [1.6, 1.55, -2.45], ry: 0 };
      A['floor.portal'] = { p: [-2.4, 0, 1.6], ry: PI / 2 };            // the portal arch stands free in the hall
      A['floor.holo'] = { p: [1.6, 0, 1.05], ry: -PI / 2 };
      if (def.anchors) Object.keys(def.anchors).forEach(function (k) { A[k] = def.anchors[k]; });   // a showroom places every thing itself
      var solids = def.showroom ? [] : PT.solids().slice(), office = def.showroom ? null : [-3.1, -2.7, 3.1, 2.7];
      var areas = [def.walk.slice()], surfaces = [], fin = null, tmode = 'auto';
      if (def.chandelier) chandelier(g, def.chandelier[0], def.chandelier[1], def.chandelier[2]);                                   // the whole hall can be walked; the model's own obstacles stop you

      var envObj = null, bytes = glbBytes(def), astcP = astcAtlas(def), pend = true; GLB_PENDING++;   // the download starts now, while the room is still being built
      function settle() { if (pend) { pend = false; GLB_PENDING--; } }
      function ready(ok) { settle(); if (!holder.parent || !envObj || envObj.ready) return; envObj.ready = true; envObj.failed = !ok; try { root.dispatchEvent(new CustomEvent('spatialhome:envready', { detail: { env: def.id, ok: !!ok } })); } catch (er) {} }
      function failed(e) { ready(false); if (root.console) console.warn('Spatial Home: ' + def.id + ' model could not load', e); }
      Promise.all([gltfLoader(), bytes]).then(function (got) {
        if (!holder.parent) return;
        var GL = new THREE.GLTFLoader(); if (root.MeshoptDecoder && GL.setMeshoptDecoder) GL.setMeshoptDecoder(root.MeshoptDecoder);
        capDecode(GL, capFor(def));                                     // phones: decode every texture at most 1024² (or the room's own cap)
        var url = glbUrl(def);
        GL.parse(got[1], url.replace(/[^/]*$/, ''), function (gl) {
          if (!holder.parent) { SR.disposeTree(gl.scene); return; }
          var m = gl.scene; capLoaded(m, capFor(def)); m.position.fromArray(def.offset); m.rotation.y = def.ry || 0;
          m.traverse(function (o) { if (o.isMesh && o.material) { o.material.side = THREE.DoubleSide; o.receiveShadow = !!def.lit; if (o.material.map) o.material.map.anisotropy = def.texcap ? 8 : 4; } });
          holder.add(m); cut(m, def.cut); if (def.niches) carveNiches(m, def.niches); if (def.glass) cutGlass(m, def.glass, def.glassThr != null ? def.glassThr : 232);
          var furn = takeMovables(def, m);
          var R = solidsOf(m, 0, office); R.solids.forEach(function (s) { solids.push(s); });
          var SF = surfacesOf(m, def.walk); holder.add(SF.group); surfaces.push(SF.group);      // things can stand on the model now
          if (def.finish) try { fin = def.finish({ holder: holder, model: m, scene: scene, hemi: hemi, templates: Object.keys(TPL).filter(function (k) { return k.indexOf('glb:' + def.id + ':') === 0; }).map(function (k) { return TPL[k]; }) }); if (fin && fin.setTime) fin.setTime(tmode); } catch (er) { if (root.console) console.warn('Spatial Home: finishing ' + def.id, er); }
          if (def.movable) try { root.dispatchEvent(new CustomEvent('spatialhome:furnish', { detail: { env: def.id, items: furn } })); } catch (er) {}
          astcP.then(function (t) { if (!t) return; if (!holder.parent) { t.dispose(); return; } if (!astcSwap(m, t)) t.dispose(); });   // after cutGlass has read the pixels
          ready(true);
        }, failed);
      }, failed);

      return (envObj = {
        ready: false, id: def.id, name: def.name, group: g, holder: holder, far: def.far || 80, size: { W: 3.0, D: 2.6, H: def.h },
        anchors: A, avatar: PT.avatar, start: def.start || PT.start, startV: def.startV || 0, bounds: def.walk ? def.walk.slice() : null, desk: def.deskCam || PT.deskCam, solids: solids, areas: areas, credit: def.credit,
        surfaces: surfaces, dress: def.dress || null, view: def.view || null, realistic: !!def.realistic, upgrade: def.upgrade || null, movable: !!def.movable,
        defaultLayout: def.layout ? function () { return JSON.parse(JSON.stringify(def.layout)); } : null,
        setTime: function (m) { tmode = m || 'auto'; if (fin && fin.setTime) fin.setTime(tmode); }, tick: function (t) { if (fin && fin.tick) fin.tick(t); },
        dispose: function () { settle(); if (fin && fin.dispose) fin.dispose(); SR.disposeTree(holder); scene.background = null; }
      });
    };
  }
  /* offset: where the model sits so the office corner (x −3…3, z −2.6…2.6, desk at the back) lands in an open part of the room */
  /* The King's Hall showroom: the hall's own long table (rebuilt clean, furniture.js) is the desk — the model sits so the
     table stands where the Spatial Home desk is (centre 0, −1.9); the scanned table and chairs are cut out of the mesh and
     the clean ones stand in their exact places. Things on the table top (0.80 m), the board on an easel, the rest on
     pedestals along the right — all movable, all furniture in the Magical Backpack. */
  var PI = Math.PI, TY = 0.805;
  /* The King's Hall as a state study (2026-11-13, after the oval-office arrangement): the presidential desk stands before
     the middle window with its one chair, two standards behind it, console tables with busts between the windows, a great
     oval carpet in front; the room's own things line the side walls so the middle stays clear; the royal garden outside */
  var DK = 0.792, KX = -0.15;
  /* the two Boulle cabinets either side of the east door (its opening z −5.83…−4.69): their centres; the front row
     stands on the top (0.80 m, 0.10 m in front of the centre), the back row on the gradin (1.02 m, 0.21 m behind it),
     each in two columns 0.36 m either side — a 2 × 2 grid a cabinet, as the study shelves its things */
  var KC = { x: 3.45, n: -6.8, s: -3.75 };
  function kcA(z, back, dz) { return { p: [KC.x + (back ? 0.21 : -0.10), back ? 1.022 : 0.802, z + dz], ry: -PI / 2 }; }
  var KH_ITEMS = [
    { kind: 'kh-desk', title: '总统大书桌', p: [KX, 0, -7.1], ry: 0, uid: 9130 }, { kind: 'kh-exec', title: '高背御座椅', p: [KX, 0, -8.0], ry: 0, uid: 9131 },
    { kind: 'kh-banner', title: '深红旗帜', p: [KX - 0.85, 0, -8.35], ry: 0, uid: 9132 }, { kind: 'kh-banner2', title: '藏蓝旗帜', p: [KX + 1.18, 0, -8.35], ry: PI, uid: 9133 },
    { kind: 'kh-console', title: '雕花边桌 · 铜像', p: [-1.8, 0, -7.4], ry: 0, uid: 9134 }, { kind: 'kh-console', title: '雕花边桌 · 铜像', p: [1.44, 0, -7.52], ry: 0, uid: 9135 },
    { kind: 'kh-oval', title: '椭圆国事地毯', p: [0, 0, -4.4], ry: 0, uid: 9120 },
    { kind: 'kh-girandole', title: '镀金烛台', p: [-1.06, 0, -7.32], ry: 0, uid: 9121 }, { kind: 'kh-girandole', title: '镀金烛台', p: [0.7, 0, -7.4], ry: 0, uid: 9122 },
    { kind: 'kh-cabinet', title: '布勒展示柜', p: [KC.x, 0, KC.n], ry: -PI / 2, uid: 9136 }, { kind: 'kh-cabinet', title: '布勒展示柜', p: [KC.x, 0, KC.s], ry: -PI / 2, uid: 9137 }];
  function khUp6(L) {
    var at = function (p, x, z, d) { return Math.abs(p[0] - x) < (d || 0.03) && Math.abs(p[2] - z) < (d || 0.03); };
    var PL = [-5.4, -4.5, -3.6, -2.7, -1.8];
    L.extras = (L.extras || []).filter(function (e) { return !(e.uid >= 9111 && e.uid <= 9115 && e.p && PL.some(function (z) { return at(e.p, 3.9, z); })); });
    KH_ITEMS.forEach(function (n) { if (n.kind === 'kh-cabinet' && !L.extras.some(function (e) { return e.uid === n.uid; })) L.extras.push(JSON.parse(JSON.stringify(n))); });
    var DESK = [[KX + 0.75, -6.95], [KX - 0.75, -6.9], [KX + 0.3, -6.9]];
    Object.keys(L).forEach(function (k) { var v = L[k]; if (!v || Array.isArray(v) || typeof v !== 'object' || !v.p || v.stashed) return;
      if (Math.abs(v.p[1] - 0.92) < 0.08 && PL.some(function (z) { return at(v.p, 3.9, z, 0.25); })) delete L[k];          // on a column
      else if (['bookstand', 'carkey', 'mochi'].indexOf(k) >= 0 && DESK.some(function (q) { return at(v.p, q[0], q[1], 0.06); })) delete L[k]; });
    if (!L.projector16 || (L.projector16.p && at(L.projector16.p, 3.8, 1.3, 0.05))) L.projector16 = { stashed: true };
  }
  var KINGS = { realistic: true, id: 'kings-hall', name: "The King's Hall · Skokloster", glb: 'interiors-glb/assets/kings_hall.glb', texcap: 4096, astc: 'spatial-home/art/kings-hall-atlas.ktx2', h: 4.5, showroom: true, far: 700,
    offset: [0.37, 1.3, -10.735], walk: [-5.6, -9.9, 5.6, 5.2],
    cut: [[-1.1, 0.06, -2.86, 1.2, 1.5, -0.93], [-0.52, 1.6, -2.3, 0.54, 3.42, -1.22],   // the scanned table and chairs; the chandelier (below the ceiling rosette)
          [-9, -2, -30, 9, 9, -8.92], [-9, -2, 5.3, 9, 9, 30],
          [-2.5, 0.03, -7.64, -1.1, 0.86, -6.9], [0.75, 0.03, -7.76, 2.13, 0.86, -6.9],
          [2.9, 0.03, -7.6, 3.86, 1.35, -6.0], [2.9, 0.03, -4.25, 3.76, 1.36, -3.25]],   // the scan's chairs and little drawer-cabinet by the east door: the Boulle cabinets stand there   // the scan's two blurred pier tables: the carved consoles stand there instead                                // the scan's rough outer shell behind the window walls (it hid the garden)
    glass: [[-3.86, 1.0, -16, -2.79, 3.38, -8.45], [-0.8, 1.0, -16, 0.38, 3.38, -8.55], [2.5, 1.0, -16, 3.5, 3.38, -8.62],
            [-3.37, 1.0, 4.58, -2.36, 3.38, 12], [-0.31, 1.0, 4.52, 0.79, 3.38, 12], [2.69, 1.0, 4.42, 3.77, 3.38, 12]], glassThr: 0,
    panes: [[-3.86, -2.79, -8.58], [-0.8, 0.38, -8.68], [2.5, 3.5, -8.78], [-3.37, -2.36, 4.92], [-0.31, 0.79, 4.86], [2.69, 3.77, 4.74]],   // x0, x1, the glass plane
    chandelier: [0.01, -1.765, 3.42],
    easel: null, finish: kingsFinish,
    dress: { board: dressBoardOf(KH_STYLE), aquarium: dressAquariumOf(KH_STYLE), typewriter: dressVicTypewriter, planner: dressVicPlanner, quill: dressVicQuill },   // the study's own desk pieces serve the King's desk too
    /* v2: the state-study arrangement (the long table and its four chairs go; the things you had moved here go back to
       their new places once) */
    /* v4 (round 4): the two girandoles stood inside the north wall's scan, unseen; they come out to flank the desk */
    /* v5 (2026-12-03): the consoles leave the wall for the piers (where the scan's own tables were cut away); the girandoles
       step to the desk side of each console. Only things still where an older version put them move. */
    /* v6 (2026-12-03, the user: in order like the study, the same things out by default): the five marble columns give way
       to the two Boulle cabinets; things on the columns or left on the desk's front go to their cabinet places; the film
       projector goes into the backpack, as in the study. Things you placed elsewhere stay. */
    upgrade: { v: 6, fn: function (L) {
      var up = L.up | 0;
      if (up >= 3 && up < 5) { (L.extras || []).forEach(function (e) { var n = KH_ITEMS.filter(function (x) { return x.uid === e.uid; })[0]; if (!n || !e.p) return;
        var at = function (x, z) { return Math.abs(e.p[0] - x) < 0.03 && Math.abs(e.p[2] - z) < 0.03; };
        if ((e.uid === 9121 || e.uid === 9122) && ((Math.abs(e.p[0]) > 4.3 && e.p[2] < -7.8) || at(-1.78, -7.1) || at(1.45, -7.1))) { e.p = n.p.slice(); e.ry = n.ry; }
        if ((e.uid === 9134 || e.uid === 9135) && (at(-1.8, -8.28) || at(1.44, -8.42))) { e.p = n.p.slice(); e.ry = n.ry; } }); }
      if (up >= 3) { khUp6(L); return; }
      var ex = (L.extras || []).filter(function (e) { return !(e.uid >= 9101 && e.uid <= 9105) && !(e.uid >= 9111 && e.uid <= 9115); });
      KH_ITEMS.forEach(function (n) { var e = ex.filter(function (x) { return x.uid === n.uid; })[0]; if (e) { e.kind = n.kind; e.p = n.p.slice(); e.ry = n.ry; if (n.title) e.title = n.title; } else ex.push(JSON.parse(JSON.stringify(n))); });
      L.extras = ex;
      Object.keys(L).forEach(function (k) { var v = L[k]; if (v && typeof v === 'object' && !Array.isArray(v) && v.p && !v.stashed) delete L[k]; });
      L.projector16 = { stashed: true };
    } },
    /* 2026-12-03: the home view nearer the desk and level: the stucco ceiling, the chandelier, the desk between its standards, the carpet */
    start: { pos: [0, 1.6, 1.6], yaw: 0.0104, pitch: 0.0156 }, startV: 1, deskCam: { pos: [KX, 1.5, -8.05], look: [KX, 0.8, -6.9] },
    anchors: {
      'desk.left': { p: [KX, DK, -7.3], ry: PI }, 'desk.right': { p: [KX - 0.55, DK, -7.3], ry: PI + 0.2 }, 'desk.quill': { p: [KX + 0.55, DK, -7.35], ry: PI - 0.3 },
      /* the desk keeps only its working things (typewriter, planner, quill), as the study's does; the rest stand in the
         two cabinets: north — the projector and the medals in front, the album and the ornament behind; south — the
         book stand and the car in front, Mochi and the car key behind */
      'cabinet.top': kcA(KC.n, 0, -0.36), 'cabinet.right': kcA(KC.n, 0, 0.36), 'shelf.mid': kcA(KC.n, 1, -0.36), 'sill.left': kcA(KC.n, 1, 0.36),
      'desk.book': kcA(KC.s, 0, -0.36), 'cabinet.left': kcA(KC.s, 0, 0.36), 'desk.mochi': kcA(KC.s, 1, -0.36), 'desk.key': kcA(KC.s, 1, 0.36),
      'wall.left': { p: [-3.75, 1.62, -5.3], ry: PI / 2 }, 'wall.right': kcA(KC.n, 0, 0.36),
      'corner.window': { p: [-3.95, 0, -2.3], ry: PI / 2 }, 'floor.pack': { p: [-2.6, 0, 3.85], ry: PI }, 'floor.gramo': { p: [-3.9, 0, 1.6], ry: PI / 2 },   // the gramophone and the aquarium flank the ebony cabinet (its centre z −0.33)
      'floor.film': { p: [3.8, 0, 1.3], ry: -PI / 2 }, 'floor.portal': { p: [-3.3, 0, 2.9], ry: PI / 2 }, 'floor.holo': { p: [3.7, 0, -6.6], ry: -PI / 2 },
      'floor.window': { p: [4.95, 0, 2.6], ry: -PI / 2, w: 4.4, h: 3.3 }
    },
    layout: { extras: JSON.parse(JSON.stringify(KH_ITEMS)) },
    credit: 'The King\u2019s Hall, Skokloster Castle — scan by Erik Lernestål, CC BY 4.0' };
  /* The Victorian Study, embedded deep: its south round table is the desk (things on its top), the north table carries
     the projector, album, medals, car and ornament, and its own armchairs, tables, vases, viola, rugs and ladders are
     movable furniture. The model's floor is 0.2 m up, so it sits 0.2 m down; the south table lands on the desk spot. */
  var VY = 0.725, DY = 0.78;
  /* v4 (2026-11-13, after the user's reference photo of a study): the fireplace on the left wall, bookcases and a tall
     window ahead on the right, the pedestal desk standing free in front of the window, turned a little to the room, its
     buttoned leather chair behind it (between desk and window), a rug under it, two leather armchairs in the left
     foreground — and the home view is that photograph's view (VSTART). The Scenic Window moves to the east wall for it. */
  /* v5 (2026-11-13, the user's second reference photo): the desk stands before the east window, square to it, its chair between
     desk and window; the home view looks from the south-west corner — fireplace on the left, bookcases, the window behind the desk */
  var VD = { p: [3.0, -8.6], ry: Math.PI / 2 }, VNT = [-4.6, -5.6];          // the desk (its drawers / chair side towards +z local); the north table's new place
  function vdesk(lx, lz) { var c = Math.cos(VD.ry), s = Math.sin(VD.ry); return [VD.p[0] + lx * c + lz * s, VD.p[1] - lx * s + lz * c]; }   // desk-local → world
  function vdA(lx, y, lz, dr) { var q = vdesk(lx, lz); return { p: [q[0], y, q[1]], ry: VD.ry + dr }; }
  function vnA(dx, y, dz) { return { p: [VNT[0] + dx, y, VNT[1] + dz], ry: 0 }; }
  /* v4: the reference-photo arrangement (VEXTRA); things left on the old desk / north table follow their anchors */
  /* v5: the executive desk and the tufted chair in place of the earlier pair; things left on the v4 desk follow their anchors */
  /* v12: the collection — the grand piano by the window, the Thinker left of the fireplace and the longcase clock right of
     it, the armour beside the study door, the floor globe by the desk (each can be moved or removed like any other thing) */
  var VDECO = [
    { uid: 9701, kind: 'vic-piano', title: '三角钢琴', p: [6.0, -11.6], ry: -Math.PI / 2 },
    { uid: 9702, kind: 'vic-thinker', title: '思想者（大理石复刻）', p: [-2.5, -12.5], ry: 0.35 },
    { uid: 9703, kind: 'vic-armour', title: '哥特式骑士盔甲', p: [7.5, -2.05], ry: -Math.PI / 2 },
    { uid: 9704, kind: 'vic-globe', title: '古典落地地球仪', p: [1.75, -6.75], ry: 0 },
    { uid: 9705, kind: 'vic-clock', title: '落地摆钟', p: [2.45, -12.72], ry: 0 },
    { uid: 9706, kind: 'vic-lightswitch', title: '吊灯开关', p: [1.56, -11.985], y: 1.3, ry: 0 },
    { uid: 9707, kind: 'vic-curtaincord', title: '窗帘拉绳', p: [7.6, -4.95], y: 1.85, ry: -Math.PI / 2 }];   // on the fireplace wall, right of the mantel
  /* v14: one armchair; the round tables and vases leave the floor; the viola stands in a bookcase bay; the board is built into the wall */
  function vicUp7(L) {
    var ex = L.extras = L.extras || [];
    L.extras = ex = ex.filter(function (e) { return [9501, 9502, 9503, 9504, 9505, 9506, 9507].indexOf(e.uid) < 0; });
    ex.forEach(function (e) { if (e.uid === 9508) { e.p = [-6.0, 1.12, -12.85]; e.ry = 0; } });
    delete L.board;
  }
  // v15: one music table, a flush noticeboard, and a set of clear display bays.
  function vicUp8(L) {
    var placements = {
      album: [-8.10, 1.005, -6.72], medals: [-8.10, 1.005, -5.54], carmodel: [-8.10, 1.005, -3.80],
      ornament: [-8.10, 1.865, -6.72], projector: [-8.10, 1.865, -5.45], mochi: [-8.10, 1.865, -3.75],
      bookstand: [-8.10, 2.735, -5.75], carkey: [-8.10, 2.735, -4.10], backpack: [-8.00, 0.135, -4.65],
      gramophone: [-5.65, 0.725, -5.65], board: [-7.95, 1.85, -9.1]
    };
    Object.keys(placements).forEach(function (id) { L[id] = { p: placements[id], ry: Math.PI / 2, stashed: false }; });
    L.projector16 = { p: [3.4, 0, -0.4], ry: 0, stashed: true };
    var ex = L.extras = (L.extras || []).filter(function (e) { return e.uid !== 9504 && e.uid !== 9506; });
    ex.push({ uid: 9504, kind: 'glb:victorian:Table_North', title: '红木留声机小桌', p: [-5.65, 0, -5.65], ry: 0 });
  }
  function vicUp9(L) {
    L.gramophone = { p: [-5.65, 0.725, -5.65], ry: Math.PI / 2, stashed: false };
    var ex = L.extras = L.extras || [];
    ex.forEach(function (e) { if (e.uid === 9504) e.p = [-5.65, 0, -5.65]; });
    if (!ex.some(function (e) { return e.uid === 9801; })) ex.push({ uid: 9801, kind: 'vic-secret-shelf', title: '红木书架', p: [7.98, 0, -0.65], ry: -Math.PI / 2 });
  }
  // v17: the reference-photo bays, and the armor beside the rotating bookcase.
  function vicUp10(L) {
    L.board = { p: [-7.95, 1.90, -11.05], ry: Math.PI / 2, stashed: false };
    var places = { album: [1.005,-4.45], medals: [1.005,-3.65], carmodel: [1.005,-2.95], ornament: [1.865,-4.45], projector: [1.865,-3.65], mochi: [1.865,-2.95], bookstand: [2.735,-4.25], carkey: [2.735,-3.15], backpack: [0.135,-3.65] };
    Object.keys(places).forEach(function (k) { L[k] = { p: [-8.10, places[k][0], places[k][1]], ry: Math.PI / 2, stashed: false }; });
    (L.extras || []).forEach(function (e) {
      if (e.uid === 9801) { e.p = [-7.98, 0, -6.60]; e.ry = Math.PI / 2; }
      if (e.kind === 'vic-armour') { e.p = [-7.35, 0, -5.22]; e.ry = Math.PI / 2; }
    });
  }
  // v18: place both working faces behind the surrounding casework, inside carved openings.
  function vicUp11(L) {
    L.board = { p: [-7.99, 1.90, -11.05], ry: Math.PI / 2, stashed: false };
    (L.extras || []).forEach(function(e) { if(e.uid===9801) { e.p=[-8.22,0,-6.60];e.ry=Math.PI/2; } });
  }
  // v20: the board and the rotating bookcase set into whole bays (C and A), flush with the bookcase front
  function vicUp12(L) {
    L.board = { p: [-8.39, 1.90, -10.135], ry: Math.PI / 2, stashed: false };
    (L.extras || []).forEach(function (e) { if (e.uid === 9801) { e.p = [-8.59, 0, -6.195]; e.ry = Math.PI / 2; } });
  }
  // v21: the board two bays wide (C + D) and taller, flush
  function vicUp13(L) { L.board = { p: [-8.53, 1.90, -11.125], ry: Math.PI / 2, stashed: false }; }
  // v22: the sliding board (same place); its panels start EC–6 down, blackboards up
  function vicUp14(L) { L.board = { p: [-8.53, 1.90, -11.125], ry: Math.PI / 2, stashed: false }; }
  // v23: the board's three levers, on the upright beside it (between bays B and C)
  function vicUp15(L) { var ex = L.extras = L.extras || []; [['布告栏', 0, 1.42], ['黑板 1', 1, 1.17], ['黑板 2', 2, 0.92]].forEach(function (q) { var u = 9811 + q[1]; ex = L.extras = ex.filter(function (e) { return e.uid !== u; }); ex.push({ uid: u, kind: 'vic-board-lever-' + q[1], title: q[0] + ' 推拉杆', p: [-8.355, q[2], -9.155], ry: Math.PI / 2 }); }); }
  function vicUp6(L) {
    var ex = L.extras = L.extras || [];
    VDECO.forEach(function (d) { if (ex.some(function (e) { return e.uid === d.uid; })) return; ex.push({ kind: d.kind, title: d.title, p: [d.p[0], d.y || 0, d.p[1]], ry: d.ry, uid: d.uid }); });
  }
  function vicUp5(L) {
    var ex = L.extras = L.extras || [];
    ex.forEach(function (e) {
      if (e.uid === 9601) { e.kind = 'vic-exec-desk'; e.title = '大班桌'; }
      if (e.uid === 9602) { e.kind = 'vic-tufted'; e.title = '拉扣高背大班椅'; }
    });
    Object.keys(L).forEach(function (k) { var v = L[k]; if (v && v.p && !v.stashed && Math.hypot(v.p[0] - 1.9, v.p[2] + 9.3) < 1.3 && v.p[1] > 0.6 && v.p[1] < 0.95) delete L[k]; });
  }
  function vicUp4(L) {
      var ex = L.extras = L.extras || [];
        Object.keys(VEXTRA).forEach(function (u) { var e = ex.filter(function (x) { return x.uid === +u; })[0], v = VEXTRA[u]; if (!e) return; e.p = [v.p[0], e.p[1] || 0, v.p[1]]; e.ry = v.ry; });
        Object.keys(L).forEach(function (k) { var v = L[k]; if (v && v.p && !v.stashed && ((Math.abs(v.p[0]) < 1.3 && v.p[2] < -0.8 && v.p[2] > -3.1) || (Math.abs(v.p[0]) < 1 && v.p[2] < -8.5 && v.p[2] > -10.5)) && v.p[1] > 0.6 && v.p[1] < 0.9) delete L[k]; });
        if (L.scenicWindow) delete L.scenicWindow;
        L.extras = ex = ex.filter(function (e) { return e.uid !== 9509 && e.uid !== 9510; });   // the two small rugs go: one carpet covers the room now
      }
  /* 2026-12-03: the home view from further back by the window: the chandelier, the fireplace and its painting on the axis,
     the desk and its chair in the middle ground, the globe in frame on the Duo, less carpet */
  var VSTART = { pos: [5.7, 1.5, -4.3], yaw: 0.7034, pitch: 0.0145 };
  var VEXTRA = { 9601: { p: vdesk(0, 0), ry: VD.ry }, 9602: { p: vdesk(0, 1.0), ry: VD.ry + Math.PI },
9502: { p: [-0.85, -3.65], ry: -1.15 }, 9503: { p: [-0.35, -4.95], ry: -1.3 },                // two armchairs in the left foreground
9500: { p: [-3.2, -10.9], ry: -1.36 }, 9501: { p: [-1.8, -10.4], ry: -0.99 },   // the fireplace pair, in the left foreground facing the fire
    9504: { p: VNT, ry: 0 }, 9506: { p: VNT, ry: 0 } };                                         // the round tables; the pedestal desk
  var VICT = { realistic: true, id: 'victorian', name: 'EC–6 Victorian Study', finish: victorianFinish, glb: 'interiors-glb/assets/victorian_study_cc0.glb', lite: 'interiors-glb/assets/victorian_study_cc0_1k.glb', h: 6.5, lit: true, showroom: true,
    offset: [0, -0.2, -5.1], walk: [-8.4, -13.5, 8.4, 3.4], easel: null, far: 600,
    /* v20: each opening is one bay of the west bookcases, inside its uprights (bays: A −5.33…−7.06, B −7.29…−9.04,
       C −9.27…−11.00, D −11.23…−12.98; the front at x −8.36, the back at −8.85): A the rotating bookcase, C the board */
    niches: [[-11.0, 0.03, -7.04, -7.6, 3.02, -5.35], [-8.9, 0.76, -12.96, -7.6, 3.70, -9.29]],
    cut: [ [7.6, 0.02, -4.6, 14, 3.3, -2.6], [7.5, 0.02, VW.z - VW.w / 2 - 0.3, 14, VW.h, VW.z + VW.w / 2 + 0.3]],   // the doorway; the window's opening, through the bookcases and the wall                          // the east bookcase where the study window goes (the Scenic Window stands in front of the bookcase)
    start: VSTART, startV: 11, deskCam: (function () { var a = vdesk(0, 0.95), b = vdesk(0, -0.2); return { pos: [a[0], 1.5, a[1]], look: [b[0], 0.78, b[1]] }; })(),
    dress: { board: dressVicBoard, aquarium: dressAquariumOf(VIC_STYLE), scenicWindow: dressVicWindow, tsqPortal: dressVicDoor, typewriter: dressVicTypewriter, planner: dressVicPlanner, quill: dressVicQuill },
    /* v1: the round table makes way for the pedestal desk (and its chair); it goes to the west reading corner with its vase */
    /* v2 (after the user's reference): the desk turned to face the room, a buttoned leather chair behind it */
    upgrade: { v: 23, fn: function (L) { if ((L.up | 0) < 14) { VICT.upgrade3.fn(L); vicUp4(L); vicUp5(L); delete L.scenicWindow; delete L.tsqPortal; vicUp6(L); vicUp7(L); } if ((L.up | 0) < 15) vicUp8(L); if ((L.up | 0) < 16) vicUp9(L); vicUp10(L); vicUp11(L); vicUp12(L); vicUp13(L); vicUp14(L); vicUp15(L); } },
    upgrade3: { fn: function (L) {
      var ex = L.extras = L.extras || [];
      /* v3: the west wall is the Scenic Window's now — its library ladder goes to the north wall, beside the fireplace,
         a mirror of the other one (Ladder_North stands at x +3.6) */
      if ((L.up | 0) < 3) ex.forEach(function (e) { if (e.kind === 'glb:victorian:Ladder_West') { e.p = [-3.6, e.p[1] || 0, -12.82]; e.ry = -Math.PI / 2; } });
      if ((L.up | 0) >= 2) return;
      if ((L.up | 0) < 1) ex.forEach(function (e) { if (e.kind === 'glb:victorian:Table_South' || e.kind === 'glb:victorian:Vase_South') { e.p = [e.p[0] - 4.4, e.p[1], e.p[2] + 2.6]; } });
      var d = ex.filter(function (e) { return e.uid === 9601; })[0]; if (d) { d.p = [0, 0, -1.9]; d.ry = Math.PI; } else ex.push({ kind: 'vic-desk', title: '维多利亚书桌', p: [0, 0, -1.9], ry: Math.PI, uid: 9601 });
      var c = ex.filter(function (e) { return e.uid === 9602; })[0]; if (c) { c.kind = 'vic-exec'; c.title = '皮质高背椅'; c.p = [0, 0, -2.78]; c.ry = 0; } else ex.push({ kind: 'vic-exec', title: '皮质高背椅', p: [0, 0, -2.78], ry: 0, uid: 9602 });
      Object.keys(L).forEach(function (k) { var v = L[k]; if (v && v.p && !v.stashed && Math.abs(v.p[0]) < 1.2 && v.p[2] < -0.8 && v.p[2] > -3 && v.p[1] > 0.6 && v.p[1] < 0.9) delete L[k]; });   // things on the old desk go to its new places
    } },
    movable: [
      { node: 'Armchair_NE', name: '扶手椅' }, { node: 'Armchair_NW', name: '扶手椅' }, { node: 'Armchair_SE', name: '扶手椅' }, { node: 'Armchair_SW', name: '扶手椅' },
      { node: 'Table_North', name: '圆桌' }, { node: 'Table_South', name: '圆桌 · 书桌' }, { node: 'Vase_North', name: '花瓶' }, { node: 'Vase_South', name: '花瓶' },
      { node: 'Viola', name: '座钟' }, { node: 'Rug_Hearth_North', name: '壁炉地毯' }, { node: 'Rug_Reading_South', name: '阅读地毯' },
      { node: 'Ladder_North', name: '图书梯' }, { node: 'Ladder_West', name: '图书梯' }
    ],
    anchors: {
      'desk.left': vdA(0, DY, 0.08, 0), 'desk.right': vdA(0.42, DY, 0.18, 0.2), 'desk.quill': vdA(-0.4, DY, 0.24, -0.3),
      'desk.key': vdA(-0.32, DY, -0.3, 0), 'desk.mochi': vdA(0.68, DY, -0.3, 0.3), 'desk.book': vdA(0.3, DY, -0.3, 0),
      'wall.left': { p: [-7.93, 1.7, -5.1], ry: Math.PI / 2 }, 'wall.right': vnA(0, VY, 0.6),
      'cabinet.top': vnA(-0.5, VY, 0.15), 'cabinet.left': vnA(0.5, VY, 0.15), 'cabinet.right': vnA(0, VY, 0.6),
      'shelf.mid': vnA(-0.45, VY, -0.4), 'sill.left': vnA(0.45, VY, -0.4),
      'corner.window': { p: [4.2, 0, -1.6], ry: -Math.PI / 2 }, 'floor.pack': { p: [-1.1, 0, 0.5], ry: 0.45 }, 'floor.gramo': { p: [-3.6, 0, -4.2], ry: Math.PI / 2 },
      'floor.film': { p: [3.4, 0, -0.4], ry: -Math.PI / 2 }, 'floor.portal': { p: [VDOOR.x, 0, VDOOR.z], ry: -Math.PI / 2 }, 'floor.holo': { p: [-6.3, 0, 0.9], ry: Math.PI / 2 },
      'floor.window': { p: [VW.x, 0, VW.z], ry: -Math.PI / 2, w: VW.w, h: VW.h }
    },
    credit: 'Victorian Study — Minest, with CC0 models from Poly Haven · The Thinker scan: Scan the World / MyMiniFactory, CC BY-SA 4.0 · paintings: Wikimedia Commons, public domain' };

  /* ───────── Outdoor offices (2026-11-14): argon's four painted 3D landscapes (outdoor-workspace) as places to work ─────────
     Each is argon's scene exactly as made — no stitching — seen from its own projection point (fitted from the mesh's UVs:
     the picture is what a camera there saw). The whole scene is scaled by K about your eye, which changes nothing you see
     from there but brings its painted ground to a few metres ahead: things can stand in it. The lens is never wider than
     the painting and the look never goes past its edges (room.view); you stand on a small spot (the parallax the
     painting holds). The Alpine Meadow: one stone at the bottom of the view; the Royal Garden: afternoon tea on the lawn;
     Lofoten and Plitvice: a terrace. Every other thing of the room waits in the backpack there. */
  var D2R = Math.PI / 180, OUT_EYE = [0, 1.5, 1.0];
  var OUT_HIDE = ['aquarium', 'backpack', 'bookstand', 'carkey', 'carmodel', 'gramophone', 'holoDesk', 'medals', 'mochi', 'projector16', 'tsqPortal', 'album', 'board', 'ornament', 'planner', 'projector', 'typewriter', 'scenicWindow'];
  function stoneTex(kind) {
    var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'), i, j;
    if (kind === 'flags') {                                               // irregular flagstones in warm grey
      x.fillStyle = '#8f877b'; x.fillRect(0, 0, 512, 512);
      for (j = 0; j < 4; j++) for (i = 0; i < 5; i++) {
        var w = 128, ox = (j % 2) * 64, px = i * w + ox - 64 + (Math.random() - 0.5) * 10, py = j * 128 + (Math.random() - 0.5) * 8, sh = 150 + Math.random() * 40;
        x.fillStyle = 'rgb(' + (sh + 18 | 0) + ',' + (sh + 10 | 0) + ',' + (sh - 4 | 0) + ')'; x.beginPath();
        x.moveTo(px + 6, py + 6); x.lineTo(px + w - 6 + Math.random() * 4, py + 5); x.lineTo(px + w - 5, py + 122); x.lineTo(px + 5, py + 121 + Math.random() * 3); x.closePath(); x.fill();
      }
    } else if (kind === 'boards') {                                       // weathered timber deck boards
      x.fillStyle = '#5e4a38'; x.fillRect(0, 0, 512, 512);
      for (i = 0; i < 8; i++) { var sh2 = 110 + Math.random() * 40; x.fillStyle = 'rgb(' + (sh2 + 20 | 0) + ',' + (sh2 | 0) + ',' + (sh2 - 22 | 0) + ')'; x.fillRect(i * 64 + 2, 0, 60, 512);
        for (j = 0; j < 30; j++) { x.strokeStyle = 'rgba(40,28,18,' + (0.08 + Math.random() * 0.12) + ')'; x.beginPath(); var gx = i * 64 + 4 + Math.random() * 56; x.moveTo(gx, 0); x.lineTo(gx + (Math.random() - 0.5) * 6, 512); x.stroke(); } }
    } else { x.fillStyle = '#c9c2b4'; x.fillRect(0, 0, 512, 512); }
    var im = x.getImageData(0, 0, 512, 512), D = im.data;
    for (i = 0; i < D.length; i += 4) { var n = (Math.random() - 0.5) * 22; D[i] += n; D[i + 1] += n; D[i + 2] += n; }
    x.putImageData(im, 0, 0);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  /* a terrace you look out from: a deck at your feet, raised, a railing along the front and the sides */
  function outTerrace(holder, style, disp, Z0, Z1) {
    var stone = style === 'stone', TX = 2.8, TZ0 = Z0, TZ1 = Z1;
    var topT = stoneTex(stone ? 'flags' : 'boards'); topT.repeat.set(stone ? 2.4 : 3, stone ? 2.4 : 3); disp.push(topT);
    var sideT = stoneTex(stone ? 'dressed' : 'boards'); sideT.repeat.set(2, 1); disp.push(sideT);
    var topM = new THREE.MeshStandardMaterial({ map: topT, roughness: 0.9 }), sideM = new THREE.MeshStandardMaterial({ map: sideT, roughness: 0.9, color: lin(stone ? 0xb8ae9e : 0xb0a090) });
    var railM = new THREE.MeshStandardMaterial({ map: sideT, roughness: 0.8, color: lin(stone ? 0xf2ece2 : 0xe8dccb) }); disp.push(topM, sideM, railM);
    function bx(m, x, y, z, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; holder.add(k); return k; }
    var deck = new THREE.Mesh(new THREE.BoxGeometry(TX * 2, 0.24, TZ1 - TZ0), [sideM, sideM, topM, sideM, sideM, sideM]); deck.position.set(0, -0.12, (TZ0 + TZ1) / 2); deck.receiveShadow = true; holder.add(deck);
    bx(sideM, 0, -4.2, (TZ0 + TZ1) / 2, TX * 2 - 0.1, 8.0, TZ1 - TZ0 - 0.1);                      // what it stands on, going down out of sight
    var glassM = new THREE.MeshStandardMaterial({ color: 0xeaf4f8, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1, depthWrite: false }); disp.push(glassM);
    function rail(x0, z0, x1, z1, front) {
      var L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0);
      if (front) {                                                      // the side you look out over: clear glass, one slim rail, nothing in the view
        bx(glassM, (x0 + x1) / 2, 0.19, (z0 + z1) / 2, 0.02, 0.3, L).rotation.y = a;             // low: its rail stays down at the bottom of the view
        bx(railM, (x0 + x1) / 2, 0.36, (z0 + z1) / 2, 0.06, 0.035, L + 0.04).rotation.y = a;
        bx(railM, (x0 + x1) / 2, 0.04, (z0 + z1) / 2, 0.08, 0.06, L).rotation.y = a;
        return;
      }
      if (stone) {
        var n = Math.floor(L / 0.24), balG = new THREE.LatheGeometry([[0, 0], [0.065, 0], [0.065, 0.06], [0.042, 0.1], [0.038, 0.2], [0.07, 0.4], [0.038, 0.58], [0.048, 0.64], [0.07, 0.68], [0.07, 0.72], [0, 0.72]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 14); disp.push(balG);
        bx(railM, (x0 + x1) / 2, 0.05, (z0 + z1) / 2, 0.22, 0.1, L).rotation.y = a; bx(railM, (x0 + x1) / 2, 0.86, (z0 + z1) / 2, 0.28, 0.09, L + 0.08).rotation.y = a;
        var IM = new THREE.InstancedMesh(balG, railM, n), M4 = new THREE.Matrix4();
        for (var i = 0; i < n; i++) { var k = (i + 0.5) / n; M4.makeTranslation(x0 + (x1 - x0) * k, 0.1, z0 + (z1 - z0) * k); IM.setMatrixAt(i, M4); }
        IM.castShadow = true; holder.add(IM);
      } else {
        bx(railM, (x0 + x1) / 2, 0.98, (z0 + z1) / 2, 0.12, 0.05, L + 0.1).rotation.y = a;              // the handrail
        [0.36, 0.66].forEach(function (y) { bx(railM, (x0 + x1) / 2, y, (z0 + z1) / 2, 0.04, 0.08, L).rotation.y = a; });
        for (var p = 0; p <= Math.ceil(L / 1.2); p++) { var kk = p / Math.ceil(L / 1.2); bx(railM, x0 + (x1 - x0) * kk, 0.5, z0 + (z1 - z0) * kk, 0.09, 1.0, 0.09); }
      }
    }
    rail(-TX + 0.12, TZ0 + 0.12, TX - 0.12, TZ0 + 0.12, true); rail(-TX + 0.12, TZ0 + 0.12, -TX + 0.12, TZ1 - 0.2); rail(TX - 0.12, TZ0 + 0.12, TX - 0.12, TZ1 - 0.2);
    if (stone) [[-TX + 0.12, TZ1 - 0.2], [TX - 0.12, TZ1 - 0.2]].forEach(function (q) {   // the urns at the back corners, out of the view
      bx(railM, q[0], 0.48, q[1], 0.32, 0.96, 0.32); bx(sideM, q[0], 0.99, q[1], 0.38, 0.06, 0.38);
      var urn = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.11, 0], [0.13, 0.05], [0.08, 0.1], [0.15, 0.22], [0.17, 0.3], [0, 0.3]].map(function (v) { return new THREE.Vector2(v[0], v[1]); }), 16), railM); urn.position.set(q[0], 1.02, q[1]); holder.add(urn);
      var red = new THREE.MeshLambertMaterial({ color: lin(0xd0302a) }), leaf = new THREE.MeshLambertMaterial({ color: lin(0x2f6a2a) }); disp.push(red, leaf);
      for (var f = 0; f < 9; f++) { var b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05 + Math.random() * 0.03, 0), f % 3 ? red : leaf); var a2 = Math.random() * 6.3, r2 = Math.random() * 0.12; b2.position.set(q[0] + Math.cos(a2) * r2, 1.36 + Math.random() * 0.08, q[1] + Math.sin(a2) * r2); holder.add(b2); }
    });
  }
  /* a round stone dais in the garden for the tea table: a carved rim, its sides going down out of sight */
  function outDais(holder, disp, d) {
    var t = stoneTex('flags'); t.repeat.set(2, 2); var s2 = stoneTex('dressed'); s2.repeat.set(4, 1); disp.push(t, s2);
    var topM = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), sideM = new THREE.MeshStandardMaterial({ map: s2, roughness: 0.9, color: lin(0xd8d0c2) }); disp.push(topM, sideM);
    var top = new THREE.Mesh(new THREE.CylinderGeometry(d.r, d.r, 0.1, 64), [sideM, topM, sideM]); top.position.set(d.x, -0.05, d.z); top.receiveShadow = true; holder.add(top);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(d.r, 0.06, 8, 64), sideM); rim.rotation.x = Math.PI / 2; rim.position.set(d.x, 0.0, d.z); holder.add(rim);
    var sides = new THREE.Mesh(new THREE.CylinderGeometry(d.r - 0.05, d.r + 0.6, 9, 64, 1, true), sideM); sides.position.set(d.x, -4.6, d.z); holder.add(sides);
    disp.push(top.geometry, rim.geometry, sides.geometry);
  }
  function outdoorEnv(o) {
    var HERO = [0, o.hero[0], o.hero[1]], K = o.k || 1, EYE = OUT_EYE, dir = 'scenic-environments/outdoor/' + o.scene + '/';
    /* argon's own walking range (x ±3.2, z 18…28.5 in the scene), 1:1 around the eye */
    var WZ0 = EYE[2] + (18 - HERO[2]) * K, WZ1 = EYE[2] + Math.min(28.5 - HERO[2], 2.5) * K, WX = 3.0 * K;
    function R(xs, ys, zs) { return [EYE[0] + K * (xs - HERO[0]), EYE[1] + K * (ys - HERO[1]), EYE[2] + K * (zs - HERO[2])]; }
    /* the painting's extent from the eye (yaw / pitch, radians): first from the fitted lens, then from the mesh itself */
    var ext = { y0: -o.half[0], y1: o.half[0], p0: o.pc - o.half[1], p1: o.pc + o.half[1] };
    var view = {
      fov: function (a) { var tY = Math.tan((ext.y1 - ext.y0) / 2), tP = Math.tan((ext.p1 - ext.p0) / 2); return 2 * Math.atan(Math.min(tP * 0.94, tY * 0.94 / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), yc = (ext.y0 + ext.y1) / 2, pc = (ext.p0 + ext.p1) / 2;
        var Y = Math.max(0, (ext.y1 - ext.y0) / 2 - hh) * 0.96, Pm = Math.max(0, (ext.p1 - ext.p0) / 2 - hv) * 0.96; return { y0: yc - Y, y1: yc + Y, p0: pc - Pm, p1: pc + Pm }; } };
    function finish(ctx) {
      var holder = ctx.holder, model = ctx.model, scene = ctx.scene, disp = [];
      model.scale.setScalar(K); model.position.fromArray(R(0, 0, 0)); model.updateMatrixWorld(true);
      var tex = new THREE.TextureLoader().load(siteBase() + dir + 'albedo.jpg'); tex.flipY = false; tex.anisotropy = 8; disp.push(tex);
      var U = { uMap: { value: tex }, uT: { value: 0 } };
      var stageM = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; void main(){ vec2 m = clamp(1.0 - abs(1.0 - abs(vUv)), 0.001, 0.999); gl_FragColor = vec4(texture2D(uMap, m).rgb, 1.0); }' });
      disp.push(stageM);
      /* the extent of the picture itself (the core, not the mirrored overscan), measured from the eye */
      var e = { y0: 9, y1: -9, p0: 9, p1: -9 }, V = new THREE.Vector3();
      model.traverse(function (m) {
        if (!m.isMesh) return; m.material = stageM; m.frustumCulled = false; m.castShadow = m.receiveShadow = false;
        var P = m.geometry.attributes.position, UV = m.geometry.attributes.uv; if (!UV) return;
        for (var i = 0; i < P.count; i += 7) { var u = UV.getX(i), v = UV.getY(i); if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) continue;
          V.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(m.matrixWorld).sub(new THREE.Vector3().fromArray(EYE));
          var yw = Math.atan2(-V.x, -V.z), pt = Math.atan2(V.y, Math.hypot(V.x, V.z)); if (yw < e.y0) e.y0 = yw; if (yw > e.y1) e.y1 = yw; if (pt < e.p0) e.p0 = pt; if (pt > e.p1) e.p1 = pt; }
      });
      if (e.y1 > e.y0 && e.p1 > e.p0) { var sy = (e.y1 - e.y0) * 0.03, sp = (e.p1 - e.p0) * 0.03; ext.y0 = e.y0 + sy; ext.y1 = e.y1 - sy; ext.p0 = e.p0 + sp; ext.p1 = e.p1 - sp; }
      var skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
        vertexShader: 'varying vec3 vD; void main(){ vD = normalize((modelMatrix * vec4(position,1.0)).xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); }',
        uniforms: { uHor: { value: new THREE.Color(0.78, 0.89, 0.97) }, uTop: { value: new THREE.Color(0.33, 0.58, 0.86) } },
        fragmentShader: 'uniform vec3 uHor; uniform vec3 uTop; varying vec3 vD; void main(){ float y = clamp(vD.y, 0.0, 1.0); gl_FragColor = vec4(mix(uHor, uTop, pow(y, 0.7)), 1.0); }' });
      var sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), skyM); sky.renderOrder = -20; holder.add(sky); disp.push(skyM, sky.geometry);
      var img = new Image(); img.crossOrigin = 'anonymous'; img.onload = function () {
        try { var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d'); x.drawImage(img, 0, 0, img.width, img.height * 0.06, 0, 0, 64, 64);
          var d = x.getImageData(0, 0, 64, 64).data, r = 0, gg = 0, b = 0, n = 0; for (var i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
          skyM.uniforms.uHor.value.setRGB(r / n / 255, gg / n / 255, b / n / 255); skyM.uniforms.uTop.value.setRGB(r / n / 255 * 0.72, gg / n / 255 * 0.82, Math.min(1, b / n / 255 * 1.02)); } catch (er) {} };
      img.src = siteBase() + dir + 'albedo.jpg';
      if (o.terrace) outTerrace(holder, o.terrace, disp, o.deck[0], o.deck[1]);
      if (o.dais) outDais(holder, disp, o.dais);
      var sunL = holder.children.filter(function (q) { return q.isDirectionalLight; })[0];
      if (sunL) { sunL.position.set(-4, 7, 5); sunL.target.position.set(0, 0.5, -1.5); sunL.intensity = 1.05; var sc = sunL.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.far = 20; sc.updateProjectionMatrix(); }
      if (ctx.hemi) { ctx.hemi.color.set(0xeaf3ff); ctx.hemi.groundColor.set(0x6d7a4c); ctx.hemi.intensity = 0.95; }
      scene.background = new THREE.Color(0xbcd8ee);
      return { tick: function (t) { U.uT.value = t; }, dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); } };
    }
    var base = o.base, items = o.items.map(function (q) { return { kind: q[0], title: q[1], p: [base[0] + q[2], base[1] + q[3], base[2] + q[4]], ry: q[5] || 0, uid: q[6] }; });
    var lo = Math.min.apply(null, items.map(function (i) { return i.uid; })), hi = Math.max.apply(null, items.map(function (i) { return i.uid; }));
    var q0 = o.quill || [0.34, base[1] + o.top, base[2] - 0.12];
    var def = { id: o.id, name: o.name, glb: dir + 'scene_mesh.glb', h: 6, showroom: true, far: 900, bg: 0xbcd8ee,
      offset: R(0, 0, 0), walk: o.deck ? [-2.4, o.deck[0] + 0.4, 2.4, o.deck[1] - 0.4] : [-WX, WZ0, WX, WZ1], view: view,   // a terrace: you walk on it
      start: { pos: EYE.slice(), yaw: 0, pitch: o.pitch || -0.12 }, startV: o.startV || 1,
      deskCam: { pos: EYE.slice(), look: [0, base[1] + o.top, base[2] - 0.3] },
      anchors: { 'desk.quill': { p: q0, ry: -0.3 } },
      layout: { extras: JSON.parse(JSON.stringify(items)) },
      upgrade: { v: o.upV || 1, fn: function (L) {
        L.extras = (L.extras || []).filter(function (e) { return e.uid < lo || e.uid > hi; }).concat(JSON.parse(JSON.stringify(items)));
        OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; });
      } },
      credit: o.credit + ' — painted 3D stage by argon (Minest Painterly 3D)', finish: finish };
    SR.register({ id: o.id, name: o.name, zh: o.zh, icon: o.icon, build: makeEnv(def) });
  }
  /* Alpine Meadow: the projection point (0, 6.5, 27) → (0, 4, −30), 41°. One flat-topped stone close in front, only its top
     at the bottom of the view; the MacBook, the cup, the notebook and the quill on it. */
  outdoorEnv({ id: 'meadow-office', name: 'Alpine Meadow · Outdoor Office', zh: '高山草甸 · 户外办公', icon: '⛰', scene: 'alpine-meadow', credit: 'Alpine Meadow',
    hero: [6.5, 27], half: [Math.atan(Math.tan(20.5 * D2R) * 1.49883), 20.5 * D2R], pc: Math.atan2(4 - 6.5, 57),
    base: [0, 0.83, -1.2], top: 0, pitch: -0.14, upV: 7, startV: 7,
    items: [['out-rock-tall', '平顶大石', 0, -0.83 - 6, 0, 0, 9801], ['out-macbook', 'MacBook', 0, 0, 0.04, 0, 9804], ['out-coffee', '咖啡杯', 0.42, 0, 0.2, 0.4, 9805], ['out-notebook', '皮面笔记本', -0.42, 0, 0.12, -0.25, 9806]],
    quill: [0.32, 0.83, -1.36] });
  /* the Royal Garden (Hampton Court): its own hero view (0, 5.5, 26) → (0, 4.2, −30) — its UVs are not one camera's, so the
     eye stands where argon looks from. Afternoon tea on the lawn: a white wrought-iron table with a lace cloth, two chairs,
     a three-tier stand, the teapot, two cups, roses — and the MacBook. */
  outdoorEnv({ id: 'garden-tea', name: 'Royal Garden · Afternoon Tea', zh: '皇家花园 · 下午茶', icon: '🫖', scene: 'royal-garden', credit: 'Royal Garden',
    hero: [5.5, 26], half: [Math.atan(Math.tan(18 * D2R) * 1.50147), 18 * D2R], pc: Math.atan2(4.2 - 5.5, 56),
    dais: { x: 0, z: -1.6, r: 2.0 }, base: [0, 0, -1.6], top: 0.74, pitch: -0.16, upV: 2, startV: 2,
    items: [['tea-table', '白铁艺茶桌', 0, 0, 0, 0, 9821], ['tea-chair', '白铁艺花园椅', -0.72, 0, 0.05, Math.PI / 2 - 0.25, 9822], ['tea-chair', '白铁艺花园椅', 0.72, 0, 0.05, -Math.PI / 2 + 0.25, 9823],
      ['tea-stand', '三层点心架', -0.12, 0.74, -0.12, 0, 9824], ['tea-pot', '骨瓷茶壶', 0.2, 0.74, -0.14, -0.6, 9825], ['tea-cup', '茶杯', -0.22, 0.74, 0.2, 0.3, 9826], ['tea-cup', '茶杯', 0.24, 0.74, 0.16, -0.2, 9827],
      ['tea-roses', '玫瑰小花瓶', 0.06, 0.74, -0.28, 0, 9828], ['out-macbook', 'MacBook', 0.02, 0.742, 0.17, 0, 9829]] });
  /* Lofoten (0, 6.5, 26) → (0, 4, −30), 40°, and Plitvice (0, 6.5, 27) → (0, 4, −30), 39°: a terrace, a table and a chair */
  outdoorEnv({ id: 'lofoten-terrace', name: 'Lofoten Fjord · Terrace', zh: '罗弗敦峡湾 · 露台', icon: '🏔', scene: 'lofoten-islands', credit: 'Lofoten Islands', terrace: 'timber',
    hero: [6.5, 26], half: [Math.atan(Math.tan(20 * D2R) * 1.77778), 20 * D2R], pc: Math.atan2(4 - 6.5, 56),
    deck: [-1.75, 3.8], base: [0, 0, -0.9], top: 0.75, pitch: -0.12, upV: 4, startV: 4,
    items: [['out-wood-table', '北欧木桌', 0, 0, 0, 0, 9841], ['out-wood-chair', '北欧木椅', 0, 0, 0.62, Math.PI, 9842], ['out-macbook', 'MacBook', 0, 0.75, 0.05, 0, 9843],
      ['out-coffee', '咖啡杯', 0.42, 0.75, 0.12, 0.4, 9844], ['out-notebook', '皮面笔记本', -0.4, 0.75, 0.05, -0.2, 9845]] });
  outdoorEnv({ id: 'plitvice-terrace', name: 'Plitvice Lakes · Terrace', zh: '十六湖瀑布森林 · 露台', icon: '💧', scene: 'plitvice-lakes', credit: 'Plitvice Lakes', terrace: 'stone',
    hero: [6.5, 27], half: [Math.atan(Math.tan(19.5 * D2R) * 1.79335), 19.5 * D2R], pc: Math.atan2(4 - 6.5, 57),
    deck: [-1.75, 3.8], base: [0, 0, -0.9], top: 0.75, pitch: -0.12, upV: 4, startV: 4,
    items: [['out-wood-table', '木桌', 0, 0, 0, 0, 9861], ['out-wood-chair', '木椅', 0, 0, 0.62, Math.PI, 9862], ['out-macbook', 'MacBook', 0, 0.75, 0.05, 0, 9863],
      ['out-coffee', '咖啡杯', 0.42, 0.75, 0.12, 0.4, 9864], ['out-notebook', '皮面笔记本', -0.4, 0.75, 0.05, -0.2, 9865]] });
  /* a stage point (ys, zs) of a scene seen from (hy, hz) and scaled by k about the eye, in the room */
  function R0(hy, hz, k, ys, zs) { return [0, OUT_EYE[1] + k * (ys - hy), OUT_EYE[2] + k * (zs - hz)]; }
  /* ───────── living pictures (2026-11-14) ─────────
     What makes a headset's environment feel like a place, for the picture-built outdoor scenes: the water in the picture
     ripples and glints, the sky has stars in the dark, windows light up, and each scene has a light and a dark (the
     room's 光线 setting), going from one to the other slowly. liveBackM is the picture's material; liveSkyM a sky dome
     that darkens with it; liveTime keeps the hour; nightLights dims a scene's sky and sun. */
  var NOISE_GLSL = 'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }';
  var NIGHT_GLSL = 'vec3 nightOf(vec3 c){ return pow(c, vec3(1.25)) * vec3(0.10, 0.17, 0.34) + vec3(0.004, 0.008, 0.02); }';
  /* o: tex, IW, IH, HY; alpha / water / sky / lights: GLSL expressions over u, px, row (and c0 for water; c, lum for sky and lights); extra: GLSL statements on c; K, G: ripple and glint strength */
  function liveBackM(o) {
    var U = { uMap: { value: o.tex }, uT: { value: 0 }, uN: { value: 0 } }, IWf = o.IW + '.0', IHf = o.IH + '.0', HYf = o.HY.toFixed(1);
    var fs = ['uniform sampler2D uMap; uniform float uT; uniform float uN; varying vec2 vUv;', NOISE_GLSL, NIGHT_GLSL,
      'void main(){ float u = vUv.x, px = vUv.x * ' + IWf + ', row = (1.0 - vUv.y) * ' + IHf + '; vec2 uv = vUv; float w = 0.0, ph = 0.0;',
      o.water ? '  { vec3 c0 = texture2D(uMap, vUv).rgb; w = ' + o.water + '; float d = clamp((row - ' + HYf + ') / ' + (o.IH - o.HY).toFixed(1) + ', 0.0, 1.0);' +
        ' ph = 30.0 * log(d + 0.03) - uT * 0.8 + 6.0 * vn(vec2(u * 26.0, d * 9.0 + uT * 0.05)) + 3.0 * vn(vec2(u * 71.0 - uT * 0.03, d * 30.0));' +
        ' float amp = w * (0.0004 + 0.0026 * d) * ' + (o.K == null ? 1 : o.K).toFixed(2) + '; uv += vec2(cos(ph * 1.3 + u * 70.0) * amp * 0.5, sin(ph) * amp); }' : '',
      '  vec3 c = texture2D(uMap, uv).rgb;',
      o.water ? '  c += w * ' + (o.G == null ? 0.03 : o.G).toFixed(3) + ' * smoothstep(0.8, 1.0, sin(ph * 2.0 + u * 130.0)) * vn(vec2(u * 60.0 + uT * 0.1, row * 0.05));' : '',
      o.extra || '',
      '  float lum = dot(c, vec3(0.3, 0.59, 0.11)); vec3 nc = nightOf(c);',
      '  float sky = ' + (o.sky || '0.0') + ';',
      '  float s0 = h(floor(vec2(u * ' + (o.IW * 0.29).toFixed(1) + ', row * 0.55))); nc += vec3(0.9, 0.95, 1.0) * step(0.9965, s0) * (0.55 + 0.45 * sin(uT * (1.5 + s0 * 40.0) + s0 * 90.0)) * sky;',
      o.lights ? '  { float l0 = h(floor(vec2(u * ' + (o.IW / 5).toFixed(1) + ', row * 0.25))); nc += vec3(1.0, 0.72, 0.36) * step(' + (o.LT || 0.93).toFixed(3) + ', l0) * (0.8 + 0.2 * sin(uT * (0.5 + l0 * 3.0) + l0 * 50.0)) * (' + o.lights + '); }' : '',
      '  gl_FragColor = vec4(mix(c, nc, uN), ' + (o.alpha || '1.0') + '); }'].join('\n');
    return new THREE.ShaderMaterial({ uniforms: U, transparent: !!o.alpha, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: fs });
  }
  function liveSkyM(top) {
    return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uC: { value: new THREE.Color(0.2, 0.5, 0.88) }, uLow: { value: new THREE.Color(0.55, 0.76, 0.93) }, uN: { value: 0 }, uT: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize((modelMatrix * vec4(position,1.0)).xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); }',
      fragmentShader: ['uniform vec3 uC; uniform vec3 uLow; uniform float uN; uniform float uT; varying vec3 vD;', NOISE_GLSL,
        'void main(){ vec3 c = mix(uLow, uC, smoothstep(0.0, ' + top.toFixed(2) + ', vD.y)); vec3 n = mix(vec3(0.03, 0.05, 0.11), vec3(0.008, 0.014, 0.04), smoothstep(0.0, 0.6, vD.y));',
        '  float s0 = h(floor(vec2(atan(vD.x, -vD.z) * 150.0, asin(clamp(vD.y, -1.0, 1.0)) * 150.0))); n += vec3(0.9, 0.95, 1.0) * step(0.992, s0) * (0.55 + 0.45 * sin(uT * (1.5 + s0 * 40.0) + s0 * 90.0)) * step(0.02, vD.y);',
        '  gl_FragColor = vec4(mix(c, n, uN), 1.0); }'].join('\n') });
  }
  function liveTime(shade) {
    var nT = 0, nV = -1;
    function tod(m) { if (m === 'night') return 1; if (m === 'dusk') return 0.5; if (m === 'day') return 0; var hr = new Date().getHours() + new Date().getMinutes() / 60; return hr < 5.5 || hr >= 20.5 ? 1 : hr < 6.5 ? (6.5 - hr) : hr >= 19 ? (hr - 19) / 1.5 : 0; }
    return { set: function (m) { nT = tod(m || 'auto'); if (nV < 0) { nV = nT; shade(nV); } },
      step: function () { if (nV < 0) { nV = nT; shade(nV); } else if (Math.abs(nV - nT) > 0.002) { nV += Math.max(-0.006, Math.min(0.006, nT - nV)); shade(nV); } return nV; } };
  }
  function nightLights(hemi, sun) {
    var h0 = hemi.intensity, s0 = sun.intensity, hc = hemi.color.clone(), sc = sun.color.clone(), hn = new THREE.Color(0x5a78b8), sn = new THREE.Color(0x9ab4ff);
    return function (n) { hemi.intensity = h0 * (1 - 0.72 * n); hemi.color.copy(hc).lerp(hn, n); sun.intensity = s0 * (1 - 0.86 * n); sun.color.copy(sc).lerp(sn, n); };
  }
  /* ───────── Lake Bled · the lakeside deck (2026-11-14, after the user's picture) ─────────
     A timber boardwalk along the shore in the morning mist: the corner of a cabin on the left (a post, the eave, glass),
     lounge chairs with cushions looking out over the water, a round side table with the MacBook, a cup and the quill.
     The far view is the picture's own upper part (mountains, forest, the island and its church, the mist) on a wide arc
     far away; the water is real geometry and mirrors that view; a pletna drifts across. The lens and the look stay inside
     the picture (room.view). Everything else of the room waits in the backpack. */
  (function () {
    var IMG = 'scenic-environments/outdoor/bled-deck/backdrop.jpg', IW = 1408, IH = 768, X0 = 118, HY = 322, ARC = 96 * D2R, PPR = (IW - X0) / ARC, TOP = HY / PPR;
    var E0 = [3.6, 1.0], E1 = [-6.5, -14], EL = Math.hypot(E1[0] - E0[0], E1[1] - E0[1]), AL = [(E1[0] - E0[0]) / EL, (E1[1] - E0[1]) / EL], NW = [-AL[1], AL[0]];   // the deck's edge, along it, towards the water
    if (NW[0] < 0) NW = [-NW[0], -NW[1]];
    function onDeck(s, off) { return [E0[0] + AL[0] * s - NW[0] * off, E0[1] + AL[1] * s - NW[1] * off]; }
    var FACE = Math.atan2(NW[0], NW[1]);                                // a chair's ry so it looks at the water
    var T1 = onDeck(3.3, 0.95), ITEMS = [
      { kind: 'deck-lounge', title: '湖畔休闲椅', p: onDeck(2.0, 1.1), ry: FACE - 0.25, uid: 9881 }, { kind: 'deck-lounge', title: '湖畔休闲椅', p: onDeck(4.6, 1.05), ry: FACE + 0.2, uid: 9882 },
      { kind: 'deck-table', title: '小圆桌', p: T1, ry: 0, uid: 9883 },
      { kind: 'deck-lounge', title: '湖畔休闲椅', p: onDeck(8.5, 1.05), ry: FACE - 0.1, uid: 9884 }, { kind: 'deck-lounge', title: '湖畔休闲椅', p: onDeck(10.2, 1.05), ry: FACE + 0.35, uid: 9885 },
      { kind: 'deck-table', title: '小圆桌', p: onDeck(9.35, 0.9), ry: 0, uid: 9886 }, { kind: 'deck-lounge', title: '湖畔休闲椅', p: onDeck(12.4, 2.4), ry: FACE - 0.9, uid: 9887 }
    ].map(function (q) { return { kind: q.kind, title: q.title, p: [q.p[0], 0, q.p[1]], ry: q.ry, uid: q.uid }; }).concat([
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0] - 0.05, 0.5, T1[1] + 0.03], ry: Math.atan2(-T1[0], 1.0 - T1[1]), uid: 9888 },
      { kind: 'out-coffee', title: '咖啡杯', p: [T1[0] + 0.24, 0.5, T1[1] + 0.13], ry: 0.5, uid: 9889 }]);
    var ext = { y: ARC / 2 * 0.97, top: TOP * 0.97 };
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(25 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a); return { y0: -Math.max(0, ext.y - hh), y1: Math.max(0, ext.y - hh), p0: -0.6, p1: Math.max(-0.5, ext.top - hv) }; } };
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-bled-deck'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0];
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; disp.push(tex);
      /* the far view: the picture above its waterline, on an arc round where you stand; the cabin's eave in its corner and its edges fade into the sky */
      var RB = 520, NA = 96, NE = 24, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [], i, j;
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -0.012 + (TOP + 0.012) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push((X0 + (i / NA) * (IW - X0)) / IW, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = new THREE.ShaderMaterial({ uniforms: { uMap: { value: tex } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: ['uniform sampler2D uMap; varying vec2 vUv;',
          'void main(){ vec3 c = texture2D(uMap, vUv).rgb; float px = vUv.x * ' + IW + '.0, row = (1.0 - vUv.y) * ' + IH + '.0;',
          '  float a = smoothstep(0.0, 34.0, row) * smoothstep(' + X0 + '.0, ' + (X0 + 40) + '.0, px) * smoothstep(' + IW + '.0, ' + (IW - 40) + '.0, px);',
          '  if (px < 330.0) a *= smoothstep(0.0, 16.0, row - 140.0 * (1.0 - (px - ' + X0 + '.0) / 205.0));',      // the photo's own eave, top left
          '  gl_FragColor = vec4(c, a); }'].join('\n') });
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the sky: the picture's own pale morning blue (read off its top), a little deeper overhead */
      var skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uC: { value: new THREE.Color(0.66, 0.77, 0.88) }, uMist: { value: new THREE.Color(0.83, 0.87, 0.9) } },
        vertexShader: 'varying vec3 vD; void main(){ vD = normalize((modelMatrix * vec4(position,1.0)).xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 uC; uniform vec3 uMist; varying vec3 vD; void main(){ float y = vD.y; vec3 c = mix(uC, uC * vec3(0.78, 0.87, 1.0), smoothstep(0.4, 1.0, y)); c = mix(uMist, c, smoothstep(-0.02, 0.2, y)); gl_FragColor = vec4(c, 1.0); }' });
      var sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyM); sky.renderOrder = -20; holder.add(sky); disp.push(skyM, sky.geometry);
      var waterU = { uMap: { value: tex }, uT: { value: 0 }, uMist: { value: new THREE.Color(0.83, 0.87, 0.9) }, uEye: { value: new THREE.Vector3().fromArray(EYE) } };
      var img = new Image(); img.crossOrigin = 'anonymous'; img.onload = function () {
        try { var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d');
          function avg(sx, sy, sw, sh) { x.drawImage(img, sx, sy, sw, sh, 0, 0, 64, 64); var d = x.getImageData(0, 0, 64, 64).data, r = 0, gg = 0, b = 0, n = 0; for (var k = 0; k < d.length; k += 4) { r += d[k]; gg += d[k + 1]; b += d[k + 2]; n++; } return [r / n / 255, gg / n / 255, b / n / 255]; }
          var s0 = avg(500, 0, 900, 30), m0 = avg(900, 300, 500, 26);
          skyM.uniforms.uC.value.setRGB(s0[0], s0[1], s0[2]); skyM.uniforms.uMist.value.setRGB(m0[0], m0[1], m0[2]); waterU.uMist.value.setRGB(m0[0], m0[1], m0[2]); } catch (er) {} };
      img.src = siteBase() + IMG;
      /* the lake: it mirrors the far view (the same picture, looked up as far above the horizon as you look below it), ripples, the mist far out */
      var waterM = new THREE.ShaderMaterial({ uniforms: waterU,
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: ['uniform sampler2D uMap; uniform float uT; uniform vec3 uMist; uniform vec3 uEye; varying vec3 vW;',
          'vec3 far(float az, float el){ float u = 0.5 + az / ' + ARC.toFixed(5) + '; float px = ' + X0 + '.0 + u * ' + (IW - X0) + '.0, row = ' + HY + '.0 - el * ' + PPR.toFixed(2) + ';',
          '  if (u < 0.02 || u > 0.98 || row < 6.0) return uMist; return texture2D(uMap, vec2(px / ' + IW + '.0, 1.0 - row / ' + IH + '.0)).rgb; }',
          'void main(){ vec3 d = vW - cameraPosition; float dist = length(d.xz), az = atan(d.x, -d.z), el = atan(-d.y, dist);',
          '  float rp = sin(vW.x * 1.7 + uT * 0.8) * sin(vW.z * 2.3 - uT * 0.6) + 0.5 * sin(vW.x * 5.1 - vW.z * 3.7 + uT * 1.4);',
          '  float k = 0.006 + 0.03 / (1.0 + dist * 0.08);',
          '  vec3 r = (far(az + rp * k * 0.6, el + rp * k) + far(az - rp * k * 0.4, el * 1.06 + 0.004)) * 0.5;',
          '  vec3 deep = vec3(0.20, 0.31, 0.40); float fr = pow(1.0 - clamp(el / 1.2, 0.0, 1.0), 3.0);',
          '  vec3 c = mix(deep, r * 0.92, 0.35 + 0.6 * fr); c += vec3(0.05) * smoothstep(0.75, 1.0, rp) * fr;',
          '  c = mix(c, uMist, smoothstep(70.0, 460.0, dist) * 0.92);',
          '  gl_FragColor = vec4(c, 1.0); }'].join('\n') });
      disp.push(waterM);
      var water = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 1, 1), waterM); water.rotation.x = -Math.PI / 2; water.position.set(0, -0.55, -300); holder.add(water); disp.push(water.geometry);
      /* the deck: boards running along the shore, a fascia down to the water, posts */
      var boardT = stoneTex('boards'); disp.push(boardT);
      var deckM = new THREE.MeshStandardMaterial({ map: boardT, roughness: 0.78, color: lin(0xd9b48a) }), woodD = new THREE.MeshStandardMaterial({ map: boardT, roughness: 0.85, color: lin(0x8a6a4a) }); disp.push(deckM, woodD);
      var bk = [E0[0] - AL[0] * 4.2, E0[1] - AL[1] * 4.2], sh = new THREE.Shape();
      [[-7.5, 4.6], [bk[0], 4.6], bk, E1, [-7.5, E1[1]]].forEach(function (q, k) { if (k) sh.lineTo(q[0], -q[1]); else sh.moveTo(q[0], -q[1]); });
      var dg = new THREE.ShapeGeometry(sh); dg.rotateX(-Math.PI / 2); var DP = dg.attributes.position, DU = dg.attributes.uv;
      for (i = 0; i < DP.count; i++) { var dx = DP.getX(i), dz = DP.getZ(i); DU.setXY(i, (dx * NW[0] + dz * NW[1]) / 1.2, (dx * AL[0] + dz * AL[1]) / 1.2); }
      var deck = new THREE.Mesh(dg, deckM); deck.receiveShadow = true; g.add(deck); disp.push(dg);
      function bx(m, x, y, z, w, h, d, ry) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); if (ry) k.rotation.y = ry; k.castShadow = k.receiveShadow = true; holder.add(k); return k; }
      var eA = Math.atan2(AL[0], AL[1]), eL = Math.hypot(E1[0] - bk[0], E1[1] - bk[1]);
      bx(woodD, (bk[0] + E1[0]) / 2 + NW[0] * 0.02, -0.22, (bk[1] + E1[1]) / 2 + NW[1] * 0.02, 0.06, 0.44, eL, eA);
      for (var s = -3; s < EL; s += 2.4) { var pp = [E0[0] + AL[0] * s + NW[0] * 0.12, E0[1] + AL[1] * s + NW[1] * 0.12]; var po = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.6, 10), woodD); po.position.set(pp[0], -0.6, pp[1]); holder.add(po); }
      /* the cabin's corner: a post, a beam, the eave overhead, glass along the wall, a planter */
      var beamM = new THREE.MeshStandardMaterial({ map: boardT, roughness: 0.7, color: lin(0xc39a68) }), glassM = new THREE.MeshStandardMaterial({ color: lin(0x2a3338), roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.82 }); disp.push(beamM, glassM);
      bx(beamM, -3.3, 1.6, -0.9, 0.3, 3.2, 0.3); bx(beamM, -3.3, 0.14, 1.6, 0.34, 0.28, 5.2);
      bx(glassM, -3.36, 1.6, 1.7, 0.03, 2.7, 5.0); bx(beamM, -3.3, 3.12, 1.6, 0.3, 0.2, 5.4);
      var eave = bx(woodD, -3.9, 3.42, 0.8, 3.4, 0.1, 9.0); eave.rotation.z = -0.3;
      for (i = 0; i < 6; i++) { var rf = bx(beamM, -3.9, 3.32, -3.2 + i * 1.5, 3.3, 0.12, 0.1); rf.rotation.z = -0.3; }
      bx(woodD, -2.85, 0.22, 2.9, 0.5, 0.44, 0.5);
      var leafM = new THREE.MeshLambertMaterial({ color: lin(0x3b6b34) }); disp.push(leafM);
      for (i = 0; i < 14; i++) { var lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1 + Math.random() * 0.08, 0), leafM); lf.position.set(-2.85 + (Math.random() - 0.5) * 0.4, 0.55 + Math.random() * 0.5, 2.9 + (Math.random() - 0.5) * 0.4); holder.add(lf); }
      /* a pletna out on the lake */
      var boat = new THREE.Group(), hullM = new THREE.MeshLambertMaterial({ color: lin(0xb8763a) }), canM = new THREE.MeshLambertMaterial({ color: lin(0xe9e2d0) }); disp.push(hullM, canM);
      var hull = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.55, 6.4, 12, 1, false, 0, Math.PI), hullM); hull.rotation.set(Math.PI / 2, 0, Math.PI / 2); hull.scale.set(1, 1, 0.55); boat.add(hull);
      var can = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 3.6, 12, 1, true, 0, Math.PI), canM); can.rotation.set(-Math.PI / 2, 0, Math.PI / 2); can.position.y = 1.15; can.scale.set(1, 1, 0.5); can.material.side = THREE.DoubleSide; boat.add(can);
      [-1.6, 1.6].forEach(function (x) { [-0.7, 0.7].forEach(function (z) { var p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), hullM); p.position.set(x, 0.6, z); boat.add(p); }); });
      boat.position.set(-30, -0.5, -78); holder.add(boat);
      /* light: a low morning sun from the left over the lake, a soft sky */
      var hemi = new THREE.HemisphereLight(0xeaf2fb, 0x8a7458, 0.85); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xffe6c0, 1.15); sun.position.set(-7, 5.5, -4); sun.target.position.set(0.5, 0, -1.5);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 0.5; sc.far = 30; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0xc9d9e6);
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] + 0.02, 0.5, T1[1] - 0.2], ry: -0.3 };
      return {
        id: 'bled-deck', name: 'Lake Bled · Lakeside Deck', group: g, holder: holder, far: 2400, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: -0.12, pitch: -0.05 }, startV: 2, bounds: [-1.6, -0.6, 1.4, 3.2],
        desk: { pos: EYE.slice(), look: [T1[0], 0.6, T1[1]] }, solids: [], areas: [[-1.6, -0.6, 1.4, 3.2]], credit: 'Lake Bled · lakeside deck — after the user\'s picture',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 1, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 9881 || e.uid > 9899; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function () {}, tick: function (t) { waterU.uT.value = t; boat.position.x = -30 + ((t * 0.35) % 120); boat.rotation.z = Math.sin(t * 0.7) * 0.015; },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; }
      };
    }
    SR.register({ id: 'bled-deck', name: 'Lake Bled · Lakeside Deck', zh: '布莱德湖 · 湖畔木平台', icon: '🛶', build: build });
  })();
  /* ───────── Hobbiton · the garden by the pond (2026-11-14, after the user's pictures) ─────────
     A hobbit's garden on the near bank: a round green door in a grassy mound on the left (plaster front, timber ring, a
     lit round window, a brick chimney, stepping stones), a low picket fence, flowers, pumpkins, reeds at the water, and a
     round oak table with the MacBook, a teapot and a lantern. The far view is the picture itself (the hill, its doors,
     the great trees) on a wide arc; the pond is real geometry that mirrors it and melts into the picture's own water.
     The lens and the look stay inside the picture (room.view). Everything else of the room waits in the backpack. */
  (function () {
    var IMG = 'scenic-environments/outdoor/hobbiton/backdrop.jpg', IW = 1500, IH = 1000, WL = 902, ARC = 90 * D2R, PPR = IW / ARC, WLE = 0.035, HY = WL - WLE * PPR, TOP = HY / PPR, LOW = (IH - 6 - HY) / PPR;
    var T1 = [0.8, -1.3], TY = 0.75, WY = -0.45, MC = [-4.6, -8.45];      // the table, its top, the water, the mound
    var ITEMS = [
      { kind: 'hob-table', title: '橡木圆桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 9901 },
      { kind: 'hob-stool', title: '三脚凳', p: [0.72, 0, -0.45], ry: 0.3, uid: 9902 }, { kind: 'hob-stool', title: '三脚凳', p: [1.72, 0, -1.5], ry: 1.1, uid: 9903 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0] - 0.08, TY, T1[1] + 0.05], ry: Math.atan2(-T1[0], 1.0 - T1[1]), uid: 9904 },
      { kind: 'tea-pot', title: '茶壶', p: [T1[0] + 0.27, TY, T1[1] - 0.14], ry: 0.6, uid: 9905 }, { kind: 'tea-cup', title: '茶杯', p: [T1[0] + 0.24, TY, T1[1] + 0.2], ry: 0.2, uid: 9906 },
      { kind: 'hob-lantern', title: '铜提灯', p: [T1[0] - 0.3, TY, T1[1] - 0.26], ry: 0.4, uid: 9907 },
      { kind: 'hob-pumpkin', title: '南瓜', p: [2.5, 0, -3.3], ry: 0.2, uid: 9908 }, { kind: 'hob-pumpkin', title: '南瓜', p: [2.95, 0, -3.05], ry: 1.4, uid: 9909 },
      { kind: 'hob-pumpkin', title: '南瓜', p: [-1.7, 0, -3.5], ry: 2.2, uid: 9910 },
      { kind: 'hob-house', title: '霍比特洞屋', p: [MC[0], 0, MC[1]], ry: Math.atan2(0.3 - MC[0], 1.0 - MC[1]), uid: 9911 }].concat(
      [[[1.3, -3.85], [3.9, -3.95]], [[3.9, -3.95], [6.5, -4.05]], [[6.6, -4.02], [9.1, -3.3]], [[-2.95, -4.2], [-0.45, -3.9]]].map(function (r, k) {
        return { kind: 'hob-fence', title: '木栅栏与花', p: [(r[0][0] + r[1][0]) / 2, 0, (r[0][1] + r[1][1]) / 2], ry: Math.atan2(-(r[1][1] - r[0][1]), r[1][0] - r[0][0]), uid: 9912 + k }; }));
    function sm(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
    function shore(x) { return -5.0 + 0.35 * Math.sin(x * 0.5) - 5.6 * sm((-1 - x) / 2); }   // the bank's edge: across in front, falling away on the left round the mound
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(25 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.97 - hh); return { y0: -Y, y1: Y, p0: -0.6, p1: Math.max(-0.4, TOP * 0.97 - hv) }; } };
    function grassTex() {
      var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'), i;
      x.fillStyle = '#7fa832'; x.fillRect(0, 0, 512, 512);
      for (i = 0; i < 90; i++) { x.fillStyle = 'rgba(' + (60 + Math.random() * 110 | 0) + ',' + (120 + Math.random() * 80 | 0) + ',' + (20 + Math.random() * 40 | 0) + ',.3)'; x.beginPath(); x.ellipse(Math.random() * 512, Math.random() * 512, 30 + Math.random() * 60, 20 + Math.random() * 40, Math.random() * 3, 0, 6.3); x.fill(); }
      for (i = 0; i < 5200; i++) { var gx = Math.random() * 512, gy = Math.random() * 512, l = 4 + Math.random() * 9;
        x.strokeStyle = 'rgba(' + (60 + Math.random() * 110 | 0) + ',' + (120 + Math.random() * 90 | 0) + ',' + (20 + Math.random() * 40 | 0) + ',' + (0.25 + Math.random() * 0.4) + ')';
        x.lineWidth = 1 + Math.random(); x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (Math.random() - 0.5) * 4, gy - l); x.stroke(); }
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
    }
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-hobbiton'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; disp.push(tex);
      /* the far view: the whole picture on an arc round where you stand, its waterline a little below the horizon; top and sides fade into the sky */
      var RB = 520, NA = 96, NE = 28, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = liveBackM({ tex: tex, IW: IW, IH: IH, HY: HY, alpha: 'smoothstep(0.0, 40.0, row) * smoothstep(0.0, 40.0, px) * smoothstep(' + IW + '.0, ' + (IW - 40) + '.0, px)',
        sky: 'step(row, ' + (WL - 40) + '.0) * smoothstep(0.02, 0.14, c.b - max(c.r, c.g))' }), BKU = backM.uniforms;
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the sky: the picture's own blue (read off its top and off the sky by the hill) */
      var skyM = liveSkyM(0.75);
      var sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyM); sky.renderOrder = -20; holder.add(sky); disp.push(skyM, sky.geometry);
      var img = new Image(); img.crossOrigin = 'anonymous'; img.onload = function () {
        try { var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d');
          function avg(sx, sy, sw, sh) { x.drawImage(img, sx, sy, sw, sh, 0, 0, 64, 64); var d = x.getImageData(0, 0, 64, 64).data, r = 0, gg = 0, b = 0, n = 0; for (var k = 0; k < d.length; k += 4) { r += d[k]; gg += d[k + 1]; b += d[k + 2]; n++; } return [r / n / 255, gg / n / 255, b / n / 255]; }
          var s0 = avg(700, 0, 700, 24), m0 = avg(1320, 380, 170, 50);
          skyM.uniforms.uC.value.setRGB(s0[0], s0[1], s0[2]); skyM.uniforms.uLow.value.setRGB(m0[0], m0[1], m0[2]); } catch (er) {} };
      img.src = siteBase() + IMG;
      /* the pond: it mirrors the far bank (the same picture, as far above its waterline as you look below it), ripples, and
         far out it thins away into the picture's own water */
      var waterU = { uMap: { value: tex }, uT: { value: 0 }, uN: { value: 0 } };
      var waterM = new THREE.ShaderMaterial({ uniforms: waterU, transparent: true, depthWrite: false,
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: ['uniform sampler2D uMap; uniform float uT; uniform float uN; varying vec3 vW;', NIGHT_GLSL,
          'vec3 far(float az, float el){ float u = clamp(0.5 + az / ' + ARC.toFixed(5) + ', 0.03, 0.97); float row = clamp(' + HY.toFixed(1) + ' - el * ' + PPR.toFixed(2) + ', 44.0, ' + (WL - 3) + '.0);',
          '  return texture2D(uMap, vec2(u, 1.0 - row / ' + IH + '.0)).rgb; }',
          'void main(){ vec3 d = vW - cameraPosition; float dist = length(d.xz), az = atan(d.x, -d.z), el = atan(-d.y, dist);',
          '  float rp = sin(vW.x * 1.9 + uT * 0.7) * sin(vW.z * 2.6 - uT * 0.5) + 0.5 * sin(vW.x * 5.3 - vW.z * 3.9 + uT * 1.3);',
          '  float k = 0.004 + 0.035 / (1.0 + dist * 0.12), e = el - ' + (2 * WLE).toFixed(3) + ';',
          '  vec3 r = (far(az + rp * k * 0.6, e + rp * k) + far(az - rp * k * 0.4, e * 1.05 + 0.003)) * 0.5;',
          '  vec3 deep = vec3(0.20, 0.25, 0.08); float fr = pow(1.0 - clamp(el / 1.2, 0.0, 1.0), 3.0);',
          '  vec3 c = mix(deep, r * 0.9, 0.4 + 0.55 * fr); c += vec3(0.06, 0.07, 0.05) * smoothstep(0.8, 1.0, rp) * fr;',
          '  c = mix(c, nightOf(c), uN); gl_FragColor = vec4(c, smoothstep(' + (WLE + 0.003).toFixed(3) + ', ' + (WLE + 0.03).toFixed(3) + ', el)); }'].join('\n') });
      disp.push(waterM);
      var water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 1, 1), waterM); water.rotation.x = -Math.PI / 2; water.position.set(0, WY, -60); water.renderOrder = -5; holder.add(water); disp.push(water.geometry);
      /* the near bank: turf, flat where you stand, rolling down into the water at its edge */
      var grassT = grassTex(); disp.push(grassT);
      var grassM = new THREE.MeshStandardMaterial({ map: grassT, roughness: 1, color: lin(0xe2eabc) }); disp.push(grassM);
      var NX = 140, NZ = 56, gg = new THREE.PlaneGeometry(1, 1, NX, NZ), GP = gg.attributes.position, GU = gg.attributes.uv;
      for (i = 0; i < GP.count; i++) {
        var u = GP.getX(i) + 0.5, v = GP.getY(i) + 0.5, gx = -42 + u * 84, gz = -15 + v * 26, dd = gz - shore(gx);
        var gy = dd > 1.3 ? 0 : -0.75 + 0.75 * sm((dd + 0.1) / 1.4);
        if (dd > 1.3) gy += 0.07 * sm((Math.hypot(gx - 0.2, gz - 0.6) - 4.5) / 4) * Math.sin(gx * 0.9) * Math.cos(gz * 0.7);
        GP.setXYZ(i, gx, gy, gz); GU.setXY(i, gx / 2.2, gz / 2.2);
      }
      gg.setIndex(Array.prototype.slice.call(gg.index.array).reverse()); gg.computeVertexNormals(); disp.push(gg);
      var ground = new THREE.Mesh(gg, grassM); ground.receiveShadow = true; g.add(ground);
      /* (the hobbit hole, the picket fence and its flowers are things of the layout now: hob-house, hob-fence) */
      var M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), C3 = new THREE.Color();
      var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(4711);
      var buM = new THREE.MeshLambertMaterial({ color: lin(0x3d7426) }), rdM = new THREE.MeshLambertMaterial({ color: 0xffffff }); disp.push(buM, rdM);
      var BU = [];
      [[11, -2.6, 1.1], [12.5, -1.4, 1.5], [-7.5, -2.5, 1.3], [-9.5, -0.5, 1.7]].forEach(function (b) {
        for (var k = 0; k < 9; k++) BU.push([b[0] + (rnd() - 0.5) * b[2] * 1.3, b[2] * (0.25 + rnd() * 0.55), b[1] + (rnd() - 0.5) * b[2] * 1.3, b[2] * (0.45 + rnd() * 0.3)]); });
      var bu2 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), buM, BU.length);
      BU.forEach(function (q, k) { M4.compose(V.set(q[0], q[1], q[2]), Q, SC.set(q[3], q[3] * 0.85, q[3])); bu2.setMatrixAt(k, M4); }); bu2.castShadow = bu2.receiveShadow = true; holder.add(bu2); disp.push(bu2.geometry);
      var RD = []; for (i = 0; i < 520; i++) { var rx = -12 + rnd() * 26, rz = shore(rx) + 0.35 + rnd() * 0.75; if (rx > -1.0 && rx < 1.1 && rnd() < 0.7) continue; RD.push([rx + (rnd() - 0.5) * 0.2, rz, 0.35 + rnd() * 0.6, rnd()]); }
      var rg = new THREE.ConeGeometry(0.022, 1, 4); rg.translate(0, 0.5, 0);
      var rd = new THREE.InstancedMesh(rg, rdM, RD.length), E3 = new THREE.Euler();
      RD.forEach(function (q, k) { Q.setFromEuler(E3.set((q[3] - 0.5) * 0.5, q[3] * 6, (Math.sin(k * 1.7)) * 0.25)); M4.compose(V.set(q[0], -0.42 + 0.3 * sm((q[1] - shore(q[0])) / 1.1), q[1]), Q, SC.set(1, q[2], 1)); rd.setMatrixAt(k, M4);
        rd.setColorAt(k, C3.setRGB(0.32 + q[3] * 0.3, 0.52 + q[3] * 0.22, 0.12).convertSRGBToLinear()); }); holder.add(rd); disp.push(rg);
      /* butterflies over the flower bed */
      var wgM = new THREE.MeshBasicMaterial({ color: 0xfff3b0, side: THREE.DoubleSide }), wg = new THREE.PlaneGeometry(0.05, 0.06); wg.translate(0.025, 0, 0); disp.push(wgM, wg);
      var flies = [[3.2, 0.7, -3.4], [4.6, 0.9, -3.5], [-1.8, 0.8, -3.6]].map(function (p, k) { var b = new THREE.Group(), l = new THREE.Mesh(wg, wgM), r = new THREE.Mesh(wg, wgM); r.scale.x = -1; b.add(l); b.add(r); b.userData = { p: p, l: l, r: r, k: k }; holder.add(b); return b; });
      /* fireflies, in the dark */
      var ffM = new THREE.MeshBasicMaterial({ color: 0xdcff7a }), ffG = new THREE.SphereGeometry(0.018, 6, 4); disp.push(ffM, ffG);
      var ffs = []; for (i = 0; i < 16; i++) { var ff = new THREE.Mesh(ffG, ffM); ff.userData = { x: -4 + rnd() * 9, z: -4.6 + rnd() * 3.6, y: 0.4 + rnd() * 0.9, o: rnd() * 20 }; ff.visible = false; holder.add(ff); ffs.push(ff); }
      /* light: a high afternoon sun from the left, as in the picture; the sky and the turf fill */
      var hemi = new THREE.HemisphereLight(0xdcecff, 0x7f9a4a, 0.8); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xfff2d8, 1.25); sun.position.set(-8, 12, 1); sun.target.position.set(-1.5, 0, -4);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 0.5; sc.far = 40; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0x8fbde8);
      var NL = nightLights(hemi, sun), TM = liveTime(function (n) { BKU.uN.value = n; waterU.uN.value = n; skyM.uniforms.uN.value = n; flies.forEach(function (f) { f.visible = n < 0.5; }); ffs.forEach(function (f) { f.visible = n > 0.5; }); NL(n); });
      back.onBeforeRender = function (r, s, cam) { window.SpatialAmbPan = { night: BKU.uN.value > 0.6 }; };
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] - 0.34, TY, T1[1] + 0.2], ry: -0.3 };
      var B = [-2.0, -0.6, 2.0, 3.2];
      return {
        id: 'hobbiton', name: 'Hobbiton · Garden by the Pond', group: g, holder: holder, far: 2400, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: -0.08, pitch: -0.06 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Hobbiton · the garden by the pond — after the user\'s pictures',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 2, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 9901 || e.uid > 9919; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { TM.set(m); }, tick: function (t) { waterU.uT.value = t; BKU.uT.value = t; skyM.uniforms.uT.value = t; TM.step();
          ffs.forEach(function (f) { var u = f.userData; f.position.set(u.x + Math.sin(t * 0.3 + u.o) * 0.6, u.y + Math.sin(t * 0.7 + u.o * 2) * 0.2, u.z + Math.cos(t * 0.25 + u.o) * 0.5); f.scale.setScalar(0.5 + 0.5 * Math.max(0, Math.sin(t * 1.3 + u.o * 3))); });
          flies.forEach(function (b) { var u = b.userData, a = t * 0.5 + u.k * 2.1; b.position.set(u.p[0] + Math.sin(a) * 0.9, u.p[1] + Math.sin(a * 2.3) * 0.18, u.p[2] + Math.cos(a * 1.3) * 0.35); b.rotation.y = a * 1.3; var f = Math.sin(t * 16 + u.k) * 1.0; u.l.rotation.y = -f; u.r.rotation.y = f; }); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'hobbiton', name: 'Hobbiton · Garden by the Pond', zh: '霍比屯 · 池塘边的花园', icon: '🚪', build: build });
  })();
  /* ───────── Cambridge · the Backs by the Cam (2026-11-14, after the user's picture) ─────────
     The near bank of the river, on the grass behind an iron estate fence: a garden table with the MacBook, tea, books and
     a straw boater. The river runs away to the far left towards the bridge; across it a stone edge, a grass bank, the
     sandy path and the great lawn — and beyond the lawn the picture itself (Clare, King's College Chapel, the sky), the
     people painted out of it. One punt, empty, lies moored by the near bank. The water mirrors the far view.
     The lens and the look stay inside the picture (room.view). Everything else of the room waits in the backpack. */
  (function () {
    var IMG = 'scenic-environments/outdoor/cambridge-backs/backdrop.jpg', IW = 1500, IH = 660, HY = 588, ARC = 90 * D2R, PPR = IW / ARC, TOP = HY / PPR, LOW = (IH - 4 - HY) / PPR;
    var RA = -35 * D2R, Dv = [Math.sin(RA), -Math.cos(RA)], Nv = [Math.cos(RA), Math.sin(RA)], O = [4 * Nv[0], 1.0 + 4 * Nv[1]], RW = 16, WY = -0.5;   // the river: along Dv, across Nv, 4 m from where you stand, 16 m wide
    function W(t, s) { return [O[0] + Dv[0] * t + Nv[0] * s, O[1] + Dv[1] * t + Nv[1] * s]; }
    var T1 = [-0.55, -1.3], TY = 0.75, ITEMS = [
      { kind: 'out-wood-table', title: '花园木桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 9921 },
      { kind: 'out-wood-chair', title: '木椅', p: [T1[0] + 0.05, 0, T1[1] + 0.78], ry: Math.PI, uid: 9922 }, { kind: 'out-wood-chair', title: '木椅', p: [T1[0] - 1.05, 0, T1[1] - 0.05], ry: Math.PI / 2, uid: 9923 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0] + 0.1, TY, T1[1] + 0.05], ry: Math.atan2(-(T1[0] + 0.1), 1.0 - T1[1]), uid: 9924 },
      { kind: 'tea-pot', title: '茶壶', p: [T1[0] - 0.42, TY, T1[1] - 0.17], ry: 0.6, uid: 9925 }, { kind: 'tea-cup', title: '茶杯', p: [T1[0] + 0.46, TY, T1[1] + 0.18], ry: 0.2, uid: 9926 },
      { kind: 'cam-books', title: '一摞书', p: [T1[0] - 0.4, TY, T1[1] + 0.16], ry: 0.25, uid: 9927 }, { kind: 'cam-boater', title: '草编平顶帽', p: [T1[0] + 0.42, TY, T1[1] - 0.16], ry: 0.5, uid: 9928 },
      { kind: 'hob-lantern', title: '铜提灯', p: [T1[0] + 0.14, TY, T1[1] - 0.24], ry: 0.3, uid: 9929 },
      { kind: 'cam-punt', title: '撑篙船', p: [W(2.6, 1.5)[0], WY - 0.04, W(2.6, 1.5)[1]], ry: Math.atan2(Dv[0], Dv[1]), uid: 9930 }];
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(25 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.97 - hh); return { y0: -Y, y1: Y, p0: -0.6, p1: Math.max(-0.4, TOP * 0.97 - hv) }; } };
    function lawnTex(stripes) {
      var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'), i;
      x.fillStyle = '#5f9230'; x.fillRect(0, 0, 512, 512);
      for (i = 0; i < 70; i++) { x.fillStyle = 'rgba(' + (50 + Math.random() * 90 | 0) + ',' + (110 + Math.random() * 70 | 0) + ',' + (20 + Math.random() * 30 | 0) + ',.28)'; x.beginPath(); x.ellipse(Math.random() * 512, Math.random() * 512, 25 + Math.random() * 60, 18 + Math.random() * 40, Math.random() * 3, 0, 6.3); x.fill(); }
      if (stripes) for (i = 0; i < 4; i++) { x.fillStyle = 'rgba(150,200,70,.35)'; x.fillRect(0, i * 128, 512, 64); }
      for (i = 0; i < 4200; i++) { var gx = Math.random() * 512, gy = Math.random() * 512;
        x.strokeStyle = 'rgba(' + (60 + Math.random() * 90 | 0) + ',' + (120 + Math.random() * 80 | 0) + ',' + (20 + Math.random() * 40 | 0) + ',' + (0.18 + Math.random() * 0.3) + ')';
        x.lineWidth = 1 + Math.random(); x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (Math.random() - 0.5) * 3, gy - 3 - Math.random() * 7); x.stroke(); }
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
    }
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-cambridge-backs'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; disp.push(tex);
      /* the far view: the picture above the lawn's far edge, on an arc; top and sides fade into the sky */
      var RB = 1100, NA = 96, NE = 24, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = liveBackM({ tex: tex, IW: IW, IH: IH, HY: HY, alpha: 'smoothstep(0.0, 46.0, row) * smoothstep(0.0, 40.0, px) * smoothstep(' + IW + '.0, ' + (IW - 40) + '.0, px)',
        sky: 'step(row, 560.0) * smoothstep(0.02, 0.14, c.b - max(c.r, c.g))', LT: 0.9,
        lights: 'step(430.0, row) * step(row, 584.0) * smoothstep(0.26, 0.12, lum) * step(0.27, u) * (1.0 - step(0.735, u) * step(u, 0.8))' }), BU = backM.uniforms;   // in the dark some of the college windows are lit
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      var skyM = liveSkyM(0.55);
      var sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), skyM); sky.renderOrder = -20; holder.add(sky); disp.push(skyM, sky.geometry);
      var img = new Image(); img.crossOrigin = 'anonymous'; img.onload = function () {
        try { var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d');
          function avg(sx, sy, sw, sh) { x.drawImage(img, sx, sy, sw, sh, 0, 0, 64, 64); var d = x.getImageData(0, 0, 64, 64).data, r = 0, gg = 0, b = 0, n = 0; for (var k = 0; k < d.length; k += 4) { r += d[k]; gg += d[k + 1]; b += d[k + 2]; n++; } return [r / n / 255, gg / n / 255, b / n / 255]; }
          var s0 = avg(880, 6, 220, 50), m0 = avg(320, 450, 70, 40);
          skyM.uniforms.uC.value.setRGB(s0[0], s0[1], s0[2]); skyM.uniforms.uLow.value.setRGB(m0[0], m0[1], m0[2]); } catch (er) {} };
      img.src = siteBase() + IMG;
      /* the river: blue under the sky, the far view mirrored in it, ripples */
      var waterU = { uMap: { value: tex }, uT: { value: 0 }, uN: { value: 0 } };
      var waterM = new THREE.ShaderMaterial({ uniforms: waterU,
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: ['uniform sampler2D uMap; uniform float uT; uniform float uN; varying vec3 vW;', NIGHT_GLSL,
          'vec3 far(float az, float el){ float u = clamp(0.5 + az / ' + ARC.toFixed(5) + ', 0.03, 0.97); float row = clamp(' + HY + '.0 - el * ' + PPR.toFixed(2) + ', 50.0, ' + (HY - 3) + '.0);',
          '  return texture2D(uMap, vec2(u, 1.0 - row / ' + IH + '.0)).rgb; }',
          'void main(){ vec3 d = vW - cameraPosition; float dist = length(d.xz), az = atan(d.x, -d.z), el = atan(-d.y, dist);',
          '  float rp = sin(vW.x * 2.3 + uT * 0.9) * sin(vW.z * 3.1 - uT * 0.7) + 0.6 * sin(vW.x * 6.1 - vW.z * 4.3 + uT * 1.6) + 0.3 * sin(vW.x * 11.0 + vW.z * 9.0 - uT * 2.2);',
          '  float k = 0.006 + 0.05 / (1.0 + dist * 0.1);',
          '  vec3 r = (far(az + rp * k * 0.6, el + rp * k) + far(az - rp * k * 0.4, el * 1.06 + 0.004)) * 0.5;',
          '  vec3 deep = vec3(0.10, 0.19, 0.33); float fr = pow(1.0 - clamp(el / 1.2, 0.0, 1.0), 3.0);',
          '  vec3 c = mix(deep, r * 0.85, 0.22 + 0.6 * fr); c += vec3(0.10, 0.13, 0.16) * smoothstep(0.9, 1.5, rp) * fr;',
          '  c = mix(c, nightOf(c), uN); gl_FragColor = vec4(c, 1.0); }'].join('\n') });
      disp.push(waterM);
      var water = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400, 1, 1), waterM); water.rotation.x = -Math.PI / 2; water.position.set(-300, WY, -500); holder.add(water); disp.push(water.geometry);
      /* the banks, laid out along the river: [t, s, y] corners */
      function quad(m, c, uk, shadow) {
        var gq = new THREE.BufferGeometry(), p = [], u = [];
        c.forEach(function (q) { var w = W(q[0], q[1]); p.push(w[0], q[2], w[1]); u.push(q[0] / uk, (q[1] + q[2] * 0.999) / uk); });
        gq.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gq.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); gq.setIndex([0, 1, 2, 0, 2, 3]); gq.computeVertexNormals();
        var N = gq.attributes.normal; if (N.getY(0) < -0.01) { gq.setIndex([0, 2, 1, 0, 3, 2]); gq.computeVertexNormals(); }
        var k = new THREE.Mesh(gq, m); k.receiveShadow = shadow !== false; holder.add(k); disp.push(gq); return k;
      }
      var nearT = lawnTex(false), farT = lawnTex(true), stT = stoneTex('dressed'); disp.push(nearT, farT, stT);
      var nearM = new THREE.MeshStandardMaterial({ map: nearT, roughness: 1, color: lin(0xcdd6a8), side: THREE.DoubleSide }), farM = new THREE.MeshStandardMaterial({ map: farT, roughness: 1, color: lin(0xd6dfae), side: THREE.DoubleSide }),
        stM = new THREE.MeshStandardMaterial({ map: stT, roughness: 0.95, color: lin(0xb3a990), side: THREE.DoubleSide }), sandM = new THREE.MeshStandardMaterial({ color: lin(0xd9b97e), roughness: 1, side: THREE.DoubleSide });
      disp.push(nearM, farM, stM, sandM);
      var TA = -400, TB = 1000, FL = 0.85;
      quad(nearM, [[TA, -500, 0], [TB, -500, 0], [TB, 0, 0], [TA, 0, 0]], 2.4);
      quad(stM, [[TA, 0, 0.001], [TB, 0, 0.001], [TB, 0.28, 0.001], [TA, 0.28, 0.001]], 1.6); quad(stM, [[TA, 0.28, 0], [TB, 0.28, 0], [TB, 0.28, WY - 0.2], [TA, 0.28, WY - 0.2]], 1.6);
      quad(stM, [[TA, RW, WY - 0.2], [TB, RW, WY - 0.2], [TB, RW, 0.15], [TA, RW, 0.15]], 1.6); quad(stM, [[TA, RW, 0.15], [TB, RW, 0.15], [TB, RW + 0.4, 0.15], [TA, RW + 0.4, 0.15]], 1.6);
      quad(farM, [[TA, RW + 0.4, 0.15], [TB, RW + 0.4, 0.15], [TB, RW + 4.6, FL], [TA, RW + 4.6, FL]], 3.2);
      quad(farM, [[TA, RW + 4.6, FL], [TB, RW + 4.6, FL], [TB, 1200, FL], [TA, 1200, FL]], 6.4);
      quad(sandM, [[TA, RW + 5.6, FL + 0.006], [TB, RW + 5.6, FL + 0.006], [TB, RW + 7.3, FL + 0.006], [TA, RW + 7.3, FL + 0.006]], 3);
      /* the iron estate fence along the near bank */
      var ironM = new THREE.MeshStandardMaterial({ color: lin(0x23262a), roughness: 0.6, metalness: 0.6 }); disp.push(ironM);
      var FA = Math.atan2(Dv[0], Dv[1]), F0 = 6.4, F1 = 52, PN = Math.round((F1 - F0) / 2.2), posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.86, 0.01), ironM, PN + 1), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), FA), V = new THREE.Vector3(), SC = new THREE.Vector3(1, 1, 1);
      for (i = 0; i <= PN; i++) { var fp = W(F0 + (F1 - F0) * i / PN, -1.0); M4.compose(V.set(fp[0], 0.43, fp[1]), Q, SC); posts.setMatrixAt(i, M4); }
      posts.castShadow = true; holder.add(posts); disp.push(posts.geometry);
      var fm = W((F0 + F1) / 2, -1.0); [0.18, 0.38, 0.58, 0.72, 0.85].forEach(function (h, k) { var w = new THREE.Mesh(new THREE.BoxGeometry(k === 4 ? 0.018 : 0.008, k === 4 ? 0.018 : 0.008, F1 - F0), ironM); w.position.set(fm[0], h, fm[1]); w.rotation.y = FA; w.castShadow = true; holder.add(w); });
      /* (the punt is a thing of the layout now: cam-punt) */
      var var1 = new THREE.MeshStandardMaterial({ color: lin(0x9a5526), roughness: 0.45 }); disp.push(var1);
      var mp = W(6.4, 0.5), post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.5, 10), var1); post.position.set(mp[0], WY + 0.35, mp[1]); post.castShadow = true; holder.add(post);
      /* light: the afternoon sun high on the left, as in the picture */
      var hemi = new THREE.HemisphereLight(0xd8eaff, 0x86a050, 0.8); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xfff4de, 1.25); sun.position.set(-7, 12, 5); sun.target.position.set(1, 0, -3);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 0.5; sc.far = 40; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0x7fb4ea);
      var NL = nightLights(hemi, sun), TM = liveTime(function (n) { BU.uN.value = n; waterU.uN.value = n; skyM.uniforms.uN.value = n; NL(n); });
      back.onBeforeRender = function (r, s, cam) { window.SpatialAmbPan = { night: BU.uN.value > 0.6 }; };
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] - 0.12, TY, T1[1] - 0.22], ry: -0.3 };
      var B = [-2.2, -0.4, 1.4, 3.2];
      return {
        id: 'cambridge-backs', name: 'Cambridge · The Backs', group: g, holder: holder, far: 4000, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: 0, pitch: -0.06 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Cambridge · the Backs by the Cam — after the user\'s picture',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 3, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 9921 || e.uid > 9939; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { TM.set(m); }, tick: function (t) { waterU.uT.value = t; BU.uT.value = t; skyM.uniforms.uT.value = t; TM.step(); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'cambridge-backs', name: 'Cambridge · The Backs', zh: '剑桥 · 康河后园', icon: '🎓', build: build });
  })();
  /* ───────── Santorini · a terrace above Oia (2026-11-14, after the user's panorama) ─────────
     A whitewashed terrace with a low rounded parapet, high over the caldera: a small white table with the MacBook and a
     coffee, two blue taverna chairs, bougainvillea in terracotta pots. Everything beyond the parapet is the panorama
     itself (the blue domes, the white town, the sea, the islands, the sun in the cloud) on a wide arc — 150° of it, so
     you can turn a long way. The lens and the look stay inside the picture (room.view). The rest of the room waits in the backpack. */
  (function () {
    var IMG = 'scenic-environments/outdoor/santorini-oia/backdrop.jpg', IW = 2906, IH = 1032, HY = 501, ARC = 150 * D2R, PPR = IW / ARC, TOP = HY / PPR, LOW = (IH - 2 - HY) / PPR;
    var T1 = [0.75, -0.75], TY = 0.72, RT = 3.2, ITEMS = [
      { kind: 'san-table', title: '白色小圆桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 9941 },
      { kind: 'san-chair', title: '蓝色木椅', p: [T1[0] - 0.05, 0, T1[1] + 0.72], ry: Math.PI, uid: 9942 }, { kind: 'san-chair', title: '蓝色木椅', p: [T1[0] + 0.78, 0, T1[1] - 0.1], ry: -Math.PI / 2 - 0.3, uid: 9943 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0] - 0.05, TY, T1[1] + 0.02], ry: Math.atan2(-T1[0], 1.0 - T1[1]), uid: 9944 },
      { kind: 'out-coffee', title: '咖啡杯', p: [T1[0] + 0.25, TY, T1[1] + 0.14], ry: 0.5, uid: 9945 },
      { kind: 'hob-lantern', title: '铜提灯', p: [T1[0] + 0.2, TY, T1[1] - 0.2], ry: 0.3, uid: 9946 },
      { kind: 'san-bougainvillea', title: '三角梅盆栽', p: [-1.7, 0, -1.55], ry: 0, uid: 9947 }, { kind: 'san-bougainvillea', title: '三角梅盆栽', p: [2.05, 0, -1.2], ry: 1.3, uid: 9948 }, { kind: 'san-bougainvillea', title: '三角梅盆栽', p: [-2.75, 0, -0.2], ry: 2.6, uid: 9949 }];
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(24 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.98 - hh), up = TOP * 0.98 - hv; return { y0: -Y, y1: Y, p0: Math.min(-0.5, up), p1: up }; } };
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-santorini-oia'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; disp.push(tex);
      /* the panorama: the whole picture on an arc round where you stand, its sea horizon at eye level */
      var RB = 900, NA = 120, NE = 32, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = liveBackM({ tex: tex, IW: IW, IH: IH, HY: HY, K: 1.0, G: 0.07,
        water: 'step(' + (HY + 4) + '.0, row) * smoothstep(0.03, 0.12, c0.b - c0.r * 1.25) * (1.0 - step(length(vec2((u - 0.553) / 0.085, (row - 836.0) / 195.0)), 1.0)) * (1.0 - step(length(vec2((u - 0.427) / 0.03, (row - 700.0) / 62.0)), 1.0))',   // the sea, not the blue domes
        sky: 'step(row, ' + (HY - 8) + '.0) * smoothstep(0.0, 0.1, c.b - c.r * 1.15)', LT: 0.9,
        lights: 'smoothstep(0.72, 0.88, lum) * ((u < 0.25 || u > 0.7) ? step(270.0, row) : step(' + (HY + 50) + '.0, row)) * (1.0 - step(0.26, u) * step(u, 0.5) * step(row, 870.0))' }), BU = backM.uniforms;   // in the dark the town's lights come on
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the terrace: whitewash underfoot, a low rounded parapet round the front, the wall dropping away below it */
      var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d');
      x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 512, 512);
      for (i = 0; i < 260; i++) { x.fillStyle = 'rgba(' + (200 + Math.random() * 40 | 0) + ',' + (198 + Math.random() * 40 | 0) + ',' + (190 + Math.random() * 40 | 0) + ',.16)'; x.beginPath(); x.ellipse(Math.random() * 512, Math.random() * 512, 10 + Math.random() * 50, 8 + Math.random() * 30, Math.random() * 3, 0, 6.3); x.fill(); }
      for (i = 0; i < 30; i++) { x.strokeStyle = 'rgba(150,145,135,.12)'; x.beginPath(); var cx = Math.random() * 512, cy = Math.random() * 512; x.moveTo(cx, cy); x.lineTo(cx + (Math.random() - 0.5) * 120, cy + (Math.random() - 0.5) * 120); x.stroke(); }
      var wT = new THREE.CanvasTexture(c); wT.encoding = THREE.sRGBEncoding; wT.wrapS = wT.wrapT = THREE.RepeatWrapping; wT.repeat.set(3, 3); wT.anisotropy = 8; disp.push(wT);
      var whM = new THREE.MeshStandardMaterial({ map: wT, roughness: 0.95, color: lin(0xf6f3ec) }), whS = new THREE.MeshStandardMaterial({ roughness: 0.95, color: lin(0xf3f0e8), side: THREE.DoubleSide }); disp.push(whM, whS);
      var fgT = stoneTex('flags'); fgT.repeat.set(3.2, 3.2); disp.push(fgT); var flM = new THREE.MeshStandardMaterial({ map: fgT, roughness: 0.95, color: lin(0xfff8ea) }); disp.push(flM);
      var fl = new THREE.Mesh(new THREE.CircleGeometry(RT + 0.05, 72), flM); fl.rotation.x = -Math.PI / 2; fl.position.set(EYE[0], 0, EYE[2]); fl.receiveShadow = true; g.add(fl); disp.push(fl.geometry);
      var bk = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), flM); bk.rotation.x = -Math.PI / 2; bk.position.set(0, -0.001, EYE[2] + 5); bk.receiveShadow = true; g.add(bk); disp.push(bk.geometry);
      var pr = [[RT, 0], [RT, 0.26], [RT + 0.03, 0.32], [RT + 0.09, 0.355], [RT + 0.17, 0.355], [RT + 0.23, 0.32], [RT + 0.26, 0.26], [RT + 0.26, -6]].map(function (q) { return new THREE.Vector2(q[0], q[1]); });
      var par = new THREE.Mesh(new THREE.LatheGeometry(pr, 96, Math.PI - 105 * D2R, 210 * D2R), whS); par.position.set(EYE[0], 0, EYE[2]); par.castShadow = par.receiveShadow = true; holder.add(par); disp.push(par.geometry);
      [-1, 1].forEach(function (sd) {                                                                   // where the parapet ends: a square pier each side, a blue pot on it
        var a = sd * 105 * D2R, px = EYE[0] + Math.sin(a) * (RT + 0.13), pz = EYE[2] - Math.cos(a) * (RT + 0.13);
        var pier = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.7, 0.5), whS); pier.position.set(px, 0.25, pz); pier.rotation.y = -a; pier.castShadow = true; holder.add(pier); });
      /* (the bougainvillea pots are things of the layout now: san-bougainvillea) */
      /* light: the bright Aegean day; the sun where the picture has it, ahead on the left, so shadows fall towards you */
      var hemi = new THREE.HemisphereLight(0xeaf3ff, 0xd8d2c4, 0.95); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xfff3dc, 1.05); sun.position.set(-3.2, 5.2, -7.5); sun.target.position.set(0.3, 0, -0.5);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 0.5; sc.far = 30; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0x2f6fc0);
      var NL = nightLights(hemi, sun), TM = liveTime(function (n) { BU.uN.value = n; NL(n); });
      back.onBeforeRender = function (r, s, cam) { window.SpatialAmbPan = { night: BU.uN.value > 0.6 }; };
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] - 0.26, TY, T1[1] - 0.14], ry: -0.3 };
      var B = [-1.8, -0.9, 1.8, 3.0];
      return {
        id: 'santorini-oia', name: 'Santorini · Terrace above Oia', group: g, holder: holder, far: 3000, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: 0, pitch: -0.12 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Santorini · a terrace above Oia — after the user\'s panorama',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 3, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 9941 || e.uid > 9959; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { TM.set(m); }, tick: function (t) { BU.uT.value = t; TM.step(); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'santorini-oia', name: 'Santorini · Terrace above Oia', zh: '圣托里尼 · 伊亚露台', icon: '⛪', build: build });
  })();
  /* ───────── Lauterbrunnen · a chalet balcony over the valley (2026-11-14, after the user's picture) ─────────
     A timber balcony high above the village: boards underfoot, a low rail with clear glass under it so nothing stands in
     the view, window boxes of red geraniums along the edge, a wooden table with the MacBook, a coffee and a cowbell.
     Everything beyond the rail is the picture itself (the cliffs, the Staubbach fall, the snow at the head of the valley,
     the village and the river below) on an arc — you look down into it. The lens and the look stay inside the picture
     (room.view). The rest of the room waits in the backpack. */
  (function () {
    var IMG = 'scenic-environments/outdoor/lauterbrunnen/backdrop.jpg', IW = 2048, IH = 1152, HY = 410, ARC = 100 * D2R, PPR = IW / ARC, TOP = HY / PPR, LOW = (IH - 2 - HY) / PPR;
    var T1 = [0.3, -0.9], TY = 0.75, ZF = -1.75, ITEMS = [
      { kind: 'out-wood-table', title: '木桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 9961 }, { kind: 'out-wood-chair', title: '木椅', p: [T1[0], 0, T1[1] + 0.62], ry: Math.PI, uid: 9962 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0], TY, T1[1] + 0.05], ry: 0, uid: 9963 }, { kind: 'out-coffee', title: '咖啡杯', p: [T1[0] + 0.42, TY, T1[1] + 0.12], ry: 0.4, uid: 9964 },
      { kind: 'swiss-bell', title: '牛铃', p: [T1[0] - 0.42, TY, T1[1] + 0.02], ry: -0.3, uid: 9965 }].concat(
      [-4.5, -2.7, -1.35, 2.25, 3.6, 5.4].map(function (cx, k) { return { kind: 'swiss-flowerbox', title: '天竺葵花箱', p: [cx, 0, ZF + 0.22], ry: 0, uid: 9966 + k }; }));
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(24 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.98 - hh), up = TOP * 0.98 - hv; return { y0: -Y, y1: Y, p0: Math.min(-0.5, up), p1: up }; } };
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-lauterbrunnen'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; disp.push(tex);
      var RB = 900, NA = 96, NE = 40, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = liveBackM({ tex: tex, IW: IW, IH: IH, HY: HY, LT: 0.9,
        /* the Staubbach falls: the white of it streams down; low cloud drifts through the valley */
        extra: '  { float l1 = dot(c, vec3(0.333)); float wf = smoothstep(0.735, 0.755, u) * (1.0 - smoothstep(0.785, 0.805, u)) * (1.0 - smoothstep(430.0, 500.0, row)) * smoothstep(0.5, 0.75, l1);' +
          ' c += wf * 0.2 * (vn(vec2(u * 900.0, row * 0.035 - uT * 2.2)) - 0.45);' +
          ' float ws = vn(vec2(u * 5.0 - uT * 0.01, row * 0.006)) * vn(vec2(u * 11.0 + uT * 0.006, row * 0.012 + 3.0)); c = mix(c, vec3(0.93, 0.95, 0.97), smoothstep(250.0, 380.0, row) * (1.0 - smoothstep(480.0, 640.0, row)) * smoothstep(0.3, 0.62, ws) * 0.5); }',
        sky: 'step(row, 185.0) * smoothstep(0.62, 0.8, lum) * step(0.28, u) * step(u, 0.62)',
        lights: 'step(560.0, row) * step(row, 1040.0) * smoothstep(0.12, 0.3, lum) * max(smoothstep(0.0, 0.06, c.r - c.g * 0.97), smoothstep(0.7, 0.85, lum))' }), BU = backM.uniforms;   // in the dark the village's lights come on
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the balcony: boards, a fascia, a low rail on slim posts with clear glass under it */
      var bT = stoneTex('boards'); bT.repeat.set(7, 4); disp.push(bT); var sT = stoneTex('boards'); sT.repeat.set(1, 6); disp.push(sT);
      var deckM = new THREE.MeshStandardMaterial({ map: bT, roughness: 0.82, color: lin(0xc9a074) }), darkM = new THREE.MeshStandardMaterial({ map: sT, roughness: 0.8, color: lin(0x7a5234) }),
        glassM = new THREE.MeshStandardMaterial({ color: 0xeaf4f8, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.1, depthWrite: false }); disp.push(deckM, darkM, glassM);
      function bx(m, x, y, z, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; holder.add(k); return k; }
      var HW = 7.5, deck = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, 8), deckM); deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0, ZF + 4); deck.receiveShadow = true; g.add(deck); disp.push(deck.geometry);
      bx(darkM, 0, -0.5, ZF - 0.04, HW * 2, 1.0, 0.08);
      bx(darkM, 0, 0.38, ZF + 0.05, HW * 2, 0.05, 0.09); bx(darkM, 0, 0.03, ZF + 0.05, HW * 2, 0.06, 0.07);
      var gl = bx(glassM, 0, 0.2, ZF + 0.05, HW * 2, 0.3, 0.012); gl.castShadow = false;
      for (i = -4; i <= 4; i++) bx(darkM, i * 1.8 + 0.9, 0.2, ZF + 0.05, 0.05, 0.36, 0.05);
      /* (the window boxes of geraniums are things of the layout now: swiss-flowerbox) */
      /* light: a soft bright day under high cloud, as in the picture */
      var hemi = new THREE.HemisphereLight(0xf2f6ff, 0x9a8a6c, 0.95); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xfff6e6, 0.9); sun.position.set(4, 8, 3); sun.target.position.set(0, 0, -0.8);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 0.5; sc.far = 30; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0xcfdde8);
      var NL = nightLights(hemi, sun), TM = liveTime(function (n) { BU.uN.value = n; NL(n); });
      back.onBeforeRender = function (r, s, cam) { fv.set(140, 40, -270).applyMatrix4(cam.matrixWorldInverse); window.SpatialAmbPan = { fall: Math.max(-1, Math.min(1, fv.x / fv.length() * 1.4)), gain: fv.z > 0 ? 0.55 : 1, night: BU.uN.value > 0.6 }; };
      var fv = new THREE.Vector3();
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] + 0.36, TY, T1[1] - 0.2], ry: -0.3 };
      var B = [-2.6, -0.2, 2.6, 3.4];
      return {
        id: 'lauterbrunnen', name: 'Lauterbrunnen · Chalet Balcony', group: g, holder: holder, far: 3000, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: 0, pitch: -0.16 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Lauterbrunnen · a chalet balcony over the valley — after the user\'s picture',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 2, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 9961 || e.uid > 9979; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { TM.set(m); }, tick: function (t) { BU.uT.value = t; TM.step(); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'lauterbrunnen', name: 'Lauterbrunnen · Chalet Balcony', zh: '劳特布龙嫩 · 木屋阳台', icon: '🏔', build: build });
  })();
  /* ───────── Maroon Bells · a deck on the lake shore (2026-11-14, after the user's picture) ─────────
     A timber platform at the water's edge in autumn: boards underfoot, no rail — only two mooring posts and a rope —
     a wooden table with the MacBook, a coffee and a lantern, a lounge chair turned to the lake, aspen leaves blown onto
     the boards. Everything beyond the edge is the picture itself (the snow peaks, the gold aspens, the still lake and the
     mountains mirrored in it) on an arc. The lens and the look stay inside the picture (room.view). */
  (function () {
    var IMG = 'scenic-environments/outdoor/maroon-bells/backdrop.jpg', IW = 2000, IH = 1205, HY = 640, ARC = 100 * D2R, PPR = IW / ARC, TOP = HY / PPR, LOW = (IH - 2 - HY) / PPR;
    var T1 = [0.45, -0.9], TY = 0.75, ZF = -1.75, ITEMS = [
      { kind: 'out-wood-table', title: '木桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 9981 }, { kind: 'out-wood-chair', title: '木椅', p: [T1[0], 0, T1[1] + 0.62], ry: Math.PI, uid: 9982 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0], TY, T1[1] + 0.05], ry: 0, uid: 9983 }, { kind: 'out-coffee', title: '咖啡杯', p: [T1[0] + 0.42, TY, T1[1] + 0.12], ry: 0.4, uid: 9984 },
      { kind: 'hob-lantern', title: '铜提灯', p: [T1[0] - 0.44, TY, T1[1] - 0.05], ry: 0.3, uid: 9985 },
      { kind: 'deck-lounge', title: '湖畔休闲椅', p: [-1.75, 0, -0.75], ry: Math.PI - 0.35, uid: 9986 }];
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(24 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.98 - hh), up = TOP * 0.98 - hv; return { y0: -Y, y1: Y, p0: Math.min(-0.5, up), p1: up }; } };
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-maroon-bells'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; disp.push(tex);
      var RB = 900, NA = 96, NE = 40, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = liveBackM({ tex: tex, IW: IW, IH: IH, HY: HY, K: 0.75, G: 0.02,
        water: 'smoothstep(' + (HY + 6) + '.0, ' + (HY + 44) + '.0, row)',
        sky: 'step(row, ' + (HY - 60) + '.0) * smoothstep(0.2, 0.34, c.b - max(c.r, c.g))' }), BU = backM.uniforms;
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the platform: weathered boards to the water's edge, an edge beam, two mooring posts and a rope between them */
      var bT = stoneTex('boards'); bT.repeat.set(7, 4); disp.push(bT); var sT = stoneTex('boards'); sT.repeat.set(1, 6); disp.push(sT);
      var deckM = new THREE.MeshStandardMaterial({ map: bT, roughness: 0.88, color: lin(0xb49a7c) }), darkM = new THREE.MeshStandardMaterial({ map: sT, roughness: 0.85, color: lin(0x6b5038) }),
        ropeM = new THREE.MeshStandardMaterial({ color: lin(0xcbb78c), roughness: 0.95 }); disp.push(deckM, darkM, ropeM);
      function bx(m, x, y, z, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; holder.add(k); return k; }
      var HW = 7.5, deck = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, 8), deckM); deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0, ZF + 4); deck.receiveShadow = true; g.add(deck); disp.push(deck.geometry);
      bx(darkM, 0, -0.5, ZF - 0.04, HW * 2, 1.0, 0.08); bx(darkM, 0, 0.035, ZF + 0.07, HW * 2, 0.07, 0.14);
      var PX = [-2.9, 2.9]; PX.forEach(function (x) { var p = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.62, 12), darkM); p.position.set(x, 0.31, ZF + 0.12); p.castShadow = true; holder.add(p);
        var c = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 6, 18), ropeM); c.rotation.x = Math.PI / 2; c.position.set(x, 0.42, ZF + 0.12); holder.add(c); });
      var pts = []; for (i = 0; i <= 24; i++) { var u = i / 24; pts.push(new THREE.Vector3(PX[0] + (PX[1] - PX[0]) * u, 0.42 - 0.3 * Math.sin(u * Math.PI), ZF + 0.12)); }
      var rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.014, 6), ropeM); rope.castShadow = true; holder.add(rope); disp.push(rope.geometry);
      /* aspen leaves blown onto the boards */
      var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(1859);
      var lg = new THREE.CircleGeometry(0.028, 7); lg.rotateX(-Math.PI / 2); disp.push(lg);
      var lfM = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }); disp.push(lfM);
      var NL = 150, lf = new THREE.InstancedMesh(lg, lfM, NL), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3(), C3 = new THREE.Color(), golds = [0xf2b705, 0xe89a0c, 0xffd23a, 0xd9780f, 0xc9a227];
      for (i = 0; i < NL; i++) { var lx = (rnd() - 0.5) * 9, lz = ZF + 0.2 + rnd() * rnd() * 4.2, s = 0.7 + rnd() * 0.8; Q.setFromEuler(E3.set((rnd() - 0.5) * 0.5, rnd() * 6.28, (rnd() - 0.5) * 0.5));
        M4.compose(V.set(lx, 0.006 + rnd() * 0.008, lz), Q, SC.set(s, 1, s * (0.8 + rnd() * 0.4))); lf.setMatrixAt(i, M4); lf.setColorAt(i, C3.set(golds[rnd() * 5 | 0]).convertSRGBToLinear()); }
      holder.add(lf);
      /* light: early sun from the right, as on the aspens in the picture; a deep blue sky fills the shade */
      var hemi = new THREE.HemisphereLight(0xcfe0ff, 0x8a7a5c, 0.85); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xffe9c4, 1.05); sun.position.set(7, 6, 2); sun.target.position.set(0, 0, -0.8);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 0.5; sc.far = 30; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0x1f5fb0);
      var NL = nightLights(hemi, sun), TM = liveTime(function (n) { BU.uN.value = n; NL(n); });
      back.onBeforeRender = function (r, s, cam) { window.SpatialAmbPan = { night: BU.uN.value > 0.6 }; };
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] + 0.36, TY, T1[1] - 0.2], ry: -0.3 };
      var B = [-2.6, -0.2, 2.6, 3.4];
      return {
        id: 'maroon-bells', name: 'Maroon Bells · Lakeshore Deck', group: g, holder: holder, far: 3000, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: 0, pitch: 0.0 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Maroon Bells · a deck on the lake shore — after the user\'s picture',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 1, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 9981 || e.uid > 9999; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { TM.set(m); }, tick: function (t) { BU.uT.value = t; TM.step(); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'maroon-bells', name: 'Maroon Bells · Lakeshore Deck', zh: '马龙钟山 · 湖畔木平台', icon: '🍂', build: build });
  })();
  /* ───────── Mt Hood · the shore of Trillium Lake at dawn (2026-11-14, after the user's picture) ─────────
     The gravel shore in the first light: a wooden table with the MacBook, a coffee and a lit lantern, a chair, a small
     campfire in a ring of stones. Everything else is the picture itself (the mountain, its mirror in the lake, the mist,
     the fir slopes, the shore rocks) on an arc; the ground at your feet is the picture's own dark gravel carried on,
     melting into it. The lens and the look stay inside the picture (room.view).
     The place is alive, after the way a headset's environment is: the lake ripples and glints, the mist drifts along the
     waterline, birds cross far off, the fire burns and throws sparks; it has a light and a dark (the room's 光线 setting:
     day is the picture's dawn, night is the same shore under stars and a moon, lit by the fire and the lantern), going
     from one to the other slowly; and its sound comes from where things are (the fire pans with your look). */
  (function () {
    var IMG = 'scenic-environments/outdoor/mt-hood/backdrop.jpg', IW = 3072, IH = 1836, HY = 932, ARC = 100 * D2R, PPR = IW / ARC, TOP = HY / PPR, LOW = (IH - 2 - HY) / PPR;
    var T1 = [0.5, -0.9], TY = 0.75, FP = [-1.7, -2.3], ITEMS = [
      { kind: 'out-wood-table', title: '木桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 10001 }, { kind: 'out-wood-chair', title: '木椅', p: [T1[0], 0, T1[1] + 0.62], ry: Math.PI, uid: 10002 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0], TY, T1[1] + 0.05], ry: 0, uid: 10003 }, { kind: 'out-coffee', title: '咖啡杯', p: [T1[0] + 0.42, TY, T1[1] + 0.12], ry: 0.4, uid: 10004 },
      { kind: 'hob-lantern', title: '铜提灯', p: [T1[0] - 0.44, TY, T1[1] - 0.05], ry: 0.3, uid: 10005 },
      { kind: 'camp-fire', title: '篝火', p: [FP[0], 0, FP[1]], ry: 0, uid: 10006 }];
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(24 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.98 - hh), up = TOP * 0.98 - hv; return { y0: -Y, y1: Y, p0: Math.min(-0.5, up), p1: up }; } };
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-mt-hood'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; disp.push(tex);
      var RB = 900, NA = 96, NE = 40, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var BU = { uMap: { value: tex }, uT: { value: 0 }, uN: { value: 0 } };
      var backM = new THREE.ShaderMaterial({ uniforms: BU, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: ['uniform sampler2D uMap; uniform float uT; uniform float uN; varying vec2 vUv;',
          'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }',
          'void main(){ float u = vUv.x, row = (1.0 - vUv.y) * ' + IH + '.0;',
          /* the lake (between the far waterline and the near shore, which comes up higher at the rocks left and right): ripples that lengthen towards you, glints */
          '  float endR = 1400.0 - 70.0 * smoothstep(0.40, 0.20, u) - 140.0 * smoothstep(0.70, 0.80, u);',
          '  float w = smoothstep(' + (HY + 2) + '.0, ' + (HY + 46) + '.0, row) * (1.0 - smoothstep(endR - 70.0, endR, row));',
          '  float d = clamp((row - ' + HY + '.0) / ' + (IH - HY) + '.0, 0.0, 1.0);',
          '  float ph = 30.0 * log(d + 0.03) - uT * 0.8 + 6.0 * vn(vec2(u * 26.0, d * 9.0 + uT * 0.05)) + 3.0 * vn(vec2(u * 71.0 - uT * 0.03, d * 30.0)), amp = w * (0.0004 + 0.0026 * d);',
          '  vec3 c = texture2D(uMap, vUv + vec2(cos(ph * 1.3 + u * 70.0) * amp * 0.5, sin(ph) * amp)).rgb;',
          '  c += w * 0.03 * smoothstep(0.8, 1.0, sin(ph * 2.0 + u * 130.0)) * vn(vec2(u * 60.0 + uT * 0.1, d * 40.0));',
          /* the mist along the far waterline, drifting */
          '  float band = smoothstep(' + (HY - 46) + '.0, ' + (HY - 6) + '.0, row) * (1.0 - smoothstep(' + (HY + 10) + '.0, ' + (HY + 90) + '.0, row));',
          '  float m = vn(vec2(u * 9.0 - uT * 0.012, row * 0.012)) * 0.6 + vn(vec2(u * 23.0 + uT * 0.02, row * 0.03)) * 0.4;',
          '  c = mix(c, vec3(0.86, 0.89, 0.92), band * smoothstep(0.35, 0.8, m) * 0.55);',
          /* the dark: the same shore in deep blue, stars where the sky is, a moon and its halo */
          '  float lum = dot(c, vec3(0.3, 0.59, 0.11));',
          '  vec3 nc = pow(c, vec3(1.25)) * vec3(0.10, 0.17, 0.34) + vec3(0.004, 0.008, 0.02);',
          '  float sky = smoothstep(0.42, 0.62, lum) * step(row, (u > 0.25 && u < 0.9) ? 540.0 : ' + (HY - 30) + '.0);',
          '  float s0 = h(floor(vec2(u * 900.0, row * 0.55)));',
          '  nc += vec3(0.9, 0.95, 1.0) * step(0.9965, s0) * (0.55 + 0.45 * sin(uT * (1.5 + s0 * 40.0) + s0 * 90.0)) * sky;',
          '  float md = length(vec2((u - 0.2) * ' + IW + '.0, row - 190.0));',
          '  nc += vec3(0.92, 0.95, 1.0) * (smoothstep(30.0, 26.0, md) * 0.9 + 0.22 * exp(-md / 110.0));',
          '  gl_FragColor = vec4(mix(c, nc, uN), 1.0); }'].join('\n') });
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the ground at your feet: the picture's own dark gravel (its colour, read off its lower edge), with sprigs of green,
         fading out at its rim into the picture; a shadow-catcher over it */
      var GR = 3.4, c = document.createElement('canvas'); c.width = c.height = 1024; var x = c.getContext('2d');
      x.fillStyle = 'rgb(34,44,43)'; x.fillRect(0, 0, 1024, 1024);
      for (i = 0; i < 9000; i++) { var v = 20 + Math.random() * 50 | 0; x.fillStyle = 'rgba(' + v + ',' + (v + 8) + ',' + (v + 7) + ',' + (0.25 + Math.random() * 0.4) + ')'; x.beginPath(); x.ellipse(Math.random() * 1024, Math.random() * 1024, 1 + Math.random() * 3.5, 1 + Math.random() * 2.5, Math.random() * 3, 0, 6.3); x.fill(); }
      for (i = 0; i < 700; i++) { x.fillStyle = 'rgba(' + (40 + Math.random() * 30 | 0) + ',' + (70 + Math.random() * 40 | 0) + ',' + (40 + Math.random() * 20 | 0) + ',.55)'; x.beginPath(); x.ellipse(Math.random() * 1024, Math.random() * 1024, 1.5 + Math.random() * 3, 1 + Math.random() * 2, Math.random() * 3, 0, 6.3); x.fill(); }
      x.globalCompositeOperation = 'destination-in'; var rg = x.createRadialGradient(512, 512, 512 * 0.74, 512, 512, 510); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(0, 0, 1024, 1024);
      var gT = new THREE.CanvasTexture(c); gT.encoding = THREE.sRGBEncoding; gT.anisotropy = 8; disp.push(gT);
      var gM = new THREE.MeshBasicMaterial({ map: gT, transparent: true, depthWrite: false }); disp.push(gM);
      var gd = new THREE.Mesh(new THREE.PlaneGeometry(GR * 2, GR * 2), gM); gd.rotation.x = -Math.PI / 2; gd.position.set(EYE[0], 0, EYE[2]); gd.renderOrder = -5; g.add(gd); disp.push(gd.geometry);
      var shM = new THREE.ShadowMaterial({ opacity: 0.45 }); disp.push(shM);
      var shd = new THREE.Mesh(new THREE.CircleGeometry(GR, 48), shM); shd.rotation.x = -Math.PI / 2; shd.position.set(EYE[0], 0.003, EYE[2]); shd.receiveShadow = true; shd.renderOrder = -4; holder.add(shd); disp.push(shd.geometry);
      /* birds far out over the lake (in the light only): two wings each, beating, on slow crossings */
      var bdM = new THREE.MeshBasicMaterial({ color: 0x1a1f22, side: THREE.DoubleSide }), wgG = new THREE.BufferGeometry(); disp.push(bdM, wgG);
      wgG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 0, 0, 0.5, 2.2, 0, 0.1], 3));
      var birds = [0, 1, 2, 3, 4].map(function (k) { var b = new THREE.Group(), l = new THREE.Mesh(wgG, bdM), r = new THREE.Mesh(wgG, bdM); r.scale.x = -1; b.add(l); b.add(r); b.userData = { l: l, r: r, k: k, o: k * 37.7, el: 0.1 + (k % 3) * 0.035, sp: 0.011 + k * 0.0017, dir: k % 2 ? 1 : -1 }; b.frustumCulled = false; holder.add(b); return b; });
      /* light: before sunrise — a cool dim sky, the first warm light low from the right where the picture glows */
      var hemi = new THREE.HemisphereLight(0xc4d2e6, 0x3a403c, 0.6); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xffd9a8, 0.6); sun.position.set(6, 3.2, -5); sun.target.position.set(0, 0, -0.6);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 0.5; sc.far = 30; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0x222c2b);
      /* light and dark: the room's 光线 setting; it goes over slowly */
      var nT = 0, nV = 0, cD = [new THREE.Color(0xc4d2e6), new THREE.Color(0xffd9a8)], cN = [new THREE.Color(0x5a78b8), new THREE.Color(0x9ab4ff)], fv = new THREE.Vector3();
      function tod(m) { if (m === 'night') return 1; if (m === 'dusk') return 0.5; if (m === 'day') return 0; var hr = new Date().getHours() + new Date().getMinutes() / 60; return hr < 5.5 || hr >= 20.5 ? 1 : hr < 6.5 ? (6.5 - hr) : hr >= 19 ? (hr - 19) / 1.5 : 0; }
      function shade() { BU.uN.value = nV; gM.color.setRGB(1 - 0.84 * nV, 1 - 0.76 * nV, 1 - 0.6 * nV); shM.opacity = 0.45 * (1 - 0.5 * nV);
        hemi.intensity = 0.6 - 0.42 * nV; hemi.color.copy(cD[0]).lerp(cN[0], nV); sun.intensity = 0.6 - 0.5 * nV; sun.color.copy(cD[1]).lerp(cN[1], nV); }
      back.onBeforeRender = function (r, s, cam) { fv.set(FP[0], 0.3, FP[1]).applyMatrix4(cam.matrixWorldInverse); var dd = Math.max(0.5, fv.length());
        window.SpatialAmbPan = { fire: Math.max(-1, Math.min(1, fv.x / dd * 1.3)), gain: Math.max(0.25, Math.min(1, 2.4 / dd)) * (fv.z > 0 ? 0.6 : 1), night: nV > 0.6 }; };
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] + 0.36, TY, T1[1] - 0.2], ry: -0.3 };
      var B = [-1.2, 0.2, 1.2, 2.4];
      return {
        id: 'mt-hood', name: 'Mt Hood · Trillium Lake Shore', group: g, holder: holder, far: 3000, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: 0, pitch: -0.06 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Mt Hood · the shore of Trillium Lake at dawn — after the user\'s picture',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 2, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 10001 || e.uid > 10019; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { var first = nT === 0 && nV === 0 && !BU.uT.value; nT = tod(m || 'auto'); if (first) { nV = nT; shade(); } },
        tick: function (t) { BU.uT.value = t; if (Math.abs(nV - nT) > 0.002) { nV += Math.max(-0.006, Math.min(0.006, nT - nV)); shade(); }
          birds.forEach(function (b) { var u = b.userData, a = (((t * u.sp + u.o) % 2.4) - 1.2) * u.dir, R = 380, f = Math.sin(t * (5 + u.k * 0.6) + u.k) * 0.7;
            b.position.set(EYE[0] + Math.sin(a) * R, EYE[1] + Math.tan(u.el + Math.sin(t * 0.2 + u.k) * 0.01) * R, EYE[2] - Math.cos(a) * R); b.rotation.y = -a + (u.dir > 0 ? 0 : Math.PI); b.scale.setScalar(1.6);
            u.l.rotation.z = f; u.r.rotation.z = -f; b.visible = nV < 0.5; }); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'mt-hood', name: 'Mt Hood · Trillium Lake Shore', zh: '胡德山 · 延龄湖畔晨光', icon: '🗻', build: build });
  })();
  /* ───────── Neuschwanstein · a stone lookout at sunset (2026-11-14, after the user's picture) ─────────
     A flagged lookout with a low stone parapet, across the gorge from the castle: a wooden table with the MacBook, a
     coffee and a lantern, a chair, a brass spyglass on its tripod. Everything beyond the parapet is the picture itself
     (the castle on its crag, the forest in the last sun, the rose-lit Alps, the second castle down in the valley) on a
     wide arc. A living picture: haze drifts in the valley; in the dark the sky has stars and the castles' windows are lit.
     The lens and the look stay inside the picture (room.view). */
  (function () {
    var IMG = 'scenic-environments/outdoor/neuschwanstein/backdrop.jpg', IW = 3840, IH = 1599, HY = 730, ARC = 120 * D2R, PPR = IW / ARC, TOP = HY / PPR, LOW = (IH - 2 - HY) / PPR;
    var T1 = [0.5, -0.9], TY = 0.75, ZF = -1.75, ITEMS = [
      { kind: 'out-wood-table', title: '木桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 10021 }, { kind: 'out-wood-chair', title: '木椅', p: [T1[0], 0, T1[1] + 0.62], ry: Math.PI, uid: 10022 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0], TY, T1[1] + 0.05], ry: 0, uid: 10023 }, { kind: 'out-coffee', title: '咖啡杯', p: [T1[0] + 0.42, TY, T1[1] + 0.12], ry: 0.4, uid: 10024 },
      { kind: 'hob-lantern', title: '铜提灯', p: [T1[0] - 0.44, TY, T1[1] - 0.05], ry: 0.3, uid: 10025 },
      { kind: 'spyglass', title: '黄铜望远镜', p: [-1.25, 0, -1.2], ry: 0.45, uid: 10026 }];
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(24 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.98 - hh), up = TOP * 0.98 - hv; return { y0: -Y, y1: Y, p0: Math.min(-0.5, up), p1: up }; } };
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-neuschwanstein'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; disp.push(tex);
      var RB = 900, NA = 120, NE = 36, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = liveBackM({ tex: tex, IW: IW, IH: IH, HY: HY, LT: 0.9,
        /* evening haze drifting in the valley between the ridges */
        extra: '  { float ws = vn(vec2(u * 4.0 - uT * 0.008, row * 0.0026)) * vn(vec2(u * 9.0 + uT * 0.005, row * 0.0057 + 2.0)); c = mix(c, vec3(0.96, 0.84, 0.8), smoothstep(0.42, 0.6, u) * smoothstep(600.0, 760.0, row) * (1.0 - smoothstep(980.0, 1180.0, row)) * smoothstep(0.28, 0.6, ws) * 0.32); }',
        sky: 'step(row, 300.0) * step(0.13, u) * smoothstep(0.35, 0.55, lum)',
        lights: 'smoothstep(0.66, 0.8, lum) * step(max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)), 0.17) * (step(0.208, u) * step(u, 0.348) * step(440.0, row) * step(row, 840.0) + step(0.762, u) * step(u, 0.822) * step(1215.0, row) * step(row, 1350.0))' }), BU = backM.uniforms;   // in the dark the castles' windows are lit
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the lookout: flagstones, a low parapet of dressed stone with a coping, a pier at each end of the view */
      var fT = stoneTex('flags'); fT.repeat.set(6, 3.2); disp.push(fT); var dT = stoneTex('dressed'); dT.repeat.set(10, 1); disp.push(dT);
      var flM = new THREE.MeshStandardMaterial({ map: fT, roughness: 0.95, color: lin(0xe6dccb) }), stM = new THREE.MeshStandardMaterial({ map: dT, roughness: 0.95, color: lin(0xb9ad98) }); disp.push(flM, stM);
      function bx(m, x, y, z, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; holder.add(k); return k; }
      var HW = 7.5, fl = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, 8), flM); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, ZF + 4); fl.receiveShadow = true; g.add(fl); disp.push(fl.geometry);
      bx(stM, 0, -0.35, ZF - 0.12, HW * 2, 1.3, 0.3); bx(stM, 0, 0.33, ZF - 0.12, HW * 2, 0.06, 0.38);
      [-3.6, 3.6].forEach(function (x) { bx(stM, x, 0.3, ZF - 0.12, 0.5, 0.6, 0.44); bx(stM, x, 0.63, ZF - 0.12, 0.58, 0.07, 0.52); });
      /* light: the last low sun from the left, warm, long shadows; a rose sky fills */
      var hemi = new THREE.HemisphereLight(0xf0d8e4, 0x6a5a4c, 0.8); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xffc890, 0.95); sun.position.set(-8, 3.6, -3); sun.target.position.set(0, 0, -0.6);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 0.5; sc.far = 30; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0x3a4a5a);
      var NL = nightLights(hemi, sun), TM = liveTime(function (n) { BU.uN.value = n; NL(n); });
      back.onBeforeRender = function () { window.SpatialAmbPan = { night: BU.uN.value > 0.6 }; };
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] + 0.36, TY, T1[1] - 0.2], ry: -0.3 };
      var B = [-2.6, -0.2, 2.6, 3.4];
      return {
        id: 'neuschwanstein', name: 'Neuschwanstein · Sunset Lookout', group: g, holder: holder, far: 3000, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: 0.3, pitch: -0.1 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Neuschwanstein · a stone lookout at sunset — photo: Felix Mittermeier (Pexels)',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 1, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 10021 || e.uid > 10039; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { TM.set(m); }, tick: function (t) { BU.uT.value = t; TM.step(); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'neuschwanstein', name: 'Neuschwanstein · Sunset Lookout', zh: '新天鹅堡 · 日落观景台', icon: '🏰', build: build });
  })();
  SR.register({ id: 'kings-hall', name: "The King's Hall", zh: '斯科克洛斯特城堡 · 国王大厅', icon: '♛', build: makeEnv(KINGS) });
  SR.register({ id: 'victorian', name: 'EC–6 Victorian Study', zh: 'EC–6 备考书房 · 维多利亚', icon: '▤', build: makeEnv(VICT) });
})(window);
