"""Read-only scenery checks on the distributed map, without the regional PBF."""
import gzip
import json
import re
from pathlib import Path

client = Path(__file__).resolve().parents[1] / "pixel-kolkata/dist/client"
data = client / "data"


def read(name):
    return json.loads((data / name).read_bytes())


def inside(x, y, ring):
    hits = 0
    for (a, b), (c, d) in zip(ring, ring[1:]):
        if (b > y) != (d > y) and x < a + (c - a) * (y - b) / (d - b):
            hits += 1
    return hits % 2 == 1


scene = read("scenery.json")
assert scene["meta"]["sha256"] == read("structures.json")["meta"]["sha256"]
assert scene["facades"].keys() <= read("public-realm.json")["fronts"].keys()
places = json.loads((client / "places.json").read_bytes())
for place in places:
    for folder in ("previews", "thumbs"):
        image = (client / folder / (place["id"] + ".webp")).read_bytes()
        assert image[:4] == b"RIFF" and image[8:12] == b"WEBP", place["id"]
tower = next(p for p in places if p["id"] == "w377331085")
assert inside(tower["x"], tower["y"], scene["clock"])
market_sites = {i: (x, y) for i, kind, x, y in scene["features"]
                if kind in ("wholesale", "greens", "bazaar", "barrow")}
for key, kind, style, rings in scene["features"]:
    if kind == "marketGround":
        centre = market_sites[key]
        assert inside(*centre, rings[0]) and not any(inside(*centre, h) for h in rings[1:]), key
    if kind in ("lawn", "marketGround"):
        assert all(len(p) >= 4 and p[0] == p[-1] for p in rings), key
    if kind in ("lawn", "bed", "island", "playground"):
        assert key in scene["gardens"], key

profiles = set(re.findall(r"\b(w\d+):\['", (client / "skyline.js").read_text(encoding="utf8")))
cited = {key for row in read("design-sources.json")["records"] if row["references"] for key in row["ids"]}
assert profiles and profiles <= cited
wanted = {"b": profiles.copy(), "green": set(scene["gardens"]), "pitch": set(scene["sport"])}
for name in set(read("map.json")["files"] + ["wide.dat"]):
    with gzip.open(data / name) as source:
        for kind, feature, _, _ in json.load(source):
            if kind in wanted:
                wanted[kind].discard(feature)
assert not any(wanted.values()), wanted
print(f"PASS  Clock anchor, {len(profiles)} building and site profiles, {len(market_sites)} market sites, "
      f"{len(scene['gardens'])} green areas, {len(scene['sport'])} pitches and {len(places)} preview pairs")
