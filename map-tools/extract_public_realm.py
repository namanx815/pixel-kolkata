"""Keep street assets with feature IDs, without contact or owner information."""
from pathlib import Path
import osmium as osm, gzip,json,collections
base=Path(__file__).resolve().parents[1]
pbf=base/'eastern-zone.osm.pbf'
counts=collections.Counter()
classes={'highway':{'street_lamp','crossing','traffic_signals','traffic_island','mini_roundabout','street_light','bus_stop'},
 'barrier':{'jersey_barrier','median','divider','traffic_island','bollard','kerb','guard_rail'},
 'historic':{'memorial','monument','wayside_shrine','wayside_cross'},
 'man_made':{'street_lamp','statue','obelisk','tower','flagpole'},
 'amenity':{'fountain','clock','drinking_water','bench','shelter'},
 'tourism':{'artwork'},'traffic_calming':{'island','choker'},
 'junction':{'roundabout'},'divider':{'yes','raised','concrete','kerb','median'}}
focus={'motorway','trunk','primary','secondary','tertiary','primary_link','secondary_link'}
def xy(p):return [round((p.lon-88.38)*102840,1),round((22.56-p.lat)*110740,1)]
def local(p):return p.valid() and 88.255<p.lon<88.505 and 22.44<p.lat<22.68
fields='name name:en name:bn highway lit surface lanes oneway divider median crossing crossing:island barrier direction traffic_signals:direction historic memorial artwork_type amenity man_made tower:type junction bridge tunnel layer material traffic_calming tourism inscription:bn height'.split()
proc=osm.FileProcessor(str(pbf),osm.osm.NODE|osm.osm.WAY).with_locations()
proc.with_filter(osm.filter.KeyFilter(*classes.keys()))
with gzip.open(base/'public-realm-source.jsonl.gz','wt',encoding='utf8') as f:
    for o in proc:
        if o.is_node():
            if not local(o.location):continue
            key,coords='n'+str(o.id),[xy(o.location)]
        else:
            if len(o.nodes)<2 or not local(o.nodes[0].location):continue
            key,coords='w'+str(o.id),[xy(n.location) for n in o.nodes if n.location.valid()]
        tags={t.k:t.v for t in o.tags if t.k in fields}
        kind=next((tags[k] for k,v in classes.items() if tags.get(k) in v),None)
        if not kind and (tags.get('highway') in focus or tags.get('lit')=='yes' and tags.get('highway')):kind='artery'
        if kind:
            counts[kind]+=1
            print(json.dumps([key,kind,tags,coords],ensure_ascii=False,separators=(',',':')),file=f)
print(counts)
