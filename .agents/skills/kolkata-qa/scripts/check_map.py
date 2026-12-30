"""Read-only checks for Pixel Kolkata's local map assets. No dependencies or network."""
import gzip
import json
import math
from pathlib import Path
import re
import struct
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[4]
CLIENT = ROOT / "pixel-kolkata" / "dist" / "client"
DATA = CLIENT / "data"


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def read(path):
    raw = path.read_bytes()
    if path.suffix == ".dat":
        raw = gzip.decompress(raw)
    return json.loads(raw)


def check_places():
    places = read(CLIENT / "places.json")
    features = read(DATA / "places.geojson")["features"]
    by_id = {f["id"]: f for f in features}
    require(bool(places) and len(places) == len(features) == len(by_id), "Check featured place IDs and count")
    slugs, ids = set(), set()
    for p in places:
        key = p["id"]
        require(re.fullmatch(r"[nwr]\d+", key) and key not in ids, f"Invalid or duplicate ID {key}")
        ids.add(key)
        for field in ("name", "bn", "category", "categoryBn", "note", "noteBn", "source"):
            require(p.get(field, "").strip(), f"{key} lacks {field}")
        address = urlparse(p["source"])
        require(address.scheme in ("http", "https") and address.netloc, f"{key} has an invalid note link")
        slug = re.sub(r"[^a-z0-9]+", "-", re.sub(r"[.’']", "", p["name"].lower())).rstrip("-")
        require(slug and slug not in slugs, f"Invalid or duplicate hash for {key}")
        slugs.add(slug)
        require(key in by_id and p["name"] == by_id[key]["properties"]["name"], f"{key} differs from GeoJSON")
        x, y = p["x"], p["y"]
        require(max(abs(x), abs(y)) <= 12000 and p["z"] > 0, f"{key} out of range")
        lon, lat = by_id[key]["geometry"]["coordinates"]
        offset = math.hypot((lon - 88.38) * 102840 - x, (22.56 - lat) * 110740 - y)
        require(offset < 1, f"{key} differs from GeoJSON by {offset:.1f} metres")
        preview = (CLIENT / "previews" / (key + ".webp")).read_bytes()
        require(preview[:4] == b"RIFF" and preview[8:12] == b"WEBP", f"{key} preview is not WebP")
    print(f"PASS  {len(ids)} bilingual places, map links, matching GeoJSON coordinates and preview headers")


def check_map():
    paths = set(read(DATA / "map.json")["files"]) | {"wide.dat", "search.dat", "metro.dat"}
    for name in sorted(paths):
        require(Path(name).name == name and name.endswith(".dat"), f"Unexpected data path {name}")
        rows = read(DATA / name)
        require(isinstance(rows, list), f"{name} should hold a JSON array")
        if name == "metro.dat":
            require(len(rows) == 2 and all(isinstance(r, list) for r in rows), "Check metro tracks and stops")
        elif name != "search.dat":
            for kind, key, height, coords in rows:
                require(len(coords) >= 4 and len(coords) % 2 == 0, f"Malformed geometry for {key} in {name}")
    print(f"PASS  {len(paths)} gzip data files decoded, geometry coordinate pairs checked")


def check_models():
    models = CLIENT / "models"
    binaries = sorted(models.glob("*.dat"))
    require({"victoria", "bbd-bagh"} <= {p.stem for p in binaries}, "Expected both landmark models")
    for path in binaries:
        raw = gzip.decompress(path.read_bytes())
        magic, version, length, size, kind = struct.unpack_from("<4sIII4s", raw)
        require((magic, version, length, kind) == (b"glTF", 2, len(raw), b"JSON"), f"Invalid GLB header in {path.name}")
        scene = json.loads(raw[20:20 + size])
        require(scene.get("meshes") and scene.get("materials"), f"{path.name} needs meshes and materials")
        points = read(models / (path.stem + "-lights.json"))
        require(points and all(len(pt) == 2 and all(map(math.isfinite, pt)) for pt in points), f"Invalid lamp positions for {path.stem}")
        png = models / (path.stem + "-3d.png")
        require(png.read_bytes()[:8] == b"\x89PNG\r\n\x1a\n", f"Check fallback render for {path.stem}")
        print(f"PASS  {path.stem} GLB, {len(points)} lamp positions and PNG header")


if __name__ == "__main__":
    check_places()
    check_map()
    check_models()
