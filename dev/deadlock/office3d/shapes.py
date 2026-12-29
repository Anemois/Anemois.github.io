"""Building blocks for the office's still things: boxes, turned and bent parts, drawn cards.

Everything is in Godot's axes and metres (x right, y up, z toward the viewer). A part gets its skin (which grey
picture lies on it, skins.py), its tone (0 black to 1 white), its gloss and its glow while it is made; all parts
of a piece end up in one mesh.
"""

import math
import random

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

import skins

PI = math.pi
UP = Vector((0, 1, 0))
chance = random.Random(7)


class Look:
    """What a surface is like. `size`: metres one tile of the skin covers."""

    def __init__(self, skin, tone, gloss=0.0, glow=0.0, size=None):
        self.skin, self.tone, self.gloss, self.glow = skin, tone, gloss, glow
        self.size = size or skins.SIZE.get(skin, 1.0)

    def but(self, **more):
        return Look(**{**dict(skin=self.skin, tone=self.tone, gloss=self.gloss, glow=self.glow, size=self.size), **more})


class Room:
    """Collects parts. `fine`: how many times finer than usual the baked light is on them."""

    def __init__(self):
        self.parts = []
        self.at = Matrix()
        self.piece = "shell"
        self.fine = 1.0

    def begin(self, piece, at=(0, 0, 0), turn=0.0, fine=1.0):
        """The parts that follow belong to `piece`, whose own origin stands at `at`, turned about y."""
        self.piece, self.fine = piece, fine
        self.at = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Y")
        return self

    # ------------------------------------------------------------ putting a part in

    def add(self, bm, look, at=(0, 0, 0), turn=(0, 0, 0), grain="x", uv=None, angle=35, bake=True):
        """`uv`: "own" keeps the part's own picture coordinates (cards); otherwise the skin is laid on from
        the side each face looks to, its grain along `grain`. `turn`: about z, then x, then y."""
        if uv != "own":
            _lay(bm, look.size, "xyz".index(grain))
        mesh = bpy.data.meshes.new(self.piece)
        bm.to_mesh(mesh)
        bm.free()
        mesh.transform(self.at @ Matrix.Translation(at) @ Euler(turn, "ZXY").to_matrix().to_4x4())
        mesh.shade_smooth()
        mesh.set_sharp_from_angle(angle=math.radians(angle))
        skin = mesh.color_attributes.new("skin", "FLOAT_COLOR", "CORNER")
        skin.data.foreach_set("color", [look.tone, look.gloss, skins.LAYER[look.skin] / 255, look.glow] * len(mesh.loops))
        self.parts.append((self.piece, mesh, self.fine, bake))
        return self

    # ------------------------------------------------------------ shapes

    def box(self, size, look, at=(0, 0, 0), turn=(0, 0, 0), round=0.0, grain=None, steps=1, taper=None):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            v.co = Vector(c * s for c, s in zip(v.co, size))
            if taper and v.co.y < 0:
                v.co.x *= taper
                v.co.z *= taper
        if round:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=round, segments=steps, profile=0.5, affect="EDGES", clamp_overlap=True)
        return self.add(bm, look, at, turn, grain or "xyz"[max(range(3), key=lambda i: size[i])])

    def plane(self, w, h, look, at=(0, 0, 0), turn=(0, 0, 0), rect=None, cuts=0, sag=None, **more):
        """A card facing +z. `rect`: the part of its skin it shows (x0, y0, x1, y1 from the top left);
        `sag`: (x, y) in -1..1 -> how far it bends forward."""
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=cuts + 1, y_segments=cuts + 1, size=0.5)
        uv = bm.loops.layers.uv.new("detail")
        for f in bm.faces:
            for l in f.loops:
                x, y = l.vert.co.x + 0.5, 0.5 - l.vert.co.y
                if rect:
                    x, y = rect[0] + (rect[2] - rect[0]) * x, rect[1] + (rect[3] - rect[1]) * y
                l[uv].uv = (x, y)
        for v in bm.verts:
            z = sag(v.co.x * 2, v.co.y * 2) if sag else 0
            v.co = Vector((v.co.x * w, v.co.y * h, z))
        return self.add(bm, look, at, turn, uv="own" if rect else None, **more)

    def disc(self, radius, look, at, rect, sides=36):
        """A round card facing +z."""
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("detail")
        f = bm.faces.new([bm.verts.new((math.cos(2 * PI * i / sides) * radius, math.sin(2 * PI * i / sides) * radius, 0)) for i in range(sides)])
        for l in f.loops:
            x, y = 0.5 + l.vert.co.x / radius / 2, 0.5 - l.vert.co.y / radius / 2
            l[uv].uv = (rect[0] + (rect[2] - rect[0]) * x, rect[1] + (rect[3] - rect[1]) * y)
        return self.add(bm, look, at, uv="own")

    def turned(self, outline, look, at=(0, 0, 0), turn=(0, 0, 0), sides=20, squash=1.0, bend=None, angle=35, grain="y"):
        """Turned on a lathe about y. `outline`: [(radius, y)...] from the bottom up."""
        bm = bmesh.new()
        rings = []
        for r, y in outline:
            ring = []
            for i in range(sides):
                a = 2 * PI * i / sides
                ring.append(bm.verts.new((math.cos(a) * r, y, math.sin(a) * r * squash)) if r > 1e-6 else None)
            if r <= 1e-6:
                ring = [bm.verts.new((0, y, 0))] * sides
            rings.append(ring)
        for low, high in zip(rings, rings[1:]):
            for i in range(sides):
                j = (i + 1) % sides
                corners = list(dict.fromkeys((low[i], high[i], high[j], low[j])))
                if len(corners) > 2:
                    bm.faces.new(corners)
        if bend:
            for v in bm.verts:
                v.co = Vector(bend(*v.co))
        return self.add(bm, look, at, turn, grain, angle=angle)

    def rod(self, a, b, r, look, sides=8, r2=None):
        """A round stick from a to b."""
        a, b = Vector(a), Vector(b)
        way = b - a
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=r, radius2=r if r2 is None else r2, depth=way.length)
        bmesh.ops.transform(bm, matrix=way.to_track_quat("Z", "Y").to_matrix().to_4x4(), verts=bm.verts)
        return self.add(bm, look, (a + b) / 2, grain="y")

    def bent(self, points, r, look, sides=6, flat=1.0, closed=False, smooth=0):
        """A tube through points; `flat` squeezes it upright (a bent rail); `smooth`: points put between two."""
        bm = bmesh.new()
        points = [Vector(p) for p in points]
        if smooth:
            ends = [points[0]] + points + [points[-1]]
            points = [_between(ends[i : i + 4], k / (smooth + 1)) for i in range(len(points) - 1) for k in range(smooth + 1)] + [points[-1]]
        rings, n = [], len(points)
        for i, p in enumerate(points):
            ahead = points[(i + 1) % n] if closed or i < n - 1 else p
            behind = points[i - 1] if closed or i else p
            way = (ahead - behind).normalized()
            side = way.cross(UP)
            side = side.normalized() if side.length > 1e-3 else Vector((1, 0, 0))
            up = side.cross(way)
            rings.append([bm.verts.new(p + side * math.cos(2 * PI * k / sides) * r + up * math.sin(2 * PI * k / sides) * r * flat) for k in range(sides)])
        for a, b in list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else []):
            for k in range(sides):
                bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]))
        if not closed:
            bm.faces.new(rings[0][::-1])
            bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self.add(bm, look, angle=60)

    def sheet(self, rows, look, at=(0, 0, 0), turn=(0, 0, 0), closed=True, angle=70):
        """A skin over rows of points (cloth, a hat): every row has as many points."""
        bm = bmesh.new()
        verts = [[bm.verts.new(p) for p in row] for row in rows]
        n = len(rows[0])
        for a, b in zip(verts, verts[1:]):
            for k in range(n if closed else n - 1):
                bm.faces.new((a[k], b[k], b[(k + 1) % n], a[(k + 1) % n]))
        return self.add(bm, look, at, turn, angle=angle, grain="y")


def _between(p, t):
    """Catmull and Rom's curve from p[1] to p[2]."""
    return ((p[1] * 2) + (p[2] - p[0]) * t + (p[0] * 2 - p[1] * 5 + p[2] * 4 - p[3]) * t * t + (p[1] * 3 - p[0] - p[2] * 3 + p[3]) * t * t * t) / 2


def _lay(bm, size, grain):
    """Lays a skin on: each face takes the two axes it isn't looking along, the grain first."""
    uv = bm.loops.layers.uv.verify()
    if uv.name != "detail":
        uv = bm.loops.layers.uv.new("detail")
        for other in [l for l in bm.loops.layers.uv.values() if l.name != "detail"]:
            bm.loops.layers.uv.remove(other)
        uv = bm.loops.layers.uv["detail"]
    slip = (chance.random(), chance.random())
    bm.normal_update()
    for f in bm.faces:
        n = [abs(c) for c in f.normal]
        away = n.index(max(n))
        axes = [i for i in range(3) if i != away]
        if grain in axes and axes[0] != grain:
            axes.reverse()
        for l in f.loops:
            l[uv].uv = (l.vert.co[axes[0]] / size + slip[0], l.vert.co[axes[1]] / size + slip[1])
