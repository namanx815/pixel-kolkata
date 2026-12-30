"""Compare hero art and map focus with the existing December 2026 OpenStreetMap extract."""
from pathlib import Path
import json, gzip, math
from shapely.geometry import Point, Polygon, LineString
from shapely.affinity import affine_transform
root=Path(__file__).resolve().parents[1]/'pixel-kolkata'/'dist'/'client'
data=root/'data'
places=json.loads((root/'places.json').read_bytes())
ids={p['id']:p for p in places}
read=lambda path:json.loads(gzip.decompress(path.read_bytes()))
search=read(data/'search.dat')
names={r[4]:r[:4] for r in search}
geos={}
for path in sorted(data.glob('*.dat')):
    if path.stem in ['metro','search']: continue
    for kind,key,h,coords in read(path):
        if key not in ids and key not in ('r3501020','r2425698'): continue
        line=list(zip(coords[::2],coords[1::2]))
        g=Polygon(line).buffer(0) if line[0]==line[-1] else LineString(line)
        geos[key]=g
        a=math.sqrt(.5)
        x0,y0,x1,y1=affine_transform(g,[a,a,-a*.5,a*.5,0,0]).bounds
        print(key,kind,names.get(key), 'xy',g.bounds,'iso',round(x1-x0),round(y1-y0),'centroid',round(g.centroid.x),round(g.centroid.y), 'd',round(g.distance(Point(ids[key]['x'],ids[key]['y'])),1) if key in ids else '-')
for key in ids.keys()-geos.keys():print(key,ids[key]['name'],names.get(key))
for row in search:
    if any(x in row[0].lower() for x in ('kalighat kali','victoria memorial','eden gardens','dakshineswar kali','jorasanko thakur','belur math','science city','prinsep ghat','marble palace','howrah bridge','biswa bangla gate','new market','st. paul\'s cathe','park street','writers\u2019 building','college street')) and row[1]!='bus_stop':
        print(row[:5])
