#!/usr/bin/env python3
"""Measure freshly opened Minest 3D views in Chromium (requires Python Playwright)."""

import argparse
import json
import re
from pathlib import Path

from playwright.sync_api import sync_playwright


SPATIAL = '/spatial-home/rooms.html'
VIEWS = {
    'clun': ('/spatial-home/clun/index.html', None),
    'clun-valley': ('/spatial-home/clun/index.html?scene=valley&entry=1', None),
    'clun-house': ('/spatial-home/clun-2/index.html', None),
    'theme-park': ('/theme-park-island/theme-park.html', None),
    'my-world-exterior': ('/my-world-interiors/rooms/index.html', None),
    'my-world-manor': ('/my-world-interiors/rooms/index.html', '#enter'),
    'my-world-castle': ('/my-world-interiors/rooms/index.html', '[data-template="castle"]'),
    'my-world-library': ('/my-world-interiors/rooms/index.html', '[data-template="library"]'),
    'badge-preview': ('/badge-index/badge-wall-32.0.html?preview=1&embed=1', '#minest-apple-wall .grid > .group'),
    'badge-wall': ('/badge-index/badge-wall-32.0-live.html?embed=1', '#minest-apple-wall .grid > .group'),
}
SOURCES = re.compile(
    r'/(?:spatial-home/(?:clun/)?js/app\.js|theme-park-island/tp-world/app\.js|'
    r'my-world-interiors/rooms/app\.js|badge-index/assets/index-preview-(?:31|32)\.0\.js)(?:\?|$)'
)
CONSTRUCTOR = re.compile(
    r'(\b(?:this\.)?(?:renderer|[a-zA-Z_$][\w$]*)\s*=\s*)'
    r'(new (?:THREE\.WebGLRenderer|[\w$]+)\(\{(?=[^{}]*(?:antialias|powerPreference))[^{}]*\}\))'
)
PROBE = """({room, initialRoom, badge, action, interior}) => {
  const probe = window.__bench = {room, ready: null, heap: null, frames: [], last: null, error: null};
  if (room) window.addEventListener('error', event => {
    if (probe.ready === null && event.error) probe.error = event.message;
  });
  if (room) {
    const settings = JSON.stringify({env: initialRoom, ec6: 1, vic: 1, tod: 'day', preload: false});
    localStorage.setItem('minest.spatialHome.v1', settings);
    localStorage.setItem('minest.spatialHome.rooms.v1', settings);
  }
  const heap = () => {
    if (performance.memory) probe.heap = Math.max(probe.heap || 0, performance.memory.usedJSHeapSize);
  };
  setInterval(heap, 80);
  window.__benchRenderer = renderer => {
    const render = renderer.render;
    renderer.render = function (...args) {
      const result = render.apply(this, args);
      const canvas = renderer.domElement, home = window.MinestSpatialHome?.api();
      if (!canvas.isConnected || !canvas.getClientRects().length) return result;
      if (renderer.getRenderTarget()) return result;
      if (badge && !canvas.closest('.BadgeCanvas')) return result;
      if (action && !probe.started) return result;
      if (interior && (!window.MyWorldPreview?.state.inside || window.MyWorldPreview.state.template !== interior)) return result;
      if (room && (!home || !home.env() || home.env().envId !== room || home.env().ready === false)) return result;
      if (room && home.env().failed) { probe.error = 'Room model failed'; return result; }
      const now = performance.now();
      if (probe.ready === null) { probe.ready = now - (probe.started || 0); heap(); }
      if (probe.sampling && probe.last !== null) probe.frames.push(now - probe.last);
      if (probe.sampling) probe.last = now;
      probe.renderer = renderer;
      return result;
    };
    return renderer;
  };
}"""


def instrument(route):
    response = route.fetch()
    source, count = CONSTRUCTOR.subn(r'\1window.__benchRenderer(\2)', response.text())
    if count == 0:
        raise RuntimeError(f'No renderer instrumentation match: {route.request.url}')
    route.fulfill(response=response, body=source)


def capture(browser, base, output, name, quality, dpr, sample_ms, room_from):
    room = name.removeprefix('room:') if name.startswith('room:') else None
    initial_room = room_from or room
    url, action = (SPATIAL + '?room=' + initial_room, None) if room else VIEWS[name]
    if quality:
        url += ('&' if '?' in url else '?') + 'quality=' + quality
    context = browser.new_context(viewport={'width': 880, 'height': 640}, device_scale_factor=dpr)
    try:
        interior = name.removeprefix('my-world-') if name.startswith('my-world-') and action else None
        data = dict(room=room, initialRoom=initial_room, badge=name.startswith('badge'), action=action or room_from, interior=interior)
        context.add_init_script(script=f"({PROBE})({json.dumps(data)})")
        context.route(SOURCES, instrument)
        page = context.new_page()
        page.goto(base + url, wait_until='domcontentloaded', timeout=90000)
        if room_from:
            page.wait_for_function("""() => {
              const api = window.SpatialHome?.api();
              return api?.isOpen() && !api.state().busy && api.env().ready !== false;
            }""")
            page.evaluate("(room) => { __bench.started = performance.now(); SpatialHome.api().setEnv(room); }", room)
        elif action:
            page.locator(action).first.evaluate("(button) => { __bench.started = performance.now(); button.click(); }")
            if interior not in (None, 'manor'):
                page.locator('#enter').evaluate("(button) => button.click()")
        if name.startswith('badge'):
            page.wait_for_selector('.BadgeCanvas', timeout=60000)
        page.wait_for_function('__bench.ready !== null || __bench.error', timeout=90000)
        if error := page.evaluate('__bench.error'):
            raise RuntimeError(error)
        page.wait_for_timeout(800)
        page.evaluate('__bench.sampling = true')
        page.wait_for_timeout(sample_ms)
        page.wait_for_function('__bench.frames.length >= 4', timeout=30000)
        result = page.evaluate("""() => {
          const b = __bench; b.sampling = false;
          const a = b.frames.sort((x,y) => x-y);
          if (!a.length) throw Error('No rendered frame intervals');
          const r = b.renderer;
          const round = n => +(n.toFixed(2));
          return {loadMs: round(b.ready), samples: a.length,
            avgFrameMs: round(a.reduce((x,y) => x+y, 0)/a.length),
            p95FrameMs: round(a[Math.ceil(a.length*.95)-1]), peakJsHeapBytes: b.heap,
            renderer: {...r.info.memory, ...r.info.render}, dpr: r.getPixelRatio(),
            debug: window.__minest3d && typeof window.__minest3d.snapshot === 'function' ? window.__minest3d.snapshot() : null};
        }""")
        page.screenshot(path=str(output / (name.replace(':', '-') + '.jpg')), type='jpeg', quality=82, timeout=30000)
        return result
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base_url', help='Repository HTTP server, e.g. http://localhost:3005')
    parser.add_argument('output', type=Path)
    parser.add_argument('--view', action='append', help='e.g. room:victorian, theme-park, or badge-wall (repeatable)')
    parser.add_argument('--room-from', help='measure a room switch from this initially opened room')
    parser.add_argument('--quality', choices=['high', 'medium', 'low'])
    parser.add_argument('--dpr', type=float, default=1)
    parser.add_argument('--sample-ms', type=int, default=2500)
    parser.add_argument('--chrome', default=str(Path.home() / '.local/bin/google-chrome'))
    options = parser.parse_args()
    if options.room_from and (not options.view or any(not v.startswith('room:') or v == 'room:' + options.room_from for v in options.view)):
        parser.error('--room-from requires explicit room views different from the starting room')
    options.output.mkdir(parents=True, exist_ok=True)
    base = options.base_url.rstrip('/')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=options.chrome, args=[
            '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--enable-precise-memory-info',
        ])
        if options.view:
            views = options.view
        else:
            page = browser.new_page()
            page.goto(base + SPATIAL, wait_until='domcontentloaded')
            views = ['room:' + item for item in page.evaluate('SpatialRoom.envs().map(r => r.id)')] + list(VIEWS)
            page.context.close()
        report = {'chromium': browser.version, 'quality': options.quality, 'requestedDpr': options.dpr,
                  'sampleMs': options.sample_ms, 'views': {}}
        if options.room_from:
            report['roomFrom'] = options.room_from
        for name in views:
            try:
                result = capture(browser, base, options.output, name, options.quality, options.dpr, options.sample_ms, options.room_from)
            except Exception as error:
                result = {'error': str(error)}
            report['views'][name] = result
            print(name, json.dumps(result, ensure_ascii=False), flush=True)
            (options.output / 'measurements.json').write_text(json.dumps(report, indent=2, ensure_ascii=False) + '\n')
        return int(any('error' in r for r in report['views'].values()))


if __name__ == '__main__':
    raise SystemExit(main())
