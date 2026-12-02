#!/usr/bin/env python3
"""Minest · 学校之城 School City as a default island of My World's sky (2026-12-01, the user).
It joins the built-in islands (Philosophers' Island, Theme Park, Cathedrals' Island, RV World, the reef, Pocket City):
its own art (a red-brick school with a bell tower on blocks, Little City style), a place of its own in the default
sky (bottom centre, under My World), and a double-tap lands in school-city/ — in the app in a web view of its own,
like the other heavy pages. It is no longer in the Interiors list or the room's portal (my-world-interiors/entry.js).
Run again any time: a page that has it already is left as it is.

    python3 tools/school-city-island/apply.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAGES = ['iphone.html', 'index.html', 'ipad.html', 'ios/Minest/Minest/iphone18.0.html', 'ios/Minest/Minest/iphone.html',
         'ios/Minest/Minest/ipad.html']

FN_OLD = "  function rvworld() {"
FN_NEW = ("  /* 学校之城 School City (school-city/, Kiro): build schools out of blocks, Little City style, and learn a skill in each */\n"
          "  function schoolcity() { fullApart(SITE + 'school-city/index.html', '学校之城 · School City'); }\n"
          "  function rvworld() {")
BI_OLD = "    { id: 'pocket', title: 'Pocket City', zh: '施陶巴赫瀑布', go: function () { pocketcity(); } }\n  ];"
BI_NEW = ("    { id: 'pocket', title: 'Pocket City', zh: '施陶巴赫瀑布', go: function () { pocketcity(); } },\n"
          "    { id: 'school', title: 'School City', zh: '学校之城', go: function () { schoolcity(); } }\n  ];")
AT_OLD = "reef: [-.26, .34], pocket: [.26, .34] };"
AT_NEW = "reef: [-.26, .34], pocket: [.26, .34], school: [0, .40] };"
ATN_OLD = "reef: .33, pocket: .33 };"
ATN_NEW = "reef: .33, pocket: .33, school: .45 };"
ART_OLD = "\n    }[k] || '';\n    return '<svg viewBox=\"0 0 200 212\""
ART = (
    ",\n      // School City: a red-brick school with white trim and a bell tower, a flag, coloured blocks round it (Little City)\n"
    "      school:\n"
    "        '<g fill=\"#f59e0b\"><rect x=\"30\" y=\"100\" width=\"14\" height=\"12\"/></g><g fill=\"#3b82f6\"><rect x=\"44\" y=\"104\" width=\"12\" height=\"8\"/></g>' +\n"
    "        '<g fill=\"#10b981\"><rect x=\"150\" y=\"102\" width=\"13\" height=\"10\"/></g><g fill=\"#ec4899\"><rect x=\"163\" y=\"98\" width=\"10\" height=\"14\"/></g><rect x=\"156\" y=\"92\" width=\"10\" height=\"10\" fill=\"#facc15\"/>' +\n"
    "        '<rect x=\"58\" y=\"70\" width=\"84\" height=\"42\" fill=\"#b4472f\"/><rect x=\"58\" y=\"70\" width=\"84\" height=\"4\" fill=\"#f8f3e6\"/>' +\n"
    "        '<path d=\"M52 72 L100 46 L148 72 Z\" fill=\"#6b2d1f\"/><path d=\"M58 72 L100 50 L142 72 Z\" fill=\"#8a3a26\"/>' +\n"
    "        '<rect x=\"90\" y=\"26\" width=\"20\" height=\"26\" fill=\"#f8f3e6\"/><path d=\"M86 28 L100 12 L114 28 Z\" fill=\"#475569\"/><rect x=\"95\" y=\"33\" width=\"10\" height=\"11\" rx=\"5\" fill=\"#334155\"/><circle cx=\"100\" cy=\"40\" r=\"3.4\" fill=\"#facc15\"/>' +\n"
    "        '<rect x=\"99.2\" y=\"0\" width=\"1.6\" height=\"14\" fill=\"#475569\"/><path d=\"M100.8 1 L114 4.5 L100.8 8 Z\" fill=\"#2563eb\"/>' +\n"
    "        [66, 80, 112, 126].map(function (x) { return '<rect x=\"' + x + '\" y=\"80\" width=\"9\" height=\"11\" fill=\"#bfe3f5\"/><rect x=\"' + (x + 4) + '\" y=\"80\" width=\"1\" height=\"11\" fill=\"#f8f3e6\"/>'; }).join('') +\n"
    "        '<rect x=\"93\" y=\"92\" width=\"14\" height=\"20\" fill=\"#4a2a1a\"/><rect x=\"90\" y=\"88\" width=\"20\" height=\"4\" fill=\"#f8f3e6\"/><rect x=\"86\" y=\"111\" width=\"28\" height=\"3\" fill=\"#d6cfc0\"/>' +\n"
    "        '<g fill=\"#2f7a46\"><path d=\"M24 112 l6 -16 l6 16z\"/><path d=\"M176 114 l5 -13 l5 13z\"/></g>'")
ART_NEW = ART + ART_OLD

# a tall screen puts every island on the left or right edge: the school (x 0) goes in the middle, a little smaller
PL_OLD = ("      var p = BI_AT[e.getAttribute('data-bi')]; if (!p) return;\n"
          "      var x = narrow ? W / 2 + (p[0] < 0 ? -1 : 1) * (W / 2 - sw * .58) : cx + p[0] * spanX * ax;")
PL_NEW = ("      var p = BI_AT[e.getAttribute('data-bi')]; if (!p) return;\n"
          "      var sw0 = sw; if (!p[0]) sw = sw0 * (narrow ? .8 : .9);   /* 学校之城: the middle one, a little smaller */\n"
          "      var x = narrow ? (p[0] ? W / 2 + (p[0] < 0 ? -1 : 1) * (W / 2 - sw0 * .58) : W / 2) : cx + p[0] * spanX * ax;")
PL2_OLD = ("      if (e.style.left !== L) e.style.left = L; if (e.style.top !== T) e.style.top = T; if (e.style.width !== Wd) e.style.width = Wd;\n"
           "      if (e.style.visibility) e.style.visibility = '';\n    });\n  }\n  function biPlaceFree(")
PL2_NEW = ("      if (e.style.left !== L) e.style.left = L; if (e.style.top !== T) e.style.top = T; if (e.style.width !== Wd) e.style.width = Wd;\n"
           "      if (e.style.visibility) e.style.visibility = '';\n      sw = sw0;\n    });\n  }\n  function biPlaceFree(")

STEPS = [('open', FN_OLD, FN_NEW), ('island', BI_OLD, BI_NEW), ('place', AT_OLD, AT_NEW), ('place (tall)', ATN_OLD, ATN_NEW), ('art', ART_OLD, ART_NEW), ('middle', PL_OLD, PL_NEW), ('middle size', PL2_OLD, PL2_NEW)]


def patch(p):
    s = p.read_text(encoding='utf-8')
    if "{ id: 'school', title: 'School City'" in s:
        return 'already done'
    for name, old, new in STEPS:
        if s.count(old) != 1:
            return 'SKIPPED: %s found %d×' % (name, s.count(old))
    for name, old, new in STEPS:
        s = s.replace(old, new)
    p.write_text(s, encoding='utf-8')
    return 'added'


if __name__ == '__main__':
    for rel in PAGES:
        p = ROOT / rel
        print(rel, '·', patch(p) if p.exists() else 'missing')
