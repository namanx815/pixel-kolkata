import osmium as osm
import json
from collections import Counter

# Local metres in an equirectangular frame. Positive Y is south.
west, south, east, north = 88.255, 22.44, 88.505, 22.68
def inside(point):
    return point.valid() and west <= point.lon <= east and south <= point.lat <= north

def project(loc):
    return round((loc.lon - 88.38)*102840), round((22.56 - loc.lat)*110740)

keys = 'building highway railway natural landuse leisure place name waterway aeroway amenity tourism'.split()
proc = osm.FileProcessor("eastern-zone.osm.pbf").with_locations().with_areas()
proc.with_filter(osm.filter.KeyFilter(*keys))
totals = Counter()
keep = set(keys + ['name:en','name:bn','height','building:levels','bridge','tunnel','water','station','shop','office','historic','religion','alt_name','sport'])
with open("kolkata-source.jsonl", "w", encoding="utf-8") as out:
    for item in proc:
        if item.is_node():
            if not inside(item.location) or not ('name' in item.tags or 'name:en' in item.tags):
                continue
            coords = [project(item.location)]
            key = 'n'
        elif item.is_way():
            if len(item.nodes)<2 or not inside(item.nodes[0].location):
                continue
            coords = [project(n.location) for n in item.nodes if n.location.valid()]
            key = 'w'
        elif item.is_area() and not item.from_way():
            key = 'r'
            coords = []
            for ring in item.outer_rings():
                if any(inside(n.location) for n in list(ring)[::10]):
                    coords.append([project(n.location) for n in ring if n.location.valid()])
            if not coords:
                continue
        else:
            continue
        tags = {t.k:t.v for t in item.tags if t.k in keep}
        ident = key+str(item.orig_id() if key=='r' else item.id)
        if key != 'r':
            coords = [coords]
        for line in coords:
            out.write(json.dumps([ident, tags, line],ensure_ascii=False,separators=(',',':'))+'\n')
        totals[key] += 1
        if sum(totals.values())%50000==0:
            print(totals,flush=True)
print(totals)
