"""Pixel-art upscaling for the Digimon page: a gentler Scale2x/Scale3x (EPX).

Scale2x/Scale3x turn each pixel into a 2x2 or 3x3 block and round off stair steps by copying a
neighbour's colour into the block's corners. They never make a colour the sprite doesn't have.

The site uses a softer rule, chosen by eye against plain pixels and full Scale2x: a corner only
takes the neighbour's colour when the diagonal pixel is that colour too. Long stair steps get
rounded; one-pixel details (eyes, teeth, highlights) stay exactly as in the game. Scale3x's edge
cells are left alone for the same reason.
"""

import numpy as np
from PIL import Image


def _neighbours(a):
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode="constant")
    return (p[:-2, :-2], p[:-2, 1:-1], p[:-2, 2:],
            p[1:-1, :-2], p[1:-1, 1:-1], p[1:-1, 2:],
            p[2:, :-2], p[2:, 1:-1], p[2:, 2:])


def soft_scale(im: Image.Image, n: int) -> Image.Image:
    """Upscale an RGBA image by 2 or 3"""
    if n not in (2, 3):
        raise ValueError("n must be 2 or 3")
    a = np.array(im.convert("RGBA"))
    h, w, _ = a.shape
    A, B, C, D, E, F, G, H, I = _neighbours(a)

    def eq(x, y):
        return np.all(x == y, axis=-1)[..., None]

    edge = ~eq(B, H) & ~eq(D, F)
    out = np.repeat(np.repeat(a, n, axis=0), n, axis=1)
    last = n - 1
    for (y, x), (p, q, diag) in {(0, 0): (D, B, A), (0, last): (B, F, C),
                                 (last, 0): (D, H, G), (last, last): (H, F, I)}.items():
        out[y::n, x::n] = np.where(edge & eq(p, q) & eq(p, diag), p, E)
    return Image.fromarray(out, "RGBA")
