#!/usr/bin/env python3
"""Inline the Inspiration receipt changes without replacing page-specific My World code."""
import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NATIVE = "ios/Minest/Minest/"
PAGES = ("index.html", "iphone.html", "ipad.html", "iPhoneDuo.html",
         *(NATIVE + name for name in ("index.html", "iphone.html", "iphone18.0.html", "ipad.html", "iPhoneDuo.html")))
UNIVERSE = "/* Minest · My World 3.0 — Spatial Personal World"
DISCOVERY = "/* Minest · Discovery & Inspiration Engine V1.0"
CAPTURE = "/* Minest Knowledge · My World — Quick Capture & Smart Organize"


def bounds(text, start, end):
    i = text.index(start)
    return i, text.index(end, i + len(start))


def sync_section(script, source, start, end):
    i, j = bounds(script, start, end)
    a, b = bounds(source, start, end)
    return script[:i] + source[a:b] + script[j:]


def replace_once(script, old, new, *other):
    variants = (old, new, *other)
    if sum(script.count(value) for value in variants) != 1:
        raise ValueError(f"Expected one anchor: {old}")
    for value in (old, *other):
        script = script.replace(value, new)
    return script


def patch_universe(script, source, duo):
    script = sync_section(script, source, "  function arrivals(", "  function undoArrivals(")
    script = sync_section(script, source, "  function onTop(", "  function openItem(")
    start, end = bounds(source, "  function openInspiration(", "  function secAction(")
    bridge = source[start:end]
    if "  function openInspiration(" in script:
        script = sync_section(script, source, "  function openInspiration(", "  function secAction(")
    else:
        marker = "  function secAction("
        if script.count(marker) != 1:
            raise ValueError(f"Expected one anchor: {marker}")
        script = script.replace(marker, bridge + marker)
    if duo:
        script = script.replace(
            """    var layers = '.mw,.wc,.st[role="dialog"],.pk,.dv,.fw,.bd,.lw,.wk,.sk,.ins';""",
            """    var layers = '.mw,.wc,' + (scoped ? '.st[role="dialog"]' : '.st') + ',.pk,.dv,.fw,.bd,.lw,.wk,.sk,.ins';""",
        )
    else:
        namespace = "skins: { world: worldSkin, cat: catSkin, list: listSkin, center: centerSkin }, assets: assets };"
        script = replace_once(script, "    " + namespace, "    openInspiration: openInspiration, " + namespace)
    return replace_once(
        script,
        "    if (what === 'inspiration' && window.MinestInspire) return onTop(function () { MinestInspire.library(); });",
        "    if (what === 'inspiration') return openInspiration();",
        "    if (what === 'inspiration' && window.MinestInspire) return openInspiration();",
    )


def patch_discovery(script, source):
    script = sync_section(script, source, "  function closeLib()", "  function head(title, back)")
    return replace_once(
        replace_once(script, "answer(L.pid, tx, { inbox: ib }).then(", "trackLibrarySave(answer(L.pid, tx, { inbox: ib })).then("),
        "applyGrow(item).then(", "trackLibrarySave(applyGrow(item)).then(",
    )


def patch_capture(script, source):
    return sync_section(script, source, "  function undoLog(", "  // the graph:")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    check = parser.parse_args().check
    universe = (ROOT / "tools/myworld3/universe.js").read_text(encoding="utf-8")
    discovery = (ROOT / "tools/discovery/discovery.js").read_text(encoding="utf-8")
    capture = (ROOT / "tools/knowledge/capture.js").read_text(encoding="utf-8")
    stale = []
    for file in PAGES:
        path = ROOT / file
        with path.open(encoding="utf-8", newline="") as stream:
            original = stream.read()
        updated = original
        for marker, patch, source, args in (
            (UNIVERSE, patch_universe, universe, (Path(file).name == "iPhoneDuo.html",)),
            (DISCOVERY, patch_discovery, discovery, ()),
            (CAPTURE, patch_capture, capture, ()),
        ):
            i, j = bounds(updated, marker, "</script>")
            updated = updated[:i] + patch(updated[i:j], source, *args) + updated[j:]
        if updated != original:
            if check:
                stale.append(file)
            else:
                with path.open("w", encoding="utf-8", newline="") as stream:
                    stream.write(updated)
    if stale:
        raise SystemExit("Outdated Inspiration receipt code: " + ", ".join(stale))


if __name__ == "__main__":
    main()
