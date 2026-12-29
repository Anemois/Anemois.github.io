"""The light of the office at night, for the baking (bake.py). One hard street lamp through the blinds, small hard
lamps where something is to be looked at, and what bounces between the walls. Strengths are in watts as Blender counts them."""

import math

import bpy
from mathutils import Vector

from things import BACK, BULBS, DESK, FRONT, LAMP, LEFT, OVER_BOARD, RIGHT, TOP


def spot(name, at, to, watts, angle, soft=0.5, size=0.03):
    """`angle`: of the whole cone, in degrees; `soft`: how much of it the edge takes; `size`: of the bulb, for the shadows' edge."""
    data = bpy.data.lights.new(name, "SPOT")
    data.energy, data.spot_size, data.spot_blend, data.shadow_soft_size = watts, math.radians(angle), soft, size
    o = bpy.data.objects.new(name, data)
    o.location = at
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y")
    bpy.context.collection.objects.link(o)


def of_desk(x, y, z):
    """A point of the desk's own axes, in the room."""
    c, s = math.cos(DESK["turn"]), math.sin(DESK["turn"])
    return (DESK["at"][0] + x * c + z * s, y, DESK["at"][2] - x * s + z * c)


def bulb_on_desk():
    """Right before the desk lamp's bulb, in the desk's axes: 0.255 up and 0.088 before its foot in the scan's own size."""
    x, y, z = LAMP["at"]
    out = 0.088 * LAMP["size"]
    return x + out * math.sin(LAMP["turn"]), y + 0.255 * LAMP["size"], z + out * math.cos(LAMP["turn"])


def light():
    # (every lamp's light starts right under its glass, which would hold it back)
    # what one looks at first: the board, under its two lamps, and a wide even light from behind the eye that keeps every lead readable
    for x, z in OVER_BOARD:
        spot("board", (x, BULBS - 0.13, z), (x * 0.9, 1.2, BACK), 9, 150, 0.9, 0.05)
    spot("leads", (0.0, 3.1, 0.9), (0, 1.62, BACK), 330, 58, 0.8, 0.12)
    # then the desk, under its own lamp
    x, y, z = bulb_on_desk()
    spot("lamp", of_desk(x, y, z), of_desk(x - 0.25, TOP, z + 0.05), 30, 150, 0.7, 0.02)
    # (a cheat every film makes: the lamp alone would leave the open file dark)
    spot("page", of_desk(0.62, 2.3, 0.1), of_desk(0.14, TOP, 0.04), 45, 34, 0.9, 0.05)
    # (and what it throws on the chair, from the side of whoever comes in)
    spot("chair", (-1.1, 1.75, 2.4), (0.1, 0.85, 0.1), 45, 40, 0.9, 0.25)
    # and the street through the blinds, on the wall beside the board
    spot("street", (-8.2, 2.9, 2.36), (LEFT, 1.8, -1.9), 7000, 34, 0.15, 0.03)
    spot("cabinet", (1.75, 3.0, -1.0), (2.05, 1.05, -2.35), 60, 34, 0.7)
    # what the walls give back in a real room, so that nothing on a walk is a black hole
    spot("fill", (0.3, 3.1, 5.6), (0.2, 0.5, 0.8), 170, 100, 1.0, 0.8)
    # one for every place that has something to show later
    spot("table", (-1.75, 2.06, 4.0), (-1.75, 0, 4.1), 90, 120, 0.7, 0.03)
    spot("projector", (-1.5, 3.1, 2.5), (LEFT, 1.7, 2.3), 110, 58, 0.9)
    spot("shelf", (0.2, 2.9, -0.5), (RIGHT, 1.25, -0.8), 520, 50, 0.9, 0.25)
    spot("wire", (-3.1, 3.0, 0.25), (LEFT + 0.1, 1.0, -0.3), 70, 48, 0.8)
    spot("typewriter", (1.9, 3.0, 4.7), (1.95, 0.9, FRONT), 90, 46, 0.8)
