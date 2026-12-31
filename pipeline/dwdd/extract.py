"""Extract Digimon World Dawn/Dusk data and battle sprites from the user's own ROM.

    python pipeline/dwdd/extract.py "<path to Digimon World - Dusk (USA).nds>" [--no-sprites]

Writes data/dist/dwdd/*.json and public/dwdd/{sprite,anim}/<id>.(png|webp).
Dawn and Dusk share the species, evolution and sprite data (checked byte for
byte), so either ROM works; only the arm9 offsets below differ.

Layouts follow joaomlsantos/DWDDRandomizer (src/model.py, src/constants.py),
checked against the ROM: stats match a published base-stat example (Poyomon).
"""

import json
import os
import struct
import sys

from pixelscale import soft_scale
from rom import Rom, blocks, bounds, colors, decompress, nanr, nclr, ncer, ncgr, nscr, pak, render, text_table, tilemap

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))

# arm9 offsets (file offset in the ROM minus the arm9 start, 0x4000)
OFFSETS = {
    "A6RE": {  # Dusk (USA)
        "names": 0x1067B0, "moveNames": 0x109CD8, "traits": 0xF4384, "items": 0xF1718,
        "habitats": 0xEF418, "moves": (0xF9578 - 0x4000, 0xFCE04 - 0x4000),
        "armor": 0x8DC0, "dna": (0x8DC0 + 0x2C0, 0x8DC0 + 0xA01C),
        "goods": 0x12DC4C, "goodsNames": 0x102B54, "places": 0xF0EA8, "terrains": 0x12D0A8,
        "worldMap": 0x11BFE8,
    },
}

SPECIES = ["holy", "dark", "dragon", "beast", "bird", "machine", "aquan", "insectPlant", "unknown"]
TYPES = ["balance", "attacker", "tank", "technical", "speed", "hp", "mp"]
ELEMENTS = ["light", "dark", "fire", "earth", "wind", "steel", "water", "thunder"]
CONDITIONS = {
    1: "level", 2: "dragonExp", 3: "beastExp", 4: "aquanExp", 5: "birdExp", 6: "insectPlantExp",
    7: "machineExp", 8: "darkExp", 9: "holyExp", 0xA: "speciesExp", 0xB: "atk", 0xC: "def",
    0xD: "spd", 0xE: "spi", 0xF: "apt", 0x12: "friendship", 0x15: "partyDigimon", 0x16: "befriended",
}
ITEM_BASE = 289  # armor item ids start at the first DigiEgg of the item table

# The wild areas, in the order their encounter tables sit (dat/ec/eNNN.bin, 0x200 bytes apart): each
# area's first table, as an offset from e000 (DWDDRandomizer LOCATION_OFFSETS_TO_NAMES), its key and
# its name in the game. Tables before the first area and from 0x8800 on are not areas.
AREAS = [
    (0x0400, "loginMountain", "Login Mountain"), (0x0A00, "sunkenTunnel", "Sunken Tunnel"),
    (0x1000, "chipForest", "Chip Forest"), (0x1800, "resistorJungle", "ResistorJungle"),
    (0x2000, "limitValley", "Limit Valley"), (0x2800, "magnetMine", "Magnet Mine"),
    (0x3000, "loopSwamp", "Loop Swamp"), (0x3400, "paletteAmazon", "PaletteAmazon"),
    (0x3A00, "taskCanyon", "Task Canyon"), (0x4200, "processFactory", "ProcessFactory"),
    (0x4A00, "accessGlacier", "AccessGlacier"), (0x5200, "macroSea", "Macro Sea"),
    (0x5800, "proxyIsland", "Proxy Island"), (0x6000, "highlightHaven", "HighlightHaven"),
    (0x6800, "shadowAbyss", "Shadow Abyss"), (0x7000, "chaosBrain", "Chaos Brain"),
    (0x7600, "transfield", "Transfield"), (0x8000, "thrillerRuins", "Thriller Ruins"),
]
AREAS_END = 0x8800


def area_of(table):
    """The area key of encounter table eNNN, or None"""
    at = table * 0x200
    if at < AREAS[0][0] or at >= AREAS_END:
        return None
    return [key for start, key, _ in AREAS if start <= at][-1]


# The areas one version never opens: from DWDDRandomizer VERSION_EXCLUSIVE_AREA_UNLOCKS, which patches
# their unlock flags in the world-map table
MISSING_AREAS = {"dawn": ("magnetMine", "processFactory"), "dusk": ("taskCanyon",)}


def message(raw):
    """A game message as plain text: the font's ( is a quote mark, ! a comma; {fffd} breaks the line"""
    for k, v in (("{fffd}", " "), ("{17}", "+"), ("{c}", "%"), ("{5b}", "&"), ("(", '"'), ("!", ",")):
        raw = raw.replace(k, v)
    return " ".join(raw.split())


def stage(i):
    if 0x41 <= i <= 0x57:
        return "inTraining"
    if 0x61 <= i <= 0x9D:
        return "rookie"
    if 0xA8 <= i <= 0x115 and i != 0xBA:
        return "champion"
    if 0x120 <= i <= 0x188:
        return "ultimate"
    if 0x191 <= i <= 0x1F4:
        return "mega"
    return None


def conditions(raw, at, count):
    out = []
    for k in range(count):
        c, v = struct.unpack_from("<II", raw, at + 8 * k)
        if c:
            out.append({"kind": CONDITIONS.get(c, "unknown%d" % c), "value": v})
    return out


def table_files(rom, folder):
    names = sorted((n for n in rom.files if n.startswith(f"dat/{folder}/")), key=lambda n: int(n.rsplit("/", 1)[1]))
    return [r for n in names for r in blocks(rom.file(n))]


def encounters(rom, ids):
    """The species of each wild encounter table: 0x10 header, then 0x18-byte rows, species id first"""
    out = {}
    for n in rom.files:
        if n.startswith("dat/ec/e") and n[8:11].isdigit():
            d, found = rom.file(n), set()
            for p in range(0x10, len(d) - 0x17, 0x18):
                (i,) = struct.unpack_from("<H", d, p)
                if i == 0:
                    break
                if i in ids:
                    found.add(i)
            out[int(n[8:11])] = found
    return out


def versions(digimon, tables, armor, dna):
    """Pokémon-style exclusives: what one version can never get without the other. Starting from the
    wild Digimon of its areas, a version gets everything those evolve and devolve into, every DNA
    fusion of two it has and every armor evolution."""
    by = {d["id"]: d for d in digimon}
    got = {}
    for v, missing in MISSING_AREAS.items():
        skip = {k for k in tables if area_of(k) in missing}
        have = set().union(*(s for k, s in tables.items() if k not in skip))
        while True:
            new = set()
            for i in have:
                new.update(e["id"] for e in by[i]["evolvesTo"])
                if by[i]["devolvesTo"] is not None:
                    new.add(by[i]["devolvesTo"])
            new.update(x["to"] for x in dna if x["a"] in have and x["b"] in have)
            new.update(x["to"] for x in armor if x["from"] in have)
            if new <= have:
                break
            have |= new
        got[v] = have
    for d in digimon:
        inn = [v for v in got if d["id"] in got[v]]
        d["version"] = inn[0] if len(inn) == 1 else None


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    rom = Rom(args[0])
    off = OFFSETS.get(rom.code)
    if not off:
        sys.exit(f"Unsupported ROM {rom.title} ({rom.code}); only Dusk (USA) A6RE is mapped so far")
    a9 = rom.arm9
    names = text_table(a9, off["names"])
    move_names = text_table(a9, off["moveNames"])
    traits = text_table(a9, off["traits"])
    items = text_table(a9, off["items"])
    habitats = text_table(a9, off["habitats"])

    # species
    digimon = []
    for r in table_files(rom, "dm"):
        if len(r) < 0x40:
            continue
        i, _, sp = struct.unpack_from("<HBB", r, 0)
        st = stage(i)
        if not st or names[i] in ("", "Undecided"):
            continue
        hp, _, mp, atk, de, spi, spd, eva, apt = struct.unpack_from("<9H", r, 4)
        sig, *moves = struct.unpack_from("<5H", r, 0x2E)
        digimon.append({
            "id": i, "name": names[i], "stage": st, "species": SPECIES[sp] if sp < len(SPECIES) else sp,
            "role": TYPES[r[0x2D]] if r[0x2D] < len(TYPES) else r[0x2D],
            "stats": {"hp": hp, "mp": mp, "atk": atk, "def": de, "spi": spi, "spd": spd, "eva": eva, "apt": apt},
            # Raw values; 1000 is the top seen. Meaning (damage taken or resistance) still to check in game.
            "resist": dict(zip(ELEMENTS, struct.unpack_from("<8H", r, 0x16))),
            "traits": [t for t in r[0x28:0x2C] if t != 0xFF],
            "supportTrait": r[0x2C] if r[0x2C] != 0xFF else None,
            "signature": sig, "moves": [m for m in moves if m != 0xFFFF],
            "habitat": r[0x39], "scannable": bool(r[0x3B]),
        })
    ids = {d["id"] for d in digimon}

    # standard evolutions: slot 0 is the way back, slots 1-3 the ways forward
    evos = table_files(rom, "sk")
    for d in digimon:
        r = evos[d["id"]]
        targets = struct.unpack_from("<4i", r, 0)
        d["devolvesTo"] = targets[0] if targets[0] in ids else None
        d["evolvesTo"] = [{"id": t, "requires": conditions(r, 0x10 + 0x18 * (n + 1), 3)}
                          for n, t in enumerate(targets[1:]) if t in ids]

    ov8 = rom.overlays[8]
    armor = []
    for p in range(off["armor"], off["dna"][0], 0x2C):
        src, item, dst = struct.unpack_from("<3I", ov8, p)
        if src in ids and dst in ids:
            armor.append({"from": src, "item": items[item - ITEM_BASE], "to": dst,
                          "requires": conditions(ov8, p + 0xC, 3)})
    dna, seen = [], set()
    for p in range(off["dna"][0], off["dna"][1], 0x24):
        a, b, dst = struct.unpack_from("<3I", ov8, p)
        if a in ids and b in ids and dst in ids and (min(a, b), max(a, b), dst) not in seen:
            seen.add((min(a, b), max(a, b), dst))
            dna.append({"a": a, "b": b, "to": dst, "requires": conditions(ov8, p + 0xC, 3)})

    tables = encounters(rom, ids)
    versions(digimon, tables, armor, dna)
    # Where each Digimon is met in the wild: one entry per area, its Digimon in Field Guide order
    # Where the world map draws each place for the player to pick: 21 records of 0x18 bytes, its
    # position in 8 px tiles first, its place-name index at +8
    places = text_table(a9, off["places"])
    pins = {}
    for k in range(21):
        x, y, _, _, place = struct.unpack_from("<5h", a9, off["worldMap"] + k * 0x18)
        pins[places[place]] = [x * 8, y * 8]
    areas = []
    for _, key, name in AREAS:
        found = set().union(*(f for k, f in tables.items() if area_of(k) == key))
        only = [v for v, missing in MISSING_AREAS.items() if key not in missing]
        areas.append({"key": key, "name": name, "version": only[0] if len(only) == 1 else None,
                      "pin": pins[name], "digimon": sorted(found)})

    moves = []
    s, e = off["moves"]
    for k in range((e - s) // 0x1C):
        r = a9[s + k * 0x1C:s + (k + 1) * 0x1C]
        mid, mp, el, _, eff, power, eff2, val2 = struct.unpack_from("<HHBBHHHH", r, 0)
        moves.append({"id": mid, "name": move_names[k], "mp": mp,
                      "element": ELEMENTS[el] if el < 8 else None, "effect": eff, "power": power,
                      "effect2": eff2, "value2": val2, "hits": r[0x12], "range": r[0x13],
                      "level": struct.unpack_from("<H", r, 0x18)[0]})

    out = os.path.join(ROOT, "data", "dist", "dwdd")
    os.makedirs(out, exist_ok=True)

    def dump(name, obj):
        with open(os.path.join(out, name), "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, indent=1)

    dump("digimon.json", digimon)
    dump("moves.json", moves)
    dump("evolutions.json", {"armor": armor, "dna": dna})
    dump("areas.json", areas)
    # What each trait does, in the game's words (MSG.PAK entry 9, same order as the names)
    trait_text = [message(t) for t in text_table(pak(rom.file("dat/MSG.PAK"))[9], 0)]
    dump("lookups.json", {"traits": traits, "traitText": trait_text, "habitats": habitats})
    print(f"{rom.title}: {len(digimon)} Digimon, {len(moves)} moves, {len(armor)} armor, {len(dna)} DNA")

    # --only=faces,... runs just those asset steps; --no-sprites skips the slow battle sprites
    only = next((a.split("=", 1)[1].split(",") for a in sys.argv if a.startswith("--only=")), None)
    steps = {"sprites": sprites, "faces": faces, "worldmap": worldmap, "farm": farm}
    for name, step in steps.items():
        if (only and name not in only) or (not only and name == "sprites" and "--no-sprites" in sys.argv):
            continue
        # the full-name table has "" where the short one says "Undecided"; both skip the same ids
        step(rom, off) if name in ("farm", "worldmap") else step(rom, digimon, names)


# Where the feet of a Digimon that stands on the ground sit, in pixels below the sprite's origin
# (the median over all of them), and how far above it they must be to count as flying
GROUND = 103
AIR_MIN = 12


def sprites(rom, digimon, names):
    """Battle sprites: a still of the first idle frame (PNG) and the idle, attack and hurt loops (lossless WebP), native size.
    The idle loop is also saved upscaled 2x and 3x (<id>@2x.webp, <id>@3x.webp, pixelscale.soft_scale) for the Digimon page."""
    entries = pak(rom.file("dat/BTCHR.PAK"))
    # Groups follow the character ids from 65 up, skipping the empty ("Undecided") ids; group 0 is the DigiEgg
    real = [i for i in range(65, len(names)) if names[i] not in ("", "Undecided")]
    group = {i: k + 1 for k, i in enumerate(real)}
    sdir = os.path.join(ROOT, "public", "dwdd", "sprite")
    adir = os.path.join(ROOT, "public", "dwdd", "anim")
    os.makedirs(sdir, exist_ok=True)
    os.makedirs(adir, exist_ok=True)
    meta = {}
    for d in digimon:
        g = group[d["id"]] * 5  # group of 5: meta, NCGR, NCLR, NCER, NANR
        if g + 4 >= len(entries) or entries[g + 1][:4] != b"RGCN":
            continue
        tiles, pal = ncgr(entries[g + 1]), nclr(entries[g + 2])
        cells, shift = ncer(entries[g + 3])
        # The loops come in the same order everywhere (idle, attack, hurt); their names don't
        # (wait00/atck00/dmge00, wait01/atck01/dmgh01, or just CellAnime0/1/2)
        seqs = [frames for _, frames in nanr(entries[g + 4])]
        idle = seqs[0]
        box = bounds(cells)  # one box for every sequence, so they line up when switched
        anims = {}
        for k, suffix in enumerate(("", "-attack", "-hurt")):
            seq = seqs[k] if k < len(seqs) else None
            if not seq:
                continue
            frames = [render(cells[c], tiles, pal, shift, box) for c, _ in seq]
            if k == 0:
                # Where the body stands while idle, inside the shared box: the pages size and place
                # the Digimon by it, since the box also holds the reach of the attack
                boxes = [f.getchannel("A").getbbox() for f in frames]
                boxes = [b for b in boxes if b] or [(0, 0, frames[0].width, frames[0].height)]
                body = [min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)]
                frames[0].save(os.path.join(sdir, f"{d['id']}.png"), optimize=True)
            durations = [max(1, round(t * 1000 / 60)) for _, t in seq]
            versions = [("", frames)]
            if k == 0:
                versions += [(f"@{n}x", [soft_scale(f, n) for f in frames]) for n in (2, 3)]
            for tag, fs in versions:
                fs[0].save(os.path.join(adir, f"{d['id']}{suffix}{tag}.webp"), save_all=True, append_images=fs[1:],
                           duration=durations, loop=0, lossless=True, quality=100, method=6, disposal=2)
            anims[suffix.lstrip("-") or "idle"] = True
        meta[d["id"]] = {"w": box[2] - box[0], "h": box[3] - box[1], "body": body, "anims": sorted(anims)}
        # How high it flies: the game draws everyone from the same origin, and most feet land near
        # GROUND below it; those that fly (Calumon, Patamon, Birdramon...) have theirs well above
        air = GROUND - (body[3] + box[1])
        if air >= AIR_MIN:
            meta[d["id"]]["air"] = air
    with open(os.path.join(ROOT, "data", "dist", "dwdd", "sprites.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f)
    print(f"{len(meta)} sprites")


FACE_BASE = 1120  # SPR set of the first face icon; then one per character id from 65, like the battle sprites


def faces(rom, digimon, names):
    """The 32x32 face icon of each Digimon (menus, DigiFarm), native and upscaled 2x (<id>@2x.png)"""
    chr_, pal, cel = (pak(rom.file(f"dat/SPR_{k}.PAK")) for k in ("CHR", "PAL", "CEL"))
    real = [i for i in range(65, len(names)) if names[i] not in ("", "Undecided")]
    face = {i: FACE_BASE + k for k, i in enumerate(real)}
    out = os.path.join(ROOT, "public", "dwdd", "face")
    os.makedirs(out, exist_ok=True)
    n = 0
    for d in digimon:
        s = face[d["id"]]
        cells, shift = ncer(cel[s])
        im = render(cells[0], ncgr(chr_[s]), nclr(pal[s]), shift, bounds(cells[:1]))
        im.save(os.path.join(out, f"{d['id']}.png"), optimize=True)
        soft_scale(im, 2).save(os.path.join(out, f"{d['id']}@2x.png"), optimize=True)
        n += 1
    print(f"{n} faces")


WORLD_ICONS = 442
SKY_PLACES = {"Chaos Brain": 0, "Transfield": 1}  # their cell in WORLD_ICONS
NO_WILD_PLACES = ("SunshineCITY", "DarkmoonCITY", "DigiColiseum")
SKY_END = 88  # the sky ends above the main island


def worldmap(rom, off):
    """The world map (bg/wmap), 512x192, for the Locations page. The game animates a few lines of the
    sky in a colour of their own; still, they are painted sky."""
    def read(n):
        b = rom.file(n)
        return b if b[:4] in (b"RGCN", b"RLCN", b"RCSN") else decompress(b)

    im = nscr(read("dat/bg/wmap.NCGR"), read("dat/bg/wmap.NCLR"), read("dat/bg/wmap.NSCR"))
    im = im.crop((0, 0, 512, 192))
    px = im.load()
    sky = px[0, 0]
    for y in range(96):  # above the sea
        row = [px[x, y] for x in range(512)]
        line = max((c for c in set(row) if c != sky), key=row.count, default=None)
        if line is None or row.count(line) < 200:
            continue
        # the line, and the glints along it (pale pixels with the line next to them)
        for x in range(512):
            near = row[max(0, x - 1)] == line or row[min(511, x + 1)] == line
            if row[x] == line or (row[x] == (255, 255, 205, 255) and near):
                px[x, y] = sky
    # The cities and the Coliseum float in the sky too, but nobody is met there: the Map page leaves
    # them out. Everything drawn that touches their spot (8-connected, not sky) is painted sky.
    a9 = rom.arm9
    places = text_table(a9, off["places"])
    for k in range(21):
        x, y, _, _, place = struct.unpack_from("<5h", a9, off["worldMap"] + k * 0x18)
        if places[place] not in NO_WILD_PLACES:
            continue
        todo = [(x * 8 + dx, y * 8 + dy) for dx in range(-4, 5) for dy in range(-4, 5)]
        while todo:
            px_, py_ = todo.pop()
            if not (0 <= px_ < 512 and 0 <= py_ < SKY_END) or px[px_, py_] == sky:
                continue
            px[px_, py_] = sky
            todo += [(px_ + i, py_ + j) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j]
    # Chaos Brain and Transfield are no island of the map: the game draws them as sprites (SPR set
    # WORLD_ICONS, one cell each, centred on their spot) once they open. Drawn open here.
    chr_, pal, cel = (pak(rom.file(f"dat/SPR_{k}.PAK")) for k in ("CHR", "PAL", "CEL"))
    cells, shift = ncer(cel[WORLD_ICONS])
    tiles, colours = ncgr(chr_[WORLD_ICONS]), nclr(pal[WORLD_ICONS])
    for k in range(21):
        x, y, _, _, place = struct.unpack_from("<5h", a9, off["worldMap"] + k * 0x18)
        if places[place] in SKY_PLACES:
            cell = cells[SKY_PLACES[places[place]]]
            box = bounds([cell])
            icon = render(cell, tiles, colours, shift, box)
            im.alpha_composite(icon, (x * 8 + box[0], y * 8 + box[1]))
    out = os.path.join(ROOT, "public", "dwdd", "map")
    os.makedirs(out, exist_ok=True)
    im.save(os.path.join(out, "world.png"), optimize=True)
    soft_scale(im, 3).save(os.path.join(out, "world@3x.png"), optimize=True)
    print("world map", im.size)


# DigiFarm. Goods: 48-byte records, as many as the names before the farm's other strings
GOODS = 78
RANKS = "SABCD"
# The OBJ shape of a goods sprite (first u16 of its MCHR_ANM entry)
GOOD_SHAPES = {2: (32, 32), 3: (64, 64), 7: (64, 32), 11: (32, 64)}
# Farm memory once fully upgraded, in G (the Basic island starts with 8)
FARM_MEMORY = 32
TERRAINS = 17
FIRST_TERRAIN_PLACE = 58  # "Basic" in the place-name table; the other 16 follow


def farm(rom, off):
    """The DigiFarm builder: every good (memory size in G, rank, sprite), every island and the
    spots goods take, in the order they are set. Writes data/dist/dwdd/farm.json,
    public/dwdd/goods/<id>.png and public/dwdd/farm/<terrain>.png."""
    a9 = rom.arm9
    names = text_table(a9, off["goodsNames"])
    places = text_table(a9, off["places"])
    chr_, pal, anm = (pak(rom.file(f"dat/MCHR_{k}.PAK")) for k in ("CHR", "PAL", "ANM"))
    gdir = os.path.join(ROOT, "public", "dwdd", "goods")
    tdir = os.path.join(ROOT, "public", "dwdd", "farm")
    os.makedirs(gdir, exist_ok=True)
    os.makedirs(tdir, exist_ok=True)

    goods = []
    for k in range(GOODS):
        r = a9[off["goods"] + k * 48:off["goods"] + (k + 1) * 48]
        # The sprite id: its palette is MCHR_PAL[sid], its frames and shape MCHR_CHR/ANM[sid - 16]
        (sid,) = struct.unpack_from("<H", r, 0x18)
        m = sid - 16
        shape, _, px, py = struct.unpack_from("<4H", bytes(anm[m]), 0)
        w, h = GOOD_SHAPES[shape]
        cols = [c + (255,) for c in colors(bytes(pal[sid])[:32])]
        b = bytes(chr_[m])
        frames, size = struct.unpack_from("<II", b, 0)
        tiles = b[8:8 + size]  # the first frame; some goods animate, the page shows them still
        from PIL import Image
        im = Image.new("RGBA", (w, h))
        dots = im.load()
        for t in range(size // 32):
            tx, ty = t % (w // 8), t // (w // 8)
            for y in range(8):
                for x in range(8):
                    v = tiles[t * 32 + y * 4 + x // 2] >> (4 * (x & 1)) & 15
                    if v:
                        dots[tx * 8 + x, ty * 8 + y] = cols[v]
        im.save(os.path.join(gdir, f"{k}.png"), optimize=True)
        # pivot: where the good stands, from the sprite's top left once centred in 64x64
        goods.append({"id": k, "name": names[k], "size": r[2], "rank": RANKS[r[3]], "w": w, "h": h,
                      "pivot": [px - (64 - w) // 2, py - (64 - h)]})

    terrains = []
    for k in range(TERRAINS):
        v = struct.unpack_from("<46H", a9, off["terrains"] + k * 0x5C)
        mid, n = v[1], v[19]
        layers = []
        for layer in "ab":
            c = decompress(rom.file(f"dat/map/{mid}{layer}.c"))[4:]
            p = decompress(rom.file(f"dat/map/{mid}{layer}.p"))[4:]
            sc = decompress(rom.file(f"dat/map/{mid}{layer}.s"))
            w, h = struct.unpack_from("<HH", sc, 0)
            entries = struct.unpack_from(f"<{(w // 8) * (h // 8)}H", sc, 4)
            layers.append(tilemap(entries, w, h, c, 4, colors(p)))
        im = layers[0]
        im.alpha_composite(layers[1])
        im.save(os.path.join(tdir, f"{k}.png"), optimize=True)
        terrains.append({"id": k, "name": places[FIRST_TERRAIN_PLACE + k], "w": im.width, "h": im.height,
                         "digimon": v[2], "spots": [[v[20 + 2 * i], v[21 + 2 * i]] for i in range(n)]})

    with open(os.path.join(ROOT, "data", "dist", "dwdd", "farm.json"), "w", encoding="utf-8") as f:
        json.dump({"memory": FARM_MEMORY, "goods": goods, "terrains": terrains}, f, ensure_ascii=False, indent=1)
    print(f"{len(goods)} goods, {len(terrains)} farm islands")


if __name__ == "__main__":
    main()
