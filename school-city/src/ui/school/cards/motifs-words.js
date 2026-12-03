import { tr } from '../../../school/i18n-en.js';
import { GREY, INK, LEAF, LEAF_DARK, RED, SAND, SEA, SKY, WHITE, WOOD, YELLOW, box, cut, fit, fitWrap, ink, lines, short, textWidth, txt, wrap } from './ink-art.js';
import { anim, draw, pop, show, sparkle, swap, tf, ticker, turn, walk } from './smil.js';
import { GLYPHS } from '../activities/kinds/stroke-trace.js';
import { MAPS } from '../activities/kinds/map-pin.js';
import { mixColor } from '../activities/kinds/color-paint.js';
import { simulate } from '../activities/kinds/block-code.js';
const zh = (x, z, e)=>x.lang === 'zh' ? z : e;
const times = (count, a, b, most = 0.9)=>{
    const step = count > 1 ? Math.min(most, (b - a) / (count - 1)) : 0;
    return Array.from({
        length: count
    }, (_, i)=>a + i * step);
};
const chip = (w, h, label, fill, size = 8)=>box(-w / 2, -h / 2, w, h, fill, Math.min(6, h / 2), 1.2) + txt(0, size * 0.36, label, fit(label, w - 5, size));
const chip2 = (w, h, label, fill, size = 7.5)=>{
    const f = fitWrap(label, w - 6, h, size, 5.6, 4);
    return box(-w / 2, -h / 2, w, h, fill, Math.min(6, h / 2), 1.2) + lines(0, 0, f.lines, f.size);
};
function shuffle(a, r) {
    const out = [
        ...a
    ];
    for(let i = out.length - 1; i > 0; i--){
        const j = Math.floor(r() * (i + 1));
        [out[i], out[j]] = [
            out[j],
            out[i]
        ];
    }
    if (out.length > 1 && out.every((v, i)=>v === a[i])) out.push(out.shift());
    return out;
}
const dragSort = (p, x)=>{
    const T = 8.5;
    let body = '';
    if (p.mode === 'zones') {
        const nz = Math.min(4, p.zones.length);
        const cols = nz === 4 ? 2 : nz, rows = nz === 4 ? 2 : 1;
        const zw = 152 / cols, zh = 112 / rows;
        const at = (i)=>[
                4 + zw * (i % cols),
                4 + zh * Math.floor(i / cols)
            ];
        const head = 15;
        const ch = (lab)=>{
            if (textWidth(lab) * 7.5 <= zw - 17) return 12;
            for (const n of [
                2,
                3,
                4
            ]){
                const ls = wrap(lab, zw - 17, 6.4, n);
                if (!ls.some((l)=>l.endsWith('…'))) return n * 6.4 * 1.1 + 4.5;
            }
            return 4 * 6.4 * 1.1 + 4.5;
        };
        const room = Array.from({
            length: nz
        }, ()=>zh - head - 8);
        const placed = [];
        const used = Array(nz).fill(0);
        for (const c of p.cards){
            const z = Math.min(nz - 1, c.zone);
            const h = ch(c.label);
            if (used[z] + h + 3 > room[z]) continue;
            placed.push({
                c,
                z,
                y: used[z],
                h
            });
            used[z] += h + 3;
        }
        const ts = times(placed.length, 0.9, 5.4, 0.7);
        p.zones.slice(0, nz).forEach((z, i)=>{
            const [zx, zy] = at(i);
            body += box(zx + 2, zy + head + 3, zw - 4, zh - head - 5, (i + Math.floor(i / cols)) % 2 ? WHITE : x.tint, 6, 1.3, '', {
                'fill-opacity': 0.85
            });
            const zf = fitWrap(z, zw - 10, head, 8.5, 5.4, 2);
            body += box(zx + 2, zy + 1, zw - 4, head, YELLOW, 7.5, 1.2) + lines(zx + zw / 2, zy + 1 + head / 2, zf.lines, zf.size);
        });
        placed.forEach(({ c, z, y, h }, k)=>{
            const [zx, zy] = at(z);
            const tx = zx + zw / 2, ty = zy + head + 8 + y + h / 2;
            body += walk([
                [
                    0,
                    80,
                    140
                ],
                [
                    ts[k],
                    80,
                    140
                ],
                [
                    ts[k] + 0.5,
                    tx,
                    ty
                ]
            ], T, chip2(zw - 11, h, c.label, WHITE, 7.5), 'out');
        });
    } else {
        const n = Math.min(6, p.cards.length);
        const rh = Math.min(21, 106 / n);
        const y0 = 60 - (n - 1) * rh / 2;
        const ts = times(n, 1.0, 4.6, 0.7);
        const startPos = new Map();
        p.start.slice(0, n).forEach((card, pos)=>startPos.set(card, pos));
        for(let c = 0; c < n; c++){
            const from = startPos.get(c) ?? c;
            body += walk([
                [
                    0,
                    88,
                    y0 + from * rh
                ],
                [
                    ts[c],
                    88,
                    y0 + from * rh
                ],
                [
                    ts[c] + 0.55,
                    88,
                    y0 + c * rh
                ]
            ], T, chip2(124, rh - 3, p.cards[c], x.tint, 8));
            body += `<g>${show(ts[c] + 0.55, T)}<circle cx="16" cy="${y0 + c * rh}" r="${Math.min(7, rh / 2 - 1)}" fill="${x.c}"/>${txt(16, y0 + c * rh + 3, String(c + 1), 8, {
                fill: WHITE
            })}</g>`;
        }
        body += sparkle(140, y0, ts[n - 1] + 0.7, T);
    }
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const pairConnect = (p, x)=>{
    const T = 8;
    const n = Math.min(5, p.left.length);
    const rh = Math.min(24, 110 / n);
    const y0 = 60 - (n - 1) * rh / 2;
    const order = shuffle([
        ...Array(n).keys()
    ], x.rnd);
    const rowOf = (i)=>order.indexOf(i);
    const ts = times(n, 0.9, 4.6, 0.9);
    let body = '';
    for(let i = 0; i < n; i++){
        const ly = y0 + i * rh, ry = y0 + rowOf(i) * rh;
        const path = `M63 ${ly} C80 ${ly} 80 ${ry} 97 ${ry}`;
        body += `<path d="${path}" fill="none" stroke="${x.c}" stroke-width="2.4"${draw(Math.hypot(34, ry - ly) + 10, ts[i], ts[i] + 0.45, T)}</path>`;
        body += pop(63, ly, ts[i], T, `<circle r="3" fill="${x.c}"/>`) + pop(97, ry, ts[i] + 0.45, T, `<circle r="3" fill="${x.c}"/>`);
    }
    for(let i = 0; i < n; i++){
        const ly = y0 + i * rh;
        body += `<g transform="translate(33 ${ly})">${chip2(60, rh - 3, p.left[i], WHITE, 8)}</g>`;
        const ri = order[i];
        body += `<g transform="translate(127 ${ly})">${chip2(60, rh - 3, p.right[ri], x.tint, 8)}</g>`;
    }
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const sentenceBuild = (p, x)=>{
    const T = 8;
    const words = p.words.slice(0, 9);
    const gap = 3;
    const top = p.hint ? 34 : 14;
    let size = 11.5;
    let ws = [];
    let rows = [];
    for(; size >= 7; size -= 0.5){
        ws = words.map((w)=>Math.max(16, textWidth(w) * size + 9));
        rows = [
            []
        ];
        let line = 0;
        ws.forEach((w, i)=>{
            if (line && line + gap + w > 148) {
                rows.push([]);
                line = 0;
            }
            rows[rows.length - 1].push(i);
            line += (line ? gap : 0) + w;
        });
        if (rows.length <= 3 && Math.max(...ws) <= 148) break;
    }
    const rh = size * 1.6 + 6;
    const midY = (top + 116) / 2;
    const slot = [];
    rows.forEach((r, ri)=>{
        const width = r.reduce((a, i)=>a + ws[i], 0) + gap * (r.length - 1);
        let cx = 80 - width / 2;
        const y = midY + (ri - (rows.length - 1) / 2) * (rh + 4);
        for (const i of r){
            slot[i] = [
                cx + ws[i] / 2,
                y
            ];
            cx += ws[i] + gap;
        }
    });
    const ts = times(words.length, 0.9, 4.6, 0.6);
    let body = '';
    if (p.hint) {
        const lines = wrap(p.hint, 140, 8.5, 2);
        body += box(6, 5, 148, lines.length > 1 ? 25 : 17, WHITE, 8, 1.2, '', {
            'fill-opacity': 0.9
        }) + lines.map((l, i)=>txt(80, 16.5 + i * 9.5, l, fit(l, 140, 8.5), {
                fill: x.c
            })).join('');
    }
    for (const [i, [sx, sy]] of slot.entries())body += `<rect x="${(sx - ws[i] / 2).toFixed(1)}" y="${(sy - rh / 2).toFixed(1)}" width="${ws[i].toFixed(1)}" height="${rh.toFixed(1)}" rx="5" fill="none" stroke="${INK}" stroke-width="1" stroke-dasharray="3 2" opacity=".3"/>`;
    words.forEach((w, i)=>{
        const [tx, ty] = slot[i];
        const sx = 18 + x.rnd() * 124, sy = top + 6 + x.rnd() * (110 - top);
        const rot = Math.round((x.rnd() - 0.5) * 24);
        const face = box(-ws[i] / 2, -rh / 2, ws[i], rh, i === 0 ? YELLOW : WHITE, 5, 1.2) + txt(0, size * 0.36, w, size);
        body += walk([
            [
                0,
                sx,
                sy
            ],
            [
                ts[i],
                sx,
                sy
            ],
            [
                ts[i] + 0.5,
                tx,
                ty
            ]
        ], T, `<g opacity=".95">${turn([
            [
                0,
                rot
            ],
            [
                ts[i],
                rot
            ],
            [
                ts[i] + 0.5,
                0
            ]
        ], 0, 0, T, face)}</g>`);
    });
    const doneT = ts[ts.length - 1] + 0.7;
    const last = slot[slot.length - 1];
    body += sparkle(Math.min(150, last[0] + ws[ws.length - 1] / 2), last[1] - rh / 2, doneT, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const timeline = (p, x)=>{
    const T = 8.5;
    const ev = p.events.slice(0, 6);
    const n = ev.length;
    const ax = (i)=>14 + 132 * i / Math.max(1, n - 1);
    const ts = times(n, 0.9, 5.0, 0.85);
    let body = `<line x1="8" y1="60" x2="152" y2="60"${ink(2.4)}/><path d="M148 55 L155 60 L148 65" fill="none"${ink(2.2)}/>`;
    for (const up of [
        true,
        false
    ]){
        const idx = ev.map((_, i)=>i).filter((i)=>i % 2 === 0 === up);
        if (!idx.length) continue;
        const gapSide = idx.length > 1 ? ax(idx[1]) - ax(idx[0]) : 140;
        const w = Math.max(34, Math.min(70, gapSide - 3, 150 / idx.length - 2));
        const cs = idx.map((i)=>Math.max(2 + w / 2, Math.min(158 - w / 2, ax(i))));
        for(let k = 1; k < cs.length; k++)cs[k] = Math.max(cs[k], cs[k - 1] + w + 2);
        cs[cs.length - 1] = Math.min(cs[cs.length - 1], 158 - w / 2);
        for(let k = cs.length - 2; k >= 0; k--)cs[k] = Math.min(cs[k], cs[k + 1] - w - 2);
        idx.forEach((i, k)=>{
            const e = ev[i];
            const nf = fitWrap(e.name, w - 6, 26, 7.5, 5.8, 3);
            const nl = nf.lines, h = nl.length * nf.size * 1.1 + 11;
            const cy = up ? 60 - 14 - h / 2 : 60 + 14 + h / 2;
            const edge = up ? cy + h / 2 : cy - h / 2;
            body += `<path d="M${ax(i)} 60 L${cs[k].toFixed(1)} ${edge.toFixed(1)}" fill="none"${ink(1)} opacity="0">${anim('opacity', [
                [
                    0,
                    0
                ],
                [
                    ts[i] + 0.45,
                    0
                ],
                [
                    ts[i] + 0.5,
                    0.7
                ]
            ], T, 'linear')}</path>`;
            body += `<circle cx="${ax(i)}" cy="60" r="3.6" fill="${WHITE}"${ink(1.4)}>${swap('fill', [
                [
                    0,
                    WHITE
                ],
                [
                    ts[i] + 0.5,
                    x.c
                ]
            ], T)}</circle>`;
            const face = box(-w / 2, -h / 2, w, h, WHITE, 4, 1.2) + lines(0, -h / 2 + 2.5 + nl.length * nf.size * 1.1 / 2, nl, nf.size) + txt(0, h / 2 - 3.2, short(e.year, 9), 6.5, {
                fill: x.c,
                'font-weight': 800
            });
            body += walk([
                [
                    0,
                    cs[k],
                    up ? -30 : 150
                ],
                [
                    ts[i],
                    cs[k],
                    up ? -30 : 150
                ],
                [
                    ts[i] + 0.5,
                    cs[k],
                    cy
                ]
            ], T, face, 'out');
        });
    }
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const memoryFlip = (p, x)=>{
    const T = 9;
    const pairs = p.pairs.slice(0, 6);
    const cards = shuffle(pairs.flatMap((pr, i)=>[
            {
                s: pr[0],
                pair: i
            },
            {
                s: pr[1],
                pair: i
            }
        ]), x.rnd);
    const cols = cards.length > 8 ? 4 : cards.length > 6 ? 4 : 3;
    const rows = Math.ceil(cards.length / cols);
    const cw = Math.min(34, 148 / cols - 4), chh = Math.min(30, 110 / rows - 4);
    const gx = 80 - (cols - 1) * (cw + 4) / 2, gy = 60 - (rows - 1) * (chh + 4) / 2;
    const ts = times(pairs.length, 0.8, 6.4, 1.1);
    let body = '';
    cards.forEach((c, i)=>{
        const cx = gx + i % cols * (cw + 4), cy = gy + Math.floor(i / cols) * (chh + 4);
        const t = ts[c.pair] + (cards.findIndex((q)=>q.pair === c.pair) === i ? 0 : 0.35);
        const flip = [
            [
                0,
                '1 1'
            ],
            [
                t,
                '1 1'
            ],
            [
                t + 0.15,
                '0.02 1'
            ],
            [
                t + 0.3,
                '1 1'
            ]
        ];
        const backOp = [
            [
                0,
                1
            ],
            [
                t + 0.15,
                1
            ],
            [
                t + 0.16,
                0
            ]
        ];
        const faceOp = [
            [
                0,
                0
            ],
            [
                t + 0.15,
                0
            ],
            [
                t + 0.16,
                1
            ]
        ];
        body += `<g transform="translate(${cx} ${cy})"><g>${tf('scale', flip, T, 'linear')}` + `<g>${anim('opacity', backOp, T, 'discrete')}${box(-cw / 2, -chh / 2, cw, chh, x.c, 4, 1.3)}${txt(0, 4, '?', 12, {
            fill: WHITE
        })}</g>` + `<g opacity="0">${anim('opacity', faceOp, T, 'discrete')}${box(-cw / 2, -chh / 2, cw, chh, WHITE, 4, 1.3, '', {})}<rect x="${-cw / 2}" y="${-chh / 2}" width="${cw}" height="${chh}" rx="4" fill="${x.tint}" opacity="0">${anim('opacity', [
            [
                0,
                0
            ],
            [
                ts[c.pair] + 0.7,
                0
            ],
            [
                ts[c.pair] + 0.8,
                1
            ]
        ], T, 'linear')}</rect>${(()=>{
            const f = fitWrap(c.s, cw - 5.5, chh - 2, 10, 5.2, 2);
            return lines(0, 0, f.lines, f.size);
        })()}</g>` + `</g></g>`;
    });
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const cycleOrder = (p, x)=>{
    const T = 8;
    const n = Math.min(6, p.stages.length);
    const cx = 80, cy = 62, R = 38;
    const at = (i)=>[
            cx + Math.sin(i / n * Math.PI * 2) * R,
            cy - Math.cos(i / n * Math.PI * 2) * R
        ];
    const ts = times(n, 0.8, 4.6, 0.9);
    let body = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${INK}" stroke-width="1.2" stroke-dasharray="3 3" opacity=".4"/>`;
    for(let i = 0; i < n; i++){
        const [ax, ay] = at(i), [bx, by] = at((i + 1) % n);
        const mx = (ax + bx) / 2, my = (ay + by) / 2;
        const ox = mx + (mx - cx) * 0.18, oy = my + (my - cy) * 0.18;
        body += `<path d="M${ax} ${ay} Q${ox} ${oy} ${bx} ${by}" fill="none" stroke="${x.c}" stroke-width="2.4"${draw(R * 1.8, ts[i] + 0.3, ts[i] + 0.8, T)}</path>`;
    }
    for(let i = 0; i < n; i++){
        const [ax, ay] = at(i);
        const ic = p.icons?.[i];
        body += `<circle cx="${ax}" cy="${ay}" r="14" fill="${WHITE}"${ink(1.6)}>${swap('fill', [
            [
                0,
                WHITE
            ],
            [
                ts[i],
                x.tint
            ]
        ], T)}</circle>`;
        body += ic ? `<text x="${ax}" y="${ay + 4}" font-size="13" text-anchor="middle">${ic}</text>` : txt(ax, ay + 3, cut(p.stages[i], 24, 8), 8);
        const ly = ay < cy - R * 0.7 ? ay - 18.5 : ay > cy + R * 0.7 ? ay - 20 : ay + 21;
        const f = fitWrap(p.stages[i], 46, 10, 8, 6, 1);
        const lw = textWidth(f.lines[0]) * f.size + 6;
        const lx = Math.max(lw / 2 + 1, Math.min(159 - lw / 2, ax));
        body += `<g transform="translate(${lx} ${ly})">${box(-lw / 2, -5.5, lw, 11, WHITE, 5.5, 0, '', {
            opacity: 0.85
        })}${lines(0, 0, f.lines, f.size)}</g>`;
    }
    body += turn([
        [
            0,
            0
        ],
        [
            T,
            360
        ]
    ], cx, cy, T, `<path d="M${cx + 9} ${cy - 4} A10 10 0 1 1 ${cx - 2} ${cy - 10}" fill="none"${ink(2)}/><path d="M${cx - 6} ${cy - 13} L${cx - 1} ${cy - 10} L${cx - 5} ${cy - 6}" fill="none"${ink(2)}/>`, 'linear');
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const strokeTrace = (p, x)=>{
    const T = 7.5;
    const strokes = GLYPHS[p.glyph] ?? [];
    const S = 92, ox = 34, oy = 14;
    const P = ([u, v])=>[
            ox + u * S,
            oy + v * S
        ];
    const ts = times(strokes.length, 0.8, 4.6, 1.0);
    let body = `<rect x="${ox}" y="${oy}" width="${S}" height="${S}" fill="${WHITE}" stroke="${RED}" stroke-width="1.6"/>` + `<path d="M${ox} ${oy + S / 2} H${ox + S} M${ox + S / 2} ${oy} V${oy + S} M${ox} ${oy} L${ox + S} ${oy + S} M${ox + S} ${oy} L${ox} ${oy + S}" stroke="${RED}" stroke-width=".8" stroke-dasharray="3 3" opacity=".55"/>`;
    strokes.forEach((s, i)=>{
        const pts = s.pts.map(P);
        const d = pts.map(([a, b], j)=>`${j ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join(' ');
        let len = 0;
        for(let j = 1; j < pts.length; j++)len += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
        body += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="8" opacity=".09"/>`;
        body += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="7.5"${draw(len + 2, ts[i], ts[i] + 0.7, T)}</path>`;
        const [sx, sy] = pts[0];
        body += pop(sx - 7, sy - 7, ts[i], T, `<circle r="6" fill="${x.c}"/>${txt(0, 3, String(i + 1), 8, {
            fill: WHITE
        })}`);
    });
    strokes.forEach((s, i)=>{
        const name = x.lang === 'zh' ? s.name : tr(s.name, 'en');
        const f = fitWrap(name, 31, 40, 11, 6, 3);
        const end = i + 1 < strokes.length ? ts[i + 1] : T + 1;
        body += `<g opacity="0">${anim('opacity', [
            [
                0,
                0
            ],
            [
                ts[i],
                0
            ],
            [
                ts[i] + 0.05,
                1
            ],
            [
                end,
                1
            ],
            [
                end + 0.05,
                0
            ]
        ], T, 'linear')}${lines(143, 64, f.lines, f.size, {
            fill: x.c,
            'font-weight': 800
        })}</g>`;
    });
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const mapPin = (p, x)=>{
    const T = 8;
    const m = MAPS[p.map] ?? MAPS.world;
    const sx = 152 / (m.lon1 - m.lon0);
    const h = (m.lat1 - m.lat0) * sx;
    const oy = 64 - h / 2 + 6;
    const P = (lon, lat)=>[
            4 + (lon - m.lon0) * sx,
            oy + (m.lat1 - lat) * sx
        ];
    let body = `<rect x="4" y="${oy}" width="152" height="${h}" rx="4" fill="${SKY}" opacity=".6"/>`;
    for (const poly of m.land)body += `<path d="${poly.map(([lo, la], i)=>`${i ? 'L' : 'M'}${P(lo, la).map((v)=>v.toFixed(1)).join(' ')}`).join(' ')} Z" fill="${SAND}" stroke="${INK}" stroke-width=".7"/>`;
    const tg = p.targets.slice(0, 5);
    const ts = times(tg.length, 0.9, 5.0, 1.0);
    const taken = [];
    tg.forEach((t, i)=>{
        const [px, py] = P(t.lon, t.lat);
        body += walk([
            [
                0,
                px,
                py - 40
            ],
            [
                ts[i],
                px,
                py - 40
            ],
            [
                ts[i] + 0.35,
                px,
                py
            ]
        ], T, `<g>${anim('opacity', [
            [
                0,
                0
            ],
            [
                ts[i],
                0
            ],
            [
                ts[i] + 0.05,
                1
            ]
        ], T, 'linear')}<path d="M0 0 L-3.5 -8 A4.5 4.5 0 1 1 3.5 -8 Z" fill="${RED}"${ink(1)}/><circle cy="-10" r="1.6" fill="${WHITE}"/></g>`, 'out');
        const name = t.name.replace(/总部所在地|秘书处所在地/, '').replace(/^Home of (the )?/i, '').replace(/\s+(headquarters|secretariat)$/i, '');
        const sz = fit(name, 52, 7.5, 6.2);
        const lab = cut(name, 52, sz);
        const lw = textWidth(lab) * sz + 8;
        const lx = Math.max(lw / 2 + 2, Math.min(158 - lw / 2, px));
        const hits = (y)=>y < 6 || y > 114 || taken.some((r)=>Math.abs(r[0] - lx) < (r[2] + lw) / 2 + 1 && Math.abs(r[1] - y) < 12);
        const ly = [
            py - 22,
            py + 10,
            py - 35,
            py + 23
        ].find((y)=>!hits(y)) ?? py - 22;
        taken.push([
            lx,
            ly,
            lw
        ]);
        body += `<g>${show(ts[i] + 0.35, T)}<g transform="translate(${lx} ${ly})">${chip(lw, 11, lab, YELLOW, sz)}</g></g>`;
    });
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const supplyDemand = (p, x)=>{
    const T = 8;
    const [d, s] = p.goal;
    const X0 = 26, Y0 = 104, W = 116, H = 80;
    const X = (q)=>X0 + q / 12 * W, Y = (pr)=>Y0 - pr / 12 * H;
    const dem = (dd)=>[
            X(0),
            Y(10 + 2 * dd),
            X(10 + 2 * dd),
            Y(0)
        ];
    const sup = (ss)=>[
            X(2 * ss < 0 ? -2 * ss : 0),
            Y(Math.max(0, -2 * ss)),
            X(12),
            Y(12 - 2 * ss)
        ];
    const eq = (dd, ss)=>[
            5 + dd + ss,
            5 + dd - ss
        ];
    const t0 = 1.2, t1 = 2.8;
    const line = (a, b, color)=>`<line x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}" stroke="${color}" stroke-width="2.6">${anim('x1', [
            [
                t0,
                a[0]
            ],
            [
                t1,
                b[0]
            ]
        ], T)}${anim('y1', [
            [
                t0,
                a[1]
            ],
            [
                t1,
                b[1]
            ]
        ], T)}${anim('x2', [
            [
                t0,
                a[2]
            ],
            [
                t1,
                b[2]
            ]
        ], T)}${anim('y2', [
            [
                t0,
                a[3]
            ],
            [
                t1,
                b[3]
            ]
        ], T)}</line>`;
    const [q0, p0] = eq(0, 0), [q1, p1] = eq(d, s);
    let body = `<defs><clipPath id="sd${x.skill.id.replace(/[^a-z0-9]/gi, '')}"><rect x="${X0}" y="${Y0 - H}" width="${W}" height="${H}"/></clipPath></defs>`;
    body += `<path d="M${X0} ${Y0 - H - 4} V${Y0} H${X0 + W + 4}" fill="none"${ink(1.8)}/>` + txt(X0 - 8, Y0 - H, zh(x, '价', 'P'), 8) + txt(X0 + W, Y0 + 11, zh(x, '量', 'Q'), 8);
    body += `<g clip-path="url(#sd${x.skill.id.replace(/[^a-z0-9]/gi, '')})">`;
    body += `<line x1="${dem(0)[0]}" y1="${dem(0)[1]}" x2="${dem(0)[2]}" y2="${dem(0)[3]}" stroke="${SEA}" stroke-width="1.4" stroke-dasharray="3 2" opacity=".6"/><line x1="${sup(0)[0]}" y1="${sup(0)[1]}" x2="${sup(0)[2]}" y2="${sup(0)[3]}" stroke="${RED}" stroke-width="1.4" stroke-dasharray="3 2" opacity=".6"/>`;
    body += line(dem(0), dem(d), SEA) + line(sup(0), sup(s), RED) + '</g>';
    body += walk([
        [
            0,
            X(q0),
            Y(p0)
        ],
        [
            t0,
            X(q0),
            Y(p0)
        ],
        [
            t1,
            X(q1),
            Y(p1)
        ]
    ], T, `<circle r="4" fill="${YELLOW}"${ink(1.4)}/>`);
    body += `<g>${show(t1, T)}<line x1="${X0}" y1="${Y(p1)}" x2="${X(q1)}" y2="${Y(p1)}" stroke="${INK}" stroke-dasharray="2 2"/><line x1="${X(q1)}" y1="${Y(p1)}" x2="${X(q1)}" y2="${Y0}" stroke="${INK}" stroke-dasharray="2 2"/>` + txt(X0 - 9, Y(p1) + 3, p1 > p0 ? '↑' : p1 < p0 ? '↓' : '=', 10, {
        fill: p1 > p0 ? RED : LEAF_DARK
    }) + txt(X(q1), Y0 + 11, q1 > q0 ? '→' : q1 < q0 ? '←' : '=', 10, {
        fill: x.c
    }) + '</g>';
    body += txt(X(10 + 2 * d) - 4, Y(0) - 4, 'D', 8, {
        fill: SEA,
        'text-anchor': 'end'
    }) + txt(X(12) - 2, Y(Math.min(12, 12 - 2 * s)) + 10, 'S', 8, {
        fill: RED,
        'text-anchor': 'end'
    });
    const story = cut(p.story.replace(/（.*?）/g, ''), 150, 8.5);
    body += box(4, 2, 152, 14, WHITE, 7, 1) + txt(80, 12, story, fit(story, 146, 8.5));
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const pianoRhythm = (p, x)=>{
    const T = 10;
    const mel = p.melody.slice(0, 16);
    const kw = 152 / 8, ky = 82;
    const fall = 1.6;
    const step = Math.min(0.42, 6.2 / mel.length);
    const t0 = 1.0 + fall;
    const NAMES = [
        'do',
        're',
        'mi',
        'fa',
        'sol',
        'la',
        'si',
        'do'
    ];
    let body = '';
    const title = (/《([^》]+)》/.exec(p.caption ?? '')?.[1] ?? '').slice(0, 8);
    const sx0 = title ? 52 : 10, sw = 150 - sx0;
    for(let l = 0; l < 5; l++)body += `<line x1="${sx0 - 4}" y1="${8 + l * 4}" x2="154" y2="${8 + l * 4}" stroke="${INK}" stroke-width=".6" opacity=".45"/>`;
    if (title) body += box(4, 5, 44, 20, WHITE, 6, 1.1) + txt(26, 18.5, title, fit(title, 40, 8.5));
    mel.forEach((k, i)=>{
        const nx = sx0 + sw * (i + 0.5) / mel.length, ny = 26 - k * 2;
        body += `<ellipse cx="${nx}" cy="${ny}" rx="2.6" ry="2" fill="${WHITE}"${ink(0.9)}>${swap('fill', [
            [
                0,
                WHITE
            ],
            [
                t0 + i * step,
                x.c
            ]
        ], T)}</ellipse>`;
    });
    for(let k = 0; k < 8; k++){
        const hits = mel.map((m, i)=>m === k ? t0 + i * step : -1).filter((t)=>t >= 0);
        const kf = [
            [
                0,
                WHITE
            ]
        ];
        hits.forEach((t)=>kf.push([
                t,
                x.tint
            ], [
                t + step * 0.8,
                WHITE
            ]));
        body += `<rect x="${4 + k * kw}" y="${ky}" width="${kw}" height="34" rx="2" fill="${WHITE}"${ink(1.3)}>${swap('fill', kf, T)}</rect>` + txt(4 + k * kw + kw / 2, ky + 29, NAMES[k], 6.5, {
            fill: GREY
        });
    }
    for (const k of [
        0,
        1,
        3,
        4,
        5
    ])body += `<rect x="${4 + (k + 1) * kw - 4.5}" y="${ky}" width="9" height="20" rx="1.5" fill="${INK}"/>`;
    mel.forEach((k, i)=>{
        const t = t0 + i * step;
        const nx = 4 + k * kw + kw / 2;
        body += walk([
            [
                0,
                nx,
                30
            ],
            [
                t - fall,
                nx,
                30
            ],
            [
                t,
                nx,
                ky - 5
            ]
        ], T, `<g>${anim('opacity', [
            [
                0,
                0
            ],
            [
                t - fall,
                0
            ],
            [
                t - fall + 0.1,
                1
            ],
            [
                t,
                1
            ],
            [
                t + 0.1,
                0
            ]
        ], T, 'linear')}<ellipse rx="5" ry="3.6" fill="${x.c}" transform="rotate(-20)"${ink(1)}/><line x1="4.4" y1="-1" x2="4.4" y2="-15"${ink(1.4)}/></g>`, 'linear');
    });
    return {
        body,
        T,
        poster: Math.min(T - 0.9, t0 + mel.length * step * 0.55)
    };
};
const SHAPE = {
    circle: (r)=>`<circle r="${r}"/>`,
    square: (r)=>`<rect x="${-r * 0.85}" y="${-r * 0.85}" width="${r * 1.7}" height="${r * 1.7}" rx="4"/>`,
    drop: (r)=>`<path d="M0 ${-r} Q${r} ${r * 0.1} 0 ${r} Q${-r} ${r * 0.1} 0 ${-r} Z" transform="scale(1.1 1)"/>`,
    leaf: (r)=>`<path d="M${-r} ${r * 0.6} Q${-r * 0.6} ${-r} ${r} ${-r * 0.7} Q${r * 0.6} ${r} ${-r} ${r * 0.6} Z"/>`,
    star: (r)=>`<path d="${Array.from({
            length: 10
        }, (_, i)=>`${i ? 'L' : 'M'}${(Math.sin(i * Math.PI / 5) * (i % 2 ? r * 0.45 : r)).toFixed(1)} ${(-Math.cos(i * Math.PI / 5) * (i % 2 ? r * 0.45 : r)).toFixed(1)}`).join(' ')} Z"/>`
};
const colorPaint = (p, x)=>{
    const T = 9;
    const regs = p.regions.slice(0, 3);
    const n = regs.length;
    const dabs = x.sol.filter((a)=>a.type === 'dab' && a.region < n);
    const ts = times(dabs.length, 0.9, 6.0, 0.5);
    const PAINT = [
        '#e5483b',
        '#f7d23e',
        '#3b6fd8',
        '#ffffff'
    ];
    let body = PAINT.map((c, i)=>`<circle cx="${20 + i * 20}" cy="14" r="7" fill="${c}"${ink(1.2)}/>`).join('') + `<path d="M8 6 Q4 14 10 22 L94 22 Q100 14 94 6 Z" fill="none"${ink(1)} opacity=".4"/>`;
    const counts = regs.map(()=>[
            0,
            0,
            0,
            0
        ]);
    const keys = regs.map(()=>[
            [
                0,
                '#fdfaf3'
            ]
        ]);
    dabs.forEach((a, k)=>{
        counts[a.region][a.color]++;
        keys[a.region].push([
            ts[k] + 0.3,
            mixColor(counts[a.region])
        ]);
    });
    const rw = 150 / n;
    regs.forEach((r, i)=>{
        const cx = 5 + rw * (i + 0.5);
        body += `<g transform="translate(${cx} 64)" fill="${keys[i][0][1]}" stroke="${INK}" stroke-width="1.6">${anim('fill', keys[i], T, 'linear')}${(SHAPE[r.shape] ?? SHAPE.circle)(Math.min(22, rw * 0.38))}</g>`;
        const nf = fitWrap(r.name, rw - 6, 17, 9, 6.4, 2);
        body += lines(cx, nf.lines.length > 1 ? 99 : 102, nf.lines, nf.size);
        const ink4 = x.lang === 'zh' ? [
            '红',
            '黄',
            '蓝',
            '白'
        ] : [
            'R',
            'Y',
            'B',
            'W'
        ];
        body += txt(cx, 114, r.mix.map((v, j)=>v ? `${ink4[j]}${v}` : '').filter(Boolean).join(' '), 7, {
            fill: GREY
        });
    });
    const bk = [
        [
            0,
            140,
            14
        ]
    ];
    dabs.forEach((a, k)=>{
        const cx = 5 + rw * (a.region + 0.5);
        bk.push([
            ts[k] - 0.2,
            20 + a.color * 20,
            12
        ], [
            ts[k] + 0.2,
            cx + 6,
            58
        ]);
    });
    bk.push([
        T - 1,
        140,
        14
    ]);
    body += walk(bk.filter((q, i, arr)=>i === 0 || q[0] > arr[i - 1][0]), T, `<g transform="rotate(30)"><rect x="-2" y="-22" width="4" height="18" rx="2" fill="${WOOD}"${ink(1)}/><path d="M-3 -4 L3 -4 L1.5 3 L-1.5 3 Z" fill="${INK}"/></g>`);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const BLOCK_ICON = {
    F: '↑',
    L: '↺',
    R: '↻',
    LOOP: '⟳'
};
const blockCode = (p, x)=>{
    const T = 10;
    const prog = x.sol.filter((a)=>a.type === 'add').map((a)=>a.block);
    const run = simulate(p, prog);
    const rows = p.grid.length, cols = p.grid[0].length;
    const cs = Math.min(18, 140 / cols, 76 / rows);
    const ox = 80 - cs * cols / 2, oy = 6;
    const C = (gx, gy)=>[
            ox + cs * (gx + 0.5),
            oy + cs * (gy + 0.5)
        ];
    const addT = times(prog.length, 0.5, 2.6, 0.3);
    const runT0 = 3.0;
    const st = Math.min(0.5, 5.4 / Math.max(1, run.steps.length));
    let body = '';
    p.grid.forEach((row, gy)=>[
            ...row
        ].forEach((ch, gx)=>{
            const [cx, cy] = C(gx, gy);
            body += `<rect x="${cx - cs / 2}" y="${cy - cs / 2}" width="${cs}" height="${cs}" fill="${ch === '#' ? '#8a7d70' : (gx + gy) % 2 ? '#efe6d6' : '#f6efe2'}" stroke="${INK}" stroke-width=".5"/>`;
            if (ch === 'G') body += `<line x1="${cx - 3}" y1="${cy + 6}" x2="${cx - 3}" y2="${cy - 7}"${ink(1.4)}/><path d="M${cx - 3} ${cy - 7} L${cx + 6} ${cy - 4} L${cx - 3} ${cy - 1} Z" fill="${RED}"/>`;
            if (ch === '*') {
                const k = run.steps.findIndex((s)=>s.x === gx && s.y === gy);
                const t = k >= 0 ? runT0 + k * st : T;
                body += `<g transform="translate(${cx} ${cy})"><g>${tf('scale', [
                    [
                        0,
                        1
                    ],
                    [
                        t,
                        1
                    ],
                    [
                        t + 0.2,
                        1.5
                    ],
                    [
                        t + 0.3,
                        0
                    ]
                ], T)}<path d="M0 -5.5 L1.6 -1.7 L5.5 -1.7 L2.4 0.8 L3.4 4.8 L0 2.4 L-3.4 4.8 L-2.4 0.8 L-5.5 -1.7 L-1.6 -1.7 Z" fill="${YELLOW}"${ink(0.8)}/></g></g>`;
            }
        }));
    body += `<rect x="${ox}" y="${oy}" width="${cs * cols}" height="${cs * rows}" fill="none"${ink(1.6)}/>`;
    const trail = run.steps.map((q, k)=>`${k ? 'L' : 'M'}${C(q.x, q.y).map((v)=>v.toFixed(1)).join(' ')}`).join(' ');
    let tlen = 0;
    for(let k = 1; k < run.steps.length; k++)tlen += Math.hypot(run.steps[k].x - run.steps[k - 1].x, run.steps[k].y - run.steps[k - 1].y) * cs;
    body += `<path d="${trail}" fill="none" stroke="${x.c}" stroke-width="3" opacity=".55"${draw(tlen + 1, runT0, runT0 + run.steps.length * st, T)}</path>`;
    const pos = run.steps.map((s, k)=>[
            runT0 + k * st,
            ...C(s.x, s.y)
        ]);
    const rotKeys = [];
    let ang = p.dir * 90;
    run.steps.forEach((s, k)=>{
        let target = s.d * 90;
        while(target - ang > 180)target -= 360;
        while(ang - target > 180)target += 360;
        ang = target;
        rotKeys.push([
            runT0 + k * st,
            ang
        ]);
    });
    const robot = `<g>${tf('rotate', rotKeys.length ? [
        [
            0,
            p.dir * 90
        ],
        ...rotKeys
    ] : [
        [
            0,
            p.dir * 90
        ]
    ], T, 'ease')}<rect x="${-cs * 0.32}" y="${-cs * 0.32}" width="${cs * 0.64}" height="${cs * 0.64}" rx="3" fill="${x.c}"${ink(1.2)}/><path d="M0 ${-cs * 0.42} L${cs * 0.16} ${-cs * 0.22} L${-cs * 0.16} ${-cs * 0.22} Z" fill="${INK}"/><circle cx="${-cs * 0.12}" cy="0" r="1.4" fill="${WHITE}"/><circle cx="${cs * 0.12}" cy="0" r="1.4" fill="${WHITE}"/></g>`;
    body += walk([
        [
            0,
            ...C(run.steps[0].x, run.steps[0].y)
        ],
        ...pos
    ], T, robot, 'ease');
    const bw = Math.min(16, 150 / Math.max(1, prog.length) - 2);
    const px0 = 80 - prog.length * (bw + 2) / 2;
    prog.forEach((b, i)=>{
        const bx = px0 + i * (bw + 2) + bw / 2;
        const lit = [
            [
                0,
                WHITE
            ]
        ];
        run.steps.forEach((s, k)=>s.at === i && lit.push([
                runT0 + k * st - st * 0.5,
                YELLOW
            ], [
                runT0 + k * st + st * 0.4,
                WHITE
            ]));
        body += pop(bx, 104, addT[i], T, `<rect x="${-bw / 2}" y="-8" width="${bw}" height="16" rx="3" fill="${b === 'LOOP' ? x.tint : WHITE}"${ink(1.2)}>${swap('fill', lit, T)}</rect>${txt(0, 4, b === 'LOOP' ? `${BLOCK_ICON[b]}${p.loopN}` : BLOCK_ICON[b], b === 'LOOP' ? 7 : 10)}`);
    });
    const doneT = runT0 + run.steps.length * st;
    const g = (()=>{
        for (const [gy, row] of p.grid.entries())if (row.includes('G')) return C(row.indexOf('G'), gy);
        return [
            80,
            60
        ];
    })();
    body += sparkle(g[0], g[1], doneT, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const lighthouseSail = (p, x)=>{
    const T = 9;
    const legs = p.legs.slice(0, 6);
    const L = 1;
    const pts = [
        [
            0,
            0
        ]
    ];
    legs.forEach((h)=>{
        const [px, py] = pts[pts.length - 1];
        const r = h * Math.PI / 180;
        pts.push([
            px + Math.sin(r) * L,
            py - Math.cos(r) * L
        ]);
    });
    const xs = pts.map((q)=>q[0]), ys = pts.map((q)=>q[1]);
    const w = Math.max(0.5, Math.max(...xs) - Math.min(...xs)), h = Math.max(0.5, Math.max(...ys) - Math.min(...ys));
    const s = Math.min(90 / w, 80 / h, 60);
    const cxm = (Math.max(...xs) + Math.min(...xs)) / 2, cym = (Math.max(...ys) + Math.min(...ys)) / 2;
    const P = ([a, b])=>[
            64 + (a - cxm) * s,
            62 + (b - cym) * s
        ];
    const ts = times(legs.length, 0.9, 6.4, 1.4);
    let body = `<rect width="160" height="120" fill="${SKY}" opacity=".55"/>`;
    for(let i = 0; i < 6; i++)body += `<path d="M${10 + i * 26} ${20 + i % 3 * 34} q4 -3 8 0 q4 3 8 0" fill="none" stroke="${WHITE}" stroke-width="1.4"/>`;
    const [lx, ly] = P(pts[0]);
    body += turn([
        [
            0,
            0
        ],
        [
            T,
            360
        ]
    ], lx, ly - 16, T, `<path d="M${lx} ${ly - 16} L${lx + 40} ${ly - 26} L${lx + 40} ${ly - 6} Z" fill="${YELLOW}" opacity=".35"/>`, 'linear');
    body += `<path d="M${lx - 5} ${ly + 2} L${lx - 3} ${ly - 14} L${lx + 3} ${ly - 14} L${lx + 5} ${ly + 2} Z" fill="${WHITE}"${ink(1.2)}/><rect x="${lx - 3}" y="${ly - 9}" width="6" height="3" fill="${RED}"/><rect x="${lx - 3.5}" y="${ly - 19}" width="7" height="5" fill="${YELLOW}"${ink(1)}/>`;
    pts.slice(1).forEach((q, i)=>{
        const [bx, by] = P(q);
        const [ax, ay] = P(pts[i]);
        body += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${WHITE}" stroke-width="2.4"${draw(Math.hypot(bx - ax, by - ay), ts[i], ts[i] + 1.0, T)}</line>`;
        body += `<circle cx="${bx}" cy="${by}" r="4.5" fill="${RED}"${ink(1.2)}>${swap('fill', [
            [
                0,
                RED
            ],
            [
                ts[i] + 1.0,
                LEAF
            ]
        ], T)}</circle>`;
        body += txt(bx + (q[0] - cxm >= 0 ? 9 : -9), by + 3, String(i + 1), 7);
    });
    const bk = [
        [
            0,
            ...P(pts[0])
        ]
    ];
    const rk = [
        [
            0,
            legs[0] ?? 0
        ]
    ];
    legs.forEach((hd, i)=>{
        bk.push([
            ts[i],
            ...P(pts[i])
        ], [
            ts[i] + 1.0,
            ...P(pts[i + 1])
        ]);
        rk.push([
            ts[i] - 0.2,
            hd
        ]);
    });
    body += walk(bk, T, `<g>${tf('rotate', rk, T)}<path d="M0 -7 Q4 0 3 6 L-3 6 Q-4 0 0 -7 Z" fill="${WOOD}"${ink(1.1)}/><line x1="0" y1="-3" x2="0" y2="4"${ink(1)}/></g>`, 'linear');
    body += `<g transform="translate(136 24)"><circle r="16" fill="${WHITE}"${ink(1.3)}/>${txt(0, -8, 'N', 7, {
        fill: RED
    })}<g>${tf('rotate', rk, T)}<path d="M0 -12 L3 0 L-3 0 Z" fill="${RED}"/><path d="M0 12 L3 0 L-3 0 Z" fill="${GREY}"/></g></g>`;
    body += ticker(136, 52, legs.map((hd, i)=>[
            ts[i] - 0.2,
            `${hd}°`
        ]), T, {
        'font-size': 10,
        'text-anchor': 'middle',
        fill: INK,
        'font-weight': 800
    });
    return {
        body,
        T,
        poster: T - 0.9
    };
};
export const MOTIFS_WORDS = {
    'drag-sort': dragSort,
    'pair-connect': pairConnect,
    'sentence-build': sentenceBuild,
    timeline,
    'memory-flip': memoryFlip,
    'cycle-order': cycleOrder,
    'stroke-trace': strokeTrace,
    'map-pin': mapPin,
    'supply-demand': supplyDemand,
    'piano-rhythm': pianoRhythm,
    'color-paint': colorPaint,
    'block-code': blockCode,
    'lighthouse-sail': lighthouseSail
};
