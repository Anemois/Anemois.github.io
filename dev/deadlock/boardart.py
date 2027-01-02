#!/usr/bin/env python3
"""The small pictures of the board's leads, from the game's own art: deadlock/web/leads.webp, one cell a lead in the order
of CELLS (css/board.css shows them), and the blacked-out person of the player search as one SVG path, printed for SUSPECT in
deadlock/next/papers/clues.js. The heroes who win and the players of the newest match are no part of it: the page has those live.
And deadlock/web/ranks.webp, the badges of the eleven ranks in a row, lowest first (css/cabinet.css), and deadlock/web/items/,
every item as the shop draws it, 2.5 KB each (20 KB on the game's host), named as its address on the site (papers/case.js). And
deadlock/web/map.svg, the streets and lanes of the map table from the game's own small map, as shapes, sharp at any size (10 KB). And
deadlock/web/heroes/, every hero 136 px wide, 2.6 KB each (54 KB there), for a screen that shows dozens of them (papers/matches/film.js),
and in heroes/large/ as wide as the game has them, 12 KB each (papers/ladder.js). And deadlock/web/steps.webp, the front of the heroes'
five stone steps (css/lineup.css): a strip of the scanned stone that office3d/lineup.py photographed.

    pip install pillow numpy opencv-python-headless
    python3 dev/deadlock/boardart.py          fetches ten pictures once (kept in /tmp/deadlock-boardart), then a second
    python3 dev/deadlock/boardart.py items    only the items: after a patch with new ones (a minute the first time)
    python3 dev/deadlock/boardart.py heroes   only the heroes: after a new one (until then the page asks the game's host for them)
    python3 dev/deadlock/boardart.py map      only the map: after the game has a new one (and dev/deadlock/mapbuild.mjs for the structures)
    python3 dev/deadlock/boardart.py steps    only the steps' stone
"""

import json
import re
import sys
import urllib.request
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
KEPT = Path("/tmp/deadlock-boardart")
FROM = "https://assets-bucket.deadlock-api.com/assets-api-res/images/"
# one cell; it is shown up to about 150 px wide
W, H = 216, 168
CELLS = ["items", "pro", "board", "leaderboard", "patches"]
ITEMS = ["weapon/toxic_bullets", "vitality/colossus", "spirit/boundless_spirit", "vitality/siphon_bullets"]
BUILD = ["weapon/glass_cannon", "spirit/refresher", "vitality/phantom_strike"]


def got(name):
    file = KEPT / name.replace("/", "_")
    if not file.exists():
        KEPT.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request(FROM + name, headers={"user-agent": "Mozilla/5.0 (deadlock tests)"}), timeout=30) as r:
            file.write_bytes(r.read())
    return Image.open(file).convert("RGBA")


def cell():
    return Image.new("RGBA", (W, H))


def card(on, name, x, y, size):
    """An item as the shop shows it, its corners a little round."""
    k = 4
    mask = Image.new("L", (size * k, size * k))
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size * k - 1, size * k - 1), 7 * k, fill=255)
    picture = got(f"items/{name}.webp").resize((size, size), Image.LANCZOS)
    picture.putalpha(mask.resize((size, size), Image.LANCZOS))
    on.alpha_composite(picture, (x, y))


def bust(on, name, middle, high, foot=H):
    """A hero, cut off at the cell's lower edge."""
    picture = got(f"heroes/{name}.webp")
    picture = picture.crop(picture.getbbox())
    picture = picture.resize((round(picture.width * high / picture.height), high), Image.LANCZOS)
    x, y = round(middle - picture.width / 2), foot - high
    layer = cell()
    layer.paste(picture, (x, y))
    on.alpha_composite(layer)


def items():
    c, s = cell(), 80
    for i, name in enumerate(ITEMS):
        card(c, name, (W - 2 * s - 8) // 2 + i % 2 * (s + 8), i // 2 * (s + 8), s)
    return c


def pro():
    """A hero, and what they are given one after the other."""
    c, s = cell(), 50
    bust(c, "bull_card", 76, H)
    for i, name in enumerate(BUILD):
        card(c, name, W - s - 4, i * (s + 9), s)
    return c


def board():
    """The map with its lanes, as the game draws it."""
    c, picture = cell(), got("maps/minimap.webp")
    # (its grey is for a screen full of colour: lighter here, on dark linen)
    pixels = np.asarray(picture).astype(float)
    pixels[..., :3] = 255 * (pixels[..., :3] / 255) ** 0.72
    picture = Image.fromarray(pixels.round().astype("uint8")).resize((H, H), Image.LANCZOS)
    c.alpha_composite(picture, ((W - H) // 2, 0))
    return c


def leaderboard():
    return fitted("ranks/rank11_lg.webp", W, H)


def fitted(name, w, h):
    """A picture without its empty edges, as large as it goes, in the middle."""
    on, picture = Image.new("RGBA", (w, h)), got(name)
    picture = picture.crop(picture.getbbox())
    k = min(w / picture.width, h / picture.height)
    picture = picture.resize((round(picture.width * k), round(picture.height * k)), Image.LANCZOS)
    on.alpha_composite(picture, ((w - picture.width) // 2, (h - picture.height) // 2))
    return on


def ranks(w=112, h=92):
    sheet = Image.new("RGBA", (w * 11, h))
    for i in range(11):
        sheet.paste(fitted(f"ranks/rank{i + 1:02}_lg.webp", w, h), (i * w, 0))
    return sheet


def patches():
    """One goes up, one goes down."""
    c = cell()
    bust(c, "hornet_card", 58, 128)
    bust(c, "bebop_card", 160, 128)
    k, arrows = 4, Image.new("L", (W * 4, H * 4))
    draw = ImageDraw.Draw(arrows)
    for x, up in ((58, True), (160, False)):
        tip, foot = (4, 26) if up else (26, 4)
        draw.polygon([(k * p, k * q) for p, q in ((x, tip), (x + 17, foot), (x - 17, foot))], fill=255)
    chalk = Image.new("RGBA", (W, H), (243, 240, 233, 255))
    chalk.putalpha(arrows.resize((W, H), Image.LANCZOS))
    c.alpha_composite(chalk)
    return c


def people(wide=136):
    """Every hero who can be played, whole, under the name of their address on the site."""
    file, folder = KEPT / "heroes.json", ROOT / "deadlock/web/heroes"
    if not file.exists():
        KEPT.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request("https://api.deadlock-api.com/v1/assets/heroes?only_active=true", headers={"user-agent": "Mozilla/5.0 (deadlock tests)"}), timeout=60) as r:
            file.write_bytes(r.read())
    (folder / "large").mkdir(parents=True, exist_ok=True)
    for x in json.loads(file.read_text()):
        picture = got(x["images"]["icon_hero_card_webp"].split("/images/")[1])
        picture.resize((wide, round(wide * picture.height / picture.width)), Image.LANCZOS).save(folder / f"{slug(x['name'])}.avif", quality=34, speed=2)
        picture.save(folder / "large" / f"{slug(x['name'])}.webp", quality=72, alpha_quality=80, method=6)
    sizes = [f.stat().st_size for kind in ("*.avif", "large/*.webp") for f in folder.glob(kind)]
    print(f"web/heroes/ has {len(sizes)} pictures, {sum(sizes) / 1e3:.0f} KB")


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower().replace("&", "and")).strip("-")


def shop(size=160):
    """Every item the job knows (fetchAssets in deadlock/core.js), under the same name as there."""
    file, folder = KEPT / "items.json", ROOT / "deadlock/web/items"
    if not file.exists():
        KEPT.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request("https://api.deadlock-api.com/v1/assets/items/by-type/upgrade", headers={"user-agent": "Mozilla/5.0 (deadlock tests)"}), timeout=60) as r:
            file.write_bytes(r.read())
    folder.mkdir(exist_ok=True)
    kept = [x for x in json.loads(file.read_text()) if x.get("shopable") and not x.get("disabled") and x["item_tier"] <= 4 and not x["name"].startswith("upgrade_") and x.get("shop_image_webp")]
    for x in kept:
        got(x["shop_image_webp"].split("/images/")[1]).convert("RGB").resize((size, size), Image.LANCZOS).save(folder / f"{slug(x['name'])}.webp", quality=54, method=6)
    print(f"web/items/ has {len(kept)} pictures, {sum(f.stat().st_size for f in folder.iterdir()) / 1e3:.0f} KB")


def streets():
    """web/map.svg, in the measures of next/data/mapdata.js: a thousand across, so what is drawn on it by the same data lies right."""
    file = KEPT / "map.json"
    if not file.exists():
        KEPT.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request("https://api.deadlock-api.com/v1/assets/map", headers={"user-agent": "Mozilla/5.0 (deadlock tests)"}), timeout=60) as r:
            file.write_bytes(r.read())
    about = json.loads(file.read_text())
    data = (ROOT / "deadlock/next/data/mapdata.js").read_text()
    aspect, frame = float(re.search(r'"aspect": ([\d.]+)', data)[1]), {k: float(re.search(rf'"{k}": (-?[\d.]+)', data)[1]) for k in ("ox", "oy", "size", "sizeY")}
    high = round(aspect * 1000)

    def on(x, y):
        """A point of the game's world (its own y goes up)."""
        return round((x - frame["ox"]) / frame["size"] * 1000), round((-y - frame["oy"]) / frame["sizeY"] * aspect * 1000)

    solid, k, far = np.asarray(got(about["images"]["plain"].split("/images/")[1]).getchannel("A")), 4, about["radius"]
    size = solid.shape[0]
    solid = (cv2.resize(solid, (size * k, size * k), interpolation=cv2.INTER_CUBIC) > 90).astype("uint8")
    lines, tree = cv2.findContours(solid, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    town, houses = "", ""
    for line, (_, _, _, inside) in zip(lines, tree[0]):
        if cv2.contourArea(line) < 60 * k:
            continue
        corners = [on((x + 0.5) / k / size * 2 * far - far, far - (y + 0.5) / k / size * 2 * far) for x, y in cv2.approxPolyDP(line, 0.9 * k, True)[:, 0]]
        path = "M" + "L".join(f"{x} {y}" for x, y in corners) + "z"
        town, houses = (town + path, houses) if inside < 0 else (town, houses + path)
    lanes = "".join(f'<path stroke="{z["color"]}" d="M{"L".join("%d %d" % on(z["origin"][0] + p[0], z["origin"][1] + p[1]) for p in z["P0_points"])}"/>' for z in about["zipline_paths"])
    # the houses throw a short shadow, so that streets and houses can't be taken for each other
    file = ROOT / "deadlock/web/map.svg"
    file.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 {high}" width="1000" height="{high}"><path fill="#262627" d="M0 0H1000V{high}H0z"/><path fill="#8f8d88" stroke="#101011" stroke-width="3" d="{town}"/>'
                    f'<path fill-opacity=".35" d="{houses}" transform="translate(3 5)"/><path fill="#4d4c4a" d="{houses}"/><g fill="none" stroke-width="7" stroke-linejoin="round">{lanes}</g></svg>\n')
    print(f"web/map.svg is {file.stat().st_size / 1e3:.0f} KB")


def steps(wide=1440, high=300):
    """Bright: the style darkens it, each step in its own way."""
    stone = Image.open(ROOT / "deadlock/web/lineup.webp").convert("L").crop((52, 1228, 1010, 1428))
    stone = stone.resize((wide, round(stone.height * wide / stone.width)), Image.LANCZOS).crop((0, 0, wide, high))
    file = ROOT / "deadlock/web/steps.webp"
    stone.point(lambda v: min(255, int(v * 2.4))).convert("RGB").save(file, quality=55, method=6)
    print(f"web/steps.webp is {file.stat().st_size / 1e3:.1f} KB")


def suspect():
    """The outline of a hero's picture (Infernus laughing: a hat, a toothpick, the collar up), 280 x 380."""
    solid = np.asarray(got("heroes/inferno_card_gloat.webp").getchannel("A"))
    solid = (cv2.GaussianBlur((solid > 200).astype("uint8") * 255, (0, 0), 1.2) > 127).astype("uint8")
    lines, _ = cv2.findContours(solid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    line = cv2.approxPolyDP(max(lines, key=cv2.contourArea), 0.8, True)[:, 0]
    # round through the middle of every side, but for the picture's own edges
    edge = lambda p, q: (p[1] == q[1] == 379) or (p[0] == q[0] and p[0] in (0, 279))
    path, half = "", lambda p, q: f"{(p[0] + q[0]) / 2:g} {(p[1] + q[1]) / 2:g}"
    for i, p in enumerate(line):
        before, after = line[i - 1], line[(i + 1) % len(line)]
        if not path:
            path = "M" + half(before, p)
        path += f"L{p[0]} {p[1]}L{half(p, after)}" if edge(before, p) or edge(p, after) else f"Q{p[0]} {p[1]} {half(p, after)}"
    return path + "z"


if __name__ == "__main__":
    only = sys.argv[1:]
    for name, make in {"items": shop, "heroes": people, "map": streets, "steps": steps}.items():
        if not only or name in only:
            make()
    if len(sys.argv) > 1:
        sys.exit()
    sheet = Image.new("RGBA", (W * len(CELLS), H))
    for i, name in enumerate(CELLS):
        sheet.paste(globals()[name](), (i * W, 0))
    file = ROOT / "deadlock/web/leads.webp"
    sheet.save(file, quality=66, alpha_quality=70, method=6)
    badges = ROOT / "deadlock/web/ranks.webp"
    ranks().save(badges, quality=72, alpha_quality=80, method=6)
    print(f"web/ranks.webp is {badges.stat().st_size / 1e3:.0f} KB")
    print(f"web/leads.webp is {file.stat().st_size / 1e3:.0f} KB\n{suspect()}")
