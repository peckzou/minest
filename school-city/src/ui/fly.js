import { track } from '../app/analytics.js';
import { eyeMatchingOrbit } from '../render/eyecam.js';
import { changeSpeed, clearAt, startFlight, stepFlight } from '../fly/flight.js';
import { along, clearPath, planPath } from '../fly/glide.js';
import { FLY_FOV, flyFov } from '../fly/lens.js';
import { addDrag, addLook, applyLook, newLook } from '../fly/look.js';
import { createSolidMap } from '../fly/solid.js';
import { createThumbs } from '../fly/thumbs.js';
import { t } from '../i18n/index.js';
import { el, iconButton, isCoarsePointer } from './dom.js';
const FLAT_FOV = 0.5;
const IN_SECONDS = 0.7;
const OUT_SECONDS = 0.9;
const LENS_RATE = 5;
const PREPARE_LONGEST = 2500;
const smooth = (t)=>t * t * (3 - 2 * t);
const lerp = (a, b, t)=>a + (b - a) * t;
const wrap = (a)=>((a + 180) % 360 + 360) % 360 - 180;
const DEG = Math.PI / 180;
const fovBetween = (a, b, t)=>2 * Math.atan(lerp(Math.tan(a * DEG / 2), Math.tan(b * DEG / 2), t)) / DEG;
const words = ()=>({
        fly: t('Fly (F)'),
        flyTouch: t('Fly'),
        landButton: t('Land'),
        look: t('Drag to look'),
        land: t('Esc to land'),
        keys: t('W A S D fly · Space up · Shift down · wheel for speed')
    });
const speedWords = (speed)=>t('Speed ×{speed}', {
        speed
    });
const FLY_KEYS = new Set([
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Space',
    'ShiftLeft',
    'ShiftRight'
]);
export function createFly(host) {
    const { view } = host;
    const touch = isCoarsePointer();
    let dressing = null;
    let map = null;
    let mapFor = {
        shape: null,
        dressing: null
    };
    let phase = 'off';
    let from = null;
    let endFov = FLY_FOV;
    let flight = null;
    let fov = FLY_FOV;
    let t = 0;
    let out = null;
    let locked = false;
    const keys = new Set();
    let speedShownAt = -1;
    let held = null;
    const said = words();
    const button = iconButton('wings', touch ? said.flyTouch : said.fly, {
        class: 'lc-round',
        attrs: {
            'data-ui': 'fly'
        }
    });
    const speedNote = el('span', {
        class: 'lc-fly-speed',
        attrs: {
            'data-ui': 'fly-speed',
            hidden: ''
        }
    });
    const hint = el('div', {
        class: 'lc-card lc-fly-hint',
        attrs: {
            'data-ui': 'fly-hint'
        }
    }, [
        el('b', {
            text: said.land
        }),
        el('span', {
            text: said.keys
        }),
        speedNote
    ]);
    const land = el('button', {
        class: 'lc-card lc-text-btn lc-fly-land',
        text: said.landButton,
        attrs: {
            type: 'button',
            'data-ui': 'fly-land'
        }
    });
    const knob = el('div', {
        class: 'lc-fly-knob'
    });
    const stick = el('div', {
        class: 'lc-fly-stick',
        attrs: {
            'data-ui': 'fly-stick',
            'aria-hidden': 'true'
        }
    }, [
        knob
    ]);
    const lookHint = el('div', {
        class: 'lc-card lc-fly-look',
        text: said.look,
        attrs: {
            'data-ui': 'fly-look'
        }
    });
    const layer = el('div', {
        class: 'lc-fly',
        attrs: {
            'data-ui': 'fly-layer',
            hidden: ''
        }
    }, touch ? [
        stick,
        lookHint,
        land
    ] : [
        hint
    ]);
    const solid = ()=>{
        const shape = host.shape();
        if (!map || mapFor.shape !== shape || mapFor.dressing !== dressing) {
            map = createSolidMap(shape, dressing);
            mapFor = {
                shape,
                dressing
            };
        }
        return map;
    };
    const size = ()=>{
        const r = view.canvas.getBoundingClientRect();
        return {
            w: Math.max(1, r.width || view.canvas.clientWidth || window.innerWidth),
            h: Math.max(1, r.height || view.canvas.clientHeight || window.innerHeight)
        };
    };
    const lens = ()=>{
        const { w, h } = size();
        return flyFov(w / h);
    };
    const matching = (cam, f)=>{
        const { w, h } = size();
        return eyeMatchingOrbit(cam, f, w, h);
    };
    const chooseFov = (cam)=>{
        const m = solid();
        const wide = lens();
        for (const f of [
            ...wide > FLY_FOV ? [
                wide
            ] : [],
            FLY_FOV,
            50,
            40,
            30,
            22,
            16,
            11,
            8
        ]){
            const e = matching(cam, f);
            const far = matching(cam, f * 0.5).eye;
            const dy = far[1] - e.eye[1];
            const k = dy > 1e-6 ? Math.min(1, (m.top + 0.5 - e.eye[1]) / dy) : 1;
            const end = [
                e.eye[0] + (far[0] - e.eye[0]) * k,
                e.eye[1] + (far[1] - e.eye[1]) * k,
                e.eye[2] + (far[2] - e.eye[2]) * k
            ];
            if (clearAt(m, e.eye) && (k <= 0 || clearPath(m, e.eye, end))) return f;
        }
        return 8;
    };
    const show = (pose)=>view.setEyeCamera(pose);
    const setPhase = (next)=>{
        const was = phase;
        phase = next;
        if (was === 'off' !== (next === 'off')) {
            layer.toggleAttribute('hidden', next === 'off');
            host.changed(next !== 'off');
        }
    };
    const lock = ()=>{
        if (touch) return;
        try {
            const p = layer.requestPointerLock();
            if (p && typeof p.catch === 'function') p.catch(()=>undefined);
        } catch  {}
    };
    const onLockChange = ()=>{
        const now = document.pointerLockElement === layer;
        if (now) {
            locked = true;
            return;
        }
        if (!locked) return;
        locked = false;
        if (phase === 'in' || phase === 'flying') api.exit();
    };
    document.addEventListener('pointerlockchange', onLockChange);
    const lookSum = newLook();
    const look = (dx, dy)=>{
        if (!flight || phase !== 'flying') return;
        addLook(lookSum, dx, dy);
    };
    layer.addEventListener('mousemove', (e)=>{
        if (touch) return;
        look(e.movementX, e.movementY);
    });
    const thumbs = createThumbs();
    const showStick = ()=>{
        const { base, thumb } = thumbs;
        stick.classList.toggle('lc-fly-held', base !== null);
        if (!base || !thumb) {
            stick.style.translate = knob.style.translate = '';
            return;
        }
        stick.style.translate = `${base.x - stick.offsetLeft - stick.offsetWidth / 2}px ${base.y - stick.offsetTop - stick.offsetHeight / 2}px`;
        knob.style.translate = `${thumb.x - base.x}px ${thumb.y - base.y}px`;
    };
    const letGo = ()=>{
        thumbs.reset();
        lookSum.dx = lookSum.dy = 0;
        showStick();
    };
    if (touch) {
        const at = (e)=>{
            const r = layer.getBoundingClientRect();
            return {
                x: e.clientX - r.left,
                y: e.clientY - r.top,
                w: r.width,
                h: r.height
            };
        };
        layer.addEventListener('pointerdown', (e)=>{
            if (land.contains(e.target)) return;
            const p = at(e);
            if (!thumbs.down(e.pointerId, p.x, p.y, p.w, p.h)) return;
            try {
                layer.setPointerCapture(e.pointerId);
            } catch  {}
            showStick();
        });
        layer.addEventListener('pointermove', (e)=>{
            const p = at(e);
            const by = thumbs.move(e.pointerId, p.x, p.y);
            if (by && flight && phase === 'flying') {
                addDrag(lookSum, by.dx, by.dy);
                lookHint.hidden = true;
            }
            showStick();
        });
        for (const end of [
            'pointerup',
            'pointercancel',
            'lostpointercapture'
        ]){
            layer.addEventListener(end, (e)=>{
                thumbs.up(e.pointerId);
                showStick();
            });
        }
        layer.addEventListener('touchstart', (e)=>{
            if (!land.contains(e.target)) e.preventDefault();
        }, {
            passive: false
        });
        land.addEventListener('click', ()=>api.exit());
    }
    layer.addEventListener('pointerdown', (e)=>{
        if (touch) return;
        e.preventDefault();
        if (!locked && phase === 'flying') lock();
    });
    layer.addEventListener('contextmenu', (e)=>e.preventDefault());
    layer.addEventListener('wheel', (e)=>{
        e.preventDefault();
        if (!flight) return;
        const notches = e.deltaMode === 0 ? -e.deltaY / 100 : -e.deltaY;
        changeSpeed(flight, Math.max(-3, Math.min(3, notches)));
        speedNote.textContent = speedWords(flight.scale < 1 ? flight.scale.toFixed(2) : flight.scale.toFixed(1));
        speedNote.hidden = false;
        speedShownAt = performance.now();
    }, {
        passive: false
    });
    const onKey = (e)=>{
        if (phase === 'off') return;
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (phase === 'in' || phase === 'flying') api.exit();
            return;
        }
        if (phase === 'flying' && api.extraKey?.(e)) {
            e.stopImmediatePropagation();
            return;
        }
        if (FLY_KEYS.has(e.code)) {
            e.preventDefault();
            keys.add(e.code);
        }
        e.stopImmediatePropagation();
    };
    const onKeyUp = (e)=>{
        keys.delete(e.code);
    };
    const clearKeys = ()=>{
        keys.clear();
        letGo();
    };
    const onHide = ()=>{
        if (document.hidden) clearKeys();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', onHide);
    const input = ()=>{
        const k = (c)=>keys.has(c) ? 1 : 0;
        return {
            forward: k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') + thumbs.stick.y,
            strafe: k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + thumbs.stick.x,
            rise: k('Space') - k('ShiftLeft') - k('ShiftRight')
        };
    };
    const outPose = (s)=>{
        const o = out;
        if (s < o.share) {
            const k = o.share > 0 ? s / o.share : 1;
            const end = matching(from, endFov);
            return {
                eye: along(o.path, k),
                yaw: o.yaw + wrap(end.yaw - o.yaw) * k,
                pitch: lerp(o.pitch, end.pitch, k),
                fov: lerp(o.fov, endFov, k)
            };
        }
        const k = o.share < 1 ? (s - o.share) / (1 - o.share) : 1;
        return matching(from, fovBetween(endFov, FLAT_FOV, k));
    };
    const finish = ()=>{
        view.setEyeCamera(null);
        if (from) view.setCamera(from);
        flight = null;
        out = null;
        clearKeys();
        if (locked && document.pointerLockElement === layer) {
            locked = false;
            document.exitPointerLock();
        }
        setPhase('off');
    };
    const api = {
        extraKey: null,
        button,
        el: layer,
        get active () {
            return phase !== 'off';
        },
        get phase () {
            return phase;
        },
        enter () {
            if (phase !== 'off') return false;
            track('fly_started');
            from = view.getCamera();
            view.setCamera(from);
            from = view.getCamera();
            endFov = chooseFov(from);
            fov = endFov;
            t = 0;
            clearKeys();
            setPhase('in');
            show(matching(from, FLAT_FOV));
            lock();
            return true;
        },
        exit (opts = {}) {
            if (phase === 'off') return;
            if (opts.instant || !from) return finish();
            if (phase === 'out') return;
            if (phase === 'in') {
                out = {
                    path: [],
                    yaw: 0,
                    pitch: 0,
                    fov: endFov,
                    share: 0
                };
                t = 1 - t;
            } else {
                const now = view.getEyeCamera();
                const end = matching(from, endFov);
                const path = planPath(solid(), now.eye, end.eye, now.yaw, end.yaw);
                const len = path.reduce((s, p, i)=>i === 0 ? 0 : s + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1], p[2] - path[i - 1][2]), 0);
                const turn = Math.abs(wrap(end.yaw - now.yaw)) + Math.abs(end.pitch - now.pitch);
                out = {
                    path,
                    yaw: now.yaw,
                    pitch: now.pitch,
                    fov: now.fov,
                    share: len > 1e-3 || turn > 0.1 || Math.abs(now.fov - endFov) > 0.1 ? 0.6 : 0
                };
                t = 0;
            }
            clearKeys();
            setPhase('out');
            if (locked && document.pointerLockElement === layer) {
                locked = false;
                document.exitPointerLock();
            }
        },
        dressed (d) {
            dressing = d;
        },
        frame (dt) {
            if (speedShownAt >= 0 && performance.now() - speedShownAt > 1500) {
                speedShownAt = -1;
                speedNote.hidden = true;
            }
            if (phase === 'off' || !from) return;
            if (phase === 'in') {
                t = held ?? Math.min(1, t + dt / IN_SECONDS);
                const pose = matching(from, fovBetween(FLAT_FOV, endFov, smooth(t)));
                show(pose);
                if (t >= 1) {
                    flight = startFlight(solid(), pose.eye, pose.yaw, pose.pitch, flight?.scale ?? 1);
                    fov = endFov;
                    setPhase('flying');
                }
                return;
            }
            if (phase === 'flying' && flight) {
                applyLook(flight, lookSum);
                stepFlight(solid(), flight, input(), dt);
                if (touch) fov += (lens() - fov) * (1 - Math.exp(-LENS_RATE * Math.min(dt, 0.1)));
                show({
                    eye: flight.eye,
                    yaw: flight.yaw,
                    pitch: flight.pitch,
                    fov
                });
                return;
            }
            if (phase === 'out' && out) {
                t = held ?? Math.min(1, t + dt / OUT_SECONDS);
                show(outPose(smooth(t)));
                if (t >= 1) finish();
            }
        },
        testKey (code, down) {
            if (phase === 'off') return;
            if (down) keys.add(code);
            else keys.delete(code);
        },
        testLook: (dx, dy)=>look(dx, dy),
        testPlace (eye, yaw, pitch) {
            if (phase !== 'flying') return;
            lookSum.dx = lookSum.dy = 0;
            flight = startFlight(solid(), eye, yaw, pitch, flight?.scale ?? 1);
            show({
                eye: flight.eye,
                yaw,
                pitch,
                fov
            });
        },
        testHold (at) {
            held = at === null ? null : Math.min(1, Math.max(0, at));
        },
        testLoseLock () {
            if (locked && document.pointerLockElement === layer) return void document.exitPointerLock();
            locked = true;
            onLockChange();
        },
        debug () {
            const e = view.getEyeCamera();
            return {
                phase,
                eye: e ? [
                    e.eye[0],
                    e.eye[1],
                    e.eye[2]
                ] : null,
                yaw: e?.yaw ?? 0,
                pitch: e?.pitch ?? 0,
                fov: e?.fov ?? 0,
                speed: flight ? Math.hypot(...flight.vel) : 0,
                locked,
                from
            };
        },
        dispose () {
            if (phase !== 'off') finish();
            document.removeEventListener('pointerlockchange', onLockChange);
            window.removeEventListener('keydown', onKey, true);
            window.removeEventListener('keyup', onKeyUp, true);
            window.removeEventListener('blur', clearKeys);
            document.removeEventListener('visibilitychange', onHide);
            disposed = true;
            layer.remove();
        }
    };
    let preparing = false;
    let disposed = false;
    button.addEventListener('click', ()=>{
        if (!touch || !view.prepareEye) return void api.enter();
        if (preparing) return;
        preparing = true;
        button.classList.add('lc-busy');
        const ready = view.prepareEye();
        void Promise.race([
            ready,
            new Promise((done)=>setTimeout(done, PREPARE_LONGEST))
        ]).then(()=>{
            preparing = false;
            button.classList.remove('lc-busy');
            if (!disposed) api.enter();
        });
    });
    if (!touch && view.prepareEye && view.buildsAhead?.() !== false) {
        const prepare = ()=>void view.prepareEye?.();
        const idle = globalThis.requestIdleCallback;
        if (idle) idle(prepare, {
            timeout: 4000
        });
        else setTimeout(prepare, 1500);
    }
    return api;
}
