#!/usr/bin/env python3
"""Finalise the three public shells without changing the bundled or historical pages."""
import argparse
import base64
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAGES = ('iphone.html', 'ipad.html', 'index.html')
SPATIAL = {
    'mn-backpack-models': 'spatial-home/web/backpack-models.js',
    'mn-spatial-home': 'spatial-home/web/room.js',
}
PAYLOADS = {
    'mn-assets3d-src': 'tools/myworld3/dist/assets3d-lib6.js',
    'mn-routine-src': 'tools/routine/minest-routine.js',
    'mn-keyflow-src': 'tools/keyflow/minest-keyflow.js',
    'mn-hermes-src': 'tools/hermes/hermes-3000.html',
    **SPATIAL,
}
LOADER = 'mn-web-payload'
MARKER = f'<script id="{LOADER}">'


def script(id_):
    return rf'<script\b[^>]*\bid="{id_}"[^>]*>([\s\S]*?)</script>'


def replace(html, before, after):
    if after in html:
        return html
    if html.count(before) != 1:
        raise ValueError(f'Expected exactly one launcher fragment: {before[:150]}')
    return html.replace(before, after, 1)


def change_script(html, id_, transform):
    match = re.search(script(id_), html)
    if not match:
        raise ValueError(f'Missing {id_}')
    lo, hi = match.span(1)
    return html[:lo] + transform(match[1]) + html[hi:]


def payload_ref(id_):
    return f'<script type="text/plain" id="{id_}" data-src="/{PAYLOADS[id_]}"></script>'


def split_payload(html, id_, path, found):
    ref = payload_ref(id_)
    matches = list(re.finditer(script(id_), html))
    if len(matches) != 1:
        raise ValueError(f'Expected one {id_} payload')
    match = matches[0]
    if match[0] == ref:
        return html
    if not match[1].strip():
        raise ValueError(f'Missing {id_}')
    text = match[1]
    if id_ in SPATIAL:
        text = text.rstrip('\n') + '\n'
        if path in found and found[path] != text:
            raise ValueError(f'Web shells do not share {id_}')
        found[path] = text
    else:
        data = base64.b64decode(text.strip()) if id_ == 'mn-hermes-src' else text.strip().encode()
        if data.strip() != (ROOT / path).read_bytes().strip():
            raise ValueError(f'{id_} differs from {path}; update the source first')
    return html[:match.start()] + ref + html[match.end():]


def split_spatial(html, found):
    for id_, path in SPATIAL.items():
        html = split_payload(html, id_, path, found)
    return html


def write_spatial(found):
    for path, data in found.items():
        (ROOT / path).write_text(data)


def spatial_launch(js):
    if 'MinestWebPayload.load' in js:
        return js
    start, end = js.index('  function runBundle(id)'), js.index('  function enter(action)')
    return js[:start] + '''  function backpack() {
    if (!models) models = three().then(function (T) {
      return root.MinestWebPayload.script('mn-backpack-models', 'SpatialFurnitureCatalog').then(function () { return T; });
    }).catch(function (err) { models = null; throw err; });
    return models;
  }
  function loadRoom() {
    if (!room) room = Promise.all([gltf(), backpack()]).then(function () {
      return root.MinestWebPayload.load('mn-spatial-home', function (text) {
        delete root.MinestSpatialHome;
        root.MinestWebPayload.evaluate(text);
        if (!root.MinestSpatialHome) {
          root.MinestSpatialHome = root.SpatialHome = facade;
          throw new Error('Spatial Home did not initialize');
        }
        if (root.MinestV70 && root.MinestV70._albumWire) root.MinestV70._albumWire(root.SpatialBridge);
        root.dispatchEvent(new Event('spatialhome:ready'));
        return root.MinestSpatialHome;
      });
    }).catch(function (err) { room = null; throw err; });
    return room;
  }
''' + js[end:]


def studio_consumers(html):
    # These existing features load Studio independently. Keep their entry points but share one request.
    cached = ('  var AS = null;\n'
              '  function assets() { return MinestWebPayload.studio().then(function (lib) { AS = lib; return AS; }); }\n')
    old_web = '  function assets() { return MinestWebPayload.studio(); }\n  // an <img>'
    html = html.replace(old_web, cached + '  // an <img>', 1)
    starts = (
        ('  var AS = null, asWait = null;', '  // an <img>', cached),
        ('  var ASp = null;', '  function artInto(', '  function assets() { return MinestWebPayload.studio(); }\n'),
        ('  function a3() {', '  function a3Id(', '  function a3() { return MinestWebPayload.studio(); }\n'),
        ('  var AS3 = null;', '  var RINGS =', '  function art3d() { return MinestWebPayload.studio(); }\n'),
    )
    for start, end, after in starts:
        # The two functions called assets() have different surrounding markers.
        i = html.find(start)
        if i < 0 or html.startswith(after, i):
            continue
        j = html.index(end, i)
        if 'mn-assets3d-src' not in html[i:j]:
            raise ValueError(f'Unexpected Studio loader: {start}')
        html = html[:i] + after + html[j:]
    html = replace_line(html, '    var load = window.MinestAssets3D ?', '    var load = MinestWebPayload.studio();')
    for before, after in (
        ('a3().then(function () { if (el && V && V.tab', 'a3().then(function (lib) { if (lib && el && V && V.tab'),
        ("a3().then(function () { W.key = ''; soon(); });", "a3().then(function (lib) { if (lib) { W.key = ''; soon(); } });"),
        ("a3().then(function () { if (el && el.querySelector('.mn-pick'))", "a3().then(function (lib) { if (lib && el && el.querySelector('.mn-pick'))"),
        ("a3().then(function (AS) { if (!AS) return; AS.thumb(id, 'classic', rot)", "a3().then(function (AS) { if (!AS) { delete A3.want[key]; return; } AS.thumb(id, 'classic', rot)"),
        ("clearTimeout(PK.t); var s = el && el.querySelector('.mn-pick');", "clearTimeout(PK.t); if (!window.MinestAssets3D) return; var s = el && el.querySelector('.mn-pick');"),
    ):
        html = replace(html, before, after)
    src = (ROOT / 'spatial-home/js/backpack.js').read_text()
    at = '        if (!src) { libWait = null; return res(null); }'
    following = '        setTimeout(function () { try { var sc = w.document.createElement'
    return replace(html, at + '\n' + following, src[src.index(at):src.index(following, src.index(at))] + following)


def replace_line(js, start, replacement):
    if replacement in js:
        return js
    i = js.index(start)
    return replace(js, js[i:js.index('\n', i)], replacement)


def routine(js):
    js = replace(js, ', booted = false, last = null;', ', last = null;')
    js = replace_line(js, '  function boot() {', """  var lazyOpen = MinestWebPayload.entry(function () {
    return durable.ready.then(function () {
      return MinestWebPayload.script('mn-routine-src', 'MinestRoutineApp');
    }, function (e) { saveStatus({error:e.message}); throw e; });
  }, mount);
  function open() { return lazyOpen.open(); }""")
    js = replace(js, """  async function open() {
    try{await durable.ready;}catch(e){saveStatus({error:e.message});return;}
    boot(); if (!window.MinestRoutineApp) return;""", '  function mount() {')
    js = replace(js, '  function close() { if (!ov', '  function close() { lazyOpen.cancel(); if (!ov')
    return replace(js, 'isOpen: function () { return !!(ov && !ov.hidden); }',
                   'isOpen: function () { return lazyOpen.pending() || !!(ov && !ov.hidden); }')


def hermes(js):
    if 'MinestWebPayload.entry' not in js:
        i, j = js.index('  function page()'), js.index('  // 开箱')
        js = js[:i] + """  var lazyOpen = MinestWebPayload.entry(function () {
    return MinestWebPayload.load('mn-hermes-src', function (html) { return html; });
  }, show);
  function open() { return ov ? show() : lazyOpen.open(); }
""" + js[j:]
        js = replace(js, '  var loaded = false;\n  function open() {', '  var loaded = false;\n  function show(html) {')
    js = replace(js, '      fr.srcdoc = page();', '      fr.srcdoc = html;')
    js = replace(js, '  function close() { if (!ov', '  function close() { lazyOpen.cancel(); if (!ov')
    return replace(js, 'isOpen: function () { return !!(ov && !ov.hidden); }',
                   'isOpen: function () { return lazyOpen.pending() || !!(ov && !ov.hidden); }')


def keyflow(js):
    js = replace(js, 'var overlay=null,booted=false,prior=null', 'var overlay=null,prior=null')
    js = replace(js, 'function close(){if(!overlay)return;', 'function close(){lazyOpen.cancel();if(!overlay)return;')
    js = replace_line(js, 'function open(){if(overlay)return;', """var lazyOpen=MinestWebPayload.entry(function(){
 return MinestWebPayload.script('mn-keyflow-src','MinestKeyflowApp');
},mount);
function open(){if(overlay||lazyOpen.pending())return;prior=document.activeElement;return lazyOpen.open();}
function mount(){""")
    return replace(js, 'isOpen:function(){return !!overlay;}', 'isOpen:function(){return lazyOpen.pending()||!!overlay;}')


def patch(html, found):
    launch = '<script id="mn-daily-launch">'
    tag = f'<script id="{LOADER}">\n' + (ROOT / 'tools/web-launch/payload.js').read_text() + '</script>'
    if MARKER in html:
        html = re.sub(script(LOADER), lambda _: tag, html, count=1)
    else:
        html = replace(html, launch, tag + '\n    ' + launch)
    for id_, transform in (
        ('mn-daily-launch', spatial_launch), ('mn-routine-run', routine),
        ('mn-hermes-run', hermes), ('mn-keyflow-host', keyflow),
    ):
        html = change_script(html, id_, transform)
    html = studio_consumers(html)
    for id_, path in PAYLOADS.items():
        html = split_payload(html, id_, path, found)
    return html


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--project-stdin', action='store_true',
                        help='Project an inline app shell onto its web equivalent without writing files')
    args = parser.parse_args()
    if args.project_stdin:
        found = {}
        web = patch(sys.stdin.read(), found)
        for path, content in found.items():
            if (ROOT / path).read_text() != content:
                parser.exit(1, f'Inline bundle differs from {path}\n')
        sys.stdout.write(web)
        return
    found, changed = {}, {}
    for name in PAGES:
        path = ROOT / name
        before = path.read_text()
        after = patch(before, found)
        if before != after:
            changed[name] = after
    for path, content in found.items():
        if not (ROOT / path).is_file() or (ROOT / path).read_text() != content:
            changed[path] = content
    for path in PAYLOADS.values():
        if path not in changed and not (ROOT / path).is_file():
            raise ValueError(f'Missing deployable payload: {path}')
    if args.check:
        if changed:
            parser.exit(1, 'Web launch payload needs regeneration: ' + ', '.join(changed) + '\n')
        return
    for path, content in changed.items():
        (ROOT / path).write_text(content)
        print(path)


if __name__ == '__main__':
    main()
