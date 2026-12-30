"""The match projector (godot/stations/projector/): a scanned 8 mm projector on a scanned side table, lit by the picture it throws.
Run by dev/deadlock/room.py projector:

    python projector.py <folder> [samples]      projector.png: the light on them, painted on; projector.glb: their shapes, and the two reels

In the station's own axes, the same as the place `projector`: x along the wall, y up, z toward the viewer; Blender's are x, -z, y. It is
modelled where it stands in a wide window (stations/projector/projector.gd moves it along the wall with the window's edge)."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

import assets
from lineup import light

# the same in projector.gd: where its foot stands, how far it is turned to the picture, how much larger than life
AT, TURN, SIZE = (0.74, 0.925, 1.25), 0.50, 0.90
# the picture on the wall it is lit by: middle, size
PICTURE = ((-0.25, 1.45), (2.3, 1.55))
# the sheet, and where each one's own picture lies on it: x, y, side
SHEET = (1024, 768)
PLACES = {"projector": (0, 0, 768), "side_table_tall_01": (768, 0, 256)}
BODY = ("filmstrip_projector_8mm", "_dial_mode", "_dial_speed", "_feed_holder", "_feed_roller", "_focus", "_spool_arm", "_switch", "_takeup_holder")
# what turns: its parts and how many triangles are left of them
REELS = {"feed": ("_spool_feed", "_01_film_side"), "takeup": ("_spool_takeup",)}
FACES = {"body": 1700, "feed": 760, "takeup": 660, "table": 620}


def load(name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=assets.model(name))
    return [o for o in set(bpy.data.objects) - before if o.type == "MESH"]


def one(parts, name):
    with bpy.context.temp_override(active_object=parts[0], selected_editable_objects=parts, selected_objects=parts):
        if len(parts) > 1:
            bpy.ops.object.join()
    parts[0].name = name
    return parts[0]


def grey(o, lighter):
    """Its scanned picture without colour, and no bare metal: that would only mirror the dark."""
    for m in o.data.materials:
        t = m.node_tree
        paint = next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED")
        base = paint.inputs["Base Color"]
        bw, dark = t.nodes.new("ShaderNodeRGBToBW"), t.nodes.new("ShaderNodeMath")
        dark.operation, dark.inputs[1].default_value = "MULTIPLY", lighter
        if base.links:
            t.links.new(base.links[0].from_socket, bw.inputs[0])
        t.links.new(bw.outputs[0], dark.inputs[0])
        t.links.new(dark.outputs[0], base)
        for l in list(paint.inputs["Metallic"].links):
            t.links.remove(l)
        paint.inputs["Metallic"].default_value = 0.25


# what is written on it, which would read backwards (it is mirrored): x0, y0, x1, y1 of its picture, as shares of it
LETTERS = [(0.283, 0.475, 0.345, 0.506), (0.438, 0.545, 0.462, 0.620)]


def unwritten(objects):
    """Plain paint over the lettering."""
    import numpy as np
    for image in {n.image for o in objects for m in o.data.materials for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and "diff" in n.image.name}:
        w, h = image.size
        a = np.array(image.pixels[:], "f4").reshape(h, w, 4)[::-1].copy()
        for x0, y0, x1, y1 in LETTERS:
            box = np.s_[round(y0 * h):round(y1 * h), round(x0 * w):round(x1 * w)]
            a[box] = np.median(a[box].reshape(-1, 4), axis=0)
        image.pixels = a[::-1].ravel()


def things():
    """name -> object, each where it stands, and the reels' axles"""
    parts = {o.name.removeprefix("filmstrip_projector_8mm") or "filmstrip_projector_8mm": o for o in load("filmstrip_projector_8mm")}
    # mirrored, so that the side with the reels is the one that is seen; its lens looks along -z
    stand = Matrix.Translation((AT[0], -AT[2], AT[1])) @ Matrix.Rotation(TURN, 4, "Z") @ Matrix.Rotation(math.pi, 4, "Z") @ Matrix.Diagonal((-SIZE, SIZE, SIZE, 1))
    axles = {k: stand @ parts[v[0]].matrix_world.translation for k, v in REELS.items()}
    wanted = {"body": BODY, **REELS}
    out = {}
    for name, names in wanted.items():
        out[name] = one([parts.pop(n) for n in names], name)
    for o in parts.values():
        bpy.data.objects.remove(o)
    for o in out.values():
        o.data.transform(stand @ o.matrix_world)
        o.matrix_world = Matrix()
        o.data.flip_normals()
    table = one(load("side_table_tall_01"), "table")
    high = max(v.co.z for v in table.data.vertices)
    table.data.transform(Matrix.Translation((AT[0], -AT[2], 0)) @ Matrix.Rotation(0.5, 4, "Z") @ Matrix.Scale(AT[1] / high, 4) @ table.matrix_world)
    table.matrix_world = Matrix()
    out["table"] = table
    unwritten([out["body"]])
    return out, axles


def bake(o, side, samples):
    image = bpy.data.images.get(f"on {side}") or bpy.data.images.new(f"on {side}", side, side, float_buffer=True)
    for m in o.data.materials:
        node = m.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        m.node_tree.nodes.active = node
    return image


def main(folder, samples=64):
    folder, samples = Path(folder), int(samples)
    folder.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine, scene.cycles.samples, scene.cycles.max_bounces = "CYCLES", samples, 3
    scene.world = bpy.data.worlds.new("night")
    scene.world.color = (0.006,) * 3
    scene.view_settings.view_transform = "Standard"
    all_, axles = things()
    for name, o in all_.items():
        grey(o, 0.9 if name == "table" else 0.8)

    # the picture lights them from the wall, a lamp behind the viewer hardly at all; one from the side draws the edge
    (x, y), (w, h) = PICTURE
    screen = light("AREA", (x, y, 0.03), (x, y, 2), 46, 1.0)
    screen.data.shape, screen.data.size, screen.data.size_y = "RECTANGLE", w, h
    light("AREA", (-0.5, 2.7, 3.1), (0.74, 1.0, 1.2), 5.5, 0.5)
    light("SPOT", (2.4, 2.2, 0.9), (0.74, 1.05, 1.25), 16, 0.06, 40)

    scene.render.bake.margin = 6
    scene.cycles.bake_type = "COMBINED"
    from PIL import Image
    import numpy as np
    sheet = Image.new("L", SHEET)
    groups = {"projector": [all_[n] for n in ("body", "feed", "takeup")], "side_table_tall_01": [all_["table"]]}
    for name, group in groups.items():
        left, top, side = PLACES[name]
        for o in group:
            image = bake(o, side, samples)
        bpy.ops.object.select_all(action="DESELECT")
        for o in group:
            o.select_set(True)
        bpy.context.view_layer.objects.active = group[0]
        bpy.ops.object.bake(type="COMBINED")
        lit = np.array(image.pixels[:], "f4").reshape(side, side, 4)[::-1, :, 0]
        lit = np.where(lit <= 0.0031308, lit * 12.92, 1.055 * np.maximum(lit, 1e-6) ** (1 / 2.4) - 0.055)
        sheet.paste(Image.fromarray((np.clip(lit, 0, 1) * 255).round().astype("uint8")), (left, top))
    sheet.save(folder / "projector.png")
    look(folder, scene)
    shapes(folder, all_, axles)


def look(folder, scene):
    """A photograph from where the viewer stands, to judge it by."""
    lens = bpy.data.cameras.new("eye")
    lens.sensor_fit, lens.angle = "VERTICAL", math.radians(34)
    eye = bpy.data.objects.new("eye", lens)
    eye.location, eye.rotation_euler = (0, -3.1, 1.45), (math.pi / 2, 0, 0)
    scene.collection.objects.link(eye)
    scene.camera, r = eye, scene.render
    r.resolution_x, r.resolution_y, scene.cycles.samples = 1440, 900, 32
    r.filepath = str(folder / "look.png")
    bpy.ops.render.render(write_still=True)


def shapes(folder, all_, axles):
    """Fewer triangles, their places on the sheet, and each reel about its own axle."""
    bpy.ops.object.select_all(action="DESELECT")
    for name, o in all_.items():
        left, top, side = PLACES["side_table_tall_01" if name == "table" else "projector"]
        count = sum(len(p.vertices) - 2 for p in o.data.polygons)
        fewer = o.modifiers.new("fewer", "DECIMATE")
        fewer.ratio = min(1.0, FACES[name] / count)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier="fewer")
        for uv in o.data.uv_layers[0].data:
            u, v = uv.uv.x % 1.0, uv.uv.y % 1.0
            uv.uv = ((left + u * side) / SHEET[0], 1 - (top + (1 - v) * side) / SHEET[1])
        o.data.materials.clear()
        for layer in list(o.data.uv_layers)[1:]:
            o.data.uv_layers.remove(layer)
        for layer in list(o.data.color_attributes):
            o.data.color_attributes.remove(layer)
        # its foot, or its axle, is its own origin
        origin = axles.get(name, Vector((AT[0], -AT[2], 0 if name == "table" else AT[1])))
        o.data.transform(Matrix.Translation(-origin))
        o.location = origin
        o.select_set(True)
        print(name, len(o.data.polygons), "faces at", [round(c, 4) for c in (origin.x, origin.z, -origin.y)])
    bpy.ops.export_scene.gltf(filepath=str(folder / "projector.glb"), use_selection=True, export_materials="NONE", export_animations=False, export_normals=False)


if __name__ == "__main__":
    main(*sys.argv[1:])
