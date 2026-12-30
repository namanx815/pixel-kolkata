"""Add names, cross sections and traffic direction to the same public OSM ways."""
from pathlib import Path
import gzip, json, osmium as osm

root = Path(__file__).resolve().parents[1]
ids = {int(k[1:]) for k,t,g in map(json.loads, gzip.open(root/'street-source.jsonl.gz'))
       if k[0] == 'w' and t.get('highway') and t.get('bridge')}
src = osm.FileProcessor(str(root/'eastern-zone.osm.pbf'), osm.osm.WAY)
src.with_filter(osm.filter.IdFilter(list(ids)))
fields = set(('bridge:name bridge:name:en bridge:name:bn bridge:structure name name:en name:bn '
              'alt_name old_name oneway lanes highway layer bridge tunnel width').split())
tags = {'w'+str(way.id):{t.k:t.v for t in way.tags if t.k in fields} for way in src}
assert len(tags) == len(ids)
with gzip.open(root/'crossings-source.json.gz','wt',encoding='utf8') as out:
    json.dump(tags,out,ensure_ascii=False)
print(len(tags),'bridge way attributes from the original extract')
