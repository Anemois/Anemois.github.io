"""The grey pictures that lie on things: plaster, wood, steel, cloth, print. Drawn here, 512 px each, all of
them repeating at their edges but the cards (`door`, `print`, `night`, `rug`). Middle grey leaves a surface's tone as it is."""

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import leadart

N = 512
# the leads' sheets come last, then as many sheets with the red on them (leadart.py)
NAMES = ["plain", "plaster", "wood", "floor", "steel", "leather", "cork", "cloth", "rug", "door", "print", "night", "leads0", "leads1", "leads2"]
LAYER = {name: i for i, name in enumerate(NAMES)}
# added to a skin's number: painted in stamp red
RED = 32
# metres one picture covers
SIZE = {"plain": 1.0, "plaster": 2.0, "wood": 0.9, "floor": 1.5, "steel": 0.8, "leather": 0.4, "cork": 0.7, "cloth": 0.25}


def noise(seed, low, high=None, stretch=(1, 1), power=1.6):
    """Repeating noise, about -1..1, of waves between `low` and `high` a picture; `stretch` (x, y) draws it out."""
    rng = np.random.default_rng(seed)
    fy, fx = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.rfftfreq(N) * N, indexing="ij")
    f = np.hypot(fx * stretch[0], fy * stretch[1])
    keep = np.where((f >= low) & (f <= (high or N)), np.maximum(f, 1) ** -power, 0)
    made = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((N, N))) * keep, s=(N, N))
    return made / (made.std() * 2 + 1e-9)


def strokes(seed, count, length, width=1, bend=0.15, way=None):
    """Repeating thin lines, 0..1: scratches and cracks."""
    rng = np.random.default_rng(seed)
    picture = Image.new("L", (N * 3, N * 3))
    draw = ImageDraw.Draw(picture)
    for _ in range(count):
        x, y = rng.uniform(0, N, 2)
        a = rng.uniform(0, 2 * np.pi) if way is None else way + rng.normal(0, 0.12)
        points = []
        for _ in range(int(rng.uniform(0.3, 1) * length / 6)):
            points.append((x, y))
            a += rng.normal(0, bend)
            x, y = x + 6 * np.cos(a), y + 6 * np.sin(a)
        light = int(rng.uniform(70, 255))
        for dx in (0, N, 2 * N):
            for dy in (0, N, 2 * N):
                draw.line([(p + dx, q + dy) for p, q in points], fill=light, width=width)
    return np.asarray(picture, float)[N : 2 * N, N : 2 * N] / 255


def font(size, bold=True, face="LiberationMono"):
    return ImageFont.truetype(f"/usr/share/fonts/truetype/liberation/{face}-{'Bold' if bold else 'Regular'}.ttf", size)


def plain():
    return 0.5 + 0.02 * noise(1, 8)


def plaster():
    old = np.clip(noise(2, 1, 5), -1, 1.2)
    p = 0.5 + 0.055 * old + 0.035 * noise(3, 6, 60) + 0.018 * noise(4, 60, power=0.6)
    # where damp got in, and hairline cracks
    p -= 0.10 * np.clip(noise(5, 1, 7) - 0.75, 0, 1)
    return p - 0.13 * strokes(6, 7, 420, bend=0.35)


def grain(seed, y_waves=14):
    rings = noise(seed, 1, 6, stretch=(9, 1))
    lines = np.sin(2 * np.pi * (rings * 2.2 + np.linspace(0, y_waves, N, endpoint=False)[:, None]))
    return 0.05 * lines + 0.07 * noise(seed + 1, 12, stretch=(26, 1), power=0.9) + 0.05 * rings


def wood():
    return 0.5 + grain(11) - 0.06 * strokes(13, 14, 200, bend=0.03, way=0.0) + 0.02 * noise(14, 1, 4)


def floor():
    p, rows = np.zeros((N, N)), 12
    rng = np.random.default_rng(21)
    base = [grain(22 + 3 * k, 30) for k in range(3)]
    tall = N / rows
    for r in range(rows):
        y0, y1 = round(r * tall), round((r + 1) * tall)
        joint = int(rng.integers(0, N))
        for half in range(2):
            columns = (np.arange(N // 2) + joint + half * N // 2) % N
            shade = rng.uniform(-0.10, 0.09)
            p[y0:y1, columns] = 0.5 + shade + np.roll(base[r % 3], int(rng.integers(0, N)), 1)[y0:y1][:, columns] * 0.9
            p[y0:y1, columns[0]] = 0.16
        p[y0, :] = 0.12
        p[y1 - 1, :] = p[y1 - 1, :] * 0.6
    # trodden and scraped
    return p + 0.07 * noise(31, 1, 6) + 0.08 * strokes(32, 40, 120, bend=0.06) - 0.09 * strokes(33, 30, 90, bend=0.1)


def steel():
    chips = np.clip(noise(41, 20, 90, power=1.0) - 1.15, 0, 0.4)
    return 0.5 + 0.03 * noise(42, 1, 8) + 0.025 * noise(43, 40, stretch=(1, 7), power=0.7) + 0.16 * strokes(44, 22, 110, bend=0.05) - 0.8 * chips


def leather():
    return 0.5 + 0.07 * noise(51, 22, 80, power=0.4) + 0.05 * noise(52, 1, 6) - 0.10 * strokes(53, 40, 60, bend=0.6)


def cork():
    grains = noise(61, 30, 120, power=0.5)
    return 0.5 + 0.10 * grains + 0.05 * noise(62, 2, 12) - 0.24 * np.clip(noise(63, 22, 70, power=0.7) - 0.95, 0, 1) + 0.12 * np.clip(grains - 1.1, 0, 1)


def cloth():
    y, x = np.mgrid[0:N, 0:N]
    twill = np.sin(2 * np.pi * (x + y) * 64 / N) * 0.05
    return 0.5 + twill + 0.05 * noise(71, 3, 40) + 0.03 * noise(72, 60, power=0.4)


def rug():
    """A worn Persian one, mirrored about both middles."""
    n = N // 2
    y, x = np.mgrid[0:n, 0:n] / n
    p = np.full((n, n), 0.34)
    edge = np.minimum(x * 1.5, y)
    for a, b, tone in ((0, 0.03, 0.62), (0.03, 0.05, 0.12), (0.05, 0.19, 0.5), (0.19, 0.21, 0.12), (0.21, 0.24, 0.66), (0.24, 0.255, 0.12)):
        p[(edge >= a) & (edge < b)] = tone
    along = np.where(x * 1.5 < y, y, x * 1.5)
    border = (edge >= 0.05) & (edge < 0.19)
    flower = np.cos(2 * np.pi * along * 8) * np.cos(2 * np.pi * (edge - 0.12) * 6)
    p[border & (flower > 0.35)] = 0.18
    p[border & (flower > 0.72)] = 0.75
    inside = edge >= 0.255
    vine = np.sin(9 * np.pi * x) * np.cos(7 * np.pi * y) + 0.6 * np.sin(17 * np.pi * y + 3 * x) * np.cos(19 * np.pi * x)
    p[inside & (vine > 0.55)] = 0.56
    p[inside & (vine < -0.75)] = 0.16
    r = np.hypot((1 - x) * 1.5, 1 - y) * (1 + 0.07 * np.cos(8 * np.arctan2(1 - y, (1 - x) * 1.5)))
    for a, tone in ((0.62, 0.12), (0.59, 0.58), (0.47, 0.16), (0.44, 0.4), (0.3, 0.64), (0.27, 0.2), (0.12, 0.6)):
        p[r < a] = tone
    p = np.block([[p, p[:, ::-1]], [p[::-1], p[::-1, ::-1]]])
    p = np.asarray(Image.fromarray((p * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.8)), float) / 255
    return 0.12 + 0.72 * p + 0.06 * noise(81, 1, 7) + 0.06 * noise(82, 50, stretch=(1, 4), power=0.4) + 0.1 * np.clip(noise(83, 1, 5) - 0.8, 0, 1)


def door():
    """The pane of the office door from inside: lit from the corridor, so its letters stand black and the wrong way round."""
    p = 0.80 + 0.05 * noise(91, 1, 4) + 0.05 * noise(92, 24, 70, power=0.5)
    y, x = np.mgrid[0:N, 0:N] / N
    p *= 1.05 - 0.55 * np.clip(np.hypot((x - 0.62) * 0.9, (y - 0.30) * 0.75), 0, 1)
    letters = Image.new("L", (N, N))
    draw = ImageDraw.Draw(letters)
    def line(text, y, size, face="LiberationSerif"):
        draw.text((N / 2, y), text, font=font(size, face=face), fill=255, anchor="mm")
    line("PRIVATE", 196, 82)
    line("INVESTIGATOR", 262, 57)
    draw.line((70, 304, 442, 304), fill=255, width=4)
    line("MISSING PERSONS", 336, 33, "LiberationSans")
    line("AND LOST LANES", 374, 33, "LiberationSans")
    letters = np.asarray(letters.filter(ImageFilter.GaussianBlur(0.7)), float)[:, ::-1] / 255
    return p * (1 - 0.95 * letters)


# where each card lies in the picture `print`, in 128ths: x0, y0, x1, y1
CARDS = {
    "paper": (0, 0, 48, 64), "typed": (48, 0, 84, 48), "photo": (84, 0, 128, 34), "face": (84, 34, 116, 74),
    "clock": (0, 64, 48, 112), "note": (48, 48, 84, 72), "label": (48, 72, 84, 82), "spines": (48, 82, 128, 112),
    "calendar": (116, 34, 128, 50), "ticket": (0, 112, 40, 128), "map": (40, 112, 72, 128),
}


def card(name):
    return tuple(c / 128 for c in CARDS[name])


def lead(name):
    """A lead's picture: its skin and its place there."""
    sheet, at = leadart.CARDS[name]
    return f"leads{sheet}", tuple(c / 128 for c in at)


def print_():
    """Everything with print on it, on one sheet."""
    rng = np.random.default_rng(101)
    sheet = Image.new("L", (N * 2, N * 2), 128)
    draw = ImageDraw.Draw(sheet)
    k = N * 2 / 128
    def area(name, tone):
        x0, y0, x1, y1 = (c * k for c in CARDS[name])
        draw.rectangle((x0, y0, x1 - 1, y1 - 1), fill=tone)
        return x0, y0, x1, y1
    def lines(x0, y0, x1, y1, step, tone=70, last=0.6, high=2):
        y = y0
        while y < y1:
            x = x0
            end = x0 + (x1 - x0) * (last if y + step >= y1 or rng.random() < 0.12 else 1)
            while x < end:
                w = rng.uniform(8, 30)
                draw.rectangle((x, y, min(x + w, end), y + high), fill=tone + int(rng.integers(0, 40)))
                x += w + 5
            y += step
    # the front page
    x0, y0, x1, y1 = area("paper", 196)
    draw.text(((x0 + x1) / 2, y0 + 34), "The Cursed Apple", font=font(40, face="LiberationSerif"), fill=22, anchor="mm")
    draw.line((x0 + 14, y0 + 62, x1 - 14, y0 + 62), fill=30, width=3)
    for i, text in enumerate(("PATRON STILL", "UNDEFEATED")):
        draw.text(((x0 + x1) / 2, y0 + 96 + 46 * i), text, font=font(46, face="LiberationSerif"), fill=18, anchor="mm")
    draw.rectangle((x0 + 126, y0 + 172, x1 - 126, y0 + 312), fill=70)
    draw.ellipse((x0 + 172, y0 + 196, x0 + 214, y0 + 250), fill=20)
    draw.pieslice((x0 + 146, y0 + 246, x0 + 240, y0 + 380), 180, 360, fill=20)
    draw.rectangle((x0 + 126, y0 + 313, x1 - 126, y0 + 330), fill=196)
    for i in range(3):
        a = x0 + 14 + i * 120
        lines(a, y0 + (172 if i != 1 else 332), a + 104, y1 - 14, 8)
    # a typed page
    x0, y0, x1, y1 = area("typed", 214)
    draw.text((x0 + 24, y0 + 22), "STATEMENT", font=font(26), fill=30)
    lines(x0 + 24, y0 + 66, x1 - 20, y1 - 40, 15, 60, high=3)
    # the scene of the crime: a street at night
    x0, y0, x1, y1 = area("photo", 206)
    draw.rectangle((x0 + 12, y0 + 12, x1 - 12, y1 - 12), fill=44)
    for i in range(7):
        a = x0 + 12 + i * 47
        top = y0 + rng.uniform(40, 120)
        draw.rectangle((a, top, a + 44, y1 - 70), fill=int(rng.integers(18, 34)))
        for _ in range(5):
            wx, wy = a + 6 + 11 * int(rng.integers(0, 3)), top + 8 + 14 * int(rng.integers(0, 6))
            draw.rectangle((wx, wy, wx + 5, wy + 8), fill=170)
    draw.polygon((x0 + 12, y1 - 12, x0 + 150, y1 - 70, x0 + 200, y1 - 70, x1 - 12, y1 - 12), fill=96)
    # a man in a hat, from the shoulders up
    x0, y0, x1, y1 = area("face", 214)
    draw.rectangle((x0 + 12, y0 + 12, x1 - 12, y1 - 52), fill=126)
    m = (x0 + x1) / 2
    draw.pieslice((m - 92, y0 + 160, m + 92, y0 + 360), 180, 360, fill=22)
    draw.rectangle((x0 + 12, y1 - 52, x1 - 12, y1 - 1), fill=214)
    draw.ellipse((m - 38, y0 + 76, m + 38, y0 + 184), fill=38)
    draw.ellipse((m - 78, y0 + 86, m + 78, y0 + 110), fill=14)
    draw.rounded_rectangle((m - 44, y0 + 42, m + 44, y0 + 102), 16, fill=14)
    # the clock
    x0, y0, x1, y1 = area("clock", 200)
    m, h, r = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2
    for i in range(60):
        a = i * np.pi / 30
        inner = 0.86 if i % 5 else 0.78
        draw.line((m + r * inner * np.sin(a), h - r * inner * np.cos(a), m + r * 0.92 * np.sin(a), h - r * 0.92 * np.cos(a)), fill=20, width=3 if i % 5 else 8)
    for i in range(12):
        a = (i + 1) * np.pi / 6
        draw.text((m + r * 0.64 * np.sin(a), h - r * 0.64 * np.cos(a)), str(i + 1), font=font(44, face="LiberationSerif"), fill=20, anchor="mm")
    for turn, long, wide in ((2 * np.pi * (2 + 10 / 60) / 12, 0.42, 13), (2 * np.pi * 10 / 60, 0.7, 8)):
        draw.line((m, h, m + r * long * np.sin(turn), h - r * long * np.cos(turn)), fill=14, width=wide)
    draw.ellipse((m - 12, h - 12, m + 12, h + 12), fill=14)
    # small ones
    x0, y0, x1, y1 = area("note", 205)
    for i in range(6):
        draw.line([(x0 + 24 + t * 14, y0 + 30 + i * 26 + rng.uniform(-5, 5)) for t in range(int(rng.integers(8, 17)))], fill=50, width=4)
    x0, y0, x1, y1 = area("label", 196)
    lines(x0 + 30, y0 + 26, x1 - 30, y1 - 24, 18, 40, high=6)
    x0, y0, x1, y1 = area("ticket", 188)
    draw.rectangle((x0 + 10, y0 + 10, x1 - 10, y1 - 10), outline=50, width=4)
    lines(x0 + 30, y0 + 34, x1 - 40, y1 - 26, 20, 50, high=5)
    x0, y0, x1, y1 = area("map", 176)
    for _ in range(9):
        a, b = rng.uniform(x0, x1), rng.uniform(x0, x1)
        draw.line((a, y0, b, y1), fill=90, width=4)
    x0, y0, x1, y1 = area("calendar", 206)
    draw.rectangle((x0, y0, x1, y0 + 34), fill=40)
    for i in range(4):
        for j in range(5):
            draw.rectangle((x0 + 10 + j * 16, y0 + 48 + i * 18, x0 + 18 + j * 16, y0 + 56 + i * 18), fill=80)
    # a row of books
    x0, y0, x1, y1 = area("spines", 10)
    x = x0
    while x < x1 - 8:
        w = min(rng.uniform(18, 46), x1 - x)
        top, tone = y0 + rng.uniform(0, 56), int(rng.integers(34, 130))
        draw.rectangle((x + 1, top, x + w - 1, y1), fill=tone)
        for f in (0.16, 0.24, 0.8):
            draw.rectangle((x + 3, top + (y1 - top) * f, x + w - 3, top + (y1 - top) * f + 4), fill=min(255, tone + 80))
        x += w
    p = np.asarray(sheet.resize((N, N), Image.LANCZOS), float) / 255
    return p * (1 + 0.05 * noise(103, 1, 9)) + 0.012 * noise(104, 60, power=0.3)


def night():
    """What the window shows: roofs across the street, a few lit panes, the lamp's haze."""
    rng = np.random.default_rng(111)
    y, x = np.mgrid[0:N, 0:N] / N
    haze = 0.30 * np.exp(-((x - 0.55) ** 2 / 0.10 + (y - 0.42) ** 2 / 0.10)) + 0.20 * y + 0.05
    picture = Image.fromarray((np.clip(haze, 0, 1) * 255).astype("uint8"))
    draw = ImageDraw.Draw(picture)
    for depth, tone in ((0, 34), (1, 16)):
        a = -20
        while a < N:
            w, top = int(rng.integers(60, 130)), int(rng.integers(120, 260)) + depth * 110
            draw.rectangle((a, top, a + w, N), fill=tone)
            if rng.random() < 0.5:
                draw.rectangle((a + w // 3, top - 34, a + w // 3 + 26, top), fill=tone)
            for wx in range(a + 10, a + w - 12, 20):
                for wy in range(top + 14, N - 10, 30):
                    if rng.random() < 0.16:
                        draw.rectangle((wx, wy, wx + 9, wy + 15), fill=int(rng.integers(90, 235)))
            a += w + int(rng.integers(0, 14))
    p = np.asarray(picture.filter(ImageFilter.GaussianBlur(1.6)), float) / 255
    return p + 0.35 * np.exp(-((x - 0.62) ** 2 + (y - 0.36) ** 2) / 0.004)


def draw_all():
    """Every picture under the next, as one tall one."""
    made = [f() for f in (plain, plaster, wood, floor, steel, leather, cork, cloth, rug, door, print_, night)] + leadart.draw_leads()
    assert len(made) == len(NAMES) + leadart.SHEETS
    return Image.fromarray((np.clip(np.concatenate(made), 0, 1) * 255).round().astype("uint8"))
