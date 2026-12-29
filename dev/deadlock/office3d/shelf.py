"""What the items stand on (deadlock/next/shelf.js): the front of a steel shelf and a stone block, photographed straight on from scanned
surfaces with all their light, as the line-up's wall is. The page lays them out itself, so they are two plain pictures. Run by
dev/deadlock/room.py shelf:

    python shelf.py <folder> [samples]      board.png, block.png"""

import sys
from pathlib import Path

import bpy

from lineup import light, material, photograph, slab

# in metres: the shelf's front (as much of it as a wide window shows), and a block with its cap, from its top down
LONG, HIGH = 3.75, 0.15
WIDE, DEEP = 0.27, 0.42


def main(folder, samples=128):
    folder, samples = Path(folder), int(samples)
    folder.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.use_denoising, scene.cycles.max_bounces = True, 4
    scene.world = bpy.data.worlds.new("night")
    scene.world.color = (0.004,) * 3
    scene.view_settings.view_transform, scene.view_settings.look = "AgX", "AgX - Medium High Contrast"
    light("AREA", (0, 2.6, 2.0), (0, 0, 0.2), 330, 1.6)
    light("AREA", (0, 1.2, 3.0), (0, 0, 0.2), 90, 2.4)

    steel = material("green_metal_rust", 2.2, 0.34, 0.35)
    # its folded upper and lower edge stand out a little, as on any steel shelf
    front = [slab((-3, 3), (-HIGH + 0.006, -0.004), (0, 0.300), steel, 0.004),
             slab((-3, 3), (-0.016, 0), (0, 0.312), steel, 0.005),
             slab((-3, 3), (-HIGH, -HIGH + 0.012), (0, 0.308), steel, 0.004)]
    photograph(folder, "board", (0, -HIGH / 2), (LONG, HIGH), (2000, 80), samples)
    for o in front:
        o.hide_render = True

    stone = material("concrete_wall_008", 1.6, 0.30)
    slab((-WIDE / 2 + 0.006, WIDE / 2 - 0.006), (-1, -0.016), (0, 0.24), stone, 0.004)
    slab((-WIDE / 2, WIDE / 2), (-0.020, 0), (0, 0.25), stone, 0.005)
    photograph(folder, "block", (0, -DEEP / 2), (WIDE, DEEP), (288, 448), samples)


if __name__ == "__main__":
    main(*sys.argv[1:])
