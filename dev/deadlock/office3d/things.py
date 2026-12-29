"""The office and its still things. Every place keeps the spot it has in the three.js office, so an address
leads to the same corner; what a later goal builds (line-up, projector, map table, shelf, posters, wire,
typewriter) has clear space here and its own pool of light (lights.py)."""

import json
import math
import random
from pathlib import Path

from mathutils import Vector

from shapes import PI, Look, Room
from skins import card, lead

# the room: x across, z toward the viewer
LEFT, RIGHT, BACK, FRONT, HIGH = -4.0, 4.0, -3.0, 6.0, 3.2
# window in the left wall (z0, z1, y0, y1), door in the back wall (x0, x1, y1)
WINDOW = (-2.75, -1.05, 1.0, 2.6)
DOOR = (2.62, 3.5, 2.12)
DESK = dict(at=(0.2, 0, 1.05), turn=PI + 0.06)
CABINET = dict(at=(2.05, 0, BACK + 0.36), turn=-0.08)
TOP = 0.76
# the board's two shapes: {"wide": {...}, "tall": {...}}. Only one hangs at a time
PLAN = json.loads((Path(__file__).parents[3] / "deadlock/next/boardplan.js").read_text("utf8").split("export const BOARD = ")[1].rstrip().rstrip(";"))
# the wall right behind the wide one is left out: nobody sees it, and the tall one brings its own, lit without the other
BEHIND = tuple(PLAN["wide"]["board"][i // 2] + (-0.5, 0.5)[i % 2] * (PLAN["wide"]["board"][2 + i // 2] - 0.04) for i in range(4))

PLASTER = Look("plaster", 0.40)
CEILING = Look("plaster", 0.20)
PANEL = Look("wood", 0.105, gloss=0.35)
TRIM = Look("wood", 0.075, gloss=0.45)
OAK = Look("wood", 0.20, gloss=0.55)
DARK = Look("wood", 0.12, gloss=0.5)
STEEL = Look("steel", 0.26, gloss=0.5)
IRON = Look("steel", 0.10, gloss=0.35)
BRASS = Look("steel", 0.42, gloss=0.95)
PAPER = Look("plain", 0.68)
FELT = Look("cloth", 0.075)
CHINA = Look("plain", 0.70, gloss=0.8)
GLASS = Look("plain", 0.05, gloss=1.0)


def printed(tone=0.42, gloss=0.0, glow=0.0):
    return Look("print", tone, gloss, glow)


# ------------------------------------------------------------ the shell

def wall_panels(r, long, at, turn, gaps=()):
    """Dark panelling to 0.95 m: boards, stiles between them, a rail and a skirting. `gaps`: (from, to) left out."""
    r.begin("shell", at, turn)
    runs, x = [], -long / 2
    for a, b in sorted(gaps):
        runs.append((x, a))
        x = b
    runs.append((x, long / 2))
    for a, b in runs:
        w, m = b - a, (a + b) / 2
        r.box((w, 0.95, 0.012), PANEL, (m, 0.475, 0.006), grain="y")
        r.box((w, 0.045, 0.055), TRIM, (m, 0.965, 0.0275), round=0.012)
        r.box((w, 0.10, 0.026), TRIM, (m, 0.88, 0.02), round=0.006)
        r.box((w, 0.17, 0.034), TRIM, (m, 0.085, 0.017), round=0.012)
        n = max(1, round(w / 0.62))
        for i in range(n + 1):
            s = a + 0.045 + (w - 0.09) * i / n
            r.box((0.09, 0.68, 0.026), TRIM, (s, 0.50, 0.02), round=0.006, grain="y")
        for i in range(n):
            s = a + 0.045 + (w - 0.09) * (i + 0.5) / n
            r.box((w / n - 0.17, 0.56, 0.022), PANEL, (s, 0.50, 0.012), round=0.012, grain="y")


def shell(r):
    wide, deep, mid = RIGHT - LEFT, FRONT - BACK, (FRONT + BACK) / 2
    r.begin("floor").plane(wide, deep, Look("floor", 0.19, gloss=0.8), (0, 0, mid), (-PI / 2, 0, 0))
    r.begin("shell", fine=0.45).plane(wide, deep, CEILING, (0, HIGH, mid), (PI / 2, 0, 0))
    r.fine = 1.0
    r.begin("shell", (0, 0, BACK)).wall((LEFT, RIGHT), (0, HIGH), [(DOOR[0], DOOR[1], 0, DOOR[2]), BEHIND], PLASTER)
    z0, z1, y0, y1 = WINDOW
    # seen from inside, the left wall's own x runs from the back of the room to the front turned round
    r.begin("shell", (LEFT, 0, mid), PI / 2).wall((-deep / 2, deep / 2), (0, HIGH), [(mid - z1, mid - z0, y0, y1)], PLASTER)
    r.begin("shell", (RIGHT, 0, mid), -PI / 2).plane(deep, HIGH, PLASTER, (0, HIGH / 2, 0))
    r.begin("shell", (0, 0, FRONT), PI).plane(wide, HIGH, PLASTER, (0, HIGH / 2, 0))
    wall_panels(r, wide, (0, 0, BACK), 0, [(DOOR[0] - 0.1, DOOR[1] + 0.1)])
    wall_panels(r, deep, (LEFT, 0, mid), PI / 2)
    wall_panels(r, deep, (RIGHT, 0, mid), -PI / 2)
    wall_panels(r, wide, (0, 0, FRONT), PI)
    # where walls meet the ceiling: a stepped moulding
    r.begin("shell", fine=0.6)
    for size, at in (((wide, 0.10, 0.05), (0, HIGH - 0.05, BACK + 0.025)), ((wide, 0.05, 0.10), (0, HIGH - 0.025, BACK + 0.05)),
                     ((0.05, 0.10, deep), (LEFT + 0.025, HIGH - 0.05, mid)), ((0.05, 0.10, deep), (RIGHT - 0.025, HIGH - 0.05, mid)),
                     ((wide, 0.10, 0.05), (0, HIGH - 0.05, FRONT - 0.025))):
        r.box(size, TRIM, at, round=0.012)
    # a pipe that comes down the back corner
    r.rod((LEFT + 0.09, 0, BACK + 0.09), (LEFT + 0.09, HIGH, BACK + 0.09), 0.032, IRON, 10)
    for y in (0.6, 1.9, 2.9):
        r.turned([(0.044, 0), (0.044, 0.05)], IRON, (LEFT + 0.09, y, BACK + 0.09), sides=10)


def window(r):
    z0, z1, y0, y1 = WINDOW
    w, h, zm, ym = z1 - z0, y1 - y0, (z0 + z1) / 2, (y0 + y1) / 2
    r.begin("window", (LEFT, 0, zm), PI / 2)
    # (its own axes: x along the wall, z into the room)
    r.box((w + 0.30, 0.05, 0.26), TRIM, (0, y0 - 0.025, 0.05), round=0.012)
    r.box((w + 0.22, 0.11, 0.03), TRIM, (0, y0 - 0.10, 0.02), round=0.008)
    r.box((w + 0.26, 0.13, 0.07), TRIM, (0, y1 + 0.065, 0.02), round=0.014)
    for s in (-1, 1):
        r.box((0.11, h, 0.06), TRIM, (s * (w / 2 + 0.055), ym, 0.015), round=0.012)
        r.box((0.03, h, 0.14), TRIM, (s * (w / 2 - 0.015), ym, -0.08))
    r.box((w, 0.03, 0.14), TRIM, (0, y1 - 0.015, -0.08))
    # sashes
    r.box((0.055, h, 0.04), TRIM, (0, ym, -0.10))
    r.box((w, 0.05, 0.04), TRIM, (0, ym + 0.05, -0.10))
    # blinds of broad wooden slats, not quite even, one of them slipped
    n, rng = 17, random.Random(3)
    r.fine = 0.8
    for i in range(n):
        y = y1 - 0.10 - i * (h - 0.16) / (n - 1)
        slip = 0.030 if i == 6 else rng.uniform(-0.003, 0.003)
        r.box((w - 0.05, 0.004, 0.066), Look("wood", 0.36, gloss=0.4), (0, y, 0.015), (0.80 + rng.uniform(-0.05, 0.05), 0, slip), grain="x")
    r.box((w - 0.04, 0.05, 0.07), DARK, (0, y1 - 0.035, 0.015), round=0.006)
    for x in (-0.62, 0.0, 0.62):
        r.box((0.022, h - 0.08, 0.0015), Look("cloth", 0.20), (x, ym - 0.01, 0.052))
    r.rod((0.76, y1 - 0.06, 0.06), (0.755, y0 + 0.42, 0.065), 0.0025, PAPER, 5)
    r.turned([(0.004, 0), (0.011, 0.006), (0.006, 0.035)], OAK, (0.755, y0 + 0.385, 0.065), sides=8)
    # the street, seen through it. It throws no light: the street lamp does (lights.py)
    r.begin("night", (LEFT - 0.75, 0, zm), PI / 2)
    r.plane(w + 1.7, h + 1.0, Look("night", 0.0, glow=0.5), (0, ym - 0.1, 0), rect=(0, 0, 1, 1), bake=False)


def radiator(r):
    r.begin("window", (LEFT + 0.14, 0, -1.9), PI / 2)
    for i in range(17):
        x = -0.72 + i * 0.09
        r.box((0.066, 0.62, 0.15), IRON.but(tone=0.24, gloss=0.45), (x, 0.45, 0), round=0.030, steps=3, grain="y")
    for y in (0.22, 0.68):
        r.rod((-0.76, y, 0), (0.78, y, 0), 0.026, IRON.but(tone=0.24), 8)
    r.rod((0.80, 0.0, 0), (0.80, 0.24, 0), 0.018, IRON, 8)
    r.turned([(0.030, 0), (0.036, 0.014), (0.030, 0.03)], BRASS, (0.80, 0.24, 0), sides=10)


def door(r):
    x0, x1, high = DOOR
    w, m = x1 - x0, (x0 + x1) / 2
    r.begin("door", (m, 0, BACK))
    for s in (-1, 1):
        r.box((0.12, high + 0.02, 0.05), TRIM, (s * (w / 2 + 0.05), high / 2, 0.02), round=0.014, grain="y")
    r.box((w + 0.30, 0.15, 0.065), TRIM, (0, high + 0.08, 0.025), round=0.016)
    # the leaf: stiles and rails round a pane of frosted glass, two panels under it
    z, leaf = -0.035, DARK
    for s in (-1, 1):
        r.box((0.12, high, 0.045), leaf, (s * (w / 2 - 0.06), high / 2, z), round=0.006, grain="y")
    pane = (0.98, 1.98)
    for a, b in ((0, 0.20), (0.80, pane[0]), (pane[1], high)):
        r.box((w - 0.24, b - a, 0.045), leaf, (0, (a + b) / 2, z), round=0.006, grain="x")
    r.box((w - 0.24, 0.62, 0.02), PANEL, (0, 0.50, z), grain="y")
    for s in (-1, 1):
        r.box((0.26, 0.50, 0.03), leaf, (s * 0.16, 0.50, z + 0.004), round=0.012, grain="y")
    pw, ph = w - 0.24, pane[1] - pane[0]
    r.plane(pw, ph, Look("door", 0.10, gloss=0.5, glow=1.0), (0, sum(pane) / 2, z), rect=(0.0, 0.0, 1.0, 1.0))
    for s in (-1, 1):
        r.box((0.018, ph, 0.02), leaf, (s * (pw / 2 - 0.009), sum(pane) / 2, z + 0.012), round=0.005, grain="y")
        r.box((pw, 0.018, 0.02), leaf, (0, sum(pane) / 2 + s * (ph / 2 - 0.009), z + 0.012), round=0.005)
    # plate, knob, bolt
    kx = -w / 2 + 0.06
    r.box((0.055, 0.20, 0.006), BRASS, (kx, 0.98, z + 0.025), round=0.002, grain="y")
    r.turned([(0.012, 0), (0.012, 0.03), (0.030, 0.042), (0.034, 0.058), (0.024, 0.074), (0, 0.078)], BRASS, (kx, 1.02, z + 0.027), (PI / 2, 0, 0), sides=16)
    r.box((0.10, 0.035, 0.022), BRASS, (kx + 0.01, 1.32, z + 0.03), round=0.004)


# ------------------------------------------------------------ overhead

def fan(r):
    """A ceiling fan over the desk."""
    r.begin("fan", (0.35, 0, -0.55), fine=1.6)
    r.turned([(0.0, 2.72), (0.06, 2.72), (0.095, 2.76), (0.10, 2.82), (0.07, 2.88), (0.016, 2.89), (0.016, 3.12), (0.07, 3.13), (0.075, HIGH)], BRASS.but(tone=0.25), sides=20)
    for i in range(4):
        a = 0.42 + i * PI / 2
        c, s = math.cos(a), math.sin(a)
        r.box((0.62, 0.012, 0.13), DARK.but(tone=0.16), (c * 0.50, 2.79, -s * 0.50), (0.20, a, 0), round=0.005)
        r.box((0.16, 0.014, 0.03), BRASS.but(tone=0.3), (c * 0.16, 2.79, -s * 0.16), (0.0, a, 0))


def hanging(r):
    """The lamp over the map table's place: a tin shade on its cord."""
    r.begin("hanging", (-1.75, 0, 4.0), fine=1.2)
    r.rod((0, 2.44, 0), (0, HIGH, 0), 0.005, IRON, 6)
    r.turned([(0.23, 2.24), (0.225, 2.25), (0.15, 2.33), (0.05, 2.39), (0.035, 2.45), (0.0, 2.46)], IRON.but(tone=0.09, gloss=0.6), sides=28)
    r.turned([(0.0, 2.40), (0.05, 2.38), (0.145, 2.322), (0.222, 2.245), (0.23, 2.24)][::-1], Look("plain", 0.75), sides=28)
    r.turned([(0.0, 2.26), (0.022, 2.267), (0.031, 2.29), (0.022, 2.32), (0.012, 2.35), (0.0, 2.35)], Look("plain", 0.8, glow=6.0), sides=12)


def picture_light(r):
    r.begin("board", (0, 0.17, BACK))
    for s in (-1, 1):
        r.bent([(s * 0.42, 2.60, 0.03), (s * 0.42, 2.72, 0.05), (s * 0.42, 2.80, 0.15), (s * 0.42, 2.80, 0.27)], 0.009, BRASS, 6)
    r.bent([(-0.62, 2.80, 0.30), (0.62, 2.80, 0.30)], 0.042, IRON.but(tone=0.16, gloss=0.8), 14)
    r.box((1.18, 0.006, 0.05), Look("plain", 0.8, glow=2.2), (0, 2.757, 0.295))


# ------------------------------------------------------------ the board

RED = Look("plain", 0.36, gloss=0.55, red=True)


def torn(seed, by, sides="lrtb"):
    """A cut for Room.plane: the named sides torn, up to `by` of the half size."""
    rng = random.Random(seed)
    bite = [[rng.uniform(0, by) * (1 if rng.random() < 0.75 else 1.8) for _ in range(64)] for _ in range(4)]
    def cut(x, y):
        i, j = round((y + 1) * 20), round((x + 1) * 20)
        if x > 0.999 and "r" in sides: x -= bite[0][i]
        if x < -0.999 and "l" in sides: x += bite[1][i]
        if y > 0.999 and "t" in sides: y -= bite[2][j]
        if y < -0.999 and "b" in sides: y += bite[3][j]
        return x, y
    return cut


def clipped(x, y):
    """The tag's two upper corners."""
    return x * min(1, 0.62 + 0.38 * (1 - y) / 0.28), y


CUTS = {"items": clipped, "pro": torn(4, 0.030), "board": torn(9, 0.032, "rb")}


def pin(r, x, y, look):
    r.turned([(0.005, 0.0), (0.005, 0.016), (0.0125, 0.020), (0.017, 0.027), (0.0165, 0.036), (0.010, 0.043), (0, 0.045)], look, (x, y, 0.022), (PI / 2, 0, 0), sides=12, angle=60)


def boards(r):
    """The cork board that is the menu, in its two shapes (PLAN): each a piece with the cork, the frame, string and pins, and
    a piece for every lead, which hangs from its pin."""
    for shape, plan in PLAN.items():
        x, y, w, h = plan["board"]
        if shape == "tall":
            r.begin("tall/wall", (0, 0, BACK)).wall(BEHIND[:2], BEHIND[2:], [], PLASTER)
        # how far off the wall: the tall one hangs before the panelling
        off = plan["off"]
        backing(r, shape, (x, y, BACK + off), w, h, off, plan)
        for name, (px, top, pw, ph, tilt) in plan["leads"].items():
            skin, rect = lead(name)
            down = under(name, ph)
            r.hang(f"{shape}/{name}", (x + px, y + top - down, BACK + off + 0.030), tilt, fine=2.4)
            curl = random.Random(name).uniform(-0.5, 0.5)
            r.plane(pw, ph, Look(skin, 0.43), (0, down - ph / 2, 0), rect=rect, cuts=13, cut=CUTS.get(name),
                    sag=lambda a, b: 0.024 * ((1 - b) / 2) ** 2.4 * (1 + curl * a) + 0.007 * abs(a) ** 3 * (1 - b) / 2)


def under(name, high):
    """How far under a paper's top edge its pin goes through; the tag has a hole for it."""
    return 0.075 * high if name == "items" else 0.013


def backing(r, shape, at, w, h, off, plan):
    r.begin(f"{shape}/wall", at, fine=2.2)
    f = 0.075
    r.plane(w - f, h - f, Look("cork", 0.10), (0, 0, 0.022))
    r.fine = 1.1
    for s in (-1, 1):
        r.box((f, h, 0.05 + off), OAK.but(tone=0.10), (s * (w - f) / 2, 0, 0.025 - off / 2), round=0.012, grain="y")
        r.box((w, f, 0.052 + off), OAK.but(tone=0.10), (0, s * (h - f) / 2, 0.026 - off / 2), round=0.012)
    # old tacks, and scraps where no lead hangs
    rng = random.Random(23)
    for _ in range(12):
        r.turned([(0.0085, 0), (0.0075, 0.005), (0, 0.007)], BRASS, (rng.uniform(-0.46, 0.46) * w, rng.uniform(-0.46, 0.46) * h, 0.024), (PI / 2, 0, 0), sides=8)
    if shape == "wide":
        r.plane(0.15, 0.10, printed(0.30), (-1.255, 0.03, 0.026), (0, 0, 0.12), rect=card("note"))
        r.plane(0.13, 0.055, printed(0.28), (0.665, -0.745, 0.026), (0, 0, -0.10), rect=card("ticket"))
    # red string from pin to pin, hanging a little
    pins = {name: (px, top - under(name, ph)) for name, (px, top, _, ph, _) in plan["leads"].items()}
    r.fine = 1.4
    for px, py in pins.values():
        pin(r, px, py, RED)
    for a, b in plan["ties"]:
        (ax, ay), (bx, by) = pins[a], pins[b]
        r.bent([(ax + (bx - ax) * t, ay + (by - ay) * t - 0.13 * abs(bx - ax) * t * (1 - t), 0.053 - 0.012 * math.sin(PI * t)) for t in [i / 14 for i in range(15)]], 0.0042, RED.but(gloss=0.0), 5)


# ------------------------------------------------------------ the cabinet

def cabinet(r):
    w, d, h = 0.5, 0.66, 1.34
    r.begin("cabinet", **CABINET, fine=1.5)
    r.box((w, h, d), STEEL, (0, h / 2 + 0.04, 0), round=0.006, grain="y")
    r.box((w - 0.05, 0.04, d - 0.05), IRON, (0, 0.02, 0))
    tall = h / 4
    for i in range(4):
        # the top one is a piece of its own: it slides out (search_drawer)
        r.begin("cabinet" if i else "front", **CABINET, fine=1.5)
        drawer(r, 0.04 + h - tall / 2 - i * tall, tall, i == 0)
    # on top: files tied up with tape, and a box of cards
    r.begin("cabinet", **CABINET, fine=1.2)
    rng = random.Random(5)
    y = h + 0.04
    for i in range(6):
        t = rng.uniform(0.018, 0.045)
        r.box((0.24 + rng.uniform(-0.012, 0.012), t, 0.32), Look("leather", rng.uniform(0.24, 0.5), size=0.6), (0.10 + rng.uniform(-0.012, 0.012), y + t / 2, -0.02), (0, rng.uniform(-0.09, 0.09), 0), round=0.003)
        r.box((0.222, t * 0.7, 0.305), PAPER.but(tone=0.55), (0.106, y + t / 2, -0.016), (0, 0, 0))
        y += t
    r.box((0.15, 0.11, 0.24), DARK.but(tone=0.16), (-0.145, h + 0.095, 0.03), (0, 0.12, 0), round=0.004)


def drawer(r, y, tall, search):
    z = 0.33
    r.box((0.46, tall - 0.022, 0.022), STEEL.but(tone=0.29), (0, y, z + 0.011), round=0.007, steps=2, grain="y")
    cw, ch, cy = (0.3, 0.08, 0.05) if search else (0.12, 0.05, 0.055)
    r.box((cw + 0.022, ch + 0.022, 0.006), BRASS, (0, y + cy, z + 0.024), round=0.002)
    r.plane(cw, ch, printed(0.40) if not search else PAPER, (0, y + cy, z + 0.0275), rect=card("label") if not search else None)
    py = y - (0.085 if search else 0.05)
    # a cupped pull
    r.bent([(-0.075, py, z + 0.022), (-0.066, py, z + 0.046), (-0.03, py, z + 0.054), (0.03, py, z + 0.054), (0.066, py, z + 0.046), (0.075, py, z + 0.022)], 0.009, BRASS, 8, flat=1.7, smooth=1)


# the drawer that is searched, in the cabinet's axes: its middle's height, how far it slides out and how deep it is
# (godot/stations/cabinet/cabinet.gd has the same numbers, held to these by test/run.gd)
SEARCH_Y, OUT, DEEP = 1.2125, 0.56, 0.60
# a folder: how wide, how high without its tab, the tab, and how far it leans back
FOLDER = dict(wide=0.40, high=0.21, tab=0.066, lean=0.314)


def search_drawer(r):
    """The box behind the top drawer's front, modelled and lit pulled out (group `open`, bake.py), and what stands in it: Godot
    sets the folders up by itself, so they have no painted light."""
    y, z, half = SEARCH_Y, 0.33 + OUT, 0.215
    # the cabinet is solid: the drawer comes out of a black mouth
    r.begin("cabinet", **CABINET, fine=0.5)
    r.plane(0.44, 0.296, Look("plain", 0.0), (0, y, 0.3304))
    inner, top, low = STEEL.but(tone=0.20, gloss=0.3), y + 0.085, y - 0.142
    r.begin("open/box", **CABINET, fine=2.0)
    r.box((2 * half, 0.008, DEEP), inner, (0, low, z - DEEP / 2), grain="z")
    for s in (-1, 1):
        r.box((0.008, top - low, DEEP), inner, (s * half, (top + low) / 2, z - DEEP / 2), grain="z")
        # the rail that hanging files run on
        r.box((0.014, 0.010, DEEP - 0.01), BRASS.but(tone=0.34), (s * (half - 0.004), top + 0.003, z - DEEP / 2), round=0.003, grain="z")
    r.box((2 * half, top - low, 0.008), inner, (0, (top + low) / 2, z - DEEP + 0.004))
    # the front's inside, with its folded edge
    r.box((0.44, 0.286, 0.010), inner, (0, y, z - 0.006), round=0.003)
    r.box((2 * half, 0.012, 0.022), inner, (0, y + 0.118, z - 0.016), round=0.003)
    # the plate the folders lean on, and the rod it slides on
    lean, up = FOLDER["lean"], 0.20
    foot = z - OUT + 0.090
    r.box((0.37, up, 0.006), STEEL.but(tone=0.27, gloss=0.45), (0, low + 0.006 + up / 2 * math.cos(lean), foot - 0.008 - up / 2 * math.sin(lean)), (-lean, 0, 0), round=0.0025, grain="x")
    r.rod((0, low + 0.012, z - DEEP + 0.01), (0, low + 0.012, z - 0.012), 0.005, BRASS, 8)
    folders(r)
    case(r)


def folders(r):
    """A folder with its tab on the left and one with it on the right, and the card that stands there when nobody was found.
    Each with its foot at the origin, upright."""
    w, h, tab = FOLDER["wide"], FOLDER["high"], FOLDER["tab"]
    board, label = Look("leather", 0.155, size=0.5), Look("plaster", 0.66, size=0.9)
    for name, side in (("left", -1), ("right", 1)):
        r.begin(f"folder/{name}")
        x0, x1 = sorted((side * (w / 2 - 0.001), side * 0.003))
        c = 0.010
        edge = [(-w / 2, 0), (w / 2, 0), (w / 2, h - 0.004), (w / 2 - 0.004, h)] + [(x1, h), (x1, h + tab - c), (x1 - c, h + tab), (x0 + c, h + tab), (x0, h + tab - c), (x0, h)] + [(-w / 2 + 0.004, h), (-w / 2, h - 0.004)]
        edge = [p for i, p in enumerate(edge) if i == 0 or math.dist(p, edge[i - 1]) > 0.0035]
        r.cutout(edge, 0.0016, board, (0, 0, -0.0016))
        r.box((w - 0.024, h - 0.014, 0.004), PAPER.but(tone=0.5), (0, (h - 0.014) / 2 + 0.004, 0.0022), bake=False)
        r.cutout([(-w / 2, 0), (w / 2, 0), (w / 2, h - 0.016), (w / 2 - 0.006, h - 0.010), (-w / 2 + 0.006, h - 0.010), (-w / 2, h - 0.016)], 0.0016, board.but(tone=0.13), (0, 0, 0.0045))
        # a print clipped to its cover, and a form
        r.plane(0.082, 0.102, printed(0.46), (-0.118, 0.090, 0.0066), (0, 0, 0.05), rect=card("face"), bake=False)
        r.box((0.007, 0.028, 0.002), BRASS, (-0.127, 0.142, 0.0072), (0, 0, 0.05), bake=False)
        r.plane(0.150, 0.105, printed(0.40), (0.070, 0.086, 0.0066), (0, 0, -0.015), rect=card("typed")[:3] + (0.24,), bake=False)
        r.box((x1 - x0 - 0.014, tab - 0.010, 0.0006), label, ((x0 + x1) / 2, h + tab / 2 - 0.0005, 0.0004), bake=False)
    r.begin("folder/slip")
    r.cutout([(-0.17, 0), (0.17, 0), (0.17, 0.238), (0.158, 0.25), (-0.158, 0.25), (-0.17, 0.238)], 0.0016, label, (0, 0, 0))


def case(r):
    """The folder that is taken out of the drawer and opened on the desk, in the parts that move (stations/desk/): put
    together and shut it is the folder of the drawer. Its foot is the spine, the tab is the edge across from it."""
    w, h, tab, c = FOLDER["wide"], FOLDER["high"], FOLDER["tab"], 0.010
    board, label = Look("leather", 0.155, size=0.5), Look("plaster", 0.66, size=0.9)
    r.begin("case/back").cutout([(-w / 2, 0), (w / 2, 0), (w / 2, h - 0.004), (w / 2 - 0.004, h), (-w / 2 + 0.004, h), (-w / 2, h - 0.004)], 0.0016, board, (0, 0, -0.0016))
    # the tab about its own middle, its foot at the back's edge
    half = w / 4 - 0.002
    r.begin("case/tab").cutout([(-half, -0.006), (half, -0.006), (half, tab - c), (half - c, tab), (-half + c, tab), (-half, tab - c)], 0.0016, board, (0, 0, -0.0016))
    r.box((2 * half - 0.014, tab - 0.010, 0.0006), label, (0, tab / 2 - 0.0005, 0.0004), bake=False)
    # one sheet of 1 x 1 m: it is made as large as the page's own paper
    r.begin("case/paper").plane(1, 1, PAPER.but(tone=0.72), (0, 0, 0), bake=False)
    r.begin("case/front")
    r.cutout([(-w / 2, 0), (w / 2, 0), (w / 2, h - 0.016), (w / 2 - 0.006, h - 0.010), (-w / 2 + 0.006, h - 0.010), (-w / 2, h - 0.016)], 0.0016, board.but(tone=0.13), (0, 0, 0))
    r.plane(0.082, 0.102, printed(0.46), (-0.118, 0.090, 0.0021), (0, 0, 0.05), rect=card("face"), bake=False)
    r.box((0.007, 0.028, 0.002), BRASS, (-0.127, 0.142, 0.0027), (0, 0, 0.05), bake=False)
    r.plane(0.150, 0.105, printed(0.40), (0.070, 0.086, 0.0021), (0, 0, -0.015), rect=card("typed")[:3] + (0.24,), bake=False)


# ------------------------------------------------------------ the desk

def desk(r):
    w, d = 1.7, 0.85
    r.begin("desk", **DESK, fine=2.2)
    r.box((w, 0.046, d), OAK, (0, TOP - 0.023, 0), round=0.012, steps=3)
    r.fine = 1.2
    r.box((w - 0.06, 0.03, d - 0.06), DARK, (0, TOP - 0.061, 0), round=0.008)
    r.fine = 2.6
    r.box((0.86, 0.004, 0.58), Look("leather", 0.035, gloss=0.05, size=0.2), (0.12, TOP + 0.001, 0.05), round=0.0015)
    r.fine = 1.2
    for s in (-1, 1):
        x = s * (w / 2 - 0.25)
        r.box((0.44, TOP - 0.14, d - 0.10), DARK, (x, (TOP - 0.14) / 2 + 0.07, 0), round=0.006, grain="y")
        r.box((0.47, 0.075, d - 0.06), DARK, (x, 0.0375, 0), round=0.014)
        # drawers to the detective's side, a sunk panel to the visitor's
        for i in range(3):
            y = TOP - 0.18 - i * 0.205
            r.box((0.385, 0.185, 0.018), OAK.but(tone=0.17), (x, y, d / 2 - 0.045), round=0.007)
            r.bent([(x - 0.05, y, d / 2 - 0.036), (x - 0.042, y, d / 2 - 0.014), (x + 0.042, y, d / 2 - 0.014), (x + 0.05, y, d / 2 - 0.036)], 0.006, BRASS, 6)
        for a, b in (((0.40, 0.075), 0.60), ((0.40, 0.075), 0.13)):
            r.box((*a, 0.018), DARK.but(tone=0.14), (x, b, -d / 2 + 0.046), round=0.005)
        for k in (-1, 1):
            r.box((0.065, 0.54, 0.018), DARK.but(tone=0.14), (x + k * 0.168, 0.365, -d / 2 + 0.046), round=0.005, grain="y")
        r.box((0.23, 0.36, 0.014), DARK.but(tone=0.13), (x, 0.365, -d / 2 + 0.046), round=0.010, grain="y")
        # and one at each end
        r.box((0.014, 0.42, d - 0.30), DARK.but(tone=0.13), (s * (w / 2 - 0.028), 0.37, 0), round=0.010, grain="y")
    r.box((w - 0.92, TOP - 0.22, 0.02), DARK, (0, TOP / 2 + 0.05, -d / 2 + 0.10), grain="x")
    for i in range(3):
        r.box((0.215, 0.40, 0.014), DARK.but(tone=0.14), (-0.25 + i * 0.25, 0.42, -d / 2 + 0.088), round=0.010, grain="y")


def lamp(r):
    """The banker's lamp, its long shade over a bright tube."""
    r.begin("lamp", **DESK, fine=1.6)
    r.at = r.at @ _put((0.58, TOP, -0.26), 0.25)
    r.turned([(0.0, 0.0), (0.088, 0.0), (0.092, 0.010), (0.078, 0.020), (0.040, 0.030), (0.018, 0.050), (0.011, 0.075), (0.015, 0.085), (0.009, 0.10), (0.008, 0.30), (0.014, 0.31), (0.014, 0.33), (0, 0.34)], BRASS, sides=24)
    r.bent([(0, 0.325, 0), (0, 0.352, 0.03), (0, 0.37, 0.07), (0, 0.374, 0.10)], 0.007, BRASS, 8)
    # half a tube, a little flattened: glass outside, white inside
    def half(R, x, n=12):
        return [(x, 0.362 + math.sin(PI * k / n) * R * 0.86 - 0.004, 0.10 - math.cos(PI * k / n) * R) for k in range(n + 1)]
    r.sheet([half(0.080, x) for x in (0.175, -0.175)], GLASS.but(tone=0.09), closed=False)
    r.sheet([half(0.076, x) for x in (-0.174, 0.174)], Look("plain", 0.85, glow=1.3), closed=False)
    for s in (-1, 1):
        r.sheet([half(0.081, s * 0.175), [(s * 0.175, 0.358, 0.10)] * 13][::-s], GLASS.but(tone=0.09), closed=False)
        r.bent(half(0.080, s * 0.175), 0.004, BRASS, 6)
    r.rod((-0.13, 0.372, 0.10), (0.13, 0.372, 0.10), 0.013, Look("plain", 0.8, glow=9.0), 10)
    r.rod((0.06, 0.36, 0.13), (0.06, 0.285, 0.135), 0.0015, BRASS, 4)
    r.turned([(0, 0), (0.006, 0.004), (0.004, 0.014)], BRASS, (0.06, 0.272, 0.135), sides=6)


def _put(at, turn):
    from mathutils import Matrix
    return Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Y")


def on_desk(r):
    """What lies on the desk, round the place where a file lies open: 0.8 x 0.52 m about (0.12, 0.04) stay free."""
    r.begin("things", **DESK, fine=2.0)
    t = TOP + 0.001
    # a stack of papers, the top one typed; the front page beside it
    rng = random.Random(9)
    y = t
    for i in range(4):
        r.box((0.215, 0.009, 0.28), PAPER.but(tone=0.6 - 0.05 * (i % 2)), (-0.46, y + 0.0045, 0.12), (0, -0.22 + rng.uniform(-0.07, 0.07), 0))
        y += 0.009
    r.plane(0.215, 0.28, printed(0.45), (-0.46, y + 0.001, 0.12), (-PI / 2, -0.20, 0), rect=card("typed"))
    r.plane(0.27, 0.36, printed(0.36), (0.71, t + 0.006, 0.19), (-PI / 2, 0.42, 0), rect=card("paper"), cuts=6, sag=lambda x, y: 0.004 + 0.004 * math.sin(4 * x) + 0.010 * max(0, x) ** 3)
    # coffee
    x, z = -0.70, 0.24
    r.turned([(0, 0), (0.045, 0), (0.072, 0.010), (0.074, 0.012), (0.045, 0.006), (0, 0.005)], CHINA, (x, t, z), sides=28)
    r.turned([(0.0, 0.008), (0.026, 0.008), (0.037, 0.025), (0.043, 0.078), (0.0405, 0.078), (0.035, 0.030), (0.033, 0.066), (0, 0.066)][:6], CHINA, (x, t, z), sides=28)
    r.turned([(0.0395, 0.066), (0, 0.066)], GLASS.but(tone=0.02), (x, t, z), sides=20)
    r.bent([(x + 0.040, t + 0.066, z), (x + 0.060, t + 0.068, z), (x + 0.068, t + 0.050, z), (x + 0.058, t + 0.034, z), (x + 0.038, t + 0.030, z)], 0.0045, CHINA, 6)
    # an ashtray, and a cigarette left on its rim
    x, z = -0.72, 0.03
    r.turned([(0, 0), (0.056, 0), (0.064, 0.024), (0.058, 0.026), (0.050, 0.010), (0, 0.008)], GLASS.but(tone=0.16), (x, t, z), sides=24)
    r.rod((x - 0.015, t + 0.018, z + 0.01), (x + 0.058, t + 0.032, z - 0.022), 0.0042, PAPER.but(tone=0.8), 8)
    for a, b in ((0.3, 0.02), (2.2, 0.026)):
        r.rod((x + b * math.cos(a), t + 0.012, z + b * math.sin(a)), (x + b * math.cos(a) + 0.018, t + 0.014, z + b * math.sin(a) + 0.01), 0.004, PAPER, 6)
    # a bottle and a glass
    x, z = -0.77, -0.32
    r.turned([(0, 0), (0.038, 0), (0.041, 0.006), (0.041, 0.150), (0.034, 0.178), (0.016, 0.205), (0.0135, 0.255), (0.017, 0.258), (0.017, 0.285), (0, 0.286)], GLASS.but(tone=0.035), (x, t, z), sides=24)
    r.turned([(0.0418, 0.045), (0.0418, 0.125)], printed(0.30).but(skin="plain", tone=0.5), (x, t, z), sides=24)
    x, z = -0.73, -0.12
    r.turned([(0, 0), (0.032, 0), (0.036, 0.085), (0.034, 0.085), (0.031, 0.030), (0, 0.030)], GLASS.but(tone=0.14), (x, t, z), sides=20)
    # a magnifying glass on the papers, a pen before the blotter
    x, y, z = -0.42, t + 0.047, 0.12
    r.bent([(x + 0.047 * math.cos(a), y, z + 0.047 * math.sin(a)) for a in [2 * PI * i / 24 for i in range(24)]], 0.005, BRASS, 6, closed=True)
    r.turned([(0.044, 0), (0, 0.002)], GLASS.but(tone=0.10), (x, y - 0.001, z), sides=24)
    r.rod((x - 0.045, y, z + 0.022), (x - 0.140, y, z + 0.068), 0.0085, DARK, 8, r2=0.0105)
    r.rod((0.36, t + 0.006, 0.362), (0.23, t + 0.006, 0.384), 0.0052, GLASS, 8, r2=0.0035)
    telephone(r, (0.72, t + 0.013, -0.05), 0.5)
    fedora(r, (-0.47, t, -0.23), 2.5)


def fedora(r, at, turn):
    felt = FELT.but(tone=0.10)
    keep = r.at
    r.at = r.at @ _put(at, turn)
    n = 40
    def ring(rad, y, wave=0.0, pinch=0.0, dent=0.0):
        row = []
        for k in range(n):
            a = 2 * PI * k / n
            x, z = math.cos(a) * rad, math.sin(a) * rad * 0.82
            front = max(0, math.cos(a)) ** 3
            z *= 1 - pinch * front
            row.append((x, y + wave * (math.sin(a) ** 2 - 0.6 * front) - dent * abs(math.cos(a)) * 0.6 * (rad / 0.09), z))
        return row
    rows = [ring(0.094, 0.010), ring(0.158, 0.006, 0.020), ring(0.168, 0.009, 0.025), ring(0.158, 0.011, 0.020), ring(0.097, 0.016), ring(0.094, 0.05, pinch=0.05), ring(0.088, 0.095, pinch=0.28),
            ring(0.079, 0.118, pinch=0.42), ring(0.062, 0.122, pinch=0.46), ring(0.040, 0.104, pinch=0.4), ring(0.001, 0.094)]
    r.sheet(rows, felt)
    r.sheet([ring(0.0985, 0.017), ring(0.0965, 0.047, pinch=0.05)], Look("cloth", 0.025, gloss=0.3))
    r.at = keep


def telephone(r, at, turn):
    keep, black = r.at, GLASS.but(tone=0.013, gloss=0.8)
    r.at = r.at @ _put(at, turn)
    r.sheet([[(sx * w, y, sz * d) for sx, sz in ((-1, -1), (-1, -0.4), (-1, 0.4), (-1, 1), (-0.4, 1), (0.4, 1), (1, 1), (1, 0.4), (1, -0.4), (1, -1), (0.4, -1), (-0.4, -1))][::-1]
             for w, d, y in ((0.088, 0.080, 0), (0.090, 0.082, 0.012), (0.078, 0.068, 0.05), (0.052, 0.040, 0.095), (0.048, 0.034, 0.102), (0.001, 0.001, 0.102))], black, angle=50)
    # the dial lies on the upper slope of the front
    middle, out, up = Vector((0, 0.0725, 0.054)), Vector((0, 0.528, 0.849)), Vector((0, 0.849, -0.528))
    r.turned([(0.040, 0), (0.040, 0.006), (0.034, 0.009), (0, 0.009)], BRASS.but(tone=0.3), middle, (1.015, 0, 0), sides=24)
    for i in range(10):
        a = 0.5 + i * 0.52
        r.turned([(0.0052, 0), (0, 0.0006)], GLASS.but(tone=0.01), middle + out * 0.0095 + Vector((0.027 * math.cos(a), 0, 0)) + up * 0.027 * math.sin(a), (1.015, 0, 0), sides=8)
    for s in (-1, 1):
        r.box((0.016, 0.030, 0.045), black, (s * 0.042, 0.112, 0), round=0.005)
        r.turned([(0, 0), (0.026, 0.0), (0.031, 0.012), (0.024, 0.030), (0.012, 0.040), (0, 0.042)], black, (s * 0.098, 0.106, 0), sides=16)
    r.bent([(-0.105, 0.132, 0), (-0.07, 0.146, 0), (0, 0.151, 0), (0.07, 0.146, 0), (0.105, 0.132, 0)], 0.0125, black, 10)
    r.at = keep


# ------------------------------------------------------------ on the floor

def chair(r):
    """The detective's: a wooden swivel chair, pushed back and turned a little."""
    r.begin("chair", **DESK, fine=1.1)
    r.at = r.at @ _put((0.12, 0, 0.80), PI - 0.42)
    wood, seat = DARK.but(tone=0.15, gloss=0.4), 0.47
    r.box((0.48, 0.045, 0.46), wood, (0, seat + 0.02, 0), round=0.020, steps=2)
    r.box((0.42, 0.03, 0.40), Look("leather", 0.09, gloss=0.5), (0, seat + 0.05, 0.005), round=0.014, steps=2)
    R, arc, back = 0.275, 2.5, []
    for i in range(37):
        a = PI - arc / 2 + arc * i / 36
        back.append((math.sin(a) * R, seat + 0.43 + 0.035 * math.cos((i - 18) / 18 * 1.5), 0.02 + math.cos(a) * R))
    r.bent(back, 0.016, wood, 14, flat=2.9, taper=0.45)
    for i in range(8):
        a = PI - arc / 2 + 0.2 + (arc - 0.4) * i / 7
        r.rod((math.sin(a) * (R - 0.05), seat + 0.03, 0.02 + math.cos(a) * (R - 0.05)), (math.sin(a) * R, seat + 0.42, 0.02 + math.cos(a) * R), 0.012, wood, 7, r2=0.009)
    for s in (-1, 1):
        r.box((0.055, 0.026, 0.33), wood, (s * 0.262, seat + 0.25, 0.09), round=0.010)
        r.rod((s * 0.235, seat + 0.03, 0.18), (s * 0.262, seat + 0.24, 0.20), 0.015, wood, 8, r2=0.012)
    r.rod((0, 0.13, 0), (0, seat, 0), 0.026, IRON, 10, r2=0.034)
    for i in range(4):
        a = PI / 4 + i * PI / 2
        r.rod((math.sin(a) * 0.03, 0.17, math.cos(a) * 0.03), (math.sin(a) * 0.29, 0.075, math.cos(a) * 0.29), 0.024, wood, 8, r2=0.017)
        r.turned([(0, 0), (0.020, 0.004), (0.028, 0.026), (0.020, 0.048), (0, 0.052)], IRON, (math.sin(a) * 0.29, 0, math.cos(a) * 0.29), sides=10)


def client(r):
    """The visitor's chair, in front of the desk and to its side: a plain bent one."""
    r.begin("client", (1.75, 0, 1.75), PI - 0.75, fine=1.0)
    wood = DARK.but(tone=0.15, gloss=0.55)
    r.turned([(0, 0.435), (0.20, 0.435), (0.215, 0.445), (0.215, 0.462), (0.20, 0.47), (0, 0.466)], wood, sides=28)
    for x, z in ((-0.15, 0.14), (0.15, 0.14)):
        r.rod((x, 0.44, z), (x * 1.25, 0, z * 1.35), 0.016, wood, 8, r2=0.011)
    hoop = [(-0.21, 0, -0.24), (-0.185, 0.25, -0.20), (-0.175, 0.46, -0.17), (-0.19, 0.70, -0.21), (-0.16, 0.86, -0.255), (-0.08, 0.94, -0.28), (0, 0.955, -0.285)]
    hoop += [(-x, y, z) for x, y, z in hoop[-2::-1]]
    r.bent(hoop, 0.014, wood, 8, smooth=3)
    inner = [(-0.11, 0.46, -0.185), (-0.115, 0.66, -0.215), (-0.085, 0.80, -0.25), (0, 0.85, -0.265), (0.085, 0.80, -0.25), (0.115, 0.66, -0.215), (0.11, 0.46, -0.185)]
    r.bent(inner, 0.009, wood, 6, smooth=3)
    r.bent([(0.165 * math.cos(a), 0.22, 0.165 * math.sin(a)) for a in [2 * PI * i / 20 for i in range(20)]], 0.008, wood, 6, closed=True)


def coat_stand(r):
    r.begin("stand", (3.72, 0, BACK + 0.34), 0.0, fine=0.9)
    wood = TRIM.but(tone=0.09, gloss=0.6)
    r.rod((0, 0.12, 0), (0, 1.86, 0), 0.021, wood, 10, r2=0.015)
    r.turned([(0, 1.85), (0.018, 1.86), (0.026, 1.885), (0.016, 1.91), (0, 1.915)], wood, sides=10)
    for i in range(4):
        a = 0.5 + i * PI / 2
        c, s = math.cos(a), math.sin(a)
        r.bent([(c * 0.02, 0.24, s * 0.02), (c * 0.13, 0.16, s * 0.13), (c * 0.22, 0.02, s * 0.22), (c * 0.25, 0.012, s * 0.25)], 0.014, wood, 6, smooth=2)
        r.bent([(c * 0.015, 1.66, s * 0.015), (c * 0.09, 1.70, s * 0.09), (c * 0.135, 1.78, s * 0.135), (c * 0.125, 1.82, s * 0.125)], 0.010, wood, 6, smooth=2)
    # the trench coat: rings of cloth from the peg down, falling in folds
    n, rows = 44, []
    for y, wide, deep, fold in ((1.70, 0.035, 0.035, 0), (1.66, 0.10, 0.06, 0.05), (1.60, 0.17, 0.085, 0.10), (1.50, 0.195, 0.10, 0.16), (1.25, 0.18, 0.105, 0.20), (1.08, 0.165, 0.10, 0.20), (0.95, 0.18, 0.115, 0.24), (0.70, 0.215, 0.14, 0.28), (0.50, 0.235, 0.155, 0.30), (0.49, 0.22, 0.14, 0.30)):
        row = []
        for k in range(n):
            a = 2 * PI * k / n
            f = 1 + fold * (0.6 * math.sin(7 * a + 1.3 * y) + 0.4 * math.sin(11 * a - 2 * y + 1))
            row.append((-0.03 + math.cos(a) * wide * f, y + 0.012 * math.sin(3 * a), 0.12 + math.sin(a) * deep * f))
        rows.append(row)
    coat = Look("cloth", 0.26)
    r.sheet(rows[::-1], coat)
    for s in (-1, 1):
        arm = [(-0.03 + s * 0.15, 1.58, 0.12), (-0.03 + s * 0.215, 1.42, 0.13), (-0.03 + s * 0.225, 1.15, 0.15), (-0.03 + s * 0.215, 0.95, 0.17)]
        r.bent(arm, 0.052, coat, 12, smooth=2)
    r.box((0.36, 0.045, 0.235), coat.but(tone=0.2), (-0.03, 1.09, 0.12), round=0.02, steps=2)
    for s in (-1, 1):
        r.box((0.085, 0.16, 0.012), coat.but(tone=0.3), (-0.03 + s * 0.05, 1.555, 0.215), (-0.25, s * 0.3, s * 0.42), round=0.004)
    fedora(r, (0.0, 1.835, 0.0), 1.2)


def rug(r):
    r.begin("rug", (0.15, 0.007, 0.95), 0.05, fine=1.0)
    r.plane(3.3, 2.2, Look("rug", 0.17), (0, 0, 0), (-PI / 2, 0, 0), rect=(0, 0, 1, 1), cuts=14, sag=lambda x, y: 0.0025 * math.sin(6 * x + 2 * y))


# ------------------------------------------------------------ on the walls

def frame(r, name, w, h, at, tilt=0.0, border=0.022, mount=0.03):
    """A framed card on the wall the piece stands at."""
    r.box((w + 2 * (border + mount), h + 2 * (border + mount), 0.016), DARK.but(tone=0.05, gloss=0.6), (at[0], at[1], 0.010), (0, 0, tilt), round=0.005)
    r.plane(w + 2 * mount, h + 2 * mount, PAPER.but(tone=0.5, gloss=0.5), (at[0], at[1], 0.0188), (0, 0, tilt))
    r.plane(w, h, printed(0.40, gloss=0.5), (at[0], at[1], 0.0195), (0, 0, tilt), rect=card(name))


def clock(r):
    """Over the door's side of the back wall, ten past two in the morning."""
    r.begin("clock", (2.05, 2.34, BACK), fine=1.4)
    R = 0.17
    r.turned([(R + 0.028, 0), (R + 0.030, 0.03), (R + 0.012, 0.052), (R, 0.048), (R, 0.03)], TRIM.but(tone=0.06, gloss=0.8), (0, 0, 0), (PI / 2, 0, 0), sides=36)
    r.disc(R + 0.005, printed(0.42, gloss=0.4), (0, 0, 0.031), card("clock"))


def pictures(r):
    r.begin("pictures", (0, 0, FRONT), PI, fine=1.2)
    # (its own x runs the other way)
    frame(r, "photo", 0.36, 0.28, (0.05, 1.86))
    frame(r, "face", 0.17, 0.21, (0.50, 1.90), 0.015)
    frame(r, "face", 0.17, 0.21, (0.82, 1.88), -0.02)


def bookcase(r):
    """Law books nobody opens, on the front wall behind the map table's place."""
    r.begin("books", (-2.62, 0, FRONT - 0.17), PI, fine=0.9)
    w, h, d = 1.5, 2.05, 0.30
    for s in (-1, 1):
        r.box((0.035, h, d), DARK, (s * (w / 2 - 0.0175), h / 2, 0), round=0.004, grain="y")
    r.box((w, h, 0.012), PANEL, (0, h / 2, -d / 2 + 0.006), grain="y")
    r.box((w + 0.06, 0.05, d + 0.04), TRIM, (0, h + 0.02, 0.01), round=0.012)
    rng = random.Random(17)
    for i in range(6):
        y = 0.08 + i * 0.385
        if y > h:
            break
        r.box((w - 0.07, 0.024, d - 0.01), DARK, (0, y, 0), round=0.003)
        if i == 5:
            break
        x, end = -w / 2 + 0.05, w / 2 - rng.uniform(0.06, 0.45)
        a, b, c, e = card("spines")
        while x < end:
            part = min(rng.uniform(0.22, 0.42), end - x + 0.02)
            u = rng.uniform(0, 1 - part / 0.9)
            tall = rng.uniform(0.25, 0.30)
            r.box((part, tall - 0.012, 0.16), Look("leather", 0.05), (x + part / 2, y + 0.012 + tall / 2 - 0.006, -0.02))
            r.plane(part, tall, printed(0.30, gloss=0.25), (x + part / 2, y + 0.012 + tall / 2, 0.062), rect=(a + (c - a) * u, b, a + (c - a) * (u + part / 0.9), e))
            x += part + (rng.uniform(0.03, 0.10) if rng.random() < 0.4 else 0.004)


def boxes(r):
    """Old cases in cartons, against the front wall beside the typewriter's place."""
    r.begin("boxes", (0.92, 0, 0), 0.0, fine=0.8)
    for x, y, z, turn in ((0.0, 0.0, 5.66, 0.05), (0.03, 0.27, 5.68, -0.08), (-0.52, 0.0, 5.70, -0.03)):
        c = Look("leather", 0.26, size=0.9)
        r.box((0.40, 0.25, 0.32), c, (x, y + 0.125, z), (0, turn, 0), round=0.004)
        r.box((0.42, 0.06, 0.34), c.but(tone=0.30), (x, y + 0.235, z), (0, turn, 0), round=0.004)
        r.plane(0.16, 0.06, printed(0.42), (x - math.sin(turn) * 0.162, y + 0.12, z - math.cos(turn) * 0.1625), (0, PI + turn, 0), rect=card("label"))


# ------------------------------------------------------------ the line-up

LINEUP = dict(at=(RIGHT, 0, 3.55), turn=-PI / 2)
# the pale board's two ends and its height, how far off the wall its face is; the partition
ENDS, BOARD_UP, BOARD_Z = (-2.38, 2.44), (0.45, 2.66), 0.078
LEDGE, LEDGE_Z = 0.62, 0.72
# the eye's height, and how much further from it a line is painted than the head before it is (godot/stations/lineup/lineup.gd
# has the same numbers, held to these by test/run.gd)
LINE_EYE, LINE_BEHIND = 1.42, 1.075
# a placard: across, up, its middle under the top of the head, how far before it
TAG = (0.335, 0.150, 0.560, 0.172)


def standing(rate):
    """How high the top of the head is for a win rate: 50% stands at 1.68 m, a point is 5.5 cm."""
    return 1.68 + (max(0.42, min(0.585, rate)) - 0.5) * 5.5


def painted(y):
    return LINE_EYE + (y - LINE_EYE) * LINE_BEHIND


def lineup(r):
    """A pale board painted with a line for every point of win rate, a low partition before those who stand there, and the lamp."""
    a, b = ENDS
    w, m, (low, top) = b - a, (a + b) / 2, BOARD_UP
    black = Look("plain", 0.012)
    r.begin("lineup", **LINEUP, fine=1.1)
    dark = painted(standing(0.43))
    r.plane(w, top - dark, Look("plaster", 0.62), (m, (top + dark) / 2, BOARD_Z))
    r.plane(w, dark - low, Look("plaster", 0.27), (m, (dark + low) / 2, BOARD_Z))
    r.fine = 0.35
    r.box((w, 0.05, BOARD_Z + 0.022), TRIM, (m, top + 0.02, (BOARD_Z + 0.022) / 2), round=0.008)
    for p in range(43, 59):
        thick = 0.030 if p == 50 else 0.011 if p % 2 == 0 else 0.004
        r.plane(w, thick, black if p % 2 == 0 else black.but(tone=0.10), (m, painted(standing(p / 100)), BOARD_Z + 0.0016))
    # the boards it is made of
    for i in range(1, 4):
        r.plane(0.0035, top - low, black.but(tone=0.08), (a + w * i / 4, (top + low) / 2, BOARD_Z + 0.0012))
    # the partition: its panels, and a rail worn bright by hands
    r.fine = 1.0
    r.box((w, LEDGE, 0.04), PANEL, (m, LEDGE / 2, LEDGE_Z), grain="y")
    n = 8
    for i in range(n):
        r.box((w / n - 0.10, LEDGE - 0.20, 0.016), PANEL.but(tone=0.12), (a + w * (i + 0.5) / n, LEDGE / 2 - 0.01, LEDGE_Z + 0.024), round=0.008, grain="y")
    r.box((w, 0.040, 0.11), OAK.but(tone=0.15), (m, LEDGE, LEDGE_Z + 0.005), round=0.014)
    r.box((w, 0.09, 0.03), TRIM, (m, 0.045, LEDGE_Z + 0.028), round=0.008)
    # the post where the line comes in
    r.box((0.10, HIGH, 0.76), TRIM, (a - 0.05, HIGH / 2, 0.38), round=0.010, grain="y")
    # a tin trough with a tube in it, on two rods
    for s in (-1, 1):
        r.rod((s * 0.7, 3.02, 1.35), (s * 0.7, HIGH, 1.35), 0.006, IRON, 6)
    r.box((1.70, 0.07, 0.20), IRON, (0, 3.02, 1.35), round=0.012)
    r.box((1.60, 0.012, 0.05), Look("plain", 0.8, glow=2.5), (0, 2.982, 1.33))


def suspects(r):
    """Whoever stands in the line, hung from the top of the head: a long coat, a collar, two hands that hold a placard, and five
    heads. Blacked out: the page lays a hero's picture over the head and the ink over the placard. Not baked, as they walk; `gloss` says
    what a part is here (stations/lineup/suspect.gdshader): 0 cloth, 0.5 the placard, 1 the head, which goes when a picture is there."""
    coat, dark, shirt = Look("cloth", 0.075), Look("cloth", 0.028), Look("cloth", 0.36)
    head, hair = Look("plain", 0.075, gloss=1.0), Look("cloth", 0.030, gloss=1.0)
    r.loose = True
    n = 22
    def ring(y, w, d, fold=0.0, x=0.0, z=0.0):
        row = []
        for k in range(n):
            a = 2 * PI * k / n
            f = 1 + fold * (0.6 * math.sin(6 * a + 1.1 * y) + 0.4 * math.sin(9 * a - 2 * y + 1))
            # squarer than an ellipse: a chest
            c, s = math.cos(a), math.sin(a)
            row.append((x + math.copysign(abs(c) ** 0.85, c) * w * f, y, z + math.copysign(abs(s) ** 0.85, s) * d * f))
        return row
    r.begin("suspect/body")
    r.sheet([ring(*x) for x in ((-1.34, 0.178, 0.122, 0.13), (-1.10, 0.166, 0.114, 0.10), (-0.86, 0.150, 0.104, 0.04), (-0.80, 0.147, 0.102), (-0.62, 0.155, 0.108),
            (-0.46, 0.166, 0.110), (-0.375, 0.170, 0.100), (-0.335, 0.158, 0.088), (-0.302, 0.118, 0.074), (-0.275, 0.070, 0.062), (-0.262, 0.048, 0.050))], coat)
    # the belt, and the slit of the coat
    r.sheet([ring(-0.865, 0.156, 0.110), ring(-0.858, 0.158, 0.112), ring(-0.822, 0.156, 0.111), ring(-0.815, 0.152, 0.108)], dark)
    r.box((0.040, 0.046, 0.010), dark.but(tone=0.22), (0.012, -0.840, 0.112), round=0.004)
    # shirt and tie in the opening, then the lapels, all on the slope of the chest
    lean = dict(at=(0, -0.285, 0.070), turn=(-0.215, 0, 0))
    r.cutout([(0, -0.185), (0.046, 0), (-0.046, 0)], 0.002, shirt, **lean)
    r.cutout([(0, -0.182), (0.013, -0.150), (0.0075, -0.022), (-0.0075, -0.022), (-0.013, -0.150)], 0.005, dark.but(tone=0.02), **lean)
    for s in (-1, 1):
        flap = [(s * 0.004, -0.205), (s * 0.068, -0.120), (s * 0.052, -0.098), (s * 0.078, -0.082), (s * 0.060, 0.012), (s * 0.040, 0.016)]
        r.cutout(flap if s > 0 else flap[::-1], 0.009, coat.but(tone=0.115), **lean)
        # the collar stands up at the neck
        r.box((0.012, 0.062, 0.070), coat.but(tone=0.10), (s * 0.056, -0.262, 0.012), (0.12, s * 0.35, s * 0.28), round=0.005)
        r.bent([(s * 0.140, -0.345, 0.0), (s * 0.163, -0.430, 0.0), (s * 0.166, -0.560, 0.012), (s * 0.158, -0.612, 0.050), (s * 0.150, -0.618, 0.120)], 0.036, coat, 8, smooth=1)
        r.turned([(0.0335, 0), (0.036, 0.004), (0.036, 0.022), (0.0335, 0.026)], coat.but(tone=0.10), (s * 0.150, -0.618, 0.106), (PI / 2, 0, 0), sides=10)
        # a hand at each end of the placard, the thumb before it
        r.box((0.030, 0.062, 0.040), head.but(gloss=0.0, tone=0.11), (s * 0.155, -0.606, 0.152), (0, 0, s * 0.15), round=0.012)
        r.box((0.034, 0.014, 0.014), head.but(gloss=0.0, tone=0.13), (s * 0.147, -0.600, 0.180), (0, 0, s * -0.35), round=0.005)
        r.rod((s * 0.070, -1.95, 0), (s * 0.072, -1.25, 0), 0.050, dark, 8, r2=0.062)
    w, h, down, z = TAG
    r.box((w, h, 0.006), Look("plain", 0.66, gloss=0.5), (0, -down, z), round=0.0015)
    for kind in range(5):
        r.begin(f"suspect/k{kind}")
        suspect_head(r, kind, head, hair)
    r.loose = False


def suspect_head(r, kind, skin, hair):
    # a hat's crown is the top of whoever wears it
    y = -0.036 if kind == 0 else -0.012
    keep, r.at = r.at, r.at @ _put((0, y, 0.006), 0)
    r.turned([(0.030, -0.285), (0.034, -0.215)], skin, sides=12)
    r.turned([(0, -0.240), (0.018, -0.238), (0.034, -0.226), (0.049, -0.195), (0.0585, -0.155), (0.063, -0.110), (0.061, -0.070), (0.050, -0.034), (0.030, -0.011), (0, -0.002)], skin, sides=16, squash=1.16)
    r.box((0.015, 0.040, 0.022), skin, (0, -0.130, 0.076), (-0.30, 0, 0), round=0.005)
    r.box((0.074, 0.010, 0.014), skin.but(tone=0.05), (0, -0.103, 0.066), round=0.004)
    for s in (-1, 1):
        r.box((0.010, 0.036, 0.022), skin, (s * 0.064, -0.125, 0.0), (0, s * 0.3, 0), round=0.004)
    if kind == 0:
        n = 24
        def row(w, d, y, dip=0.0, pinch=0.0):
            return [(math.cos(2 * PI * k / n) * w * (1 - pinch * max(0, math.sin(2 * PI * k / n)) ** 3), y - dip * math.sin(2 * PI * k / n), math.sin(2 * PI * k / n) * d) for k in range(n)]
        r.sheet([row(0.070, 0.078, -0.070, 0.004), row(0.122, 0.130, -0.066, 0.014), row(0.126, 0.134, -0.061, 0.014), row(0.072, 0.080, -0.060, 0.004), row(0.068, 0.076, -0.010, 0, 0.12), row(0.058, 0.066, 0.028, 0, 0.30), row(0.040, 0.052, 0.036, 0, 0.30), row(0.001, 0.001, 0.024)], hair.but(tone=0.065))
        r.sheet([row(0.0735, 0.0815, -0.058, 0.004), row(0.0715, 0.0795, -0.032, 0.002)], hair)
    elif kind == 1:
        r.turned([(0.0655, -0.100), (0.067, -0.070), (0.056, -0.030), (0.034, -0.004), (0, 0.010)], hair, (0, 0, -0.006), (-0.22, 0, 0.10), sides=16, squash=1.16)
    elif kind == 2:
        r.turned([(0.0655, -0.095), (0.066, -0.070), (0.055, -0.032), (0, -0.004)], hair, (0, 0, -0.006), (-0.22, 0, 0), sides=18, squash=1.16)
        for i in range(-3, 4):
            for z in (-0.024, 0.018):
                r.turned([(0.016, 0), (0.0, 0.050)], hair, (i * 0.017, -0.030 - abs(i) * 0.0075, z), (0.25 if z > 0 else -0.3, 0, -i * 0.24), sides=6)
    elif kind == 3:
        r.turned([(0.0655, -0.095), (0.066, -0.070), (0.055, -0.030), (0, 0.0)], hair, (0, 0, -0.006), (-0.25, 0, 0), sides=18, squash=1.16)
        for s in (-1, 1):
            r.bent([(s * 0.040, -0.036, 0.020), (s * 0.066, -0.012, 0.022), (s * 0.078, 0.018, 0.014), (s * 0.070, 0.050, 0.004)], 0.0105, skin.but(tone=0.11), 6, smooth=1)
    else:
        n = 18
        def lock(w, d, y, z=-0.012):
            return [(math.cos(2 * PI * k / n) * w, y, z + math.sin(2 * PI * k / n) * d * (0.62 if math.sin(2 * PI * k / n) > 0 else 1)) for k in range(n)]
        r.sheet([lock(0.088, 0.050, -0.350, -0.030), lock(0.094, 0.068, -0.300, -0.026), lock(0.086, 0.074, -0.200), lock(0.078, 0.080, -0.100), lock(0.066, 0.076, -0.035), lock(0.036, 0.044, -0.002), lock(0.001, 0.001, 0.010)], hair)
    r.at = keep


def build():
    r = Room()
    for make in (shell, window, radiator, door, fan, hanging, picture_light, boards, cabinet, desk, lamp, on_desk, chair, client, coat_stand, rug, clock, pictures, bookcase, boxes):
        make(r)
    search_drawer(r)
    lineup(r)
    suspects(r)
    return r
