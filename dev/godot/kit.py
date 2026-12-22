#!/usr/bin/env python3
"""Builds the site's Godot games. Linux only (it is made for Claude's cloud workspace).

    python3 dev/godot/kit.py setup          get Godot and its web export template (seconds, ~90 MB)
    python3 dev/godot/kit.py new <game>     an empty Godot project in games/<game>/godot
    python3 dev/godot/kit.py check <game>   script errors, 10 s of the real game, then its tests (test/run.gd)
    python3 dev/godot/kit.py build <game>   check, then export into games/<game>/web

All games share one engine (lib/godot/, 40 MB), so players download it once and the repo keeps one copy.
A game's own web folder is only index.html and index.pck. The engine must stay the stock template of
VERSION: same version everywhere, and never a game-specific one.
"""

import hashlib
import io
import json
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path

# The same version as games/brainstorm (server/brainstorm/Dockerfile).
VERSION = "4.7.2-stable"
EDITOR_SHA512 = (
    "9aa00f7a605200940bce3027a567b782f49bd8e940dd06ae9e987bd65aee1b14"
    "67edd56ed84fcdcbdd44354bf613bdbb4e5d2913e925850368e150c59ed54c65"
)
TEMPLATE_SHA256 = "d3ee2f08cef0cf3cf6678a6355a92a8db48ccdd35cbd2e8bfd5f0e8a0b4032a0"

RELEASES = f"https://github.com/godotengine/godot-builds/releases/download/{VERSION}"
ROOT = Path(__file__).resolve().parents[2]
CACHE = Path.home() / ".cache/anemois-godot"
GODOT = CACHE / f"Godot_v{VERSION}_linux.x86_64"
TEMPLATES = Path.home() / ".local/share/godot/export_templates" / VERSION.replace("-", ".")
ENGINE = ROOT / "lib/godot"


class RemoteFile(io.RawIOBase):
    """A file on a web server, read in pieces: the templates archive is 1.3 GB and we need 10 MB of it."""

    def __init__(self, url):
        request = urllib.request.Request(url, headers={"Range": "bytes=0-0"})
        with urllib.request.urlopen(request, timeout=60) as reply:
            self.url = reply.geturl()
            self.size = int(reply.headers["Content-Range"].split("/")[1])
        self.at = 0

    def seekable(self):
        return True

    def readable(self):
        return True

    def tell(self):
        return self.at

    def seek(self, offset, whence=0):
        self.at = offset + (0, self.at, self.size)[whence]
        return self.at

    def readinto(self, buffer):
        end = min(self.at + len(buffer), self.size)
        if end <= self.at:
            return 0
        request = urllib.request.Request(self.url, headers={"Range": f"bytes={self.at}-{end - 1}"})
        with urllib.request.urlopen(request, timeout=300) as reply:
            data = reply.read()
        buffer[: len(data)] = data
        self.at += len(data)
        return len(data)


def setup():
    CACHE.mkdir(parents=True, exist_ok=True)
    if not GODOT.exists():
        with urllib.request.urlopen(f"{RELEASES}/{GODOT.name}.zip", timeout=300) as reply:
            data = reply.read()
        if hashlib.sha512(data).hexdigest() != EDITOR_SHA512:
            sys.exit("the Godot download does not match its checksum")
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            archive.extract(GODOT.name, CACHE)
        GODOT.chmod(0o755)

    template = TEMPLATES / "web_nothreads_release.zip"
    if not template.exists():
        remote = io.BufferedReader(RemoteFile(f"{RELEASES}/Godot_v{VERSION}_export_templates.tpz"), 1 << 20)
        with zipfile.ZipFile(remote) as archive:
            data = archive.read("templates/web_nothreads_release.zip")
        if hashlib.sha256(data).hexdigest() != TEMPLATE_SHA256:
            sys.exit(f"the web template does not match its checksum: {hashlib.sha256(data).hexdigest()}")
        TEMPLATES.mkdir(parents=True, exist_ok=True)
        template.write_bytes(data)
    print(f"Godot {VERSION} ready: {GODOT}")


def project(game):
    folder = ROOT / "games" / game / "godot"
    if not (folder / "project.godot").exists():
        sys.exit(f"no Godot project in {folder.relative_to(ROOT)} (python3 dev/godot/kit.py new {game})")
    return folder


def new(game):
    folder = ROOT / "games" / game / "godot"
    if (folder / "project.godot").exists():
        sys.exit(f"{folder.relative_to(ROOT)} already has a project")
    folder.mkdir(parents=True, exist_ok=True)
    (folder / ".gitignore").write_text(".godot/\n")
    (folder / "project.godot").write_text(f"""; Godot {VERSION}
config_version=5

[application]

config/name="{game}"
run/main_scene="res://main.tscn"
config/features=PackedStringArray("4.7", "GL Compatibility")
boot_splash/show_image=false
boot_splash/bg_color=Color(0.04, 0.04, 0.06, 1)

[display]

window/size/viewport_width=1280
window/size/viewport_height=720
window/stretch/mode="canvas_items"
window/stretch/aspect="expand"

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
""")
    (folder / "main.tscn").write_text("""[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://main.gd" id="1"]

[node name="Main" type="Node2D"]
script = ExtResource("1")
""")
    (folder / "main.gd").write_text("""extends Node2D


func _draw() -> void:
\tdraw_circle(Vector2(640, 360), 80.0, Color.SKY_BLUE)
""")
    (folder / "export_presets.cfg").write_text("""[preset.0]

name="Web"
platform="Web"
runnable=true
export_filter="all_resources"
include_filter=""
exclude_filter="test/*, *.md"
export_path=""
script_export_mode=1

[preset.0.options]

variant/extensions_support=false
variant/thread_support=false
vram_texture_compression/for_desktop=true
vram_texture_compression/for_mobile=false
html/canvas_resize_policy=2
html/focus_canvas_on_start=true
progressive_web_app/enabled=false
""")
    print(f"made {folder.relative_to(ROOT)}")


def godot(folder, *args):
    result = subprocess.run(
        [str(GODOT), "--headless", "--path", str(folder), *args], capture_output=True, text=True, timeout=600
    )
    lines = re.sub(r"\x1b\[[0-9;]*m", "", result.stdout + "\n" + result.stderr).splitlines()
    problems = []
    for i, line in enumerate(lines):
        # harmless noise when Godot quits from a script
        if "ObjectDB instances" in line or "resources still in use" in line:
            continue
        if re.search(r"(SCRIPT |PARSE )?ERROR:", line, re.I):
            problems.append(line.strip())
            if i + 1 < len(lines) and lines[i + 1].strip().startswith("at:"):
                problems.append("    " + lines[i + 1].strip())
    return result.returncode, problems


def check(game):
    folder = project(game)
    setup()
    # twice: the first import of a fresh clone can complain about classes it has not seen yet
    godot(folder, "--import")
    code, problems = godot(folder, "--import")
    for script in sorted(folder.rglob("*.gd")):
        if ".godot" in script.parts:
            continue
        # a script that uses an autoload can't be checked alone; the import above and the browser run cover it
        _, found = godot(folder, "--check-only", "--script", f"res://{script.relative_to(folder)}")
        problems += [line for line in found if line not in problems and "Identifier not found" not in line]
    if not problems:
        # the web build is a release build, which says nothing about errors while running, so run it here first
        code, problems = godot(folder, "--fixed-fps", "60", "--quit-after", "600")
    if not problems and not code and (folder / "test/run.gd").exists():
        # a SceneTree script: print what failed with push_error, end with quit(1) on a failure
        code, problems = godot(folder, "--fixed-fps", "60", "--script", "res://test/run.gd")
    if code or problems:
        print("\n".join(problems) or f"godot stopped with code {code}")
        sys.exit(1)
    print(f"{game}: no script errors")


def build(game):
    check(game)
    folder = project(game)
    web = ROOT / "games" / game / "web"
    with tempfile.TemporaryDirectory() as temp:
        out = Path(temp)
        code, problems = godot(folder, "--export-release", "Web", str(out / "index.html"))
        if code or not (out / "index.pck").exists():
            sys.exit("\n".join(problems) or f"the export failed (code {code})")

        ENGINE.mkdir(parents=True, exist_ok=True)
        for file in ["index.js", "index.wasm", "index.audio.worklet.js", "index.audio.position.worklet.js"]:
            if (out / file).exists() and not (ENGINE / file).exists():
                shutil.copy(out / file, ENGINE / file)

        web.mkdir(parents=True, exist_ok=True)
        shutil.copy(out / "index.pck", web / "index.pck")
        shutil.copy(out / "index.html", web / "index.html")
    share_engine(web)
    size = (web / "index.pck").stat().st_size / 1e6
    print(f"{game}: built, index.pck is {size:.2f} MB")


def share_engine(web):
    """Points the exported page at the shared engine instead of its own copy."""
    page = web / "index.html"
    html = page.read_text()
    found = re.search(r"const GODOT_CONFIG = (\{.*?\});\n", html)
    config = json.loads(found.group(1))
    engine = "../../../lib/godot/index"
    config["executable"] = engine
    config["mainPack"] = "index.pck"
    config["fileSizes"] = {
        "index.pck": (web / "index.pck").stat().st_size,
        f"{engine}.wasm": (ENGINE / "index.wasm").stat().st_size,
    }
    html = html.replace(found.group(1), json.dumps(config, separators=(",", ":")))
    html = html.replace('src="index.js"', f'src="{engine}.js"')
    # the export's icon and splash files are not kept
    html = re.sub(r'\s*<link[^>]+rel="(?:icon|apple-touch-icon)"[^>]*>', "", html)
    html = re.sub(r'\s*<img id="status-splash"[^>]*>', "", html)
    page.write_text(html)


if __name__ == "__main__":
    commands = {"setup": setup, "new": new, "check": check, "build": build}
    if len(sys.argv) < 2 or sys.argv[1] not in commands or (sys.argv[1] != "setup" and len(sys.argv) != 3):
        sys.exit(__doc__)
    commands[sys.argv[1]](*sys.argv[2:])
