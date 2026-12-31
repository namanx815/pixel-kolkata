"""Collect mapped public landscape and building details, in Kolkata map metres."""
import gzip, json, osmium as osm
from pathlib import Path
base = Path(__file__).resolve().parents[1]
keys = set('name name:en name:bn alt_name building building:levels building:material building:colour roof:shape roof:colour roof:levels height man_made tower:type place leisure garden:type landuse natural genus species highway sport waterway barrier amenity tourism artwork_type historic memorial monument shop produce office surface building:part building:use'.split())
wanted = {'leisure':{'garden','park','playground','pitch','recreation_ground','fitness_station','track'},
          'landuse':{'flowerbed','orchard','plant_nursery','village_green'},
          'natural':{'tree','tree_row','shrubbery'},'barrier':{'hedge','planter'},
          'man_made':{'tower','obelisk','flagpole','sculpture'},'amenity':{'clock','marketplace','shelter'},
          'tourism':{'artwork'},'historic':{'memorial','monument','wayside_shrine'},
          'shop':{'greengrocer','vegetable','fruit','fruit_and_vegetable','farm','flowers','florist'}}
def local(p):
    return p.valid() and 88.258<p.lon<88.502 and 22.447<p.lat<22.673
def xy(p):
    return [round((p.lon-88.38)*102840,1),round((22.56-p.lat)*110740,1)]
proc=osm.FileProcessor(str(base/'eastern-zone.osm.pbf'),osm.osm.NODE|osm.osm.WAY).with_locations()
proc.with_filter(osm.filter.KeyFilter(*wanted,'building','building:part','office'))
with gzip.open(base/'scenery-source.jsonl.gz','wt',encoding='utf8') as f:
    for o in proc:
        if o.is_node():
            if not local(o.location):continue
            key,coords='n'+str(o.id),[xy(o.location)]
        else:
            if len(o.nodes)<2 or not local(o.nodes[0].location):continue
            key,coords='w'+str(o.id),[xy(n.location) for n in o.nodes if n.location.valid()]
        t={v.k:v.v for v in o.tags if v.k in keys}
        if not coords:continue
        if key!='w211860847' and not any(t.get(k) in v for k,v in wanted.items()) and not (('building' in t or 'building:part' in t) and (t.get('building') not in ('yes','house','residential') or t.keys() & {'building:levels','height','name','name:en','roof:shape','building:colour','building:material'})) and 'office' not in t:continue
        print(json.dumps([key,t,coords],ensure_ascii=False,separators=(',',':')),file=f)
