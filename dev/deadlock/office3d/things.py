"""The office and its still things. Every place keeps the spot it has in the three.js office, so an address
leads to the same corner; what a later goal builds (line-up, projector, map table, shelf, posters, wire,
typewriter) has clear space here and its own pool of light (lights.py)."""

import json
import math
import random
from pathlib import Path

from mathutils import Vector

from shapes import PI, Look, Room
from skins import lead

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
# the wall right behind the wide one is left out, as nobody sees it. The tall one brings a wall of its own, lit without the other and its
# shadow, wide enough that its edges are out of the picture
BEHIND = tuple(PLAN["wide"]["board"][i // 2] + (-0.5, 0.5)[i % 2] * (PLAN["wide"]["board"][2 + i // 2] - 0.04) for i in range(4))
ROUND = (BEHIND[0] - 0.22, BEHIND[1] + 0.22, 0, HIGH)

PLASTER = Look("plaster", 0.17)
CEILING = Look("plaster", 0.09)
TRIM = Look("wood", 0.055, gloss=0.45)
DARK = Look("wood", 0.075, gloss=0.4)
STEEL = Look("steel", 0.13, gloss=0.5)
IRON = Look("steel", 0.06, gloss=0.35)
BRASS = Look("steel", 0.20, gloss=0.8)
PAPER = Look("plain", 0.68)
GLASS = Look("plain", 0.03, gloss=1.0)
# a bulb behind its glass
LIT = Look("plain", 0.8, glow=5.0)


# ------------------------------------------------------------ the shell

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
    # a plain skirting; the wall comes down to it as it is
    for long, at, turn, gap in ((wide, (0, 0, BACK), 0, (DOOR[0] - 0.1, DOOR[1] + 0.1)), (deep, (LEFT, 0, mid), PI / 2, None), (deep, (RIGHT, 0, mid), -PI / 2, None), (wide, (0, 0, FRONT), PI, None)):
        r.begin("shell", at, turn)
        for a, b in (((-long / 2, gap[0]), (gap[1], long / 2)) if gap else ((-long / 2, long / 2),)):
            r.box((b - a, 0.15, 0.020), TRIM, ((a + b) / 2, 0.075, 0.010), round=0.007, steps=2, grain="x")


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
    # blinds of broad slats, not quite even, one of them slipped
    n, rng = 17, random.Random(3)
    r.fine = 0.8
    for i in range(n):
        y = y1 - 0.10 - i * (h - 0.16) / (n - 1)
        slip = 0.030 if i == 6 else rng.uniform(-0.003, 0.003)
        r.box((w - 0.05, 0.004, 0.066), Look("steel", 0.24, gloss=0.4), (0, y, 0.015), (0.80 + rng.uniform(-0.05, 0.05), 0, slip), grain="x")
    r.box((w - 0.04, 0.05, 0.07), DARK, (0, y1 - 0.035, 0.015), round=0.006)
    for x in (-0.62, 0.0, 0.62):
        r.box((0.022, h - 0.08, 0.0015), Look("plain", 0.16), (x, ym - 0.01, 0.052))
    r.rod((0.76, y1 - 0.06, 0.06), (0.755, y0 + 0.42, 0.065), 0.0025, PAPER, 5)
    r.turned([(0.004, 0), (0.011, 0.006), (0.006, 0.035)], DARK, (0.755, y0 + 0.385, 0.065), sides=8)
    # the street, seen through it. It throws no light: the street lamp does (lights.py)
    r.begin("night", (LEFT - 0.75, 0, zm), PI / 2)
    r.plane(w + 1.7, h + 1.0, Look("night", 0.0, glow=0.5), (0, ym - 0.1, 0), rect=(0, 0, 1, 1), bake=False)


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
    r.box((w - 0.24, 0.62, 0.02), TRIM, (0, 0.50, z), grain="y")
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

# (x, z) of the lamps over the board, and how large they are; how high the bulbs hang (lights.py, haze.gd, still.gdshader)
OVER_BOARD, SMALL, BULBS = ((-0.98, -2.34), (0.0, -2.34), (0.98, -2.34)), 0.50, 2.82


def lamps(r):
    """Factory lamps, the same as over the line-up: three before the board (a phone sees the middle one), one over the map table's place. They hang from their own
    origin, the bulb 1.12 under it; what of the pipe is above the ceiling nobody sees."""
    for i, (x, z) in enumerate(OVER_BOARD):
        r.begin("hanging", (0, 0, 0), fine=1.6).model("hanging_industrial_lamp", 1400, (x, BULBS + 1.12 * SMALL, z), 0.4 + i, SMALL, glass=LIT)
    r.begin("hanging", (0, 0, 0), fine=1.2).model("hanging_industrial_lamp", 1400, (-1.75, HIGH, 4.0), 0.9, 0.83, glass=LIT)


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
            r.begin("tall/wall", (0, 0, BACK + 0.002)).wall(ROUND[:2], ROUND[2:], [], PLASTER)
        # how far off the wall: the tall one hangs before the panelling
        off = plan["off"]
        backing(r, shape, (x, y, BACK + off), w, h, off, plan)
        for name, (px, top, pw, ph, tilt) in plan["leads"].items():
            skin, rect = lead(name)
            down = under(name, ph)
            r.hang(f"{shape}/{name}", (x + px, y + top - down, BACK + off + 0.030), tilt, fine=2.4)
            curl = random.Random(name).uniform(-0.5, 0.5)
            r.plane(pw, ph, Look(skin, 0.43), (0, down - ph / 2, 0), rect=rect, cuts=13 if name in ("pro", "board") else 8, cut=CUTS.get(name),
                    sag=lambda a, b: 0.024 * ((1 - b) / 2) ** 2.4 * (1 + curl * a) + 0.007 * abs(a) ** 3 * (1 - b) / 2)


def under(name, high):
    """How far under a paper's top edge its pin goes through; the tag has a hole for it."""
    return 0.075 * high if name == "items" else 0.013


def backing(r, shape, at, w, h, off, plan):
    r.begin(f"{shape}/wall", at, fine=2.2)
    f = 0.075
    r.plane(w - f, h - f, Look("linen", 0.036), (0, 0, 0.022))
    r.fine = 1.1
    for s in (-1, 1):
        r.box((f, h, 0.05 + off), DARK, (s * (w - f) / 2, 0, 0.025 - off / 2), round=0.012, grain="y")
        r.box((w, f, 0.052 + off), DARK, (0, s * (h - f) / 2, 0.026 - off / 2), round=0.012)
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
    # on top: a carton of old cases
    r.begin("cabinet", **CABINET, fine=1.2).model("cardboard_box_01", 500, (0.0, h + 0.047, -0.03), PI / 2 + 0.12, (0.92, 0.80, 0.92))


def drawer(r, y, tall, search):
    z = 0.33
    r.box((0.46, tall - 0.022, 0.022), STEEL.but(tone=0.145), (0, y, z + 0.011), round=0.007, steps=2, grain="y")
    cw, ch, cy = (0.3, 0.08, 0.05) if search else (0.12, 0.05, 0.055)
    r.box((cw + 0.022, ch + 0.022, 0.006), BRASS, (0, y + cy, z + 0.024), round=0.002)
    r.plane(cw, ch, PAPER if search else PAPER.but(tone=0.36), (0, y + cy, z + 0.0275))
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
    inner, top, low = STEEL.but(tone=0.10, gloss=0.3), y + 0.085, y - 0.142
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
    r.box((0.37, up, 0.006), STEEL.but(tone=0.14, gloss=0.45), (0, low + 0.006 + up / 2 * math.cos(lean), foot - 0.008 - up / 2 * math.sin(lean)), (-lean, 0, 0), round=0.0025, grain="x")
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


# ------------------------------------------------------------ the desk

def desk(r):
    """A steel office desk. Its top gets the scanned steel itself: the model's own picture is too coarse to be looked at from so near."""
    r.begin("desk", **DESK, fine=1.8)
    top = lambda middle, normal: STEEL.but(tone=0.17, gloss=0.55) if normal.y > 0.9 and middle.y > 0.77 else None
    r.model("metal_office_desk", 2200, size=(0.85, TOP / 0.7875, 0.92), other=top)
    r.begin("desk", **DESK, fine=2.6).box((0.86, 0.004, 0.58), Look("leather", 0.055, gloss=0.12), (0.12, TOP + 0.001, 0.05), round=0.0015)


def _put(at, turn):
    from mathutils import Matrix
    return Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Y")


# the desk lamp's foot on the desk, how it is turned, how large it is; its bulb (lights.py asks where that is)
LAMP = dict(at=(0.76, TOP, -0.14), turn=-1.85, size=1.2)


def lamp(r):
    r.begin("lamp", **DESK, fine=2.0).model("industrial_pipe_lamp", 2800, LAMP["at"], LAMP["turn"], LAMP["size"], glass=LIT)


def on_desk(r):
    """What lies on the desk, round the place where a file lies open: 0.8 x 0.52 m about (0.12, 0.04) stay free."""
    r.begin("things", **DESK, fine=2.4)
    t = TOP + 0.001
    r.model("Camera_01", 1500, (-0.62, t, 0.10), PI + 0.35, 1.2, only=["Camera_01"], glass=GLASS)
    # (the closed one lies 0.34 beside its own origin)
    r.model("binder_notebook", 500, (-0.62 - 0.34 * math.cos(0.3), t + 0.003, -0.20 + 0.34 * math.sin(0.3)), 0.3, only=["binder_notebook_closed"])


# ------------------------------------------------------------ on the floor

def chair(r):
    """The detective's, pushed back and turned a little."""
    r.begin("chair", **DESK, fine=1.6)
    r.model("mid_century_lounge_chair", 2600, (0.10, 0, 0.84), PI - 0.30, 0.94)


# (where the station `shelf` stands, godot/room/room.tscn)
def shelf(r):
    """A steel shelf with cartons for the items' place; goal 21 fills it."""
    r.begin("shelf", (RIGHT - 0.38, 0, -0.72), -PI / 2, fine=1.0).model("steel_frame_shelves_03", 2000, (-0.13, 0, 0))
    for x, y, turn, size in ((-0.72, 0.0, 0.1, 0.9), (0.75, 0.0, 1.7, 1.0), (0.80, 1.0, -0.2, 0.8)):
        r.model("cardboard_box_01", 300, (x, y + 0.01, 0), turn, size)


def table(r):
    """Under the hanging lamp, for the map (goal 19)."""
    r.begin("table", (-1.75, 0, 4.32), 0, fine=1.0).model("painted_wooden_table", 600, size=(0.80, 0.82, 0.90),
        other=lambda middle, normal: DARK if normal.y > 0.9 and middle.y > 0.93 else None)


def build():
    r = Room()
    for make in (shell, window, door, lamps, boards, cabinet, desk, lamp, on_desk, chair, shelf, table):
        make(r)
    search_drawer(r)
    return r
