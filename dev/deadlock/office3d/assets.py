"""The ready-made things of the office: scanned materials and models from Poly Haven, all CC0 (public domain, no credit needed;
polyhaven.com/license). Nothing of them lies in the repository as it came: they are fetched here, lit and painted into the pictures
in deadlock/web/. ASSETS.md beside this file lists what is used where."""

import json
import subprocess
from pathlib import Path

HOME = Path("/tmp/office3d/assets")
# a host asks for a name; this says nothing of who runs it
AGENT = "Mozilla/5.0 (office3d)"


def _get(url, to):
    if not to.exists():
        to.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["curl", "-sSf", "--retry", "3", "-A", AGENT, url, "-o", to], check=True)
    return to


def _files(name):
    return json.loads(_get(f"https://api.polyhaven.com/files/{name}", HOME / name / "files.json").read_text())


def surface(name, size="2k"):
    """A scanned material: {"diff", "nor", "rough"} -> its picture."""
    files, out = _files(name), {}
    for short, long in (("diff", "Diffuse"), ("nor", "nor_gl"), ("rough", "Rough"), ("disp", "Displacement")):
        if long in files:
            url = files[long][size]["jpg"]["url"]
            out[short] = str(_get(url, HOME / name / url.rsplit("/", 1)[1]))
    return out


def model(name, size="1k"):
    """A model as .gltf, with the pictures it needs beside it."""
    one = _files(name)["gltf"][size]["gltf"]
    for path, part in one["include"].items():
        _get(part["url"], HOME / name / path)
    return str(_get(one["url"], HOME / name / f"{name}.gltf"))
