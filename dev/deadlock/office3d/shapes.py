"""Building blocks for the office's still things: boxes, turned and bent parts, drawn cards.

Everything is in Godot's axes and metres (x right, y up, z toward the viewer). A part gets its skin (which grey
picture lies on it, skins.py), its tone (0 black to 1 white), its gloss and its glow while it is made; all parts
of a piece end up in one mesh.
"""

import functools
import math
import random

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

import assets
import scans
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

    def code(self):
        """The skin's number as look/still.gdshader reads it."""
        return skins.LAYER[self.skin]


class Room:
    """Collects parts. `fine`: how many times finer than usual the baked light is on them."""

    def __init__(self):
        self.parts = []
        self.at = Matrix()
        self.piece = "shell"
        self.fine = 1.0
        # nothing that follows is baked: it moves
        self.loose = False

    def begin(self, piece, at=(0, 0, 0), turn=0.0, fine=1.0):
        """The parts that follow belong to `piece`, whose own origin stands at `at`, turned about y."""
        self.piece, self.fine = piece, fine
        self.at = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Y")
        return self

    # ------------------------------------------------------------ putting a part in

    def add(self, bm, look, at=(0, 0, 0), turn=(0, 0, 0), grain="x", uv=None, angle=35, bake=True, slip=None):
        """`uv`: "own" keeps the part's own picture coordinates (cards); otherwise the skin is laid on from
        the side each face looks to, its grain along `grain`. `turn`: about z, then x, then y. `slip`: where
        the skin begins, for parts that meet without a seam; anywhere if left out."""
        if uv != "own":
            _lay(bm, look.size, "xyz".index(grain), slip)
        mesh = bpy.data.meshes.new(self.piece)
        bm.to_mesh(mesh)
        bm.free()
        mesh.transform(self.at @ Matrix.Translation(at) @ Euler(turn, "ZXY").to_matrix().to_4x4())
        mesh.shade_smooth()
        mesh.set_sharp_from_angle(angle=math.radians(angle))
        skin = mesh.color_attributes.new("skin", "FLOAT_COLOR", "CORNER")
        skin.data.foreach_set("color", [look.tone, look.gloss, look.code() / 255, look.glow] * len(mesh.loops))
        self.parts.append((self.piece, mesh, self.fine, bake and not self.loose))
        return self

    # ------------------------------------------------------------ shapes

    def box(self, size, look, at=(0, 0, 0), turn=(0, 0, 0), round=0.0, grain=None, steps=1, taper=None, bake=True):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            v.co = Vector(c * s for c, s in zip(v.co, size))
            if taper and v.co.y < 0:
                v.co.x *= taper
                v.co.z *= taper
        if round:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=round, segments=steps, profile=0.5, affect="EDGES", clamp_overlap=True)
        return self.add(bm, look, at, turn, grain or "xyz"[max(range(3), key=lambda i: size[i])], bake=bake)

    def plane(self, w, h, look, at=(0, 0, 0), turn=(0, 0, 0), rect=None, cuts=0, sag=None, cut=None, **more):
        """A card facing +z. `rect`: the part of its skin it shows (x0, y0, x1, y1 from the top left);
        `sag`: (x, y) in -1..1 -> how far it bends forward; `cut`: moves a point (x, y in -1..1) of the
        card, and what is on it, inward: a torn edge, a clipped corner."""
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=cuts + 1, y_segments=cuts + 1, size=0.5)
        if cut:
            for v in bm.verts:
                x, y = cut(v.co.x * 2, v.co.y * 2)
                v.co = Vector((x / 2, y / 2, 0))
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

    def wall(self, across, up, gaps, look):
        """A wall facing +z from across[0] to across[1] and up[0] to up[1] with rectangles (x0, x1, y0, y1) left out: one
        sheet, so its light has no seam."""
        xs = sorted({*across, *(x for g in gaps for x in g[:2])})
        ys = sorted({*up, *(y for g in gaps for y in g[2:])})
        bm = bmesh.new()
        points = {(x, y): bm.verts.new((x, y, 0)) for x in xs for y in ys}
        for a, b in zip(xs, xs[1:]):
            for c, d in zip(ys, ys[1:]):
                if not any(g[0] <= a and b <= g[1] and g[2] <= c and d <= g[3] for g in gaps):
                    bm.faces.new([points[p] for p in ((a, c), (b, c), (b, d), (a, d))])
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
        return self.add(bm, look, slip=(0, 0))

    def cutout(self, edge, thick, look, at=(0, 0, 0), turn=(0, 0, 0)):
        """A sheet of card cut along `edge` ((x, y)..., against the clock), `thick` toward the viewer. Not baked."""
        bm = bmesh.new()
        front = [bm.verts.new((x, y, thick)) for x, y in edge]
        back = [bm.verts.new((x, y, 0)) for x, y in edge]
        bm.faces.new(front)
        bm.faces.new(back[::-1])
        for i, v in enumerate(front):
            j = i - 1
            bm.faces.new((front[j], back[j], back[i], v))
        return self.add(bm, look, at, turn, bake=False)

    def model(self, name, tris, at=(0, 0, 0), turn=0.0, size=1.0, only=None, glass=None, other=None):
        """A scanned model (scans.py), cut down to about `tris` triangles, its foot where it has it. `turn`: about y,
        or all three; `size`: one number or three;
        `only`: the names of its objects to take; `glass`: the look of what has no picture; `other`: (middle, normal) of a face, in the
        model's own metres -> a Look laid on it instead of the model's picture, or None."""
        turn = turn if isinstance(turn, tuple) else (0, turn, 0)
        size = Vector(size if isinstance(size, tuple) else (size,) * 3)
        _, places, light, gloss = scans.MODELS[name]
        mesh = _model(name, tris, only and tuple(only))
        groups = {}
        for f in mesh.polygons:
            material = mesh.materials[f.material_index].name.split(".")[0]
            # (textured with nothing: glass)
            key = scans.part(name, material) if material in scans._materials(name) else None
            look = other and other(f.center, f.normal)
            groups.setdefault((material if key is not None else None, key, look), set()).add(f.index)
        for (material, key, look), faces in groups.items():
            bm = bmesh.new()
            bm.from_mesh(mesh)
            bm.faces.ensure_lookup_table()
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index not in faces], context="FACES")
            for v in bm.verts:
                v.co = Vector(c * s for c, s in zip(v.co, size))
            if look or key is None:
                self.add(bm, look or glass, at, turn, angle=40)
                continue
            uv, (x0, y0, x1, y1) = bm.loops.layers.uv["detail"], (c / 128 for c in places[key])
            edge = 0.6 / scans.N
            for f in bm.faces:
                for l in f.loops:
                    u, v = l[uv].uv
                    l[uv].uv = (min(x1 - edge, max(x0 + edge, x0 + (x1 - x0) * u)), min(y1 - edge, max(y0 + edge, y0 + (y1 - y0) * (1 - v))))
            tone = scans.painted(name, material)[1] * light
            self.add(bm, Look(scans.MODELS[name][0], tone, gloss), at, turn, uv="own", angle=40)
        return self

    def piece_of(self, name, only, keep, fit, look):
        """Some of a scanned model's shape, in a surface of ours. `keep`: whether the middle of a part that hangs together belongs to it;
        `fit`: where a point of it goes."""
        bm = bmesh.new()
        bm.from_mesh(_model(name, 10 ** 6, tuple(only)))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        left = set(bm.verts)
        while left:
            part, new = set(), {left.pop()}
            while new:
                part |= new
                new = {e.other_vert(v) for v in new for e in v.link_edges} - part
            left -= part
            if not (all(keep(v.co) for v in part)):
                bmesh.ops.delete(bm, geom=list(part), context="VERTS")
        for v in bm.verts:
            v.co = fit(v)
        return self.add(bm, look, angle=40)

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

    def bent(self, points, r, look, sides=6, flat=1.0, closed=False, smooth=0, taper=1.0):
        """A tube through points; `flat` squeezes it upright (a bent rail); `smooth`: points put between two;
        `taper`: how high it still is at both ends."""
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
            up = side.cross(way) * (taper + (1 - taper) * math.sin(PI * i / max(1, n - 1)) ** 0.5)
            rings.append([bm.verts.new(p + side * math.cos(2 * PI * k / sides) * r + up * math.sin(2 * PI * k / sides) * r * flat) for k in range(sides)])
        for a, b in list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else []):
            for k in range(sides):
                bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]))
        if not closed:
            bm.faces.new(rings[0][::-1])
            bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self.add(bm, look, angle=60)


@functools.cache
def _model(name, tris, only):
    """The model as one mesh in Godot's axes."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=assets.model(name))
    new = [o for o in bpy.data.objects if o not in before]
    parts = [o for o in new if o.type == "MESH" and (not only or o.name.split(".")[0] in only)]
    for o in parts:
        o.data = o.data.copy()
        o.data.transform(Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))) @ o.matrix_world)
        o.parent, o.matrix_world = None, Matrix()
        for layer in list(o.data.color_attributes):
            o.data.color_attributes.remove(layer)
        for layer in list(o.data.uv_layers)[1:]:
            o.data.uv_layers.remove(layer)
        o.data.uv_layers[0].name = "detail"
    with bpy.context.temp_override(active_object=parts[0], selected_editable_objects=parts, selected_objects=parts):
        bpy.ops.object.join()
    o = parts[0]
    count = sum(len(f.vertices) - 2 for f in o.data.polygons)
    if count > tris:
        fewer = o.modifiers.new("fewer", "DECIMATE")
        fewer.ratio = tris / count
        with bpy.context.temp_override(object=o, active_object=o):
            bpy.ops.object.modifier_apply(modifier="fewer")
    mesh = o.data
    print(f"{name}: {len(mesh.polygons)} faces, x {_span(mesh, 0)} y {_span(mesh, 1)} z {_span(mesh, 2)}", flush=True)
    mesh.use_fake_user = True
    for o in [o for o in bpy.data.objects if o not in before]:
        bpy.data.objects.remove(o)
    return mesh


def _span(mesh, axis):
    all_ = [v.co[axis] for v in mesh.vertices]
    return f"{min(all_):.3f}..{max(all_):.3f}"


def _between(p, t):
    """Catmull and Rom's curve from p[1] to p[2]."""
    return ((p[1] * 2) + (p[2] - p[0]) * t + (p[0] * 2 - p[1] * 5 + p[2] * 4 - p[3]) * t * t + (p[1] * 3 - p[0] - p[2] * 3 + p[3]) * t * t * t) / 2


def _lay(bm, size, grain, slip=None):
    """Lays a skin on: each face takes the two axes it isn't looking along, the grain first."""
    uv = bm.loops.layers.uv.verify()
    if uv.name != "detail":
        uv = bm.loops.layers.uv.new("detail")
        for other in [l for l in bm.loops.layers.uv.values() if l.name != "detail"]:
            bm.loops.layers.uv.remove(other)
        uv = bm.loops.layers.uv["detail"]
    anywhere = (chance.random(), chance.random())
    slip = slip or anywhere
    bm.normal_update()
    for f in bm.faces:
        n = [abs(c) for c in f.normal]
        away = n.index(max(n))
        axes = [i for i in range(3) if i != away]
        if grain in axes and axes[0] != grain:
            axes.reverse()
        for l in f.loops:
            l[uv].uv = (l.vert.co[axes[0]] / size + slip[0], l.vert.co[axes[1]] / size + slip[1])
