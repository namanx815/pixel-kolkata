"""Extract civilian airfield and sports geometry from the same dated OSM PBF."""
import gzip
import json
from pathlib import Path
import osmium as osm

base = Path(__file__).resolve().parents[1]
fields = 'name name:en aeroway ref width landuse natural sport leisure golf building building:part roof:shape height amenity highway tourism water man_made'.split()
windows = [(4260,9000,-14600,-8150), (2460,3490,-1420,-520),
           (-4180,-3060,-600,380),(-4650,-1920,6550,8600),
           (3260,4290,-3470,-2460),(-3030,-2420,4320,4850),
           (-3950,-3180,1080,2100),(-1920,-1400,2650,3170),
           (8100,9700,-5650,-3870),(3880,4700,-1560,-840)]
def xy(p):
    return [round((p.lon-88.38)*102840,1),round((22.56-p.lat)*110740,1)]
def local(p):
    if not p.valid() or not 88.32 < p.lon < 88.485 or not 22.48 < p.lat < 22.7:
        return False
    x,y = xy(p)
    return any(l < x < r and t < y < b for l,r,t,b in windows)
stream = osm.FileProcessor(str(base/'eastern-zone.osm.pbf'),osm.osm.NODE|osm.osm.WAY).with_locations()
stream.with_filter(osm.filter.KeyFilter(*fields[2:]))
with gzip.open(base/'venues-source.jsonl.gz','wt',encoding='utf8') as dest:
    for o in stream:
        node=o.is_node()
        if not node and len(o.nodes)<2:continue
        loc=o.location if node else o.nodes[0].location
        if not local(loc) and (node or o.id != 64689452):continue
        tags={p.k:p.v for p in o.tags if p.k in fields}
        if node and not ('aeroway' in tags or 'golf' in tags or tags.get('amenity')=='fountain' or tags.get('man_made')=='tower'):continue
        coords=[xy(loc)] if node else [xy(n.location) for n in o.nodes if n.location.valid()]
        if coords:print(json.dumps([('n' if node else 'w')+str(o.id),tags,coords],ensure_ascii=False,separators=(',',':')),file=dest)
