"""Converts the game's DDS (BC7) textures for the site. Called by pipeline/images.mjs.

Reads a JSON list of jobs on stdin: {"kind": "art" | "dot", "raw": "<.img path>", "target": [paths]}
  art -> target[0] 512px WebP, target[1] 160px WebP (lists and avatars)
  dot -> target[0] lossless 32x32 PNG (2x2 frames, scaled up in the browser with pixelated rendering)
  icon -> every target: lossless PNG at the texture's own size (UI icons, 128px)
  portrait -> target[0] lossless 512px WebP, target[1] lossless 96px WebP (profile portraits)
"""

import json
import sys

from PIL import Image


def trim_alpha(im: Image.Image) -> Image.Image:
    """Clears the faint pixels around the art (texture compression leaves a gray fringe)."""
    r, g, b, a = im.split()
    a = a.point(lambda v: 0 if v < 24 else v)
    return Image.merge("RGBA", (r, g, b, a))


def main() -> None:
    jobs = json.load(sys.stdin)
    done = 0
    for job in jobs:
        im = Image.open(job["raw"]).convert("RGBA")
        if job["kind"] == "art":
            im = trim_alpha(im)
            im.save(job["target"][0], "WEBP", quality=82, method=6)
            small = im.resize((160, 160), Image.LANCZOS)
            small.save(job["target"][1], "WEBP", quality=80, method=6)
        elif job["kind"] == "portrait":
            im.save(job["target"][0], "WEBP", lossless=True, quality=100, method=4)
            small = im.resize((96, 96), Image.LANCZOS)
            small.save(job["target"][1], "WEBP", lossless=True, quality=100, method=4)
        elif job["kind"] == "icon":
            for target in job["target"]:
                im.save(target, "PNG", optimize=True)
        else:
            im.save(job["target"][0], "PNG", optimize=True)
        done += 1
    print(f"converted {done}")


if __name__ == "__main__":
    main()
