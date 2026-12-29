"""Models the office, works out its light once, and leaves both for Godot. Run by dev/deadlock/room.py.

    python bake.py look <folder> [name=x,y,z:x,y,z:fov ...]    quick pictures of the model itself, to judge light and shape
    python bake.py bake <folder> [size] [samples]              mesh.bin, light.png and skins.png
    python bake.py mesh <folder> [size]                        the same without the light, after a change that leaves it as it
                                                               was: other tones or skins, a thing moved by a hair. Stops if
                                                               the light would no longer lie where it did

Needs Blender as a Python module (pip install bpy) with numpy and Pillow.
"""

import json
import math
import sys
import time
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

import lights
import skins
import things

# light is stored as its cube root, 1 is this much
BRIGHTEST = 6.0
# texels a metre on an ordinary wall
FINE = 92


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    c = scene.cycles
    c.device, c.max_bounces, c.diffuse_bounces = "CPU", 5, 5
    c.sample_clamp_indirect, c.caustics_reflective, c.caustics_refractive = 2.0, False, False
    c.use_adaptive_sampling = False
    scene.world = bpy.data.worlds.new("night")
    scene.world.color = (0, 0, 0)
    return scene


def material():
    """Tone and glow from the mesh itself; the skins' own pattern comes on top in Godot."""
    m = bpy.data.materials.new("look")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    skin = t.nodes.new("ShaderNodeVertexColor")
    skin.layer_name = "skin"
    parts = t.nodes.new("ShaderNodeSeparateColor")
    paint = t.nodes.new("ShaderNodeBsdfDiffuse")
    glow = t.nodes.new("ShaderNodeEmission")
    both = t.nodes.new("ShaderNodeAddShader")
    out = t.nodes.new("ShaderNodeOutputMaterial")
    t.links.new(skin.outputs["Color"], parts.inputs[0])
    t.links.new(parts.outputs[0], paint.inputs["Color"])
    t.links.new(skin.outputs["Alpha"], glow.inputs["Strength"])
    t.links.new(paint.outputs[0], both.inputs[0])
    t.links.new(glow.outputs[0], both.inputs[1])
    t.links.new(both.outputs[0], out.inputs["Surface"])
    return m


def model():
    """One object a group: `room` is there always, `wide` and `tall` take turns on the wall (pieces named wide/...), `open` is
    the drawer pulled out, there only while it is baked itself, `rest` isn't baked. Each face remembers its piece and how fine its light is."""
    room = things.build()
    names = list(dict.fromkeys(p[0] for p in room.parts))
    look, made = material(), {}
    group = lambda piece, bake: "rest" if not bake else piece.split("/")[0] if "/" in piece else "room"
    for of in ("room", *things.PLAN, "open", "rest"):
        objects = []
        for piece, mesh, fine, bake in room.parts:
            if group(piece, bake) != of:
                continue
            mesh.materials.append(look)
            for name, kind, value in (("piece", "INT", names.index(piece)), ("fine", "FLOAT", fine)):
                mesh.attributes.new(name, kind, "FACE").data.foreach_set("value", [value] * len(mesh.polygons))
            o = bpy.data.objects.new(piece, mesh)
            bpy.context.collection.objects.link(o)
            objects.append(o)
        with bpy.context.temp_override(active_object=objects[0], selected_editable_objects=objects, selected_objects=objects):
            bpy.ops.object.join()
        made[of] = objects[0]
    for o in made.values():
        smooth = o.modifiers.new("smooth", "WEIGHTED_NORMAL")
        smooth.keep_sharp, smooth.weight = True, 90
        with bpy.context.temp_override(object=o, active_object=o):
            bpy.ops.object.modifier_apply(modifier="smooth")
    made["rest"].visible_shadow = made["rest"].visible_diffuse = False
    return made, names, room.pivots


def hang(made, shape, pulled=False):
    for name in things.PLAN:
        made[name].hide_render = name != shape
    made["open"].hide_render = not pulled


def look(folder, views):
    scene = fresh()
    # a view named open...: with the drawer pulled out
    hang(model()[0], "wide", any(v.startswith("open") for v in views))
    lights.light()
    r = scene.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = 720, 450, 100
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "Standard"
    camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.sensor_fit = "VERTICAL"
    for view in views:
        name, where = view.split("=")
        eye, to, fov = where.split(":")
        eye, to = (Vector([float(c) for c in p.split(",")]) for p in (eye, to))
        back = (eye - to).normalized()
        side = Vector((0, 1, 0)).cross(back).normalized()
        camera.matrix_world = Matrix.Translation(eye) @ Matrix((side, back.cross(side), back)).transposed().to_4x4()
        camera.data.angle_y = math.radians(float(fov))
        r.filepath = str(Path(folder) / f"{name}.png")
        bpy.ops.render.render(write_still=True)


# ------------------------------------------------------------ where each face's light lies

def unwrap(objects, size):
    """All of them into one picture."""
    for o in bpy.context.view_layer.objects:
        o.select_set(o in objects)
    for o in objects:
        while len(o.data.uv_layers) < 2:
            o.data.uv_layers.new(name="light")
        o.data.uv_layers.active_index = 1
        o.data.uv_layers[1].active = True
    bpy.context.view_layer.objects.active = o = objects[0]
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=objects, selected_editable_objects=objects):
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, correct_aspect=False)
        bpy.ops.uv.average_islands_scale()
        bpy.ops.object.mode_set(mode="OBJECT")
        # every island by how fine it should be: islands never hold two parts, and a part has one fineness
        for mesh in [o.data for o in objects]:
            uv = np.zeros(len(mesh.loops) * 2, "f4")
            mesh.uv_layers[1].data.foreach_get("uv", uv)
            fine = np.zeros(len(mesh.polygons), "f4")
            mesh.attributes["fine"].data.foreach_get("value", fine)
            count = np.zeros(len(mesh.polygons), "i4")
            mesh.polygons.foreach_get("loop_total", count)
            uv = uv.reshape(-1, 2) * np.repeat(fine, count)[:, None]
            mesh.uv_layers[1].data.foreach_set("uv", uv.ravel())
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.select_all(action="SELECT")
        bpy.ops.uv.pack_islands(rotate=True, rotate_method="AXIS_ALIGNED", scale=True, margin_method="FRACTION", margin=1.6 / size, shape_method="AABB")
        bpy.ops.object.mode_set(mode="OBJECT")


def bake(folder, size=2048, samples=256):
    folder, size, samples = Path(folder), int(size), int(samples)
    folder.mkdir(parents=True, exist_ok=True)
    scene, began = fresh(), time.time()
    made, names, pivots = model()
    lit = [o for name, o in made.items() if name != "rest"]
    print(f"model: {sum(len(o.data.polygons) for o in lit)} faces, {time.time() - began:.0f} s", flush=True)
    unwrap(lit, size)
    print(f"unwrapped: {time.time() - began:.0f} s", flush=True)
    np.save(folder / "where.npy", places_of_light(lit))
    lights.light()
    # with the wide board on the wall: the room and that board. Then the tall one alone, and the open drawer alone
    light, there = np.zeros((size, size), "f4"), np.zeros((size, size), bool)
    for shape, pulled, lit_now in (("wide", False, ("room", "wide")), ("tall", False, ("tall",)), ("wide", True, ("open",))):
        hang(made, shape, pulled)
        for o in (made[name] for name in lit_now):
            got, here = bake_one(o, size, samples)
            light[here], there = got[here], there | here
            print(f"baked: {time.time() - began:.0f} s", flush=True)
    print(f"brightest {light.max():.1f}, middle {np.median(light[there]):.4f}, used {there.mean():.2f}", flush=True)
    store(folder, clean(spread(light, there)))
    write_mesh(folder, made.values(), names, pivots)


def bake_one(o, size, samples):
    """The light on one object, and which points of the picture are its own."""
    picture = bpy.data.images.new("light", size, size, float_buffer=True, alpha=True)
    picture.colorspace_settings.name = "Non-Color"
    picture.pixels.foreach_set(np.zeros(size * size * 4, "f4"))
    nodes = o.data.materials[0].node_tree.nodes
    onto = nodes.new("ShaderNodeTexImage")
    onto.image = picture
    nodes.active = onto
    scene = bpy.context.scene
    scene.cycles.samples = samples
    b = scene.render.bake
    b.use_pass_direct, b.use_pass_indirect, b.use_pass_color, b.margin, b.use_clear = True, True, False, 0, False
    for other in bpy.context.view_layer.objects:
        other.select_set(other == o)
    bpy.context.view_layer.objects.active = o
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"})
    got = np.zeros(size * size * 4, "f4")
    picture.pixels.foreach_get(got)
    nodes.remove(onto)
    got = got.reshape(size, size, 4)
    return got[..., 0], got[..., 3] > 0


def spread(light, there, steps=6):
    """The light a little over every edge, so that nothing dark from between the pieces is mixed in. As a picture for clean()."""
    light, there = light.copy(), there.copy()
    for _ in range(steps):
        sum_, n = np.zeros_like(light), np.zeros_like(light)
        for way in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            beside = np.roll(there, way, (0, 1))
            sum_ += np.roll(light, way, (0, 1)) * beside
            n += beside
        new = ~there & (n > 0)
        light[new] = sum_[new] / n[new]
        there |= new
    size = len(light)
    picture = bpy.data.images.new("spread", size, size, float_buffer=True, alpha=False)
    picture.colorspace_settings.name = "Non-Color"
    all_ = np.ones((size, size, 4), "f4")
    all_[..., :3] = light[..., None]
    picture.pixels.foreach_set(all_.ravel())
    return picture


def clean(picture):
    """Takes the grain out: Blender only does that to what a camera sees, so a camera looks at the picture."""
    size = picture.size[0]
    scene = fresh_view(size)
    mesh = bpy.data.meshes.new("card")
    mesh.from_pydata([(-0.5, -0.5, 0), (0.5, -0.5, 0), (0.5, 0.5, 0), (-0.5, 0.5, 0)], [], [(0, 1, 2, 3)])
    mesh.uv_layers.new().data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
    m = bpy.data.materials.new("card")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    seen, glow, out = (t.nodes.new(k) for k in ("ShaderNodeTexImage", "ShaderNodeEmission", "ShaderNodeOutputMaterial"))
    seen.image, seen.interpolation = picture, "Closest"
    t.links.new(seen.outputs["Color"], glow.inputs["Color"])
    t.links.new(glow.outputs[0], out.inputs["Surface"])
    mesh.materials.append(m)
    scene.collection.objects.link(bpy.data.objects.new("card", mesh))
    lens = bpy.data.cameras.new("card")
    lens.type, lens.ortho_scale = "ORTHO", 1
    camera = bpy.data.objects.new("card", lens)
    camera.location = (0, 0, 1)
    scene.collection.objects.link(camera)
    scene.camera = camera
    path = f"/tmp/office3d-clean-{size}.exr"
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True, scene=scene.name)
    done = bpy.data.images.load(path)
    done.colorspace_settings.name = "Non-Color"
    light = np.zeros(size * size * done.channels, "f4")
    done.pixels.foreach_get(light)
    return light.reshape(size, size, done.channels)[::-1, :, 0]


def fresh_view(size):
    scene = bpy.data.scenes.new("clean")
    scene.render.engine = "CYCLES"
    c, r = scene.cycles, scene.render
    c.device, c.samples, c.use_denoising, c.denoiser, c.denoising_input_passes = "CPU", 1, True, "OPENIMAGEDENOISE", "RGB"
    c.pixel_filter_type, c.use_adaptive_sampling = "BOX", False
    c.filter_width = 0.01
    r.resolution_x = r.resolution_y = size
    r.resolution_percentage = 100
    r.image_settings.file_format, r.image_settings.color_depth = "OPEN_EXR", "32"
    scene.view_settings.view_transform = "Raw"
    return scene


def mesh(folder, size=2048):
    fresh()
    made, names, pivots = model()
    lit = [o for name, o in made.items() if name != "rest"]
    unwrap(lit, int(size))
    before, now = np.load(Path(folder) / "where.npy"), places_of_light(lit)
    if before.shape != now.shape or np.abs(before - now).max() > 0.2 / int(size):
        sys.exit("the light would lie elsewhere now: bake it again")
    skins.draw_all().save(Path(folder) / "skins.png")
    write_mesh(Path(folder), made.values(), names, pivots)


def places_of_light(objects):
    every = []
    for o in objects:
        every.append(np.zeros(len(o.data.loops) * 2, "f4"))
        o.data.uv_layers[1].data.foreach_get("uv", every[-1])
    return np.concatenate(every)


def store(folder, light):
    from PIL import Image
    code = np.cbrt(np.clip(light / BRIGHTEST, 0, 1))
    Image.fromarray((code * 255).round().astype("uint8")).save(folder / "light.png")
    skins.draw_all().save(folder / "skins.png")


def write_mesh(folder, objects, names, pivots):
    """mesh.bin: per piece the plain arrays Godot's surfaces are made of; mesh.json says where each lies, and what it turns about."""
    data, where = bytearray(), []
    for o in objects:
        mesh = o.data
        mesh.calc_loop_triangles()
        n, t = len(mesh.loops), len(mesh.loop_triangles)
        def get(source, key, shape, kind="f4"):
            a = np.zeros(int(np.prod(shape)), kind)
            source.foreach_get(key, a)
            return a.reshape(shape)
        position = get(mesh.vertices, "co", (len(mesh.vertices), 3))[get(mesh.loops, "vertex_index", (n,), "i4")]
        normal = get(mesh.corner_normals, "vector", (n, 3))
        detail = get(mesh.uv_layers[0].data, "uv", (n, 2))
        light = get(mesh.uv_layers[1].data, "uv", (n, 2)) if len(mesh.uv_layers) > 1 else np.zeros((n, 2), "f4")
        light = np.stack([light[:, 0], 1 - light[:, 1]], 1)
        skin = get(mesh.color_attributes["skin"].data, "color", (n, 4))
        corners = get(mesh.loop_triangles, "loops", (t, 3), "i4")
        piece = get(mesh.attributes["piece"].data, "value", (len(mesh.polygons),), "i4")[get(mesh.loop_triangles, "polygon_index", (t,), "i4")]
        for i in np.unique(piece):
            tri = corners[piece == i][:, ::-1]
            # no finer than anyone can see: corners that then agree become one
            all_ = np.concatenate([np.round(position, 4), np.round(normal, 2), np.round(detail, 3), np.round(light * 8192) / 8192, np.round(skin, 5)], 1)[tri.ravel()]
            rows, index = np.unique(all_, axis=0, return_inverse=True)
            where.append({"piece": names[i], "at": len(data), "vertices": len(rows), "corners": len(index), **({"pivot": pivots[names[i]]} if names[i] in pivots else {})})
            data += rows.astype("<f4").tobytes() + index.astype("<i4").tobytes()
    (folder / "mesh.bin").write_bytes(data)
    (folder / "mesh.json").write_text(json.dumps(where))
    print("pieces: " + ", ".join(f"{w['piece']} {w['corners'] // 3}" for w in where), f"= {sum(w['corners'] for w in where) // 3} triangles")


if __name__ == "__main__":
    {"look": lambda folder, *views: look(folder, views), "bake": bake, "mesh": mesh}[sys.argv[1]](*sys.argv[2:])
