export const SLOT_COLS = 64;
export const SLOT_TEXELS = 4;
export const SLOT_WIDTH = SLOT_COLS * SLOT_TEXELS;
const FLOATS = SLOT_TEXELS * 4;
export const SLOT_GROUNDED = 0;
export const SLOT_AIR = 1;
export const SLOT_LIFTED = 2;
export const DEFAULT_PARAMS = [
    1,
    0,
    0,
    0
];
export class SlotTable {
    rows = 4;
    data = new Float32Array(this.rows * SLOT_WIDTH * 4);
    generation = 0;
    dirty = true;
    moved = true;
    urgent = true;
    free = [];
    next = 1;
    matrix = new Float32Array(this.rows * SLOT_COLS * 12);
    hidden = new Uint8Array(this.rows * SLOT_COLS);
    aloof = new Uint8Array(this.rows * SLOT_COLS);
    kind = new Uint8Array(this.rows * SLOT_COLS);
    constructor(){
        this.reset(0);
    }
    get capacity() {
        return this.rows * SLOT_COLS;
    }
    get used() {
        return this.next - 1 - this.free.length;
    }
    alloc(aloof = false) {
        const slot = this.free.pop() ?? this.next++;
        if (slot >= this.capacity) this.grow();
        this.aloof[slot] = aloof ? 1 : 0;
        this.reset(slot);
        return slot;
    }
    release(slot) {
        if (slot <= 0) return;
        this.reset(slot);
        this.free.push(slot);
    }
    setMatrix(slot, m) {
        const k = slot * 12;
        const t = this.matrix;
        t[k] = m[0];
        t[k + 1] = m[4];
        t[k + 2] = m[8];
        t[k + 3] = m[12];
        t[k + 4] = m[1];
        t[k + 5] = m[5];
        t[k + 6] = m[9];
        t[k + 7] = m[13];
        t[k + 8] = m[2];
        t[k + 9] = m[6];
        t[k + 10] = m[10];
        t[k + 11] = m[14];
        if (!this.hidden[slot]) this.write(slot);
    }
    setKind(slot, kind) {
        this.kind[slot] = kind;
    }
    setVisible(slot, visible) {
        if (!!this.hidden[slot] === !visible) return;
        this.hidden[slot] = visible ? 0 : 1;
        if (visible) this.write(slot);
        else {
            this.data.fill(0, slot * FLOATS, slot * FLOATS + 12);
            this.dirty = true;
            this.touch(slot);
        }
    }
    isVisible(slot) {
        return !this.hidden[slot];
    }
    setParams(slot, a, b = 0, c = 0, d = 0) {
        const k = slot * FLOATS + 12;
        const t = this.data;
        if (t[k] === a && t[k + 1] === b && t[k + 2] === c && t[k + 3] === d) return;
        t[k] = a;
        t[k + 1] = b;
        t[k + 2] = c;
        t[k + 3] = d;
        this.dirty = true;
    }
    write(slot) {
        const from = this.matrix, to = this.data;
        for(let i = 0, a = slot * 12, b = slot * FLOATS; i < 12; i++)to[b + i] = from[a + i];
        this.dirty = true;
        this.touch(slot);
    }
    touch(slot) {
        if (this.aloof[slot]) return;
        const k = this.kind[slot];
        if (k === SLOT_AIR) return;
        this.moved = true;
        if (k === SLOT_LIFTED) this.urgent = true;
    }
    reset(slot) {
        const k = slot * 12;
        this.matrix.fill(0, k, k + 12);
        this.matrix[k] = 1;
        this.matrix[k + 5] = 1;
        this.matrix[k + 10] = 1;
        this.hidden[slot] = 0;
        this.kind[slot] = SLOT_GROUNDED;
        this.write(slot);
        this.data.set(DEFAULT_PARAMS, slot * FLOATS + 12);
    }
    grow() {
        this.rows *= 2;
        const data = new Float32Array(this.rows * SLOT_WIDTH * 4);
        data.set(this.data);
        this.data = data;
        const matrix = new Float32Array(this.capacity * 12);
        matrix.set(this.matrix);
        this.matrix = matrix;
        const hidden = new Uint8Array(this.capacity);
        hidden.set(this.hidden);
        this.hidden = hidden;
        const aloof = new Uint8Array(this.capacity);
        aloof.set(this.aloof);
        this.aloof = aloof;
        const kind = new Uint8Array(this.capacity);
        kind.set(this.kind);
        this.kind = kind;
        this.generation++;
        this.dirty = true;
    }
}
