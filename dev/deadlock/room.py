#!/usr/bin/env python3
"""Builds the Deadlock office's Godot project (deadlock/godot/) for its own small engine (deadlock/engine/).

    python3 dev/deadlock/room.py check     script errors, 10 s of the room, then test/run.gd
    python3 dev/deadlock/room.py build     check, then deadlock/web/index.pck.gz
    python3 dev/deadlock/room.py light     models the still things and works out their light (office3d/, 13 minutes);
                                           `light draft` in one minute, coarse and grainy; `light same` keeps the last light of
                                           this machine: for another tone or skin
    python3 dev/deadlock/room.py projector the match projector's light and shapes (office3d/projector.py, 1 minute)
    python3 dev/deadlock/room.py shelf     photographs what the items stand on (office3d/shelf.py, half a minute)
    python3 dev/deadlock/room.py set       photographs the line-up's own wall, lamps and plinth (office3d/lineup.py, 2 minutes)

Then `node dev/deadlock/pack.mjs`, which writes the file's name into deadlock/index.html. The work is done
by dev/godot/kit.py, which belongs to the four games and keeps their engine in lib/godot/: only the folders
differ here. The .pck stays in git's history with every build, so build once a goal.
"""

import gzip
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "dev/godot"))
import kit  # noqa: E402

PROJECT = ROOT / "deadlock/godot"
WEB = ROOT / "deadlock/web"
LIMIT = 1.5e6
PICTURES = {"light": 78, "skins": 57}
# what a station brings along when it is first visited; not in the limit above
LATER = {"lineup": 82, "projector": 72}
WORK = Path("/tmp/office3d")

kit.project = lambda _: PROJECT


def sources():
    """The hash of every file of the project, for dev/check.mjs (roomProblems in packed.mjs)."""
    files = [f for f in PROJECT.rglob("*") if f.is_file() and not f.name.startswith(".") and ".godot" not in f.parts and "test" not in f.parts]
    return {
        str(f.relative_to(PROJECT)): hashlib.sha256(f.read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:12]
        for f in sorted(files)
    }


def zipped(data):
    """zopfli (pip install zopfli) makes it 3% smaller than gzip's best; neither writes a date, so the same room is the same file."""
    try:
        from zopfli.gzip import compress
        return compress(data, numiterations=15)
    except ImportError:
        return gzip.compress(data, 9, mtime=0)


def build():
    kit.check("the office")
    WEB.mkdir(parents=True, exist_ok=True)
    pck = WEB / "index.pck"
    code, problems = kit.godot(PROJECT, "--export-pack", "Web", str(pck))
    if code or problems or not pck.exists():
        sys.exit("\n".join(problems) or f"the export failed (code {code})")
    # the page unpacks it (next/engine.js): a sixth less to fetch
    packed = WEB / "index.pck.gz"
    packed.write_bytes(zipped(pck.read_bytes()))
    pck.unlink()
    size = packed.stat().st_size
    pictures = sum((WEB / f"{name}.webp").stat().st_size for name in PICTURES)
    if size + pictures > LIMIT:
        sys.exit(f"index.pck.gz and its pictures are {(size + pictures) / 1e6:.2f} MB, more than {LIMIT / 1e6}")
    (WEB / "made.json").write_text(json.dumps({"from": sources()}, indent=1) + "\n")
    print(f"the office: built, index.pck.gz is {size / 1e3:.0f} KB, its pictures {pictures / 1e3:.0f} KB. Now: node dev/deadlock/pack.mjs")


def blender():
    """Blender comes as a Python package into a folder of its own."""
    python = WORK / "blender/bin/python"
    if not python.exists():
        subprocess.run(["uv", "venv", "-p", "3.13", WORK / "blender"], check=True)
        subprocess.run(["uv", "pip", "install", "-p", python, "bpy==5.3.1", "numpy", "pillow"], check=True)
    return python


def set_(samples="96"):
    """The line-up's wall: web/lineup.webp, and the lamp and the plinth for Godot."""
    from PIL import Image
    made = WORK / "set"
    subprocess.run([blender(), "-B", ROOT / "dev/deadlock/office3d/lineup.py", made, samples], check=True)
    Image.open(made / "set.png").convert("RGB").save(WEB / "lineup.webp", quality=LATER["lineup"], method=6)
    shutil.copy(made / "set.glb", PROJECT / "stations/lineup/set.glb")
    print(f"web/lineup.webp is {(WEB / 'lineup.webp').stat().st_size / 1e3:.0f} KB")


def projector(samples="64"):
    """web/projector.webp, and the shapes for Godot."""
    from PIL import Image
    made = WORK / "projector"
    subprocess.run([blender(), "-B", ROOT / "dev/deadlock/office3d/projector.py", made, samples], check=True)
    Image.open(made / "projector.png").convert("RGB").save(WEB / "projector.webp", quality=LATER["projector"], method=6)
    shutil.copy(made / "projector.glb", PROJECT / "stations/projector/projector.glb")
    print(f"web/projector.webp is {(WEB / 'projector.webp').stat().st_size / 1e3:.0f} KB")


def shelf(samples="128"):
    """web/shelf-board.webp and web/shelf-block.webp, which the page itself shows."""
    from PIL import Image
    made = WORK / "shelf"
    subprocess.run([blender(), "-B", ROOT / "dev/deadlock/office3d/shelf.py", made, samples], check=True)
    for name in ("board", "block"):
        Image.open(made / f"{name}.png").convert("RGB").save(WEB / f"shelf-{name}.webp", quality=45, method=6)
        print(f"web/shelf-{name}.webp is {(WEB / f'shelf-{name}.webp').stat().st_size / 1e3:.1f} KB")


def light(how="full"):
    """office3d/ has the model and the lamps."""
    python, made = blender(), WORK / how.replace("same", "full")
    more = {"draft": ["bake", made, "1024", "24"], "full": ["bake", made, "2048", "128"], "same": ["mesh", made]}[how]
    subprocess.run([python, "-B", ROOT / "dev/deadlock/office3d/bake.py", *more], check=True)
    from PIL import Image
    WEB.mkdir(parents=True, exist_ok=True)
    for name, quality in PICTURES.items():
        Image.open(made / f"{name}.png").convert("RGB").save(WEB / f"{name}.webp", quality=quality, method=6)
    kit.setup()
    code, problems = kit.godot(PROJECT, "--script", str(ROOT / "dev/deadlock/office3d/to_godot.gd"), "--", str(made))
    if code or problems:
        sys.exit("\n".join(problems) or f"the still things weren't stored (code {code})")


if __name__ == "__main__":
    commands = {"check": lambda: kit.check("the office"), "build": build, "light": light, "set": set_, "projector": projector, "shelf": shelf}
    if len(sys.argv) < 2 or sys.argv[1] not in commands:
        sys.exit(__doc__)
    commands[sys.argv[1]](*sys.argv[2:])
