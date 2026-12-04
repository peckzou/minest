"""App Store marketing images from the raw screenshots (tools/appstore/capture.mjs → appstore/out/raw/<lang>/).
Each image: a headline and a line under it on a soft gradient, and the screenshot in a phone outline below.
    python3 tools/appstore/compose.py --fonts <dir with NotoSansSC.ttf and Inter.ttf> --out <dir>
Writes <out>/<size>/<lang>/<n>.png for the 6.9-inch sizes App Store Connect takes (1320 × 2868 and 1290 × 2796).
"""
import argparse, json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
COPY = json.loads((HERE / 'copy.json').read_text(encoding='utf-8'))
SIZES = {'6.9-1320x2868': (1320, 2868), '6.9-1290x2796': (1290, 2796)}


def gradient(w, h, top, bottom):
    g = Image.new('RGB', (1, 256))
    for y in range(256):
        t = y / 255
        g.putpixel((0, y), tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return g.resize((w, h), Image.BICUBIC)


def hexrgb(s):
    s = s.lstrip('#'); return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


def wrap(draw, text, font, width):
    """Lines that fit: by words for English, by characters for Chinese."""
    if '\n' in text:
        return [l for part in text.split('\n') for l in wrap(draw, part, font, width)]
    cjk = any('一' <= c <= '鿿' for c in text)
    words = list(text) if cjk else text.split(' ')
    sep = '' if cjk else ' '
    lines, cur = [], ''
    for w in words:
        nxt = (cur + sep + w) if cur else w
        if draw.textlength(nxt, font=font) <= width or not cur:
            cur = nxt
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    # keep Chinese punctuation off the start of a line
    for i in range(1, len(lines)):
        if lines[i][:1] in '，。、：；！？' and len(lines[i - 1]) > 1:
            lines[i - 1] += lines[i][0]; lines[i] = lines[i][1:]
    return lines


def balanced(draw, text, font, width):
    """As few lines as fit, then as even as they can be (no lone last word)."""
    lines = wrap(draw, text, font, width)
    if '\n' in text or len(lines) < 2:
        return lines
    w = width
    while w > width * 0.4:
        nxt = wrap(draw, text, font, w - 8)
        if len(nxt) > len(lines):
            break
        w -= 8
    return wrap(draw, text, font, w)


def compose(shot, size, item, lang, fonts):
    W, H = size
    s = W / 1290
    top, bottom = hexrgb(item['bg'][0]), hexrgb(item['bg'][1])
    img = gradient(W, H, top, bottom)
    d = ImageDraw.Draw(img)
    zh = lang == 'zh'
    head_font = ImageFont.truetype(str(fonts / ('NotoSansSC.ttf' if zh else 'Inter.ttf')), int((104 if zh else 100) * s))
    sub_font = ImageFont.truetype(str(fonts / ('NotoSansSC.ttf' if zh else 'Inter.ttf')), int(50 * s))
    for f, wght in ((head_font, 800), (sub_font, 500)):
        try: f.set_variation_by_axes([wght] if zh else [32, wght])
        except Exception:
            try: f.set_variation_by_axes([wght])
            except Exception: pass
    head_lines = balanced(d, item[lang][0], head_font, W - int(160 * s))
    sub_lines = balanced(d, item[lang][1], sub_font, W - int(200 * s))
    head_h, sub_h = int((140 if zh else 128) * s), int(70 * s)
    block = len(head_lines) * head_h + int(18 * s) + len(sub_lines) * sub_h
    phone_top = int(760 * s)
    y = int(110 * s) + max(0, (phone_top - int(150 * s) - block) // 2)
    for line in head_lines:
        tw = d.textlength(line, font=head_font)
        d.text(((W - tw) / 2, y), line, font=head_font, fill=(255, 255, 255))
        y += head_h
    y += int(18 * s)
    for line in sub_lines:
        tw = d.textlength(line, font=sub_font)
        d.text(((W - tw) / 2, y), line, font=sub_font, fill=(255, 255, 255, 215) if False else tuple(int(255 * 0.86 + c * 0.14) for c in top))
        y += sub_h
    # the phone: screenshot with rounded corners inside a dark outline, its bottom running off the image
    y = phone_top
    pw = int(W * 0.80)
    ph = int(pw * shot.height / shot.width)
    frame = int(24 * s)
    radius = int(118 * s)
    x = (W - pw) // 2
    shadow = Image.new('L', (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle((x - frame, y - frame + int(30 * s), x + pw + frame, y + ph + frame + int(30 * s)), radius + frame, fill=110)
    img.paste((0, 0, 0), (0, 0), shadow.filter(ImageFilter.GaussianBlur(int(46 * s))))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((x - frame, y - frame, x + pw + frame, y + ph + frame), radius + frame, fill=(18, 20, 26))
    d.rounded_rectangle((x - frame + 3, y - frame + 3, x + pw + frame - 3, y + ph + frame - 3), radius + frame - 3, outline=(70, 74, 86), width=max(2, int(3 * s)))
    screen = shot.convert('RGB').resize((pw, ph), Image.LANCZOS)
    mask = Image.new('L', (pw, ph), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, pw - 1, ph - 1), radius, fill=255)
    img.paste(screen, (x, y), mask)
    return img


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--fonts', required=True)
    ap.add_argument('--raw', default=str(ROOT / 'appstore/out/raw'))
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    fonts, raw, out = Path(a.fonts), Path(a.raw), Path(a.out)
    for lang in ('zh', 'en'):
        for n, item in enumerate(COPY, 1):
            src = raw / lang / (item['scene'] + '.jpg')
            if not src.exists():
                print('missing', src); continue
            shot = Image.open(src)
            for name, size in SIZES.items():
                dst = out / name / lang / f'{n:02d}-{item["scene"].split("-", 1)[1]}.png'
                dst.parent.mkdir(parents=True, exist_ok=True)
                compose(shot, size, item, lang, fonts).save(dst, optimize=True)
            print('ok', lang, item['scene'])


if __name__ == '__main__':
    main()
