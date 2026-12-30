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
from rom import Rom, blocks, bounds, nanr, nclr, ncer, ncgr, pak, render, text_table

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))

# arm9 offsets (file offset in the ROM minus the arm9 start, 0x4000)
OFFSETS = {
    "A6RE": {  # Dusk (USA)
        "names": 0x1067B0, "moveNames": 0x109CD8, "traits": 0xF4384, "items": 0xF1718,
        "habitats": 0xEF418, "moves": (0xF9578 - 0x4000, 0xFCE04 - 0x4000),
        "armor": 0x8DC0, "dna": (0x8DC0 + 0x2C0, 0x8DC0 + 0xA01C),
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

# Wild encounter tables (dat/ec/eNNN.bin) of the areas one version never opens. The tables sit in
# area order (DWDDRandomizer LOCATION_OFFSETS_TO_NAMES); which areas each version lacks comes from
# its VERSION_EXCLUSIVE_AREA_UNLOCKS, which patches their unlock flags in the world-map table.
AREA_TABLES = {"magnetMine": range(20, 24), "taskCanyon": range(29, 33), "processFactory": range(33, 37)}
MISSING_AREAS = {"dawn": ("magnetMine", "processFactory"), "dusk": ("taskCanyon",)}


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
        skip = {k for a in missing for k in AREA_TABLES[a]}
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

    versions(digimon, encounters(rom, ids), armor, dna)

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
    dump("lookups.json", {"traits": traits, "habitats": habitats})
    print(f"{rom.title}: {len(digimon)} Digimon, {len(moves)} moves, {len(armor)} armor, {len(dna)} DNA")

    if "--no-sprites" not in sys.argv:
        # the full-name table has "" where the short one says "Undecided"; both skip the same ids
        sprites(rom, digimon, names)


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


if __name__ == "__main__":
    main()
