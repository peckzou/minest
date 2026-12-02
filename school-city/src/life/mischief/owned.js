const byStage = new WeakMap();
const fixtures = new WeakSet();
export function mischiefDrawn(stage) {
    let n = 0;
    for (const s of byStage.get(stage) ?? [])for (const [h, shown] of s)if (shown && !fixtures.has(h)) n++;
    return n;
}
export function ownStage(real) {
    const live = new Map();
    let sets = byStage.get(real);
    if (!sets) byStage.set(real, sets = new Set());
    sets.add(live);
    const track = (h)=>{
        const w = {
            get base () {
                return h.base;
            },
            setMatrix: (m)=>h.setMatrix(m),
            setVisible: (v)=>{
                if (live.has(w)) live.set(w, v);
                h.setVisible(v);
            },
            setParams: (a, b, c, d)=>h.setParams(a, b, c, d),
            release: ()=>{
                if (!live.delete(w)) return;
                h.release();
            }
        };
        live.set(w, true);
        return w;
    };
    const stage = {
        instance: (id)=>real.instance(id),
        spawn: (part, at)=>track(real.spawn(part, at)),
        spawnMesh: (mesh, at)=>track(real.spawnMesh(mesh, at)),
        liftStructure: (id)=>{
            const h = real.liftStructure(id);
            return h ? track(h) : null;
        },
        socket: (id)=>real.socket(id)
    };
    return {
        stage,
        get live () {
            return live.size;
        },
        releaseAll () {
            for (const h of [
                ...live.keys()
            ])h.release();
            sets.delete(live);
        },
        fixture (h) {
            fixtures.add(h);
            return h;
        }
    };
}
