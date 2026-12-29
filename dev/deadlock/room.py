#!/usr/bin/env python3
"""Builds the Deadlock office's Godot project (deadlock/godot/) for its own small engine (deadlock/engine/).

    python3 dev/deadlock/room.py check     script errors, 10 s of the room, then test/run.gd
    python3 dev/deadlock/room.py build     check, then deadlock/web/index.pck

Then `node dev/deadlock/pack.mjs`, which writes the file's name into deadlock/godot.html. The work is done
by dev/godot/kit.py, which belongs to the four games and keeps their engine in lib/godot/: only the folders
differ here. The .pck stays in git's history with every build, so build once a goal.
"""

import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "dev/godot"))
import kit  # noqa: E402

PROJECT = ROOT / "deadlock/godot"
WEB = ROOT / "deadlock/web"
LIMIT = 1.5e6

kit.project = lambda _: PROJECT


def sources():
    """The hash of every file of the project, for dev/check.mjs (roomProblems in packed.mjs)."""
    files = [f for f in PROJECT.rglob("*") if f.is_file() and not f.name.startswith(".") and ".godot" not in f.parts and "test" not in f.parts]
    return {
        str(f.relative_to(PROJECT)): hashlib.sha256(f.read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:12]
        for f in sorted(files)
    }


def build():
    kit.check("the office")
    WEB.mkdir(parents=True, exist_ok=True)
    pck = WEB / "index.pck"
    code, problems = kit.godot(PROJECT, "--export-pack", "Web", str(pck))
    if code or problems or not pck.exists():
        sys.exit("\n".join(problems) or f"the export failed (code {code})")
    size = pck.stat().st_size
    if size > LIMIT:
        sys.exit(f"index.pck is {size / 1e6:.2f} MB, more than {LIMIT / 1e6}")
    (WEB / "made.json").write_text(json.dumps({"from": sources()}, indent=1) + "\n")
    print(f"the office: built, index.pck is {size / 1e3:.0f} KB. Now: node dev/deadlock/pack.mjs")


if __name__ == "__main__":
    commands = {"check": lambda: kit.check("the office"), "build": build}
    if len(sys.argv) != 2 or sys.argv[1] not in commands:
        sys.exit(__doc__)
    commands[sys.argv[1]]()
