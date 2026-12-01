import { barbarianLook, barbarianMesh, raiderGear } from '../../parts/people/barbarian.js';
import { TOOL_PIECE, toolMesh } from '../../parts/people/extras.js';
import { applyHold } from '../../parts/people/hands.js';
import { carriedMesh, HOLD_OF, holdAnchor } from '../../parts/people/loads.js';
import { buildPerson, lookOf, PIECES, rigOf } from '../../parts/people/person.js';
import { raiderScale } from './far.js';
import { poseOf, rigMatrices, sitDrop } from '../../parts/people/pose.js';
const IDENTITY = [
    1,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1
];
const local = new Float32Array(96);
const world = new Float32Array(96);
export function raiderLook(look, costume) {
    return barbarianLook(lookOf(look, false), costume);
}
const toolMeshes = new Map();
export class Figure {
    stage;
    costume;
    static tick = 0;
    drawnAt = -1;
    at = [
        0,
        0,
        0
    ];
    look;
    rig;
    pieces;
    extra;
    tool = null;
    load = null;
    tools = new Map();
    loads = new Map();
    shown = true;
    released = false;
    constructor(stage, lookNumber, costume, id){
        this.stage = stage;
        this.costume = costume;
        this.look = raiderLook(lookNumber, costume);
        this.rig = rigOf(this.look);
        const meshes = buildPerson(this.look, id);
        this.pieces = PIECES.map((p)=>stage.spawnMesh(meshes[p], IDENTITY));
        this.extra = stage.spawnMesh(barbarianMesh(this.look, this.rig, costume, id), IDENTITY);
    }
    setVisible(v) {
        if (this.released || v === this.shown) return;
        this.shown = v;
        for (const h of this.pieces)h.setVisible(v);
        this.extra.setVisible(v);
        this.tool?.setVisible(v);
        this.load?.h.setVisible(v);
    }
    hideAll() {
        this.setVisible(false);
        for (const h of this.tools.values())h.setVisible(false);
        for (const h of this.loads.values())h.setVisible(false);
    }
    get visible() {
        return this.shown && !this.released;
    }
    pose(x, y, z, heading, name, phase, opts = {}) {
        if (this.released) return;
        this.setVisible(true);
        if (this.drawnAt === Figure.tick && !opts.rigid) return;
        this.drawnAt = Figure.tick;
        const look = this.look, rig = this.rig;
        const pose = poseOf(name, phase, 0.3);
        opts.tweak?.(pose);
        const load = opts.load ?? null;
        const gear = opts.gear !== false && !load ? raiderGear(this.costume) : null;
        applyHold(pose, rig, {
            tool: gear,
            load,
            hold: load ? HOLD_OF[load] : null,
            anchor: load ? holdAnchor(load) : null
        });
        const seat = opts.seat ?? -1;
        rigMatrices(look, pose, local, seat >= 0 ? sitDrop(rig, seat / look.scale) : 0, rig);
        const scale = look.scale * (opts.grow === false ? 1 : raiderScale());
        const c = Math.cos(heading) * scale, s = Math.sin(heading) * scale;
        const tilt = opts.tilt ?? 0;
        const ct = Math.cos(tilt), st = Math.sin(tilt);
        for(let i = 0; i < 5; i++){
            const k = i * 16;
            for(let col = 0; col < 4; col++){
                const o = k + col * 4;
                const lx = local[o], ly0 = local[o + 1], lz0 = local[o + 2];
                const ly = ct * ly0 - st * lz0, lz = st * ly0 + ct * lz0;
                world[o] = c * lx + s * lz + (col === 3 ? x : 0);
                world[o + 1] = scale * ly + (col === 3 ? y : 0);
                world[o + 2] = -s * lx + c * lz + (col === 3 ? z : 0);
                world[o + 3] = col === 3 ? 1 : 0;
            }
        }
        for(let i = 0; i < 5; i++)this.pieces[i].setMatrix(world.subarray(i * 16, i * 16 + 16));
        this.at[0] = x;
        this.at[1] = y;
        this.at[2] = z;
        this.extra.setMatrix(world.subarray(0, 16));
        if (gear) {
            if (!this.tool) {
                let h = this.tools.get(gear);
                if (!h) {
                    let m = toolMeshes.get(gear);
                    if (!m) toolMeshes.set(gear, m = toolMesh(gear));
                    this.tools.set(gear, h = this.stage.spawnMesh(m, IDENTITY));
                }
                h.setVisible(true);
                this.tool = h;
            }
            const piece = TOOL_PIECE[gear];
            this.tool.setMatrix(world.subarray(piece * 16, piece * 16 + 16));
        } else if (this.tool) {
            this.tool.setVisible(false);
            this.tool = null;
        }
        if (this.load && this.load.kind !== load) {
            this.load.h.setVisible(false);
            this.load = null;
        }
        if (load) {
            if (!this.load) {
                let h = this.loads.get(load);
                if (!h) this.loads.set(load, h = this.stage.spawnMesh(carriedMesh(load), IDENTITY));
                h.setVisible(true);
                this.load = {
                    kind: load,
                    h
                };
            }
            const [ax, ay, az] = holdAnchor(load);
            const m = new Array(16);
            for(let i = 0; i < 12; i++)m[i] = world[i];
            m[12] = world[0] * ax + world[4] * ay + world[8] * az + world[12];
            m[13] = world[1] * ax + world[5] * ay + world[9] * az + world[13];
            m[14] = world[2] * ax + world[6] * ay + world[10] * az + world[14];
            m[15] = 1;
            this.load.h.setMatrix(m);
        }
    }
    setCut(on) {
        if (this.released) return;
        const w = on ? -2 : 0;
        for (const h of [
            ...this.pieces,
            this.extra,
            ...this.tools.values(),
            ...this.loads.values()
        ])h.setParams(1, 0, 0, w);
    }
    release() {
        if (this.released) return;
        this.released = true;
        for (const h of this.pieces)h.release();
        this.extra.release();
        for (const h of this.tools.values())h.release();
        for (const h of this.loads.values())h.release();
    }
}
export function rowing(stroke) {
    const pull = Math.cos(stroke * Math.PI * 2);
    return (p)=>{
        p.armL = p.armR = 1.25 + 0.35 * pull;
        p.outL = p.outR = 0.2;
        p.lean = 0.18 * pull;
    };
}
