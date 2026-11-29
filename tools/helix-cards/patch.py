#!/usr/bin/env python3
"""Inject / update Minest Dynamic Card Effects Suite (Helix + Prism + Archive + Blueprint + Globes) across all HTML entries."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent

FILES = [
    "iphone.html",
    "index.html",
    "ipad.html",
    "iPhoneDuo.html",
    "iPhone53.8241.html",
    "ios/Minest/Minest/iphone.html",
    "ios/Minest/Minest/index.html",
    "ios/Minest/Minest/ipad.html",
    "ios/Minest/Minest/iPhoneDuo.html",
    "ios/Minest/Minest/iphone18.0.html",
    "ios/MinestProject/MyApp/iphone.html",
]

OLD_BLOCK = re.compile(
    r'<style id="mn-helix-cards-css">[\s\S]*?</style>\s*'
    r'<script id="mn-helix-cards-js">[\s\S]*?</script>\s*'
)

DOCK_MARKER = '<script id="mn-dock-more">'


def build_block() -> str:
    css = (HERE / "helix-cards.css").read_text(encoding="utf-8").rstrip()
    js_parts = [
        (HERE / "board-bridge.js").read_text(encoding="utf-8").rstrip(),
        (HERE / "prism-cards.js").read_text(encoding="utf-8").rstrip(),
        (HERE / "archive-cards.js").read_text(encoding="utf-8").rstrip(),
        (HERE / "blueprint-cards.js").read_text(encoding="utf-8").rstrip(),
        (HERE / "globes-cards.js").read_text(encoding="utf-8").rstrip(),
        (HERE / "popbook-cards.js").read_text(encoding="utf-8").rstrip(),
        (HERE / "eurorack-cards.js").read_text(encoding="utf-8").rstrip(),
        (HERE / "helix-cards.js").read_text(encoding="utf-8").rstrip(),
    ]
    js = "\n\n".join(js_parts)
    if "</script" in js.lower():
        js = js.replace("</script", "<\\/script")
    return (
        f'<style id="mn-helix-cards-css">\n{css}\n</style>\n'
        f'<script id="mn-helix-cards-js">\n{js}\n</script>'
    )


def patch_dock_close(src: str) -> str:
    """Allow Dock's ✕ close button to dismiss any active Dynamic Card view."""
    if DOCK_MARKER not in src:
        return src
    a = src.index(DOCK_MARKER)
    b = src.index("</script>", a)
    menu = src[a:b]
    for old_line in [
        "    if(window.MinestHelixCards&&MinestHelixCards.isOpen()){MinestHelixCards.close();return true;}\n",
        "    if(window.MinestPrismCards&&MinestPrismCards.isOpen()){MinestPrismCards.close();return true;}\n",
        "    if(window.MinestArchiveCards&&MinestArchiveCards.isOpen()){MinestArchiveCards.close();return true;}\n",
        "    if(window.MinestBlueprintCards&&MinestBlueprintCards.isOpen()){MinestBlueprintCards.close();return true;}\n",
        "    if(window.MinestGlobesCards&&MinestGlobesCards.isOpen()){MinestGlobesCards.close();return true;}\n",
        "    if(window.MinestPopbookCards&&MinestPopbookCards.isOpen()){MinestPopbookCards.close();return true;}\n",
        "    if(window.MinestEurorackCards&&MinestEurorackCards.isOpen()){MinestEurorackCards.close();return true;}\n",
    ]:
        menu = menu.replace(old_line, "")
    hook = (
        "    if(window.MinestHelixCards&&MinestHelixCards.isOpen()){MinestHelixCards.close();return true;}\n"
        "    if(window.MinestPrismCards&&MinestPrismCards.isOpen()){MinestPrismCards.close();return true;}\n"
        "    if(window.MinestArchiveCards&&MinestArchiveCards.isOpen()){MinestArchiveCards.close();return true;}\n"
        "    if(window.MinestBlueprintCards&&MinestBlueprintCards.isOpen()){MinestBlueprintCards.close();return true;}\n"
        "    if(window.MinestGlobesCards&&MinestGlobesCards.isOpen()){MinestGlobesCards.close();return true;}\n"
        "    if(window.MinestPopbookCards&&MinestPopbookCards.isOpen()){MinestPopbookCards.close();return true;}\n"
        "    if(window.MinestEurorackCards&&MinestEurorackCards.isOpen()){MinestEurorackCards.close();return true;}\n"
    )
    menu = menu.replace("    haptic('light');\n", "    haptic('light');\n" + hook, 1)
    return src[:a] + menu + src[b:]


def main() -> None:
    check = "--check" in sys.argv
    block = build_block()

    for name in FILES:
        p = ROOT / name
        if not p.exists():
            print(f"{name}: skipped (not found)")
            continue
        s = p.read_text(encoding="utf-8")
        orig = s

        s = OLD_BLOCK.sub("", s)
        if "</body>" not in s:
            print(f"{name}: skipped (no </body>)")
            continue
        s = s.replace("</body>", block + "\n</body>", 1)
        s = patch_dock_close(s)

        changed = s != orig
        if check:
            print(f"{name}: {'needs update' if changed else 'up-to-date'}")
            continue
        if changed:
            p.write_text(s, encoding="utf-8")
            print(f"{name}: updated")
        else:
            print(f"{name}: unchanged")


if __name__ == "__main__":
    main()
