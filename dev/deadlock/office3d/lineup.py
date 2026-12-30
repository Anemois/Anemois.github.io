"""The line-up's own wall (godot/stations/lineup/): a scanned plaster wall, a row of scanned factory lamps, a stone plinth. Run by
dev/deadlock/room.py set:

    python lineup.py <folder> [samples]      set.png, and set.glb: the lamp and the plinth, their pictures' places in their UV

Unlike the rest of the office it is photographed here, straight on: whoever looks at the line-up always stands before it, so one flat
picture holds the wall with all its bumps, light and shadow. What moves is lit in Godot (set.gdshader). In the wall's own axes: x along
it, y up, z toward the viewer; Blender's are x, -z, y."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

import assets

# the same in godot/stations/lineup/lineup.gd and set.gdshader: the wall's face, what of it the picture shows, where the lamps hang
FACE = 0.08
WALL = (-2.45, 2.45, 0.20, 3.10)
LAMPS = (-2.04, -1.02, 0.0, 1.02, 2.04)
BULB = (2.11, 0.25)
# a plinth: across, back and front, how much of it the picture shows from its top down
PLINTH = (0.384, 0.16, 0.48, 1.0)
CAP = 0.400
# the sheet, and where each picture lies on it: x, y, w, h. The plinth and the lamp lie on their left side
SHEET = (2048, 1624)
PLACES = {"wall": (0, 0, 2048, 1212), "plinth": (0, 1214, 1024, 410), "lamp": (1026, 1214, 640, 262)}
LAMP_SIZE = 0.46
LAMP_BOX = (0.563, 1.375)


def material(name, across, tone, bump=1.0):
    """A scanned surface in greys, `across` metres to a tile."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    paint, new, link = t.nodes["Principled BSDF"], t.nodes.new, t.links.new
    at, size = new("ShaderNodeTexCoord"), new("ShaderNodeMapping")
    size.inputs["Scale"].default_value = (1 / across,) * 3
    link(at.outputs["Object"], size.inputs[0])
    scans = assets.surface(name)

    def scan(which, plain=True):
        n = new("ShaderNodeTexImage")
        n.image, n.projection, n.projection_blend = bpy.data.images.load(scans[which]), "BOX", 0.1
        if plain:
            n.image.colorspace_settings.name = "Non-Color"
        link(size.outputs[0], n.inputs[0])
        return n.outputs[0]

    grey, dark = new("ShaderNodeRGBToBW"), new("ShaderNodeMath")
    dark.operation, dark.inputs[1].default_value = "MULTIPLY", tone
    link(scan("diff", False), grey.inputs[0])
    link(grey.outputs[0], dark.inputs[0])
    link(dark.outputs[0], paint.inputs["Base Color"])
    link(scan("rough"), paint.inputs["Roughness"])
    relief = new("ShaderNodeBump")
    relief.inputs["Distance"].default_value, relief.inputs["Strength"].default_value = 0.01 * bump, 0.9
    link(scan("disp"), relief.inputs["Height"])
    link(relief.outputs[0], paint.inputs["Normal"])
    return m


def slab(x, y, z, look, round_by=0.0):
    """A block between two values on each axis."""
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.scale = (x[1] - x[0], z[1] - z[0], y[1] - y[0])
    o.location = (sum(x) / 2, -sum(z) / 2, sum(y) / 2)
    bpy.ops.object.transform_apply(location=False, scale=True)
    if round_by:
        edge = o.modifiers.new("edge", "BEVEL")
        edge.width, edge.segments = round_by, 2
        bpy.ops.object.modifier_apply(modifier="edge")
    o.data.materials.append(look)
    return o


def plinth(x, top, look):
    """A shaft, a step and a slab on it: one thing whose top is at `top`."""
    w, back, front, _ = PLINTH
    parts = [slab((x - w / 2, x + w / 2), (top - 1.6, top - 0.040), (back, front), look, 0.004),
             slab((x - w / 2 - 0.003, x + w / 2 + 0.003), (top - 0.046, top - 0.030), (back - 0.004, front + 0.006), look, 0.004),
             slab((x - CAP / 2, x + CAP / 2), (top - 0.032, top), (back - 0.008, front + 0.014), look, 0.007)]
    with bpy.context.temp_override(active_object=parts[0], selected_editable_objects=parts, selected_objects=parts):
        bpy.ops.object.join()
    return parts[0]


def lamp(x):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=assets.model("hanging_industrial_lamp"))
    o = next(o for o in set(bpy.data.objects) - before if o.type == "MESH")
    o.scale = (LAMP_SIZE,) * 3
    # (it hangs from its own origin, the bulb 1.12 under it)
    o.location = (x, -BULB[1], BULB[0] + 1.12 * LAMP_SIZE)
    return o


def light(kind, at, to, watts, size, angle=0):
    data = bpy.data.lights.new("light", kind)
    data.energy = watts
    if kind == "SPOT":
        data.spot_size, data.spot_blend, data.shadow_soft_size = math.radians(angle), 0.8, size
    else:
        data.size = size
    o = bpy.data.objects.new("light", data)
    o.location = (at[0], -at[2], at[1])
    o.rotation_euler = (Vector((to[0], -to[2], to[1])) - o.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o


def photograph(folder, name, middle, size, pixels, samples):
    """Straight on, `size` metres of what lies around `middle` (x, y)."""
    scene, r = bpy.context.scene, bpy.context.scene.render
    lens = bpy.data.cameras.new("eye")
    lens.type, lens.sensor_fit, lens.ortho_scale = "ORTHO", "HORIZONTAL", size[0]
    eye = bpy.data.objects.new("eye", lens)
    eye.location, eye.rotation_euler = (middle[0], -5, middle[1]), (math.pi / 2, 0, 0)
    scene.collection.objects.link(eye)
    scene.camera = eye
    scene.cycles.samples = samples
    r.resolution_x, r.resolution_y, r.resolution_percentage = *pixels, 100
    r.image_settings.color_mode = "BW"
    r.filepath = str(folder / f"{name}.png")
    bpy.ops.render.render(write_still=True)


def main(folder, samples=96):
    folder, samples = Path(folder), int(samples)
    folder.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.use_denoising, scene.cycles.max_bounces = True, 4
    scene.world = bpy.data.worlds.new("night")
    scene.world.color = (0.004,) * 3
    scene.view_settings.view_transform, scene.view_settings.look = "AgX", "AgX - Medium High Contrast"

    slab((-4, 4), (-0.2, 3.4), (FACE - 0.1, FACE), material("plastered_wall_03", 1.7, 0.85, 1.3))
    lamps = [lamp(x) for x in LAMPS]
    for x in LAMPS:
        light("SPOT", (x, BULB[0] - 0.09 * LAMP_SIZE, BULB[1]), (x, 0, BULB[1]), 15, 0.03, 132)
    light("AREA", (0, 3.1, 2.8), (0, 1.3, 0.3), 95, 2.4)
    x0, x1, y0, y1 = WALL
    for o in lamps:
        o.visible_camera = False
    photograph(folder, "wall", ((x0 + x1) / 2, (y0 + y1) / 2), (x1 - x0, y1 - y0), PLACES["wall"][2:], samples)

    # one lamp by itself, on black
    for o in lamps:
        o.visible_camera = o is lamps[2]
    wall = bpy.data.objects["Cube"]
    wall.visible_camera = False
    w, h = (d * LAMP_SIZE for d in LAMP_BOX)
    hook = BULB[0] + 1.12 * LAMP_SIZE + 0.01 * LAMP_SIZE
    photograph(folder, "lamp", (0, hook - h / 2), (w, h), PLACES["lamp"][3:1:-1], samples)

    # three plinths between two lamps' light, the middle one a little higher: its neighbours close in on it as in the line
    stone = material("concrete_wall_008", 1.25, 0.19)
    for i in (-1, 0, 1):
        one = plinth(i * 0.40, 1.50 if i == 0 else 1.47, stone)
        one.visible_camera = i == 0
    photograph(folder, "plinth", (0, 1.50 - PLINTH[3] / 2), (CAP, PLINTH[3]), PLACES["plinth"][3:1:-1], samples)
    store(folder)
    shapes(folder)


def store(folder):
    from PIL import Image
    sheet = Image.new("L", SHEET)
    for name, (x, y, w, h) in PLACES.items():
        picture = Image.open(folder / f"{name}.png").convert("L")
        if name != "wall":
            picture = picture.transpose(Image.Transpose.ROTATE_90)
        assert picture.size == (w, h), f"{name}: {picture.size}"
        sheet.paste(picture, (x, y))
    sheet.save(folder / "set.png")


def lie(o, box, place):
    """Gives `o` the UV of its picture seen from the front: `box` (x0, y1, w, h) in metres, on its left side in the sheet."""
    x, y, w, h = PLACES[place]
    uv = o.data.uv_layers.new(name="sheet") if not o.data.uv_layers else o.data.uv_layers[0]
    for l in o.data.loops:
        p = o.data.vertices[l.vertex_index].co
        across, down = (p.x - box[0]) / box[2], (box[1] - p.z) / box[3]
        # turned a quarter against the clock: down runs to the right, across runs up
        px, py = x + 1 + (w - 2) * min(1, max(0, down)), y + h - 1 - (h - 2) * min(1, max(0, across))
        uv.data[l.index].uv = (px / SHEET[0], 1 - py / SHEET[1])


def shapes(folder):
    """The lamp, hung from its hook, and a plinth, from its top down: what Godot moves about."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    hung = lamp(0)
    hung.name, hung.location = "lamp", (0, 0, 0)
    fewer = hung.modifiers.new("fewer", "DECIMATE")
    fewer.ratio = 0.22
    bpy.context.view_layer.objects.active = hung
    bpy.ops.object.modifier_apply(modifier="fewer")
    bpy.ops.object.transform_apply(location=False, scale=True)
    stands = plinth(0, 0, bpy.data.materials.new("stone"))
    stands.name = "plinth"
    bpy.context.view_layer.objects.active = stands
    bpy.ops.object.select_all(action="DESELECT")
    stands.select_set(True)
    bpy.ops.object.transform_apply(location=True, scale=True)
    w, h = (d * LAMP_SIZE for d in LAMP_BOX)
    lie(hung, (-w / 2, 0.01 * LAMP_SIZE, w, h), "lamp")
    lie(stands, (-CAP / 2, 0, CAP, PLINTH[3]), "plinth")
    for o in (hung, stands):
        o.data.materials.clear()
        for layer in list(o.data.uv_layers)[1:]:
            o.data.uv_layers.remove(layer)
        for layer in list(o.data.color_attributes):
            o.data.color_attributes.remove(layer)
        o.select_set(True)
        print(o.name, len(o.data.polygons), "faces")
    bpy.ops.export_scene.gltf(filepath=str(folder / "set.glb"), use_selection=True, export_materials="NONE", export_animations=False)


if __name__ == "__main__":
    main(*sys.argv[1:])
