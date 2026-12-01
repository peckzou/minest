import * as THREE from 'three';
import { SIZE_X, SIZE_Z } from '../core/grid.js';
import { VertexPool } from './pool.js';
export class PoolMesh {
    cull;
    pool = new VertexPool();
    mesh;
    overlay;
    geometry = new THREE.BufferGeometry();
    generation = -1;
    views = [];
    constructor(material, overlayMaterial, cull){
        this.cull = cull;
        this.mesh = new THREE.Mesh(this.geometry, material);
        this.overlay = new THREE.Mesh(this.geometry, overlayMaterial);
        for (const m of [
            this.mesh,
            this.overlay
        ]){
            m.matrixAutoUpdate = false;
            m.frustumCulled = cull;
            m.visible = false;
        }
    }
    addView(material) {
        const m = new THREE.Mesh(this.geometry, material);
        m.matrixAutoUpdate = false;
        m.frustumCulled = false;
        this.views.push(m);
        return m;
    }
    sync() {
        const pool = this.pool;
        let changed = true;
        if (pool.generation !== this.generation) {
            this.generation = pool.generation;
            this.geometry.dispose();
            const g = new THREE.BufferGeometry();
            const attr = (array, size, normalized)=>{
                const a = new THREE.BufferAttribute(array, size, normalized);
                a.setUsage(THREE.DynamicDrawUsage);
                return a;
            };
            g.setAttribute('position', attr(pool.position, 3, false));
            g.setAttribute('normal', attr(pool.normal, 4, true));
            g.setAttribute('color', attr(pool.color, 4, true));
            g.setAttribute('ink', attr(pool.ink, 2, false));
            g.setAttribute('slot', attr(pool.slot, 1, false));
            if (!this.cull) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(SIZE_X / 2, 0, SIZE_Z / 2), SIZE_X);
            this.geometry = g;
            this.mesh.geometry = g;
            this.overlay.geometry = g;
            for (const v of this.views)v.geometry = g;
            pool.takeDirty();
        } else {
            const { data, slots } = pool.takeDirty();
            changed = data.length > 0 || slots.length > 0;
            const mark = (name, size, spans)=>{
                if (spans.length === 0) return;
                const a = this.geometry.getAttribute(name);
                for (const [start, end] of spans)a.addUpdateRange(start * size, (end - start) * size);
                a.needsUpdate = true;
            };
            mark('position', 3, data);
            mark('normal', 4, data);
            mark('color', 4, data);
            mark('ink', 2, data);
            mark('slot', 1, slots);
        }
        this.geometry.setDrawRange(0, pool.count);
        const live = pool.count - pool.garbage > 0;
        this.mesh.visible = live && pool.solidEntries > 0;
        this.overlay.visible = live && pool.beamEntries > 0;
        if (this.cull && live) {
            const { min, max } = pool;
            const sphere = this.geometry.boundingSphere ??= new THREE.Sphere();
            sphere.center.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
            sphere.radius = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2 + 2;
        }
        return changed;
    }
    dispose() {
        this.mesh.removeFromParent();
        this.overlay.removeFromParent();
        for (const v of this.views)v.removeFromParent();
        this.geometry.dispose();
    }
}
