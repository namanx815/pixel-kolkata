"""Offline checks and optional 2:1 previews for a small city extract."""
import argparse
from datetime import date
import json
from math import cos, hypot, isfinite, radians, sqrt
from pathlib import Path
import re
from urllib.parse import urlparse
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[1]
KINDS = {"park": ("Polygon", "MultiPolygon"), "water": ("Polygon", "MultiPolygon"),
         "building": ("Polygon", "MultiPolygon"), "road": ("LineString", "MultiLineString"),
         "landmark": ("Point",)}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def text(obj, key, where):
    value = obj.get(key)
    require(isinstance(value, str) and value.strip(), f"{where} needs {key}")
    return value.strip()


def number(value):
    return type(value) in (int, float) and isfinite(value)


def point(xy, key):
    require(isinstance(xy, list) and len(xy) == 2 and all(map(number, xy)),
            f"{key} needs finite 2D positions")
    require(abs(xy[0]) <= 180 and abs(xy[1]) <= 90, f"{key} outside WGS84 range")
    return tuple(xy)


def parts(geometry, kind, key):
    shape = geometry["type"]
    require(shape in KINDS[kind], f"{key} cannot use {shape} for {kind}")
    coords = geometry["coordinates"]
    if shape == "Point":
        return [[[point(coords, key)]]]
    groups = coords if shape.startswith("Multi") else [coords]
    require(isinstance(groups, list) and groups, f"{key} has empty geometry")
    result = []
    for group in groups:
        rings = [group] if kind == "road" else group
        require(isinstance(rings, list) and rings, f"{key} needs coordinates")
        checked = []
        for ring in rings:
            line = [point(p, key) for p in ring]
            if kind == "road":
                require(len(set(line)) >= 2, f"{key} needs two distinct road positions")
            else:
                require(len(set(line)) >= 3 and line[0] == line[-1], f"{key} needs a closed ring")
            checked.append(line)
        result.append(checked)
    return result


def read_city(folder, demo=False):
    config = json.loads((folder / "city.json").read_text(encoding="utf-8-sig"))
    for field in ("name", "region", "scope"):
        text(config, field, "city.json")
    langs = config["languages"]
    require(isinstance(langs, list) and langs and all(isinstance(tag, str) and
            re.fullmatch(r"[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*", tag) for tag in langs),
            "Specify one or more language tags in city.json")
    require(len(set(tag.lower() for tag in langs)) == len(langs), "Duplicate language tags")
    if config.get("timeZone") is not None:
        text(config, "timeZone", "city.json")
    sources = set()
    for source in config["sources"]:
        key = text(source, "id", "Source")
        require(key not in sources, f"Duplicate source {key}")
        sources.add(key)
        for field in ("label", "license", "attribution"):
            text(source, field, key)
        stamp = text(source, "date", key)
        require(date.fromisoformat(stamp).isoformat() == stamp, f"{key} needs a YYYY-MM-DD date")
        url = urlparse(text(source, "url", key))
        require((url.scheme in {"https", "http"} and url.hostname and not url.username and not url.password)
                or (demo and url.scheme == "demo"), f"{key} needs a public source URL")
    geo = json.loads((folder / "data/map.geojson").read_text(encoding="utf-8-sig"))
    require(geo["type"] == "FeatureCollection" and isinstance(geo["features"], list), "Expected a FeatureCollection")
    records, slugs, landmarks = {}, set(), []
    for row in geo["features"]:
        key = text(row, "id", "Feature")
        require(row["type"] == "Feature" and key not in records, f"Invalid or duplicate feature {key}")
        props = row["properties"]
        kind = text(props, "kind", key)
        require(kind in KINDS, f"{key} has unsupported kind {kind}")
        require(text(props, "source", key) in sources, f"{key} has an unknown source")
        text(props, "ref", key)
        pieces = parts(row["geometry"], kind, key)
        if kind == "landmark":
            text(props["names"], langs[0], key)
            for tag in props["names"]:
                text(props["names"], tag, key)
            slug = props.get("slug", key)
            require(isinstance(slug, str) and slug.strip() and not re.search(r"[\s#/?]", slug)
                    and slug.casefold() not in slugs, f"Invalid or duplicate landmark slug {slug}")
            slugs.add(slug.casefold())
            landmarks.append(key)
        if "heightM" in props:
            require(kind == "building" and number(props["heightM"]) and props["heightM"] > 0
                    and props.get("heightBasis") in ("measured", "estimated", "illustrative"),
                    f"{key} needs a positive building height and a heightBasis")
        records[key] = (props, pieces)
    require(landmarks, "Add at least one verified landmark")
    for key in landmarks:
        props = records[key][0]
        if "footprint" in props:
            ref = props["footprint"]
            require(ref in records and records[ref][0]["kind"] == "building", f"{key} needs a valid footprint ID")
    return config, records, landmarks


def render(config, records, landmarks, demo, interactive=False):
    points = [p for _, pieces in records.values() for poly in pieces for line in poly for p in line]
    longitudes, latitudes = zip(*points)
    mid = lambda items: (min(items) + max(items)) / 2
    lon, lat = mid(longitudes), mid(latitudes)
    require(max(longitudes) - min(longitudes) < 180 and abs(lat) < 85,
            "Use a suitable projected CRS for this location")
    metres = radians(1) * 6371008.8
    def project(p):
        east, south = (p[0] - lon) * metres * cos(radians(lat)), (lat - p[1]) * metres
        return (east + south) / sqrt(2), (south - east) / (2 * sqrt(2))
    us, vs = zip(*map(project, points))
    centre_u, centre_v = mid(us), mid(vs)
    w, h = max(us) - min(us), max(vs) - min(vs)
    require(hypot(w, h * 2) < 100000, "Choose a smaller neighbourhood for the local projection")
    rise = max(p.get("heightM", 0) for p, _ in records.values())
    scale = min(1020 / max(w, 1), 520 / max(h + rise, 1))
    def xy(p, lift=0):
        u, v = project(p)
        return 600 + (u - centre_u) * scale, 395 + (v - centre_v + rise/2 - lift) * scale
    def path(rings, lift=0, close=True):
        return " ".join("M" + " L".join("%.2f,%.2f" % xy(p, lift) for p in ring) +
                        (" Z" if close else "") for ring in rings)

    label = "FICTIONAL DEMO" if demo else "LOCAL ALIGNMENT CHECK"
    name = escape(config["name"])
    bottom = 765 + (len(landmarks)-1)//3*26
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 {bottom+18}" width="1200" height="{bottom+18}">',
           f'<title>{name} · {label}</title>',
           f'<rect width="1200" height="{bottom+18}" fill="#f6f1df"/>',
           '<g font-family="sans-serif" fill="#193534">',
           f'<text x="48" y="59" font-size="32" font-weight="bold">{name}</text>',
           f'<text x="1152" y="56" text-anchor="end" font-size="15" letter-spacing="2">{label}</text>',
           '<path d="M48 88 H1152 M48 695 H1152" stroke="#abbeb3"/>']
    if interactive:
        out = []
    ordered = sorted(records.values(), key=lambda r: max(project(p)[1] for poly in r[1] for ring in poly for p in ring))
    courtyard = 0
    for layer in ("park", "water", "road", "building"):
        if layer == "road":
            roads = " ".join(path(poly, close=False) for props, pieces in ordered
                             if props["kind"] == layer for poly in pieces)
            if roads:
                for width, color in [(13, "#fffaf0"), (9, "#637073")]:
                    out.append(f'<path d="{roads}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linejoin="round"/>')
            continue
        for props, pieces in ordered:
            if props["kind"] != layer:
                continue
            for poly in pieces:
                height = props.get("heightM", 0)
                if height:
                    for index, ring in enumerate(poly):
                        # Winding may vary between sources. Only draw walls facing the viewer.
                        screen = list(map(xy, ring))
                        area = sum(a[0]*b[1] - b[0]*a[1] for a,b in zip(screen, screen[1:]))
                        if index:
                            area = -area
                            courtyard += 1
                            hole = path([ring], height)
                            out.append(f'<clipPath id="court{courtyard}"><path d="{hole}"/></clipPath>'
                                       f'<g clip-path="url(#court{courtyard})"><path d="{hole}" fill="#f6f1df"/>')
                        for a, b in zip(ring, ring[1:]):
                            dx, dy = xy(b)[0] - xy(a)[0], xy(b)[1] - xy(a)[1]
                            if dx * area >= 0:
                                continue
                            side = " ".join("%.2f,%.2f" % p for p in (xy(a), xy(b), xy(b,height), xy(a,height)))
                            color = "#bd7259" if dx * dy < 0 else "#d9976f"
                            out.append(f'<polygon points="{side}" fill="{color}" stroke="#965642" stroke-width=".65"/>')
                        if index:
                            out.append('</g>')
                fill = {"park":"#99c985", "water":"#52bfbd", "building":"#f5c47f"}[layer]
                out.append(f'<path d="{path(poly,height)}" fill-rule="evenodd" fill="{fill}" stroke="#244944" stroke-width="1.3"/>')
    pins = []
    for i, key in enumerate(landmarks, 1):
        props, pieces = records[key]
        rise_at_pin = records[props["footprint"]][0].get("heightM", 0) if "footprint" in props else 0
        x, y = xy(pieces[0][0][0], rise_at_pin)
        if interactive:
            pins.append({"x": x, "y": y, "names": props["names"], "slug": props.get("slug", key)})
            continue
        title = escape(props["names"][config["languages"][0]])
        out.append(f'<g transform="translate({x:.2f} {y:.2f})"><title>{title}</title>'
                   '<path d="M0 0 V-24" stroke="#193534" stroke-width="3"/>'
                   '<circle cy="-28" r="16" fill="#193534" stroke="#fff" stroke-width="2"/>'
                   f'<text y="-22" fill="#fff" font-size="16" text-anchor="middle">{i}</text></g>')
        out.append(f'<text x="{48 + (i-1)%3*372}" y="{732 + (i-1)//3*26}" font-size="17">{i:02}  {title}</text>')
    credit = escape(" · ".join(s["attribution"] for s in config["sources"]))
    if interactive:
        template = Path(__file__).with_name("preview.html.in").read_text(encoding="utf-8")
        data = json.dumps({"languages": config["languages"], "pins": pins}).replace("<", r"\u003c")
        content = {"NAME": name, "LABEL": label, "MAP": "\n".join(out), "CREDIT": credit, "DATA": data}
        return re.sub(r"@@([A-Z]+)@@", lambda m: content[m.group(1)], template)
    out.extend([f'<text x="48" y="{bottom}" font-size="13">{credit}</text>', '</g></svg>'])
    return "\n".join(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--demo", action="store_true", help="Use only the bundled fictional example")
    parser.add_argument("--svg", type=Path, help="Write a new SVG alignment drawing")
    parser.add_argument("--html", type=Path, help="Write a new self-contained interactive preview")
    args = parser.parse_args()
    folder = ROOT / "examples/demo" if args.demo else ROOT
    try:
        config, records, landmarks = read_city(folder, args.demo)
        for target, ext in [(args.svg, ".svg"), (args.html, ".html")]:
            if not target:
                continue
            require(target.suffix.lower() == ext, f"The output path must end in {ext}")
            artwork = render(config, records, landmarks, args.demo, interactive=ext == ".html")
            with target.open("x", encoding="utf-8", newline="\n") as output:
                output.write(artwork)
    except (OSError, ValueError, KeyError, TypeError, AttributeError, OverflowError) as error:
        parser.error(f"Check city.json and data/map.geojson or the output file. {error}")
    print("DEMO" if args.demo else "LOCAL", config["name"], len(records), "features,", len(landmarks), "landmarks. Structural checks passed.")


if __name__ == "__main__":
    main()
