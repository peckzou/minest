import { identity } from '../../core/mat4.js';
import { createLayout } from '../../gen/layout.js';
export function recordingStage(town) {
    const records = new Map();
    const spawned = [];
    const lifted = new Map();
    let layout = null;
    let dressing = null;
    let ids = new Set();
    const record = (id, base, spec)=>({
            id,
            spec,
            base: Array.from(base),
            matrix: Array.from(base),
            visible: true,
            params: [
                1,
                0,
                0,
                0
            ],
            released: false,
            moves: 0
        });
    const handleOf = (r, onRelease)=>{
        let released = false;
        return {
            get base () {
                return r.base;
            },
            setMatrix (m) {
                r.matrix = Array.from(m);
                r.moves++;
            },
            setVisible (v) {
                r.visible = v;
            },
            setParams (a, b = 0, c = 0, d = 0) {
                r.params = [
                    a,
                    b,
                    c,
                    d
                ];
            },
            release () {
                if (released) return;
                released = true;
                r.released = true;
                onRelease?.();
            }
        };
    };
    const of = (id)=>{
        let r = records.get(id);
        if (!r) records.set(id, r = record(id, layout?.item(id)?.frame ?? identity()));
        return r;
    };
    const out = {
        spawned,
        lifted,
        of,
        setTown (shape, next) {
            if (next) dressing = next;
            layout = createLayout({
                shape,
                dressing,
                anchors: {}
            });
            if (next) {
                ids = new Set([
                    ...next.props.map((p)=>p.id),
                    ...next.actors.map((a)=>a.id)
                ]);
                for (const id of ids){
                    const r = of(id);
                    r.base = layout.item(id)?.frame ?? identity();
                    r.matrix = [
                        ...r.base
                    ];
                    r.visible = true;
                }
            }
        },
        stage: {
            instance: (id)=>ids.has(id) ? handleOf(of(id)) : null,
            spawn (spec, at) {
                const r = record(`spawn:${spawned.length}`, at, spec);
                spawned.push(r);
                return handleOf(r);
            },
            spawnMesh (_mesh, at) {
                const r = record(`mesh:${spawned.length}`, at);
                spawned.push(r);
                return handleOf(r);
            },
            liftStructure (id) {
                lifted.set(id, (lifted.get(id) ?? 0) + 1);
                const r = of(`structure:${id}`);
                r.released = false;
                return handleOf(r, ()=>{
                    const n = (lifted.get(id) ?? 1) - 1;
                    if (n <= 0) {
                        lifted.delete(id);
                        r.matrix = identity();
                    } else {
                        lifted.set(id, n);
                        r.released = false;
                    }
                });
            },
            socket: (id)=>layout?.socket(id) ?? null
        }
    };
    if (town) out.setTown(town.shape, town.dressing);
    return out;
}
export function step(life, signals, seconds, fps = 60) {
    const frames = Math.round(seconds * fps);
    for(let i = 0; i < frames; i++)life.update(signals.advance(1 / fps));
}
