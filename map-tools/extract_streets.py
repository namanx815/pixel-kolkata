"""Keep public shop tags, metro elevation and bridge attributes for the local art pass."""
import gzip, json, osmium as osm
from pathlib import Path
base=Path(__file__).resolve().parents[1]
pbf=base/'eastern-zone.osm.pbf'
proc=osm.FileProcessor(str(pbf),osm.osm.NODE|osm.osm.WAY).with_locations()
proc.with_filter(osm.filter.KeyFilter('shop','railway','bridge','amenity','public_transport'))
keys='name name:en name:bn railway subway bridge layer location level covered tunnel embankment cutting station highway shop amenity public_transport building'.split()
def xy(p):
    return round((p.lon-88.38)*102840),round((22.56-p.lat)*110740)
def local(p):return p.valid() and 88.255<p.lon<88.505 and 22.44<p.lat<22.68
count=0
with gzip.open(base/'street-source.jsonl.gz','wt',encoding='utf8') as target:
    for obj in proc:
        t=obj.tags
        if not (t.get('shop') or t.get('railway') in ('subway','platform','station','subway_entrance') or t.get('bridge') or t.get('amenity') in ('cafe','fast_food','restaurant','pharmacy','marketplace','food_court','bus_station')):continue
        if obj.is_node():
            if not local(obj.location):continue
            key,coord='n'+str(obj.id),[xy(obj.location)]
        else:
            if len(obj.nodes)<2 or not local(obj.nodes[0].location):continue
            key,coord='w'+str(obj.id),[xy(n.location) for n in obj.nodes if n.location.valid()]
        tags={tag.k:tag.v for tag in t if tag.k in keys}
        print(json.dumps([key,tags,coord],separators=(',',':'),ensure_ascii=False),file=target)
        count+=1
print(count)
