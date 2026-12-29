"""The grey pictures that lie on things, 512 px each: the scanned surfaces, which repeat at their edges, and the scanned models'
own (scans.py); then the cards (`door`, `night`) and the leads. Middle grey leaves a surface's tone as it is."""

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import leadart
import scans

N = 512
# the leads' sheets come last, then as many sheets with the red on them (leadart.py)
NAMES = ["plain", *scans.SURFACES, *scans.LAYERS, "door", "night", "leads0", "leads1", "leads2"]
LAYER = {name: i for i, name in enumerate(NAMES)}
# added to a skin's number: painted in stamp red
RED = 32
# metres one picture covers
SIZE = {"plain": 1.0, **{name: metres for name, (_, metres, *_) in scans.SURFACES.items()}}


def noise(seed, low, high=None, stretch=(1, 1), power=1.6):
    """Repeating noise, about -1..1, of waves between `low` and `high` a picture; `stretch` (x, y) draws it out."""
    rng = np.random.default_rng(seed)
    fy, fx = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.rfftfreq(N) * N, indexing="ij")
    f = np.hypot(fx * stretch[0], fy * stretch[1])
    keep = np.where((f >= low) & (f <= (high or N)), np.maximum(f, 1) ** -power, 0)
    made = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((N, N))) * keep, s=(N, N))
    return made / (made.std() * 2 + 1e-9)


def font(size, bold=True, face="LiberationMono"):
    return ImageFont.truetype(f"/usr/share/fonts/truetype/liberation/{face}-{'Bold' if bold else 'Regular'}.ttf", size)


def plain():
    return 0.5 + 0.02 * noise(1, 8)


def door():
    """The pane of the office door from inside: lit from the corridor, so its letters stand black and the wrong way round."""
    y, x = np.mgrid[0:N, 0:N] / N
    p = 0.84 - 0.44 * np.clip(np.hypot((x - 0.62) * 0.9, (y - 0.30) * 0.75), 0, 1)
    letters = Image.new("L", (N, N))
    draw = ImageDraw.Draw(letters)
    def line(text, y, size, face="LiberationSerif"):
        draw.text((N / 2, y), text, font=font(size, face=face), fill=255, anchor="mm")
    line("PRIVATE", 196, 82)
    line("INVESTIGATOR", 262, 57)
    draw.line((70, 304, 442, 304), fill=255, width=4)
    line("MISSING PERSONS", 336, 33, "LiberationSans")
    line("AND LOST LANES", 374, 33, "LiberationSans")
    letters = np.asarray(letters.filter(ImageFilter.GaussianBlur(0.7)), float)[:, ::-1] / 255
    return p * (1 - 0.95 * letters)


def lead(name):
    """A lead's picture: its skin and its place there."""
    sheet, at = leadart.CARDS[name]
    return f"leads{sheet}", tuple(c / 128 for c in at)


def draw_all():
    """Every picture under the next, as one tall one."""
    made = [plain()] + [scans.surface(n) for n in scans.SURFACES] + [scans.layer(n) for n in scans.LAYERS] + [door(), scans.night()] + leadart.draw_leads()
    assert len(made) == len(NAMES) + leadart.SHEETS
    return Image.fromarray((np.clip(np.concatenate(made), 0, 1) * 255).round().astype("uint8"))
