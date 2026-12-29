"""The light of the office at night, for the baking (bake.py). One hard street lamp through the blinds, small hard
lamps where something is to be looked at, and what bounces between the walls. Strengths are in watts as Blender counts them."""

import math

import bpy
from mathutils import Vector

from things import BACK, CABINET, DESK, FRONT, LEFT, RIGHT, TOP


def spot(name, at, to, watts, angle, soft=0.5, size=0.03):
    """`angle`: of the whole cone, in degrees; `soft`: how much of it the edge takes; `size`: of the bulb, for the shadows' edge."""
    data = bpy.data.lights.new(name, "SPOT")
    data.energy, data.spot_size, data.spot_blend, data.shadow_soft_size = watts, math.radians(angle), soft, size
    o = bpy.data.objects.new(name, data)
    o.location = at
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y")
    bpy.context.collection.objects.link(o)


def bulb(name, at, watts, size=0.03):
    data = bpy.data.lights.new(name, "POINT")
    data.energy, data.shadow_soft_size = watts, size
    o = bpy.data.objects.new(name, data)
    o.location = at
    bpy.context.collection.objects.link(o)


def of_desk(x, y, z):
    """A point of the desk's own axes, in the room."""
    c, s = math.cos(DESK["turn"]), math.sin(DESK["turn"])
    return (DESK["at"][0] + x * c + z * s, y, DESK["at"][2] - x * s + z * c)


def light():
    # the street lamp: over the wall with the board, down to the floor behind the desk
    spot("street", (-8.2, 2.85, 0.2), (-4, 1.85, -1.9), 11000, 40, 0.15, 0.03)
    # the desk lamp: down onto the blotter
    spot("lamp", of_desk(0.55, TOP + 0.355, -0.16), of_desk(0.22, TOP, 0.06), 26, 150, 0.35, 0.02)
    # a cheat every film makes: the lamp alone would leave the open file dark
    spot("page", of_desk(0.62, 2.3, 0.1), of_desk(0.14, TOP, 0.04), 34, 34, 0.9, 0.05)
    # over the board: the bright pool under the picture light, and a wash from further off that keeps the leads readable
    # between the blinds' stripes
    spot("board", (0, 2.90, BACK + 0.30), (0, 1.45, BACK), 40, 140, 0.9, 0.12)
    spot("leads", (0.1, 3.05, 0.2), (0, 1.55, BACK), 60, 64, 0.9, 0.10)
    # one for every place that has something to show later
    spot("cabinet", (1.75, 3.0, -1.0), (2.05, 1.05, -2.35), 26, 34, 0.7)
    # (stations/lineup/suspect.gdshader has this one too, for those who stand in it)
    spot("lineup", (1.55, 2.95, 3.55), (RIGHT, 1.55, 3.55), 150, 94, 0.35)
    spot("projector", (-1.5, 3.1, 2.5), (LEFT, 1.7, 2.3), 52, 58, 0.6)
    spot("table", (-1.75, 2.28, 4.0), (-1.75, 0, 4.1), 90, 76, 0.4, 0.03)
    spot("shelf", (2.15, 3.1, -0.72), (RIGHT, 1.2, -0.72), 70, 66, 0.5)
    spot("wire", (-3.1, 3.0, 0.25), (LEFT + 0.1, 1.0, -0.3), 34, 48, 0.5)
    spot("wanted", (-2.62, 3.05, -1.55), (-2.62, 1.55, BACK), 14, 70, 0.8)
    spot("typewriter", (1.9, 3.0, 4.7), (1.95, 0.9, FRONT), 44, 46, 0.5)
