"""Extract use tags, site polygons and structure evidence from a Geofabrik eastern-zone PBF."""
from pathlib import Path
import gzip, hashlib, json
import osmium as osm

root = Path(__file__).resolve().parents[1]
pbf = root / "eastern-zone.osm.pbf"
source = root / "facilities-source.jsonl.gz"
tags = {
    "amenity": "hospital clinic fuel school college university cinema marketplace police fire_station",
    "healthcare": "hospital clinic",
    "shop": "mall department_store supermarket",
    "building": "hospital clinic school university college retail commercial office hotel church mosque temple roof train_station transportation industrial warehouse apartments residential public supermarket cathedral",
    "tourism": "hotel museum",
    "railway": "station",
    "building:part": "yes retail hospital commercial apartments office roof",
}
keys = {"name","name:en","name:bn","building","building:part","roof:shape","roof:colour","building:colour",
        "building:levels","height","min_height","building:min_level","brand","station","public_transport"} | set(tags)
filters = [(k,v) for k,vs in tags.items() for v in vs.split()]
reader = osm.io.Reader(str(pbf))
stamp = reader.header().get("osmosis_replication_timestamp")
reader.close()
proc = osm.FileProcessor(str(pbf)).with_locations().with_areas()
proc.with_filter(osm.filter.TagFilter(*filters))
def local(pt):
    return round((pt.lon-88.38)*102840), round((22.56-pt.lat)*110740)
def inside(pt):
    return pt.valid() and 88.255<=pt.lon<=88.505 and 22.44<=pt.lat<=22.68
n=0
with gzip.open(source,"wt",encoding="utf-8",compresslevel=3) as out, pbf.open("rb") as raw:
    print(json.dumps({"snapshot":stamp,"sha256":hashlib.file_digest(raw,"sha256").hexdigest()}),file=out)
    for obj in proc:
        if obj.is_node():
            if not inside(obj.location):continue
            key, rings = "n"+str(obj.id), [[[local(obj.location)]]]
        elif obj.is_way():
            if len(obj.nodes)<4 or not obj.is_closed() or not inside(obj.nodes[0].location):continue
            key, rings = "w"+str(obj.id), [[[local(p.location) for p in obj.nodes if p.location.valid()]]]
        elif obj.is_area() and not obj.from_way():
            key, rings = "r"+str(obj.orig_id()), []
            for outer in obj.outer_rings():
                if inside(outer[0].location):
                    rings.append([[local(p.location) for p in ring] for ring in [outer,*obj.inner_rings(outer)]])
        else:continue
        data = {t.k:t.v for t in obj.tags if t.k in keys}
        for geom in rings:
            print(json.dumps([key,data,geom],separators=(",",":"),ensure_ascii=False),file=out)
            n+=1
print(stamp,n,"tagged records")
