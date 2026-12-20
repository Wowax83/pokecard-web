#!/usr/bin/env python3
"""Erzeugt die PWA-/Home-Screen-Icons für PokéScan (Wasserfarben-Hintergrund, P + Scan-Rahmen, Wortmarke).

Aufruf: python3 scripts/make_icons.py  (benötigt Pillow + numpy)
"""
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = 2048  # Arbeitsgröße (2× 1024) für weiche Kanten
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def background():
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    t = ((xx + yy) / (2.0 * S)) ** 1.15
    top = np.array([52, 210, 178], dtype=np.float32)   # helles Mint-Teal
    mid = np.array([16, 140, 118], dtype=np.float32)
    bot = np.array([7, 62, 54], dtype=np.float32)      # tiefes Tannengrün
    tt = t[..., None]
    img = np.where(tt < 0.5, top + (mid - top) * (tt * 2), mid + (bot - mid) * ((tt - 0.5) * 2))
    # Wasserfarben-Flecken
    base = Image.fromarray(img.astype(np.uint8), "RGB").convert("RGBA")
    rnd = random.Random(7)
    blobs = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bd = ImageDraw.Draw(blobs)
    palette = [(150, 255, 225), (52, 196, 164), (10, 92, 78), (95, 224, 189), (200, 255, 240)]
    for _ in range(26):
        cx, cy = rnd.randint(-200, S + 200), rnd.randint(-200, S + 200)
        rx, ry = rnd.randint(220, 620), rnd.randint(200, 560)
        col = rnd.choice(palette)
        a = rnd.randint(14, 40)
        bd.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=col + (a,))
    blobs = blobs.filter(ImageFilter.GaussianBlur(150))
    base = Image.alpha_composite(base, blobs)

    # Papierkorn + Vignette
    arr = np.array(base.convert("RGB"), dtype=np.float32)
    rng = np.random.default_rng(11)
    arr += rng.normal(0, 1.3, arr.shape[:2])[..., None]
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    r = np.sqrt(((xx - S / 2) / (S / 2)) ** 2 + ((yy - S / 2) / (S / 2)) ** 2)
    arr *= np.clip(1.0 - 0.20 * np.clip(r - 0.35, 0, 1.2), 0.72, 1.0)[..., None]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB").convert("RGBA")


def round_cap_line(d, p0, p1, width, fill):
    d.line([p0, p1], fill=fill, width=width)
    for p in (p0, p1):
        d.ellipse([p[0] - width / 2, p[1] - width / 2, p[0] + width / 2, p[1] + width / 2], fill=fill)


def scan_frame(d, cx, cy, hw, hh, w, length, fill):
    """Vier abgerundete Eck-Klammern (Scan-Rahmen), rechteckig (hw/hh = halbe Breite/Höhe)."""
    x0, y0, x1, y1 = cx - hw, cy - hh, cx + hw, cy + hh
    r = min(62, int(hw * 0.45), int(hh * 0.45))
    for sx, sy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        px = x0 if sx > 0 else x1
        py = y0 if sy > 0 else y1
        # Ecke: kurze Bögen + zwei Schenkel
        if sx > 0 and sy > 0:      # oben links
            d.arc([px, py, px + 2 * r, py + 2 * r], 180, 270, fill=fill, width=w)
            round_cap_line(d, (px + r, py), (px + r + length, py), w, fill)
            round_cap_line(d, (px, py + r), (px, py + r + length), w, fill)
        elif sx < 0 and sy > 0:    # oben rechts
            d.arc([px - 2 * r, py, px, py + 2 * r], 270, 360, fill=fill, width=w)
            round_cap_line(d, (px - r, py), (px - r - length, py), w, fill)
            round_cap_line(d, (px, py + r), (px, py + r + length), w, fill)
        elif sx > 0 and sy < 0:    # unten links
            d.arc([px, py - 2 * r, px + 2 * r, py], 90, 180, fill=fill, width=w)
            round_cap_line(d, (px + r, py), (px + r + length, py), w, fill)
            round_cap_line(d, (px, py - r), (px, py - r - length), w, fill)
        else:                      # unten rechts
            d.arc([px - 2 * r, py - 2 * r, px, py], 0, 90, fill=fill, width=w)
            round_cap_line(d, (px - r, py), (px - r - length, py), w, fill)
            round_cap_line(d, (px, py - r), (px, py - r - length), w, fill)


def spaced_text(d, text, font, x, y, fill, tracking=0, anchor_mid=True):
    """Text mit leichtem Buchstabenabstand zeichnen (PIL kennt kein Tracking)."""
    widths = [d.textlength(ch, font=font) for ch in text]
    total = sum(widths) + tracking * (len(text) - 1)
    cur = x - total / 2 if anchor_mid else x
    for ch, wch in zip(text, widths):
        d.text((cur, y), ch, font=font, fill=fill)
        cur += wch + tracking
    return total


def compose():
    img = background()
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    cx, cy = S // 2, S // 2
    MINT = (168, 247, 224, 255)
    WHITE = (255, 255, 255, 255)

    # „PS“ oben links im Scan-Rahmen: P weiß, S im Mint-Ton der Wortmarke
    f_ps = ImageFont.truetype(FONT_BOLD, int(S * 0.19))
    frame_pad = int(S * 0.04)
    pad_x, pad_y = int(S * 0.105), int(S * 0.105)
    bb = d.textbbox((0, 0), "PS", font=f_ps)
    px = pad_x - bb[0]
    py = pad_y - bb[1]
    block_w, block_h = bb[2] - bb[0], bb[3] - bb[1]
    fcx = px + bb[0] + block_w / 2
    fcy = py + bb[1] + block_h / 2
    hw, hh = block_w / 2 + frame_pad, block_h / 2 + frame_pad

    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.text((px, py + 16), "PS", font=f_ps, fill=(0, 0, 0, 70))
    shadow = shadow.filter(ImageFilter.GaussianBlur(50))
    img = Image.alpha_composite(img, shadow)

    scan_frame(d, fcx, fcy, hw, hh, w=26, length=int(min(hw, hh) * 0.5), fill=(255, 255, 255, 225))
    wP = d.textlength("P", font=f_ps)
    d.text((px, py), "P", font=f_ps, fill=WHITE)
    d.text((px + wP, py), "S", font=f_ps, fill=MINT)

    # Wortmarke „PokéScan“ schräg von links unten nach rechts oben
    angle = 38  # Grad gegen die Waagerechte
    target = int(S * 0.88)  # Länge entlang der Diagonalen
    tr = max(4, int(S * 0.006))
    lo, hi = 40, 600
    while lo < hi:
        mid = (lo + hi + 1) // 2
        fnt = ImageFont.truetype(FONT_BOLD, mid)
        if sum(d.textlength(c, font=fnt) for c in "PokéScan") + tr * 7 <= target:
            lo = mid
        else:
            hi = mid - 1
    f_w = ImageFont.truetype(FONT_BOLD, lo)
    widths = [d.textlength(c, font=f_w) for c in "PokéScan"]
    total = sum(widths) + tr * 7
    asc, desc = f_w.getmetrics()
    th = asc + desc + 60
    txt = Image.new("RGBA", (int(total) + 80, th), (0, 0, 0, 0))
    td = ImageDraw.Draw(txt)
    cur = 40.0
    for i, ch in enumerate("PokéScan"):
        td.text((cur, 30), ch, font=f_w, fill=MINT if i >= 4 else WHITE)
        cur += widths[i] + tr

    # weicher Schatten + Drehung
    sh = Image.new("RGBA", txt.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, 80), (0, 0), txt.split()[3])
    sh = sh.filter(ImageFilter.GaussianBlur(16))
    rot_sh = sh.rotate(angle, resample=Image.BICUBIC, expand=True)
    rot = txt.rotate(angle, resample=Image.BICUBIC, expand=True)

    pos = (cx - rot.width // 2, cy - rot.height // 2)
    img.paste(rot_sh, (pos[0], pos[1] + 14), rot_sh)
    img.paste(rot, pos, rot)

    out = Image.alpha_composite(img, layer)
    return out.convert("RGB")


def main():
    img = compose()
    app_dir = os.path.join(ROOT, "app")
    pub_dir = os.path.join(ROOT, "public")
    os.makedirs(pub_dir, exist_ok=True)

    img.resize((512, 512), Image.LANCZOS).save(os.path.join(app_dir, "icon.png"), optimize=True)
    img.resize((180, 180), Image.LANCZOS).save(os.path.join(app_dir, "apple-icon.png"))
    img.resize((512, 512), Image.LANCZOS).save(os.path.join(pub_dir, "icon-512.png"))
    img.resize((192, 192), Image.LANCZOS).save(os.path.join(pub_dir, "icon-192.png"))
    img.resize((256, 256), Image.LANCZOS).save(os.path.join(pub_dir, "icon-256.png"))
    img.resize((48, 48), Image.LANCZOS).save(
        os.path.join(app_dir, "favicon.ico"),
        sizes=[(16, 16), (32, 32), (48, 48), (64, 64)],
    )
    print("Icons geschrieben:", os.path.join(app_dir, "icon.png"), "etc.")


if __name__ == "__main__":
    main()
