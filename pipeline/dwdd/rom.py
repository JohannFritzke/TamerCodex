"""Read a Digimon World Dawn/Dusk (USA) ROM.

NitroFS (the cartridge file system), the game's PAK archives, Nintendo
LZ10/LZ11/RLE compression, the game's 16-bit text encoding, and the DS 2D
graphics formats (NCGR tiles, NCLR palettes, NCER cells, NANR animations).
"""

import struct

from PIL import Image


# ---------- cartridge ----------

class Rom:
    def __init__(self, path):
        self.data = d = open(path, "rb").read()
        self.title = d[0:12].decode("ascii", "replace").strip("\0")
        self.code = d[12:16].decode("ascii")
        fnt_off, _, fat_off, fat_sz = struct.unpack_from("<IIII", d, 0x40)
        self.fat = [struct.unpack_from("<II", d, fat_off + i * 8) for i in range(fat_sz // 8)]
        arm9_off, _, _, arm9_sz = struct.unpack_from("<IIII", d, 0x20)
        self.arm9 = d[arm9_off:arm9_off + arm9_sz]
        self.files = {}

        def walk(dir_id, prefix):
            e_off, first, _ = struct.unpack_from("<IHH", d, fnt_off + (dir_id & 0xFFF) * 8)
            p, fid = fnt_off + e_off, first
            while True:
                t = d[p]
                p += 1
                if t == 0:
                    return
                n = t & 0x7F
                name = d[p:p + n].decode("ascii", "replace")
                p += n
                if t & 0x80:
                    (sub,) = struct.unpack_from("<H", d, p)
                    p += 2
                    walk(sub, prefix + name + "/")
                else:
                    self.files[prefix + name] = fid
                    fid += 1

        walk(0xF000, "")
        ovt_off, ovt_sz = struct.unpack_from("<II", d, 0x50)
        self.overlays = {}
        for i in range(ovt_sz // 32):
            ov_id, *_, fid, _ = struct.unpack_from("<8I", d, ovt_off + i * 32)
            s, e = self.fat[fid]
            self.overlays[ov_id] = d[s:e]

    def file(self, name):
        s, e = self.fat[self.files[name]]
        return self.data[s:e]


# ---------- compression and archives ----------

def decompress(d):
    """Nintendo LZ10 (0x10), LZ11 (0x11) or RLE (0x30)."""
    t, size, p = d[0], int.from_bytes(d[1:4], "little"), 4
    out = bytearray()
    if t == 0x30:
        while len(out) < size:
            f = d[p]
            p += 1
            if f & 0x80:
                out += bytes([d[p]]) * ((f & 0x7F) + 3)
                p += 1
            else:
                n = (f & 0x7F) + 1
                out += d[p:p + n]
                p += n
        return bytes(out[:size])
    if t not in (0x10, 0x11):
        raise ValueError("unknown compression %#x" % t)
    while len(out) < size:
        flags = d[p]
        p += 1
        for b in range(8):
            if len(out) >= size:
                break
            if not flags & (0x80 >> b):
                out.append(d[p])
                p += 1
                continue
            if t == 0x10:
                v = d[p] << 8 | d[p + 1]
                n, disp, p = (v >> 12) + 3, (v & 0xFFF) + 1, p + 2
            else:
                i = d[p] >> 4
                if i == 0:
                    n = ((d[p] & 0xF) << 4 | d[p + 1] >> 4) + 0x11
                    disp = ((d[p + 1] & 0xF) << 8 | d[p + 2]) + 1
                    p += 3
                elif i == 1:
                    n = ((d[p] & 0xF) << 12 | d[p + 1] << 4 | d[p + 2] >> 4) + 0x111
                    disp = ((d[p + 2] & 0xF) << 8 | d[p + 3]) + 1
                    p += 4
                else:
                    n, disp = i + 1, ((d[p] & 0xF) << 8 | d[p + 1]) + 1
                    p += 2
            for _ in range(n):
                out.append(out[-disp])
    return bytes(out)


def pak(d):
    """A PAK archive: u32 count, then (offset, size) pairs; size bit 31 = compressed."""
    (n,) = struct.unpack_from("<I", d, 0)
    out = []
    for i in range(n):
        off, sz = struct.unpack_from("<II", d, 4 + i * 8)
        raw = d[off:off + (sz & 0x7FFFFFFF)]
        if sz & 0x80000000 and raw[:1] in (b"\x10", b"\x11", b"\x30"):
            raw = decompress(raw)
        out.append(raw)
    return out


def blocks(d):
    """A small table file: 8 u32 offsets, then 8 records."""
    offs = [struct.unpack_from("<I", d, i * 4)[0] for i in range(8)] + [len(d)]
    return [d[offs[i]:offs[i + 1]] for i in range(8)]


# ---------- text ----------

PUNCT = {0x00: " ", 0x0E: "'", 0x11: "!", 0x12: ".", 0x13: "?", 0x14: ",", 0x15: "(", 0x16: ")", 0x18: "-", 0x19: "="}


def char(v):
    if 0x20 <= v < 0x3A:
        return chr(65 + v - 0x20)
    if 0x3A <= v < 0x54:
        return chr(97 + v - 0x3A)
    if 0x01 <= v <= 0x0A:
        return str(v - 1)
    return PUNCT.get(v, "{%x}" % v)


def text_table(src, base):
    """u32 offsets (relative to base), then strings of u16 chars ending in 0xFFFF."""
    n = struct.unpack_from("<I", src, base)[0] // 4
    out = []
    for i in range(n):
        p = base + struct.unpack_from("<I", src, base + i * 4)[0]
        s = ""
        while True:
            (v,) = struct.unpack_from("<H", src, p)
            p += 2
            if v == 0xFFFF:
                break
            s += char(v)
        out.append(s.replace("{f}", "(").replace("{10}", ")").strip())
    return out


# ---------- 2D graphics ----------

SHAPES = {(0, 0): (8, 8), (0, 1): (16, 16), (0, 2): (32, 32), (0, 3): (64, 64),
          (1, 0): (16, 8), (1, 1): (32, 8), (1, 2): (32, 16), (1, 3): (64, 32),
          (2, 0): (8, 16), (2, 1): (8, 32), (2, 2): (16, 32), (2, 3): (32, 64)}


def ncgr(b):
    p = b.find(b"RAHC")
    _, _, bpp, _, _, size, off = struct.unpack_from("<HHIIIII", b, p + 8)
    return {"bpp": 8 if bpp == 4 else 4, "data": b[p + 8 + off:p + 8 + off + size]}


def nclr(b):
    p = b.find(b"TTLP")
    _, _, size, off = struct.unpack_from("<IIII", b, p + 8)
    raw = b[p + 8 + off:p + 8 + off + size]
    cols = []
    for i in range(0, len(raw) - 1, 2):
        v = raw[i] | raw[i + 1] << 8
        cols.append(((v & 31) * 255 // 31, (v >> 5 & 31) * 255 // 31, (v >> 10 & 31) * 255 // 31))
    return cols


def ncer(b):
    """Cells: lists of OAM pieces; plus the tile mapping shift."""
    base = b.find(b"KBEC") + 8
    n, ext, off, mapping = struct.unpack_from("<HHII", b, base)
    size = 16 if ext == 1 else 8
    table, cells = base + off, []
    oam_base = table + n * size
    for i in range(n):
        count, _, oo = struct.unpack_from("<HHI", b, table + i * size)
        oams = []
        for j in range(count):
            a0, a1, a2 = struct.unpack_from("<HHH", b, oam_base + oo + j * 6)
            y, x = a0 & 0xFF, a1 & 0x1FF
            w, h = SHAPES[(a0 >> 14, a1 >> 14)]
            oams.append({"x": x - 512 if x >= 256 else x, "y": y - 256 if y >= 128 else y,
                         "w": w, "h": h, "tile": a2 & 0x3FF, "pal": a2 >> 12,
                         "hf": bool(a1 & 0x1000), "vf": bool(a1 & 0x2000)})
        cells.append(oams)
    return cells, mapping & 0xF


def nanr(b):
    """Sequences: (name, [(cell index, duration in 1/60 s), ...])."""
    base = b.find(b"KNBA") + 8
    n, _, seq_off, frame_off, data_off = struct.unpack_from("<HHIII", b, base)
    names = []
    lbl = b.find(b"LBAL")
    if lbl >= 0:
        size = struct.unpack_from("<I", b, lbl + 4)[0]
        names = [s.decode("ascii", "replace") for s in b[lbl + 8 + 4 * n:lbl + size].split(b"\0")[:n]]
    seqs = []
    for k in range(n):
        count, _, _, _, _, foff = struct.unpack_from("<HHHHII", b, base + seq_off + k * 16)
        frames = []
        for j in range(count):
            doff, dur = struct.unpack_from("<IH", b, base + frame_off + foff + j * 8)
            (cell,) = struct.unpack_from("<H", b, base + data_off + doff)
            frames.append((cell, dur))
        seqs.append((names[k] if k < len(names) else str(k), frames))
    return seqs


def bounds(cells):
    oams = [o for c in cells for o in c]
    return (min(o["x"] for o in oams), min(o["y"] for o in oams),
            max(o["x"] + o["w"] for o in oams), max(o["y"] + o["h"] for o in oams))


def render(oams, tiles, pal, shift, box):
    x0, y0, x1, y1 = box
    im = Image.new("RGBA", (x1 - x0, y1 - y0), (0, 0, 0, 0))
    px, data, bpp = im.load(), tiles["data"], tiles["bpp"]
    tile_bytes = 64 if bpp == 8 else 32
    for o in reversed(oams):  # the first OAM is drawn on top
        start, tw = (o["tile"] << shift) * 32, o["w"] // 8
        for ty in range(o["h"] // 8):
            for tx in range(tw):
                t = start + (ty * tw + tx) * tile_bytes
                for py in range(8):
                    for pxl in range(8):
                        if bpp == 8:
                            k = t + py * 8 + pxl
                            c = data[k] if k < len(data) else 0
                            ci = c
                        else:
                            k = t + py * 4 + pxl // 2
                            v = data[k] if k < len(data) else 0
                            c = v >> 4 if pxl & 1 else v & 15
                            ci = o["pal"] * 16 + c
                        if c == 0:
                            continue
                        X, Y = tx * 8 + pxl, ty * 8 + py
                        if o["hf"]:
                            X = o["w"] - 1 - X
                        if o["vf"]:
                            Y = o["h"] - 1 - Y
                        X += o["x"] - x0
                        Y += o["y"] - y0
                        if 0 <= X < im.width and 0 <= Y < im.height and ci < len(pal):
                            px[X, Y] = pal[ci] + (255,)
    return im


def colors(raw):
    """BGR555 colours"""
    return [((v & 31) * 255 // 31, (v >> 5 & 31) * 255 // 31, (v >> 10 & 31) * 255 // 31)
            for v in struct.unpack_from(f"<{len(raw) // 2}H", raw, 0)]


def tilemap(entries, w, h, data, bpp, pal, blocked=False):
    """A background from its screen entries (tile, flips, palette bank). With blocked, the map is
    laid out in 256x256 screen blocks, as an NSCR is; else row after row."""
    from PIL import Image
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = im.load()
    tb = 64 if bpp == 8 else 32
    per_row = max(1, w // 256)
    for k, v in enumerate(entries):
        tile, hf, vf, bank = v & 0x3FF, v >> 10 & 1, v >> 11 & 1, v >> 12
        if blocked:
            blk, r = divmod(k, 1024)
            cx, cy = (blk % per_row) * 256 + (r % 32) * 8, (blk // per_row) * 256 + (r // 32) * 8
        else:
            cx, cy = (k % (w // 8)) * 8, (k // (w // 8)) * 8
        if cx >= w or cy >= h:
            continue
        for y in range(8):
            for x in range(8):
                if bpp == 8:
                    j = tile * tb + y * 8 + x
                    c = data[j] if j < len(data) else 0
                    ci = c
                else:
                    j = tile * tb + y * 4 + x // 2
                    b = data[j] if j < len(data) else 0
                    c = b >> 4 if x & 1 else b & 15
                    ci = bank * 16 + c
                if c and ci < len(pal):
                    px[cx + (7 - x if hf else x), cy + (7 - y if vf else y)] = pal[ci] + (255,)
    return im


def nscr(ncgr_b, nclr_b, nscr_b):
    """An NSCR background. Its palette is read to the end of the file: some NCLRs declare less than
    the colours their maps use."""
    t = ncgr(ncgr_b)
    pal = colors(nclr_b[nclr_b.find(b"TTLP") + 24:][: (len(nclr_b) - nclr_b.find(b"TTLP") - 24) // 2 * 2])
    p = nscr_b.find(b"NRCS")
    w, h, _, size = struct.unpack_from("<HHII", nscr_b, p + 8)
    entries = struct.unpack_from(f"<{size // 2}H", nscr_b, p + 20)
    return tilemap(entries, w, h, t["data"], t["bpp"], pal, blocked=True)
