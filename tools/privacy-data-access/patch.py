from pathlib import Path
import argparse

ROOT = Path(__file__).resolve().parents[2]
NATIVE = "ios/Minest/Minest/"
BUNDLES = (
    "index.html", "iphone.html", "ipad.html", NATIVE + "index.html",
    NATIVE + "iphone.html", NATIVE + "iphone18.0.html", NATIVE + "ipad.html",
)
START = "  // BEGIN minest-privacy-settings"
END = "  // END minest-privacy-settings"
SNIPPET = START + "\n" + Path(__file__).with_name("settings.js").read_text() + END + "\n"
ROW = """      row('data-sprivacy', 'eyeoff', '隐私与数据访问 · Privacy & data access', '了解同步、知识权限与云端 AI 许可') +
"""
ACTION = """    if ((g = t.closest('[data-sprivacy]'))) return openPrivacy(g);
"""
UNIVERSE = (ROOT / "tools/myworld3/universe.js").read_text()
INSPIRATION = UNIVERSE[UNIVERSE.index("  function openInspiration("):UNIVERSE.index("  function secAction(")]
INSPIRATION_ACTION = "    if (what === 'inspiration') return openInspiration();"


def insert(script, marker, content):
    if script.count(marker) != 1:
        raise ValueError(f"Settings anchor missing or ambiguous: {marker}")
    return script.replace(content, "").replace(marker, content + marker)


def replace(script, previous, current):
    if script.count(previous) + script.count(current) != 1:
        raise ValueError(f"My World anchor missing or ambiguous: {previous}")
    return script.replace(previous, current)


def patch_universe(html):
    start = html.index("/* Minest · My World 3.0 — Spatial Personal World")
    end = html.index("</script>", start)
    script = insert(html[start:end], "  function secAction(what) {", INSPIRATION)
    script = replace(script, "    if (what === 'inspiration' && window.MinestInspire) return onTop(function () { MinestInspire.library(); });", INSPIRATION_ACTION)
    script = replace(script, ".mw,.wc,.st,.pk,.dv,.fw,.bd,.lw,.wk,.sk,.ins", '.mw,.wc,.st[role="dialog"],.pk,.dv,.fw,.bd,.lw,.wk,.sk,.ins')
    namespace = "    skins: { world: worldSkin, cat: catSkin, list: listSkin, center: centerSkin }, assets: assets };"
    script = replace(script, namespace, "    openInspiration: openInspiration, " + namespace.strip())
    return html[:start] + script + html[end:]


def patch(html):
    html = patch_universe(html)
    start = html.index('<script id="mn-settings-script">')
    end = html.index("</script>", start)
    script = html[start:end]
    if START in script:
        lo = script.index(START)
        hi = script.index(END, lo) + len(END) + 1
        script = script[:lo] + script[hi:]
    script = insert(script, "  function onInput(e) {", SNIPPET)
    script = insert(script, """      '<div class="mn-set-h">Defaults""", ROW)
    script = insert(script, "    if (t.closest('[data-sx]')) return close();", ACTION)
    return html[:start] + script + html[end:]


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    stale = []
    for file in BUNDLES:
        path = ROOT / file
        with path.open(encoding="utf-8", newline="") as stream:
            original = stream.read()
        changed = patch(original)
        if changed != original:
            if args.check:
                stale.append(file)
            else:
                with path.open("w", encoding="utf-8", newline="") as stream:
                    stream.write(changed)
    if stale:
        raise SystemExit("Outdated privacy settings in: " + ", ".join(stale))
