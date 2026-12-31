"""Build the road-report area from OSM r20023037, clipped to the published map."""
from pathlib import Path
import base64, gzip
from PIL import Image,ImageDraw
import json, osmium as osm
from shapely import LineString, Polygon, box
from shapely.ops import linemerge
root=Path(__file__).resolve().parents[1]
pbf=str(root/'eastern-zone.osm.pbf')
ids=set()
for r in osm.FileProcessor(pbf,osm.osm.RELATION).with_filter(osm.filter.IdFilter([20023037])):
    assert r.tags.get('name')=='Greater Kolkata'
    assert all(m.role=='outer' and m.type=='w' for m in r.members)
    ids.update(m.ref for m in r.members)
segments=[]
for w in osm.FileProcessor(pbf,osm.osm.NODE|osm.osm.WAY).with_locations().with_filter(osm.filter.EntityFilter(osm.osm.WAY)).with_filter(osm.filter.IdFilter(list(ids))):
    segments.append(LineString([((n.lon-88.38)*102840,(22.56-n.lat)*110740) for n in w.nodes]))
assert len(segments)==len(ids)
ring=linemerge(segments)
assert ring.geom_type=='LineString' and ring.is_closed
area=Polygon(ring).buffer(0).intersection(box(-12000,-12000,12000,12000)).simplify(8)
assert area.geom_type=='Polygon' and not area.interiors
points=[[round(x),round(y)] for x,y in area.exterior.coords]
print('Greater Kolkata · OSM r20023037',len(points),'points,',round(area.area/1e6),'square km')
data=root/'pixel-kolkata/dist/client/data'
roads=Image.new('1',(1200,1200))
draw=ImageDraw.Draw(roads)
for name in json.loads((data/'map.json').read_bytes())['files']+['wide.dat']:
    for kind,key,flag,xy in json.load(gzip.open(data/name)):
        if kind in ('avenue','street','lane'):
            draw.line([((x+12000)//20,(y+12000)//20) for x,y in zip(xy[::2],xy[1::2])],fill=1,width=3)
payload=base64.b64encode(gzip.compress(roads.tobytes(),mtime=0)).decode()
(root/'pixel-kolkata/worker/area.js').write_text('// © OpenStreetMap contributors · ODbL 1.0 · r20023037 clipped to map, simplified 8 m\nexport const ring='+json.dumps(points,separators=(',',':'))+';\nexport const network="'+payload+'";\n',encoding='utf8')
