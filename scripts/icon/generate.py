"""Pixel-art app icon for The AoB's Pixel Tennis: a tennis ball hitting a white court line.

Everything is drawn on a 54x54 pixel grid that maps to Android's 108dp
adaptive-icon canvas (1 grid px = 2dp). Usage:
    python3 scripts/icon/generate.py preview OUT_DIR
    python3 scripts/icon/generate.py android RES_DIR [VARIANT]
    python3 scripts/icon/generate.py logo OUT_PNG [SCALE]   (animated start-screen logo strip)
"""
import math
import os
import sys

from PIL import Image, ImageDraw

G = 54  # grid size
NAVY = (27, 21, 48)  # 0x1b1530 outline colour used in-game
BALL = (228, 255, 58)  # 0xe4ff3a
BALL_DARK = (176, 204, 20)
BALL_LIGHT = (248, 255, 190)
WHITE = (255, 255, 255)
COURT = (58, 111, 214)  # 0x3a6fd6
COURT_DARK = (47, 92, 186)
GRASS = (47, 158, 88)  # 0x2f9e58
GRASS_DARK = (38, 132, 73)
PINK = (255, 79, 139)  # 0xff4f8b
CHALK = (232, 240, 255)


def canvas(fill=(0, 0, 0, 0), size=(G, G)):
    return Image.new("RGBA", size, fill)


def put(img, x, y, c):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((int(x), int(y)), c + (255,) if len(c) == 3 else c)


def line_band(img, a, b, w, colour, shade=None):
    """Fill pixels within distance w/2 of the infinite line through a, b."""
    (x1, y1), (x2, y2) = a, b
    dx, dy = x2 - x1, y2 - y1
    n = math.hypot(dx, dy)
    for y in range(img.height):
        for x in range(img.width):
            d = ((x + 0.5 - x1) * dy - (y + 0.5 - y1) * dx) / n
            if abs(d) <= w / 2:
                put(img, x, y, colour)
            elif shade and w / 2 < d <= w / 2 + 1:
                put(img, x, y, shade)


def ball(img, cx, cy, r, sx=1.0, sy=1.0, seam=True, spin=0.0):
    """Ball with navy outline, shading, highlight and a curved seam.
    sx/sy squash the ball (impact); spin turns the seam (radians)."""
    rx, ry = r * sx, r * sy
    inside = lambda x, y, k=0: ((x + 0.5 - cx) / (rx + k)) ** 2 + ((y + 0.5 - cy) / (ry + k)) ** 2 <= 1
    for y in range(img.height):
        for x in range(img.width):
            if not inside(x, y) and any(inside(x + i, y + j) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                put(img, x, y, NAVY)
    for y in range(img.height):
        for x in range(img.width):
            if not inside(x, y):
                continue
            u, v = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
            c = BALL
            if u * 0.6 + v * 0.8 > 0.55:
                c = BALL_DARK
            if (u + 0.45) ** 2 + (v + 0.45) ** 2 < 0.06:
                c = BALL_LIGHT
            if seam:
                # two arcs, like the classic tennis-ball seam
                if spin:
                    u, v = u * math.cos(spin) - v * math.sin(spin), u * math.sin(spin) + v * math.cos(spin)
                s1 = abs(math.hypot(u + 1.05, v - 1.05) - 0.95) < 0.12
                s2 = abs(math.hypot(u - 1.05, v + 1.05) - 0.95) < 0.12
                if s1 or s2:
                    c = WHITE
            put(img, x, y, c)


def streaks(img, cx, cy, r, ang, colour=WHITE, lengths=(10, 14, 8)):
    """Speed lines trailing behind the ball, angle in degrees (direction of travel)."""
    a = math.radians(ang)
    dx, dy = -math.cos(a), -math.sin(a)  # behind the ball
    px, py = -dy, dx
    for i, L in zip((-1, 0, 1), lengths):
        ox, oy = cx + px * i * r * 0.6 + dx * (r + 2), cy + py * i * r * 0.6 + dy * (r + 2)
        for t in range(L):
            if t % 5 == 4:
                continue
            put(img, round(ox + dx * t - 0.5), round(oy + dy * t - 0.5), colour)


def puff(img, pts, colour=CHALK, outline=NAVY):
    """Chalk-dust puffs: list of (x, y, r)."""
    for x0, y0, r in pts:
        for y in range(img.height):
            for x in range(img.width):
                d = math.hypot(x + 0.5 - x0, y + 0.5 - y0)
                if d <= r + 1 and img.getpixel((x, y))[3] == 0:
                    put(img, x, y, outline)
    for x0, y0, r in pts:
        for y in range(img.height):
            for x in range(img.width):
                if math.hypot(x + 0.5 - x0, y + 0.5 - y0) <= r:
                    put(img, x, y, colour)


def sparks(img, cx, cy, rays, colour=WHITE):
    """Short impact ticks radiating from a contact point: (angle_deg, start, length)."""
    for ang, r0, L in rays:
        a = math.radians(ang)
        for t in range(L):
            put(img, round(cx + math.cos(a) * (r0 + t) - 0.5), round(cy + math.sin(a) * (r0 + t) - 0.5), colour)


def chips(img, pts, colour=WHITE):
    """Square chalk chips: (x, y, size)."""
    for x0, y0, n in pts:
        for y in range(y0, y0 + n):
            for x in range(x0, x0 + n):
                put(img, x, y, colour)


def shadow(img, cx, cy, rx, ry, colour):
    for y in range(img.height):
        for x in range(img.width):
            if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1:
                put(img, x, y, colour)


def dither(img, colour, alt):
    for y in range(img.height):
        for x in range(img.width):
            if (x // 3 + y // 3) % 2 == 0 and img.getpixel((x, y))[:3] == colour:
                put(img, x, y, alt)


# --- variants: each returns (background, foreground) on the 54 grid -------


def v_eagle(size=(G, G), ox=0, oy=0):
    """A: 'Eagle eye' close-up. Blue court, diagonal line, ball squashing on it.
    size/ox/oy let the splash screen draw the same scene on a larger grid."""
    bg = canvas(COURT + (255,), size)
    line_band(bg, (ox, oy + 39), (ox + 54, oy + 15), 9, WHITE, shade=COURT_DARK)
    fg = canvas(size=size)
    shadow(fg, ox + 29, oy + 31, 9, 2.5, (196, 210, 236, 255))
    streaks(fg, ox + 25, oy + 22, 9, 40)
    ball(fg, ox + 27, oy + 23, 9, sx=1.08, sy=0.92)
    pts = [(14, 27, 2), (11, 31, 1), (16, 23, 1), (38, 20, 2), (42, 23, 1), (40, 17, 1), (35, 35, 2), (39, 37, 1)]
    chips(fg, [(x + ox, y + oy, n) for x, y, n in pts])
    return bg, fg


def v_corner():
    """B: Top-down court corner (baseline + sideline) on green, ball on the
    corner with the pink landing marker from the game."""
    bg = canvas(GRASS + (255,))
    for y in range(G):
        for x in range(G):
            if (x // 6) % 2 == 0:
                put(bg, x, y, GRASS_DARK)
            if x >= 20 and y <= 33:
                put(bg, x, y, COURT)
    for y in range(0, 37):  # sideline
        for x in range(17, 22):
            put(bg, x, y, WHITE)
    for y in range(32, 37):  # baseline
        for x in range(17, G):
            put(bg, x, y, WHITE)
    fg = canvas()
    for y in range(G):  # landing marker diamond
        for x in range(G):
            d = abs(x + 0.5 - 22) + abs(y + 0.5 - 34) * 1.5
            if 9 <= d <= 11:
                put(fg, x, y, PINK)
    streaks(fg, 27, 25, 8.5, 50)
    ball(fg, 26, 26, 8.5)
    chips(fg, [(11, 29, 2), (9, 33, 1), (12, 38, 1), (36, 39, 2), (40, 41, 1), (33, 42, 1)])
    return bg, fg


def v_bold():
    """C: Graphic: navy background, chunky horizontal line, squashed ball
    with big motion streaks."""
    bg = canvas(NAVY + (255,))
    for y in range(33, 39):
        for x in range(G):
            put(bg, x, y, WHITE)
    for x in range(G):
        put(bg, x, 39, (120, 130, 180))
    fg = canvas()
    streaks(fg, 28, 27, 9, 60, colour=BALL, lengths=(8, 11, 8))
    ball(fg, 28, 28, 9, sx=1.18, sy=0.8)
    chips(fg, [(12, 31, 2), (9, 28, 1), (15, 27, 1), (41, 31, 2), (45, 28, 1), (40, 27, 1)])
    sparks(fg, 28, 33, [(200, 15, 3), (-20, 15, 3)], colour=BALL)
    return bg, fg


VARIANTS = {"eagle": v_eagle, "corner": v_corner, "bold": v_bold}


def composite(bg, fg):
    out = bg.copy()
    out.alpha_composite(fg)
    return out


def upscale(img, px):
    return img.resize((px, px), Image.NEAREST)


def mask(img, shape, px):
    """Preview the icon as a launcher would crop it (inner 72dp of 108dp)."""
    big = upscale(img, px * 3 // 2)
    off = px // 4
    big = big.crop((off, off, off + px, off + px))
    m = Image.new("L", (px, px), 0)
    d = ImageDraw.Draw(m)
    if shape == "circle":
        d.ellipse((0, 0, px - 1, px - 1), fill=255)
    else:
        d.rounded_rectangle((0, 0, px - 1, px - 1), radius=px // 4, fill=255)
    big.putalpha(m)
    return big


def preview(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    tile, pad = 288, 40
    names = list(VARIANTS)
    sheet = Image.new("RGBA", (pad + len(names) * (tile + pad), 3 * (tile + pad) + pad + 40), (245, 240, 228, 255))
    d = ImageDraw.Draw(sheet)
    for i, n in enumerate(names):
        bg, fg = VARIANTS[n]()
        full = composite(bg, fg)
        x = pad + i * (tile + pad)
        d.text((x, 14), f"{chr(65 + i)}: {n}", fill=NAVY)
        sheet.alpha_composite(upscale(full, tile), (x, pad))
        sheet.alpha_composite(mask(full, "circle", tile), (x, pad + tile + pad))
        small = mask(full, "squircle", 96)
        sheet.alpha_composite(small, (x, pad + 2 * (tile + pad)))
        sheet.alpha_composite(mask(full, "circle", 48), (x + 120, pad + 2 * (tile + pad) + 24))
        upscale(full, 512).save(os.path.join(out_dir, f"icon-{n}.png"))
    sheet.save(os.path.join(out_dir, "icon-variants.png"))


DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
SPLASH = {  # Capacitor's default splash sizes (portrait w, h)
    "mdpi": (320, 480), "hdpi": (480, 800), "xhdpi": (720, 1280),
    "xxhdpi": (960, 1600), "xxxhdpi": (1280, 1920),
}


def splash(w, h):
    """Same scene on a bigger grid so the line runs edge to edge; the ball
    takes up about 40% of the short side."""
    scale = max(1, round(min(w, h) * 0.55 / G))
    gw, gh = -(-w // scale), -(-h // scale)
    bg, fg = v_eagle((gw, gh), (gw - G) // 2, (gh - G) // 2)
    img = composite(bg, fg).resize((gw * scale, gh * scale), Image.NEAREST)
    return img.crop((0, 0, w, h)).convert("RGB")


def android(res, name="eagle"):
    bg, fg = VARIANTS[name]()
    full = composite(bg, fg)
    for d, k in DENSITIES.items():
        folder = os.path.join(res, f"mipmap-{d}")
        upscale(fg, int(108 * k)).save(os.path.join(folder, "ic_launcher_foreground.png"))
        upscale(bg, int(108 * k)).convert("RGB").save(os.path.join(folder, "ic_launcher_background.png"))
        legacy = int(48 * k)
        mask(full, "squircle", legacy).save(os.path.join(folder, "ic_launcher.png"))
        mask(full, "circle", legacy).save(os.path.join(folder, "ic_launcher_round.png"))
        pw, ph = SPLASH[d]
        splash(pw, ph).save(os.path.join(res, f"drawable-port-{d}", "splash.png"))
        splash(ph, pw).save(os.path.join(res, f"drawable-land-{d}", "splash.png"))
    splash(480, 320).save(os.path.join(res, "drawable", "splash.png"))
    # Play Store listing icon (512x512, full bleed; Play applies its own mask)
    upscale(full, 512).convert("RGB").save(os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(res))), "ic_launcher-playstore.png"))


# --- animated start-screen logo ---------------------------------------------

LOGO_FRAMES = 16
LOGO_IMPACT = 6  # frame where the ball squashes on the line (styles/screens.css syncs the punch to it)
LOGO_STILL = 7  # frame shown when motion is reduced: closest to the app icon


def logo_frame(i):
    """One frame of the eagle-eye bounce, cropped to the launcher's visible 36x36
    circle (grid 9..45) with a pixel-stepped navy rim."""
    bg = canvas(COURT + (255,))
    line_band(bg, (0, 39), (54, 15), 9, WHITE, shade=COURT_DARK)
    fg = canvas()
    cx, cy = 27, 25  # contact point on the line
    # path position per frame (-1 = far up-left, 0 = contact, 1 = gone off to the right); None = off screen
    path = [-0.72, -0.56, -0.42, -0.3, -0.19, -0.09, 0.0, 0.03, 0.12, 0.24, 0.38, 0.54, 0.72, 0.92, None, None]
    t = path[i]
    k = i - LOGO_IMPACT
    if 1 <= k <= 4:  # chalk dust puffs out of the contact point and fades
        sp = [0, 4, 7, 9, 10][k]
        r = [0, 2.2, 2.6, 2.0, 1.2][k]
        puff(fg, [(cx - sp, cy + 3 - sp * 0.2, r), (cx + sp + 1, cy + 1 - sp * 0.45, r), (cx - sp * 0.3, cy + 5 + sp * 0.15, r * 0.8)])
    if t is not None:
        a = math.radians(40 if t < 0 else -20)
        dx, dy = math.cos(a), math.sin(a)
        gx, gy = cx + dx * t * 24, cy + dy * t * 24
        h = 22 * t * t  # height above the court
        r = 7 * (1 + h / 70)
        sh = max(2.0, 7 - h * 0.2)
        shadow(fg, gx + 1, gy + 5, sh, sh * 0.32, (196, 210, 236, 255))
        bx, by = gx, gy - h * 0.6
        if i == LOGO_IMPACT:
            sparks(fg, cx, cy + 1, [(ang, 11, 3) for ang in (200, 235, 270, 305, 340, 20)])
            ball(fg, bx, by + 1, r, sx=1.36, sy=0.7, spin=t * 3)
        elif i == LOGO_IMPACT + 1:
            ball(fg, bx, by, r, sx=1.12, sy=0.88, spin=t * 3)
        else:
            streaks(fg, bx, by, r, 40 if t < 0 else -20, lengths=(4, 7, 4))
            ball(fg, bx, by, r, sx=0.95, sy=1.05, spin=t * 3)
    full = composite(bg, fg).crop((9, 9, 45, 45))
    n = 36
    for y in range(n):
        for x in range(n):
            d = math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2)
            if d > n / 2:
                full.putpixel((x, y), (0, 0, 0, 0))
            elif d > n / 2 - 1:
                full.putpixel((x, y), NAVY + (255,))
    return full


def logo(out_png, scale=1):
    """Horizontal sprite strip of LOGO_FRAMES frames, 36x36 art pixels each."""
    strip = canvas(size=(36 * LOGO_FRAMES, 36))
    for i in range(LOGO_FRAMES):
        strip.alpha_composite(logo_frame(i), (36 * i, 0))
    strip.resize((strip.width * scale, 36 * scale), Image.NEAREST).save(out_png)


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "preview":
        preview(sys.argv[2])
    elif cmd == "logo":
        logo(sys.argv[2], *(int(v) for v in sys.argv[3:4]))
    elif cmd == "android":
        android(sys.argv[2], *(sys.argv[3:4]))
