"""The scanned surfaces and models of the room (assets.py), as the grey pictures still.gdshader reads: layers of 512 px in skins.png.

A surface repeats: its picture holds how much lighter or darker than its middle each point is. A model has its own
picture, fitted into a part of a layer. No bumps are asked in the room, so what the scan knows of them is painted in: lit from
above on a wall, darkened in the creases of a model."""

import functools
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

import assets

N = 512
# name -> scan, metres one picture covers, how strongly its bumps are painted in, whether it stands (lit from above) or lies, how much of
# its contrast is kept, how much is smoothed (px): what is only seen from afar needs no thread or grain, and costs less so
SURFACES = {
    "plaster": ("plastered_wall_03", 1.7, 1.6, True, 1.0, 0), "wood": ("dark_wood", 1.0, 0.6, True, 0.45, 0.5), "floor": ("old_wood_floor", 2.2, 0.9, False, 1.0, 1.0),
    "steel": ("green_metal_rust", 0.8, 0.8, True, 0.8, 0), "leather": ("brown_leather", 0.4, 0.8, False, 1.0, 0.7), "linen": ("hessian_380", 0.8, 1.6, True, 1.5, 0.75),
}
# model -> layer, where its materials lie on it in 128ths (x0, y0, x1, y1), how light it is beside the real one, its gloss
MODELS = {
    "metal_office_desk": ("models0", {"": (0, 0, 128, 128)}, 0.55, 0.45),
    "mid_century_lounge_chair": ("models1", {"": (0, 0, 128, 128)}, 0.8, 0.0),
    "steel_frame_shelves_03": ("models2", {"": (0, 0, 72, 72), "drawers": (72, 0, 128, 56)}, 0.7, 0.25),
    "cardboard_box_01": ("models2", {"": (72, 72, 128, 128)}, 0.45, 0.0),
    "painted_wooden_table": ("models2", {"": (0, 72, 56, 128)}, 0.6, 0.35),
    "industrial_pipe_lamp": ("models3", {"": (0, 0, 64, 64)}, 0.9, 0.7),
    "hanging_industrial_lamp": ("models3", {"": (64, 0, 128, 64)}, 0.8, 0.5),
    "Camera_01": ("models3", {"_body": (0, 64, 40, 104), "lens_body": (40, 64, 80, 104), "strap": (0, 104, 16, 120)}, 2.2, 0.8),
    "binder_notebook": ("models3", {"": (80, 64, 128, 112)}, 0.9, 0.4),
}
LAYERS = ["models0", "models1", "models2", "models3"]
# the brightest a model's picture goes, as many times its middle; the same in still.gdshader
RANGE = 4.0


def _linear(picture):
    """A picture as a screen has it, as light: 0..1, grey."""
    rgb = np.asarray(picture.convert("RGB"), "f4") / 255
    rgb = np.where(rgb < 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    return rgb @ np.array([0.2126, 0.7152, 0.0722], "f4")


def _small(a, w, h):
    return np.asarray(Image.fromarray(a.astype("f4"), "F").resize((w, h), Image.BOX))


def _normal(path):
    n = np.asarray(Image.open(path).convert("RGB"), "f4") / 127.5 - 1
    return n / np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 0.1)


def surface(name):
    scan, _, bumps, stands, kept, soft = SURFACES[name]
    files = assets.surface(scan, "2k")
    grey = _linear(Image.open(files["diff"]))
    n = _normal(files["nor"])
    # (a scan's green points up)
    way = np.array((0.0, 0.62, 0.78) if stands else (0.35, 0.35, 0.87), "f4")
    shade = np.clip(n @ way / way[2], 0.05, 3.0) ** bumps
    lit = _small(grey * shade, N, N)
    if soft:
        # (this way it still repeats at its edges)
        f = np.fft.fftfreq(N)
        lit = np.fft.ifft2(np.fft.fft2(lit) * np.exp(-2 * (np.pi * soft) ** 2 * (f[:, None] ** 2 + f ** 2))).real
    return 0.5 + (lit / lit.mean() - 1) * kept / 3


@functools.cache
def _materials(name):
    """The model's materials that have a picture: name -> (diffuse, normals, metal and roughness)."""
    path = Path(assets.model(name))
    it, out = json.loads(path.read_text()), {}
    at = lambda t: path.parent / it["images"][it["textures"][t["index"]]["source"]]["uri"] if t else None
    for m in it["materials"]:
        p = m.get("pbrMetallicRoughness", {})
        if "baseColorTexture" in p:
            out[m["name"]] = at(p["baseColorTexture"]), at(m.get("normalTexture")), at(p.get("metallicRoughnessTexture"))
    return out


def part(name, material):
    """The key of the place in MODELS for a material, by the end of its name; None if it has none (glass)."""
    places = MODELS[name][1]
    for key in sorted(places, key=len, reverse=True):
        if key and material.endswith(key):
            return key
    return "" if "" in places and material == name else None


@functools.cache
def painted(name, material):
    """One material's light in its creases and all, full size, and its middle."""
    diffuse, normal, rough = _materials(name)[material]
    grey = _linear(Image.open(diffuse))
    if normal:
        grey = grey * np.clip(_small(_normal(normal)[..., 2], *grey.shape[::-1]), 0.05, 1) ** 2.5
    if rough:
        # red: how open a point is
        grey = grey * _small(np.asarray(Image.open(rough).convert("RGB"), "f4")[..., 0] / 255, *grey.shape[::-1])
    return grey, float(max(grey.mean(), 1e-3))


def layer(name):
    out = np.zeros((N, N), "f4")
    for model, (sheet, places, _, _) in MODELS.items():
        if sheet != name:
            continue
        for material in _materials(model):
            key = part(model, material)
            if key is None:
                continue
            x0, y0, x1, y1 = (c * N // 128 for c in places[key])
            grey, middle = painted(model, material)
            out[y0:y1, x0:x1] = np.sqrt(np.clip(_small(grey, x1 - x0, y1 - y0) / middle / RANGE, 0, 1))
    return out


def night():
    """What the window shows: a square at night, out of focus."""
    url = "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/hansaplatz.jpg"
    whole = Image.open(assets._get(url, assets.HOME / "hansaplatz.jpg"))
    w, h = whole.size
    street = whole.crop((round(w * 0.36), round(h * 0.26), round(w * 0.60), round(h * 0.58))).resize((N, N), Image.LANCZOS)
    return np.clip(_linear(street.filter(ImageFilter.GaussianBlur(5))) ** 0.8 * 1.3, 0, 1)
