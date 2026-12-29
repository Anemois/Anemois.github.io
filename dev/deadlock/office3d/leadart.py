"""The pictures on the board's eight leads, and what is marked on them in stamp red. Each has to say at a glance what
its lead opens. All on three square sheets (layers of skins.png), two or three to a sheet, and their red on three more."""

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

N = 512
# drawn this much larger, then made small
K = 3
# sheet and place of each, in 128ths: x0, y0, x1, y1
CARDS = {
    "heroes": (0, (0, 0, 128, 72)), "matches": (0, (0, 72, 70, 128)), "pro": (0, (70, 72, 128, 120)),
    "players": (1, (0, 0, 76, 92)), "items": (1, (76, 0, 128, 83)),
    "board": (2, (0, 0, 84, 68)), "leaderboard": (2, (0, 68, 45, 128)), "patches": (2, (45, 68, 97, 128)),
}
SHEETS = 3


def font(size, face="LiberationMono-Bold"):
    return ImageFont.truetype(f"/usr/share/fonts/truetype/liberation/{face}.ttf", round(size * K))


class Card:
    """One picture being drawn, in its own final pixels: `ink` holds the greys, `red` how much red lies on it."""

    def __init__(self, w, h, tone, seed):
        self.w, self.h = w, h
        self.ink, self.red = Image.new("L", (w * K, h * K), tone), Image.new("L", (w * K, h * K), 0)
        self.rng = np.random.default_rng(seed)

    def on(self, red=False):
        return ImageDraw.Draw(self.red if red else self.ink)

    def box(self, x0, y0, x1, y1, fill, red=False, **more):
        self.on(red).rectangle([round(c * K) for c in (x0, y0, x1, y1)], fill=fill, **more)

    def round(self, x, y, rx, ry, fill, red=False):
        self.on(red).ellipse([round(c * K) for c in (x - rx, y - ry, x + rx, y + ry)], fill=fill)

    def shape(self, points, fill, red=False):
        self.on(red).polygon([(x * K, y * K) for x, y in points], fill=fill)

    def line(self, points, fill, wide, red=False):
        """A stroke with round ends and joints."""
        draw, r = self.on(red), wide * K / 2
        points = [(x * K, y * K) for x, y in points]
        draw.line(points, fill=fill, width=max(1, round(r * 2)), joint="curve")
        for x, y in (points[0], points[-1]):
            draw.ellipse((x - r, y - r, x + r, y + r), fill=fill)

    def curve(self, a, b, c, n=24):
        return [tuple(p * (1 - t) ** 2 + 2 * q * t * (1 - t) + r * t * t for p, q, r in zip(a, b, c)) for t in np.linspace(0, 1, n)]

    def ring(self, x, y, rx, ry, wide, turns=1.12, start=-1.9, tilt=0.0, fill=235):
        """A ring drawn by hand in red marker: it overshoots, and is never quite round."""
        a = np.linspace(start, start + turns * 2 * np.pi, 70)
        drift = 1 + 0.07 * np.linspace(0, 1, 70) + 0.02 * np.sin(a * 3)
        px, py = np.cos(a) * rx * drift, np.sin(a) * ry * drift
        self.line(list(zip(x + px * np.cos(tilt) - py * np.sin(tilt), y + px * np.sin(tilt) + py * np.cos(tilt))), fill, wide, red=True)

    def text(self, x, y, said, size, fill, face="LiberationMono-Bold", red=False, anchor="mm", wide=None):
        """`wide`: squeezed or drawn out to that many pixels."""
        f = font(size, face)
        if wide is None:
            return self.on(red).text((x * K, y * K), said, font=f, fill=fill, anchor=anchor)
        x0, y0, x1, y1 = f.getbbox(said)
        mask = Image.new("L", (x1 - x0, y1 - y0))
        ImageDraw.Draw(mask).text((-x0, -y0), said, font=f, fill=255)
        mask = mask.resize((round(wide * K), y1 - y0), Image.LANCZOS)
        (self.red if red else self.ink).paste(fill, (round(x * K - mask.width / 2), round(y * K - mask.height / 2)), mask)

    def typed(self, x, y, w, n, step, tone=70, high=2.0):
        """Lines of type too small to read: words as short bars."""
        for i in range(n):
            a, end = x, x + w * (1 if i % 4 != 3 else self.rng.uniform(0.35, 0.75))
            while a < end - 3:
                b = min(end, a + self.rng.uniform(5, 19))
                self.box(a, y + i * step, b, y + i * step + high, tone + int(self.rng.integers(0, 36)))
                a = b + 3.2

    def photo(self, x0, y0, x1, y1, paint):
        """`paint(sheet, w, h)` draws a photograph on a card of its own, which is then laid in with a photo's grain."""
        w, h = round(x1 - x0), round(y1 - y0)
        inner = Card(w, h, 128, int(self.rng.integers(1e6)))
        paint(inner, w, h)
        p = np.asarray(inner.ink.filter(ImageFilter.GaussianBlur(0.5 * K)), float)
        y, x = np.mgrid[0 : p.shape[0], 0 : p.shape[1]]
        p *= 1.08 - 0.42 * ((x / p.shape[1] - 0.5) ** 2 + (y / p.shape[0] - 0.5) ** 2) * 2
        grain = np.asarray(Image.fromarray(self.rng.normal(128, 34, (h, w)).clip(0, 255).astype("uint8")).resize(inner.ink.size, Image.BICUBIC), float) - 128
        self.ink.paste(Image.fromarray((p + grain * 0.22).clip(0, 255).astype("uint8")), (round(x0 * K), round(y0 * K)))

    def wear(self, folds=(), edge=26):
        """Age: darker toward the edges, folded where `folds` says (0..1; below 0 across)."""
        w, h = self.ink.size
        y, x = np.mgrid[0:h, 0:w]
        p = np.asarray(self.ink, float)
        near = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)) / K
        p -= edge * np.exp(-near / 7)
        spots = np.asarray(Image.fromarray(self.rng.normal(128, 60, (9, 9)).clip(0, 255).astype("uint8")).resize((w, h), Image.BICUBIC), float) - 128
        p += spots * 0.07
        for f in folds:
            away = (x - f * w if f > 0 else y + f * h) / K
            p += 20 * np.exp(-np.abs(away + 0.9)) - 34 * np.exp(-np.abs(away - 0.7))
        self.ink = Image.fromarray(p.clip(0, 255).astype("uint8"))

    def done(self):
        size = (self.w, self.h)
        # marker is laid on unevenly
        red = np.asarray(self.red.resize(size, Image.LANCZOS), float)
        return self.ink.resize(size, Image.LANCZOS), Image.fromarray((red * self.rng.uniform(0.86, 1, red.shape)).clip(0, 255).astype("uint8"))


# ------------------------------------------------------------ people, always blacked out

def figure(c, x, y, s, kind="hat", tone=14, rim=150):
    """Head and shoulders in black, a thin light along one side. `y`: the middle of the head, `s`: its half height."""
    form = Image.new("L", c.ink.size)
    d = ImageDraw.Draw(form)
    def p(points):
        d.polygon([((x + a * s) * K, (y + b * s) * K) for a, b in points], fill=255)
    def e(a, b, rx, ry):
        d.ellipse([round(v * K) for v in (x + (a - rx) * s, y + (b - ry) * s, x + (a + rx) * s, y + (b + ry) * s)], fill=255)
    e(0, 0, 0.74, 1)
    p([(-0.34, 0.6), (0.34, 0.6), (0.42, 1.5), (-0.42, 1.5)])
    # a coat: shoulders, and the collar turned up
    p([(-2.35, 4.6), (-2.2, 2.3), (-1.75, 1.75), (-0.62, 1.22), (0, 1.5), (0.62, 1.22), (1.75, 1.75), (2.2, 2.3), (2.35, 4.6)])
    p([(-0.95, 1.55), (-0.86, 0.55), (-0.3, 1.4), (0, 1.9), (0.3, 1.4), (0.86, 0.55), (0.95, 1.55)])
    if kind == "hat":
        e(0, -0.46, 1.62, 0.23)
        p([(-0.86, -0.5), (-0.78, -1.32), (-0.42, -1.52), (0, -1.36), (0.42, -1.52), (0.78, -1.32), (0.86, -0.5)])
    elif kind == "hair":
        e(0, -0.25, 1.0, 1.02)
        p([(-1.0, -0.3), (1.0, -0.3), (1.22, 1.25), (0.6, 1.5), (-0.6, 1.5), (-1.22, 1.25)])
    elif kind == "horns":
        for m in (-1, 1):
            p([(m * 0.25, -0.86), (m * 0.72, -0.55), (m * 1.22, -1.0), (m * 1.28, -1.75), (m * 0.98, -1.28), (m * 0.62, -1.1)])
    elif kind == "spikes":
        for i in range(-3, 4):
            p([(i * 0.24 - 0.2, -0.6), (i * 0.36, -1.62 + abs(i) * 0.13), (i * 0.24 + 0.2, -0.6)])
    elif kind == "bowler":
        e(0, -0.5, 1.22, 0.17)
        e(0, -0.62, 0.84, 0.82)
    off = round(0.10 * s * K)
    edge = ImageChops.subtract(form, ImageChops.offset(form, -off, round(off * 0.5))).filter(ImageFilter.GaussianBlur(0.03 * s * K))
    c.ink.paste(tone, (0, 0), form)
    c.ink.paste(rim, (0, 0), ImageChops.multiply(edge, form))


# ------------------------------------------------------------ the eight

def players(c):
    """The owner's own example: a photograph of someone blacked out."""
    c.wear()
    def shot(p, w, h):
        glow = np.mgrid[0 : h * K, 0 : w * K]
        r = np.hypot(glow[1] / K - w * 0.5, glow[0] / K - h * 0.36)
        p.ink = Image.fromarray((205 - 150 * np.clip(r / (h * 0.75), 0, 1) ** 0.8).astype("uint8"))
        figure(p, w / 2, h * 0.43, h * 0.165, "hat", tone=8, rim=120)
    c.photo(16, 16, c.w - 16, c.h - 66, shot)
    c.text(c.w / 2, c.h * 0.375, "?", 74, 240, "LiberationSerif-Bold")
    # scrawled under it
    c.text(c.w / 2, c.h - 38, "WHO IS IT?", 30, 40, "LiberationMono-BoldItalic")
    c.line([(c.w * 0.2, c.h - 17), (c.w * 0.5, c.h - 13), (c.w * 0.82, c.h - 19)], 240, 5, red=True)


def heroes(c):
    """Four of them against the height lines, a card in front of each."""
    c.wear()
    pw, high = (c.w - 60) / 4, c.h - 74
    for i, kind in enumerate(("bowler", "hair", "horns", "spikes")):
        x = 12 + i * (pw + 12)
        def shot(p, w, h, kind=kind, i=i):
            p.box(0, 0, w, h, 176)
            for k in range(1, 12):
                p.box(0, h * k / 11, w if k % 3 == 0 else w * 0.24, h * k / 11 + 2, 80)
            figure(p, w / 2, h * (0.40, 0.44, 0.47, 0.43)[i], h * 0.142, kind)
        c.photo(x, 12, x + pw, 12 + high, shot)
        c.box(x + pw * 0.06, c.h - 54, x + pw * 0.94, c.h - 14, 20)
        c.text(x + pw / 2, c.h - 34, f"No. {(41, 17, 63, 8)[i]:02d}", 23, 226)


def matches(c):
    """The scene: a chalk outline on the pavement, two numbered markers."""
    c.wear()
    def shot(p, w, h):
        p.box(0, 0, w, h, 62)
        for r in range(12):
            for k in range(12):
                x, y = (k - 0.5 * (r % 2)) * 27, r * 19
                p.box(x + 1.2, y + 1.2, x + 25.6, y + 17.6, int(p.rng.integers(46, 74)))
        p.round(w * 0.56, h * 0.53, 34, 17, 15)
        p.round(w * 0.66, h * 0.60, 20, 10, 15)
        m, n = w * 0.49, h * 0.5
        limbs = [((-14, -18), (9, 26)), ((9, 26), (-24, 48)), ((-24, 48), (-26, 74)), ((9, 26), (44, 44)), ((44, 44), (72, 62)),
                 ((-14, -14), (-52, -26)), ((-52, -26), (-70, -58)), ((-10, -18), (32, -30)), ((32, -30), (62, -8))]
        for wide, tone, head in ((29, 246, 21), (19, 58, 15.5)):
            for a, b in limbs:
                p.line([(m + a[0], n + a[1] * 0.92), (m + b[0], n + b[1] * 0.92)], tone, wide)
            p.round(m - 25, n - 42, head, head * 1.06, tone)
        for x, y, said in ((w * 0.88, h * 0.34, "2"), (w * 0.15, h * 0.72, "1")):
            p.shape([(x - 19, y + 17), (x - 12, y - 19), (x + 12, y - 19), (x + 19, y + 17)], 242)
            p.text(x, y, said, 27, 14, "LiberationSans-Bold")
    c.photo(12, 12, c.w - 12, c.h - 38, shot)
    c.typed(14, c.h - 25, 92, 1, 9, 50, 3)
    c.typed(14, c.h - 16, 66, 1, 9, 50, 3)
    c.text(c.w - 66, c.h - 20, "CASE 31", 19, 34)
    c.ring(c.w - 66, c.h - 20, 53, 13, 3.6)


def board(c):
    """A piece of the city's map: three lanes, the towers on them, and the plan in red."""
    w, h = c.w, c.h
    c.box(0, 0, w, h, 206)
    blocks = c.rng
    for i in range(11):
        for j in range(9):
            if blocks.random() < 0.8:
                x, y = i * 33 + 3, j * 33 + 3
                c.box(x, y, x + blocks.uniform(17, 27), y + blocks.uniform(15, 27), int(blocks.integers(168, 192)))
    c.line(c.curve((0, 58), (150, 120), (w, 86)), 226, 30)
    base = (44, h - 44)
    lanes = [c.curve(base, (32, 90), (104, 26)), c.curve(base, (170, 150), (w - 40, 40)), c.curve(base, (216, h - 22), (w - 26, h - 104))]
    for lane in lanes:
        c.line(lane, 232, 21)
        c.line(lane, 62, 13)
    for lane in lanes:
        for t in (7, 14, 20):
            x, y = lane[t]
            c.box(x - 11, y - 11, x + 11, y + 11, 232)
            c.box(x - 8, y - 8, x + 8, y + 8, 16)
    c.box(base[0] - 29, base[1] - 29, base[0] + 29, base[1] + 29, 232)
    c.box(base[0] - 24, base[1] - 24, base[0] + 24, base[1] + 24, 16)
    c.wear((0.34, 0.67, -0.5), 30)
    goal = lanes[1][20]
    way = c.curve((92, h - 62), (188, h - 74), (goal[0] - 10, goal[1] + 32))
    c.line(way, 245, 8, red=True)
    x, y = way[-1]
    c.line([(x - 25, y + 6), (x, y), (x - 1, y + 27)], 245, 8, red=True)
    c.ring(goal[0], goal[1], 31, 28, 6)


def items(c):
    """An evidence tag: its hole and string, what it is, and the exhibit's letter in red."""
    w, h = c.w, c.h
    c.box(0, 0, w, h, 188)
    c.wear(edge=20)
    c.round(w / 2, 30, 19, 19, 112)
    c.round(w / 2, 30, 8.5, 8.5, 10)
    c.box(12, 66, w - 12, 116, 16)
    c.text(w / 2, 91, "EVIDENCE", 34, 226, wide=w - 46)
    for i, said in enumerate(("ITEM", "SLOT", "COST")):
        y = 146 + i * 30
        c.text(16, y, said, 19, 34, anchor="lm")
        c.box(70, y + 9, w - 16, y + 11, 74)
        c.typed(74, y - 1, (92, 70, 48)[i], 1, 1, 44, 5)
    c.text(w / 2, h - 50, "A", 58, 245, "LiberationSerif-Bold", red=True)
    c.ring(w / 2, h - 49, 37, 35, 6)


def pro(c):
    """Cut out of the paper: how they build it, ringed in red."""
    w, h = c.w, c.h
    c.box(0, 0, w, h, 200)
    c.text(w / 2, 33, "HOW THE PROS", 31, 16, "LiberationSerif-Bold", wide=w - 30)
    c.text(w / 2, 62, "BUILD TO WIN", 31, 16, "LiberationSerif-Bold", wide=w - 30)
    c.box(14, 80, w - 14, 82, 40)
    def shot(p, pw, ph):
        p.box(0, 0, pw, ph, 170)
        figure(p, pw / 2, ph * 0.42, ph * 0.19, "hat", tone=16, rim=130)
    c.photo(14, 90, 104, h - 16, shot)
    for x in (113, 167):
        c.typed(x, 92, 47, 10, 9.4, 52, 3.4)
    c.wear((-0.62,), 34)
    c.ring(166, 134, 53, 34, 5, tilt=-0.08)


def leaderboard(c):
    """The poster of the one everybody looks for."""
    w, h = c.w, c.h
    c.box(0, 0, w, h, 196)
    c.wear((-0.5,), 48)
    c.text(w / 2, 38, "WANTED", 44, 12, "LiberationSerif-Bold", wide=w - 22)
    c.box(12, 60, w - 12, 63, 24)
    c.box(24, 69, w - 24, 172, 16)
    def shot(p, pw, ph):
        p.box(0, 0, pw, ph, 156)
        figure(p, pw / 2, ph * 0.45, ph * 0.18, "spikes", tone=12, rim=120)
    c.photo(27, 72, w - 27, 169, shot)
    c.text(w / 2, 190, "No. 1", 27, 12, "LiberationSerif-Bold")
    c.text(w / 2, 220, "REWARD", 25, 24, "LiberationSerif-Bold", wide=w - 62)


def patches(c):
    """A typed memo, stamped."""
    w, h = c.w, c.h
    c.box(0, 0, w, h, 218)
    c.wear(edge=16)
    c.text(16, 34, "MEMO", 32, 18, anchor="lm")
    c.box(16, 53, w - 16, 55.5, 30)
    for i in range(7):
        y = 67 + i * 14
        c.text(20, y + 1.5, "+-"[i in (1, 4, 5)], 19, 20)
        c.typed(32, y, w - (52, 74, 52, 96, 52, 60, 84)[i], 1, 1, 52, 4)
    stamp = Card(150, 50, 0, 5)
    stamp.on(True).rectangle((3 * K, 3 * K, 147 * K, 47 * K), outline=250, width=5 * K)
    stamp.text(75, 25, "CHANGED", 27, 250, red=True)
    turned = stamp.red.rotate(9, expand=True, resample=Image.BICUBIC)
    c.red.paste(turned, (round(c.w * K / 2 - turned.width / 2 + 10 * K), round((h - 44) * K - turned.height / 2)))


def draw_leads():
    """The three sheets, then their red."""
    made = [Image.new("L", (N, N), 128) for _ in range(SHEETS)] + [Image.new("L", (N, N), 0) for _ in range(SHEETS)]
    draw = dict(players=players, heroes=heroes, matches=matches, board=board, items=items, pro=pro, leaderboard=leaderboard, patches=patches)
    for seed, (name, (sheet, at)) in enumerate(CARDS.items()):
        x0, y0, x1, y1 = (round(c * N / 128) for c in at)
        c = Card(x1 - x0, y1 - y0, 214, 200 + seed)
        draw[name](c)
        for picture, onto in zip(c.done(), (made[sheet], made[SHEETS + sheet])):
            onto.paste(picture, (x0, y0))
    return [np.asarray(p, float) / 255 for p in made]


if __name__ == "__main__":
    import sys
    sheets = draw_leads()
    row = [np.stack([g * (1 - r) + r * 0.62, g * (1 - r) + r * 0.09, g * (1 - r) + r * 0.09], 2) for g, r in zip(sheets, sheets[SHEETS:])]
    Image.fromarray((np.concatenate(row, 1) * 255).astype("uint8")).save(sys.argv[1])
