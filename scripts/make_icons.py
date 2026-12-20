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


def scan_frame(d, cx, cy, half, w, length, fill):
    """Vier abgerundete Eck-Klammern (Scan-Rahmen)."""
    x0, y0, x1, y1 = cx - half, cy - half, cx + half, cy + half
    r = 62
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

    cx, cy = S // 2, int(S * 0.395)

    # Scan-Rahmen (weiche, runde Eck-Klammern)
    scan_frame(d, cx, cy, half=int(S * 0.20), w=30, length=120, fill=(255, 255, 255, 230))

    # „P“ mit sehr weichem Ambient-Schatten
    f_p = ImageFont.truetype(FONT_BOLD, 560)
    bb = d.textbbox((0, 0), "P", font=f_p)
    pw, ph = bb[2] - bb[0], bb[3] - bb[1]
    px = cx - pw / 2 - bb[0]
    py = cy - ph / 2 - bb[1]

    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.text((px, py + 16), "P", font=f_p, fill=(0, 0, 0, 70))
    shadow = shadow.filter(ImageFilter.GaussianBlur(60))
    img = Image.alpha_composite(img, shadow)

    d.text((px, py), "P", font=f_p, fill=(255, 255, 255, 255))

    # Mint-Punkt mit Glow (Scan-Fokus)
    dot_r = 44
    dot_cx, dot_cy = cx + int(S * 0.085), cy + int(S * 0.095)
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([dot_cx - dot_r * 2.2, dot_cy - dot_r * 2.2, dot_cx + dot_r * 2.2, dot_cy + dot_r * 2.2],
               fill=(120, 255, 220, 150))
    glow = glow.filter(ImageFilter.GaussianBlur(70))
    img = Image.alpha_composite(img, glow)

    d.ellipse([dot_cx - dot_r, dot_cy - dot_r, dot_cx + dot_r, dot_cy + dot_r], fill=(52, 196, 164, 255))
    d.ellipse([dot_cx - dot_r, dot_cy - dot_r, dot_cx + dot_r, dot_cy + dot_r], outline=(255, 255, 255, 235), width=14)

    # Wortmarke „PokéScan“
    f_w = ImageFont.truetype(FONT_BOLD, 188)
    y_word = int(S * 0.725)
    # gesamt zentrieren: beide Teile zusammen messen
    tr = 4
    w1 = sum(d.textlength(c, font=f_w) for c in "Poké") + tr * 3
    w2 = sum(d.textlength(c, font=f_w) for c in "Scan") + tr * 3
    total = w1 + w2
    x_start = cx - total / 2
    spaced_text(d, "Poké", f_w, x_start, y_word, (255, 255, 255, 255), tracking=tr, anchor_mid=False)
    spaced_text(d, "Scan", f_w, x_start + w1, y_word, (168, 247, 224, 255), tracking=tr, anchor_mid=False)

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
