#!/usr/bin/env python3
"""Minest · Spatial Home: Air Force One as a room, and the 外景 (exterior) view (2026-12-01, the user).

Carries the change in spatial-home/js/{app.js, env-train.js, env-af1.js} and spatial-home/home.css into every place the
room is built from, without re-running the whole bundle (the pages' other blocks are left exactly as they are):
  · the web room bundle spatial-home/web/room.js (iphone.html / ipad.html / index.html load it)
  · the inline room in the Duo and iOS pages (<script … id="mn-spatial-home">) and their room CSS
  · spatial-home/index.html and rooms.html (the standalone page loads the files one by one)
  · tools/spatial-home/patch_spatial_home.py's file list, so a later full rebuild keeps env-af1.js
Each step is an exact replacement anchored on the current text; a target that has it already is skipped.

    python3 tools/spatial-home/patch_af1_exterior.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
JS = ROOT / 'spatial-home/js'
BUNDLES = ['spatial-home/web/room.js', 'iPhoneDuo.html', 'iPhoneDuo69.html', 'iPhoneDuo70.html', 'ios/Minest/Minest/iPhoneDuo.html',
           'ios/Minest/Minest/index.html', 'ios/Minest/Minest/ipad.html', 'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html']
CSS_PAGES = ['iPhoneDuo.html', 'iPhoneDuo69.html', 'iPhoneDuo70.html', 'iphone.html', 'index.html', 'ipad.html', 'ios/Minest/Minest/iPhoneDuo.html',
             'ios/Minest/Minest/index.html', 'ios/Minest/Minest/ipad.html', 'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html']


def between(src, a, b):
    i = src.index(a); return src[i:src.index(b, i)]


app = (JS / 'app.js').read_text(encoding='utf-8')
train = (JS / 'env-train.js').read_text(encoding='utf-8')
af1 = (JS / 'env-af1.js').read_text(encoding='utf-8').rstrip('\n') + '\n'
EXT_BLOCK = between(app, "  /* 外景 (2026-12-01, the user): a room that is a vehicle", "  $('optTime').addEventListener")
TRAIN_FN = between(train, "\n  /* 外景 (2026-12-01, the user): the train from outside", "  function build(scene) {\n    var holder = new THREE.Group(); holder.name = 'env-train';")
TRAIN_API = between(train, "      /* 外景: the train from outside, the camera beside the track", "      /* a very small sway")

SEATED_DRAG = "    if (room.sitAt && room.sitAt.cam && AV.sitting && mode === 'explore' && S.view === '3p') return;   // the seated view of a cabin chair is fixed: a drag does not turn the walking view behind it\n"
APP_OPS = [
    ('    if (avatar.visible) { placeFigure(dt); poseNow(dt); }\n',
     '    if (avatar.visible || AV.wantSit || AV.sitting || AV.sitK > 0.01) placeFigure(dt);   // sitting goes on even while the camera hides the figure (a cabin chair)\n    if (avatar.visible) poseNow(dt);\n'),
    ('      pos.set(P.x + bx * boom, 1.5 + 0.26 * boom - P.pitch * 0.5, P.z + bz * boom);\n      if (room.ceil) pos.y = Math.min(pos.y, room.ceil - 0.14);                       // a low room (an aircraft cabin): the camera stays under its ceiling\n',
     "      pos.set(P.x + bx * boom, 1.5 + 0.26 * boom - P.pitch * 0.5, P.z + bz * boom);\n      if (room.ceil) pos.y = Math.min(pos.y, room.ceil - 0.14);                       // a low room (an aircraft cabin): the camera stays under its ceiling\n      if (room.sitAt && room.sitAt.cam && AV.sitK > 0.5) { var sc = room.sitAt.cam; pos.fromArray(sc.pos); v3a.fromArray(sc.look); boom = 2.3; quat.setFromRotationMatrix(m4.lookAt(pos, v3a, UP)); return; }   // seated where there is no room behind: the room's own view of the chair\n"),
    ('  function seatSpot() { var p = room.desk.pos; return { x: p[0], z: p[2] - 0.26, yaw: deskBase.yaw, bx: p[0], bz: p[2] + 0.24 }; }',
     '  function seatSpot() { if (room.sitAt) return room.sitAt; var p = room.desk.pos; return { x: p[0], z: p[2] - 0.26, yaw: deskBase.yaw, bx: p[0], bz: p[2] + 0.24 }; }   // a room whose chair is not where the desk camera says gives its own (room.sitAt: Air Force One)'),
    ('    var st = seatSpot(); AV.wantSit = true; walkTo = { x: st.bx, z: st.bz, stuck: 0 }; sitBtnShow();',
     '    var st = seatSpot(); AV.wantSit = true; if (st.jump) { P.x = st.bx; P.z = st.bz; walkTo = null; dirty = true; } else walkTo = { x: st.bx, z: st.bz, stuck: 0 }; sitBtnShow();   // jump: the chair is behind the desk, no straight walk to it'),
    ('      pos.set(P.x + bx * boom, 1.5 + 0.26 * boom - P.pitch * 0.5, P.z + bz * boom);\n',
     '      pos.set(P.x + bx * boom, 1.5 + 0.26 * boom - P.pitch * 0.5, P.z + bz * boom);\n      if (room.ceil) pos.y = Math.min(pos.y, room.ceil - 0.14);                       // a low room (an aircraft cabin): the camera stays under its ceiling\n'),
    ("      boom = inRoom(P.x, P.z, 0) ? clamp(Math.min(2.3, tx, tz), 0, 2.3) : 2.3;   // out on a terrace: open air",
     "      boom = room.boom ? clamp(room.boom(P.x, P.z, bx, bz), 0, 2.3) : inRoom(P.x, P.z, 0) ? clamp(Math.min(2.3, tx, tz), 0, 2.3) : 2.3;   // out on a terrace: open air; a room of another shape says itself (Air Force One)"),
    ('<button type="button" class="sh-ic" id="sh-viewsBtn" title="窗外风景">🪟</button>',
     '<button type="button" class="sh-ic" id="sh-viewsBtn" title="窗外风景">🪟</button><button type="button" class="sh-ic" id="sh-extBtn" title="外景 · 从外面看" hidden>🛫</button>'),
    ("  $('viewsBtn').addEventListener('click', pickView);\n  $('optTime')",
     "  $('viewsBtn').addEventListener('click', pickView);\n" + EXT_BLOCK + "  $('optTime')"),
    ("  function setEnv(id, force) {\n    if (busy || (id === room.envId && !force)) return;\n    save();",
     "  function setEnv(id, force) {\n    if (busy || (id === room.envId && !force)) return;\n    extSet(false);\n    save();"),
    ("      placeAll();\n      freshPose(room.envId);", "      placeAll(); extBtnShow();\n      freshPose(room.envId);"),
    ("camera.rotateZ(sh.roll); } }\n    avatar.visible = mode === 'explore' && S.view === '3p' && boom > 0.7;\n",
     "camera.rotateZ(sh.roll); } }\n    if (EXT && room.exterior) { var ec = room.exterior.cam(T, EXT); camera.position.fromArray(ec.pos); camera.up.set(0, 1, 0); camera.lookAt(extLook.fromArray(ec.look)); }\n    avatar.visible = !EXT && mode === 'explore' && S.view === '3p' && boom > 0.7;\n"),
    ("  function move(dt) {\n    if (mode !== 'explore' || busy) return;\n", "  function move(dt) {\n    if (mode !== 'explore' || busy || EXT) return;\n"),
    ("    if (!ptr.drag) return;\n    if (ptr.grab) {", "    if (!ptr.drag) return;\n    if (EXT) { EXT.yaw -= dx * 0.006; EXT.pitch = Math.max(-0.2, Math.min(0.6, EXT.pitch - dy * 0.003)); return; }\n" + SEATED_DRAG + "    if (ptr.grab) {"),
]
TRAIN_REG = "  SR.register({ id: 'train', name: 'Rocky Mountain Express · Banff', zh: '班夫 · 落基山脉豪华列车', icon: '🚂', build: build });\n})(window);\n"
TRAIN_HEAD = "\n  /* 外景 (2026-12-01, the user): the train from outside"
TRAIN_BUILD = "  function build(scene) {\n    var holder = new THREE.Group(); holder.name = 'env-train';"
TRAIN_OPS = [
    ("        dist += SPEED * dt; world.position.x = -dist; far.position.x = -dist; keep();\n        sleeper", "        dist += SPEED * dt; world.position.x = -dist; far.position.x = -dist; keep();\n        exteriorTick(ext, dist, t);\n        sleeper"),
    ("    var lamps = carriage(g);\n    PT.theme(THEME);", "    var lamps = carriage(g);\n    var ext = exterior(); holder.add(ext);\n    PT.theme(THEME);"),
    ("      setTime: function (m) { mode = m || 'auto'; apply(); },\n      /* a very small sway", "      setTime: function (m) { mode = m || 'auto'; apply(); },\n" + TRAIN_API + "      /* a very small sway"),
]
AF1_HEAD = '/* Minest · Spatial Home — environment "air-force-one"'


def put_train_fn(s):
    """the train's exterior (its model and its tick): any older copy out, the current one in before its build()"""
    if TRAIN_HEAD in s:
        i = s.index(TRAIN_HEAD); j = s.index(TRAIN_BUILD, i); s = s[:i] + s[j:]
    if s.count(TRAIN_BUILD) != 1:
        raise SystemExit('train build() found %d×' % s.count(TRAIN_BUILD))
    return s.replace(TRAIN_BUILD, TRAIN_FN + TRAIN_BUILD)


def put_af1(s):
    """the room itself: any older copy out, the current one in right after the train (the same family in the room list)"""
    while AF1_HEAD in s:
        i = s.index(AF1_HEAD); j = s.index('})(window);\n', i) + len('})(window);\n'); s = s[:i] + s[j:]
    if s.count(TRAIN_REG) != 1:
        raise SystemExit('train registration found %d×' % s.count(TRAIN_REG))
    return s.replace(TRAIN_REG, TRAIN_REG + af1)

CSS_ADD = ("/* 外景 (2026-12-01): looking at the vehicle from outside — no labels on things, no walking stick */\n"
           "#mn-sh.sh-ext .sh-lab, #mn-sh.sh-ext #sh-stick, #mn-sh.sh-ext #sh-hint { opacity: 0 !important; pointer-events: none !important; }\n"
           "#mn-sh #sh-extBtn.on { background: var(--sh-blue); color: #fff; }\n#mn-sh .sh-ic[hidden] { display: none !important; }\n")
CSS_OPEN = '<style id="mn-spatial-home-css">\n'


MIGRATE = [   # an earlier copy of a step, brought up to the current one
    ('    if (EXT) { EXT.yaw -= dx * 0.006; EXT.pitch = Math.max(-0.2, Math.min(0.6, EXT.pitch - dy * 0.003)); return; }\n    if (ptr.grab) {', "    if (EXT) { EXT.yaw -= dx * 0.006; EXT.pitch = Math.max(-0.2, Math.min(0.6, EXT.pitch - dy * 0.003)); return; }\n    if (room.sitAt && room.sitAt.cam && AV.sitting && mode === 'explore' && S.view === '3p') return;   // the seated view of a cabin chair is fixed: a drag does not turn the walking view behind it\n    if (ptr.grab) {"),
    ("if (room.seat) return room.seat; var p = room.desk.pos;", "if (room.sitAt) return room.sitAt; var p = room.desk.pos;"),
    ("gives its own (Air Force One)", "gives its own (room.sitAt: Air Force One)"),
]


def apply(s, ops, name):
    done = []
    for old, new in ops:
        if new in s:
            continue
        n = s.count(old)
        if n != 1:
            raise SystemExit('%s: anchor found %d× — %r' % (name, n, old[:90]))
        s = s.replace(old, new); done.append(1)
    return s, len(done)


def main():
    for rel in BUNDLES:
        p = ROOT / rel
        if not p.exists():
            print(rel, '· missing'); continue
        s = p.read_text(encoding='utf-8')
        for a0, b0 in MIGRATE: s = s.replace(a0, b0)
        s, a = apply(s, APP_OPS, rel + ' (app)')
        s = put_train_fn(s)
        s, t = apply(s, TRAIN_OPS, rel + ' (train)')
        s = put_af1(s)
        p.write_text(s, encoding='utf-8')
        print(rel, '· app %d, train/af1 %d' % (a, t))
    for rel in CSS_PAGES:
        p = ROOT / rel
        s = p.read_text(encoding='utf-8')
        if CSS_ADD in s or CSS_OPEN not in s:
            print(rel, '· css', 'already' if CSS_ADD in s else 'no room css'); continue
        i = s.index(CSS_OPEN); j = s.index('</style>', i)
        p.write_text(s[:j] + CSS_ADD + s[j:], encoding='utf-8'); print(rel, '· css added')
    for rel in ['spatial-home/index.html', 'spatial-home/rooms.html']:
        p = ROOT / rel; s = p.read_text(encoding='utf-8')
        if 'js/env-af1.js' not in s:
            s = s.replace('<script src="js/env-train.js"></script>\n', '<script src="js/env-train.js"></script>\n<script src="js/env-af1.js"></script>\n', 1)
            p.write_text(s, encoding='utf-8'); print(rel, '· env-af1.js added')
    p = ROOT / 'tools/spatial-home/patch_spatial_home.py'; s = p.read_text(encoding='utf-8')
    if "'env-af1.js'" not in s:
        s = s.replace("'env-train.js', 'study/world.js'", "'env-train.js', 'env-af1.js', 'study/world.js'", 1); p.write_text(s, encoding='utf-8'); print('patch_spatial_home.py · env-af1.js in the list')


if __name__ == '__main__':
    main()
