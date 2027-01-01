"""Build enhanced map geometry from the retained OSM snapshot, in local metres."""
import gzip, hashlib, json, math
from pathlib import Path
from collections import Counter
from shapely import Point, Polygon, LineString, box
from shapely.ops import nearest_points

root = Path(__file__).resolve().parents[1]
data = root/'pixel-kolkata/dist/client/data'
manifest = json.loads((data/'structures.json').read_bytes())['meta']
with (root/'eastern-zone.osm.pbf').open('rb') as f:
    assert hashlib.file_digest(f, 'sha256').hexdigest() == manifest['sha256']
rows = {i:(t,p) for i,t,p in map(json.loads, gzip.open(root/'venues-source.jsonl.gz'))}
def ring(i):
    pts = rows[i][1]
    assert pts[0] == pts[-1], i
    return pts
def point(p):
    return [round(p.x,1),round(p.y,1)]
def coords(line):
    return [[round(x,1),round(y,1)] for x,y in line.coords]
def centre(i):
    return point(Polygon(ring(i)).centroid)
def item(i, tags, p):
    return dict(id=i, ref=tags.get('ref',''), path=p)
arena = []
for i,field,colours in [('w28223030','w28223028',[]),('w657521034','w102784453',['#8b3349','#246e53']),
        ('w623549475','w102784455',['#c63e2d','#ffd250']),('w102784456','w654688138',['#334155','#f3ebe0'])]:
    shell = Polygon(ring(i)).buffer(0)
    pitch = Polygon(ring(field)).minimum_rotated_rectangle
    assert shell.covers(pitch.centroid)
    bowl = not colours
    lamps = []
    if bowl:
        # Stadium floodlights follow the canopy, not detached towers.
        x,y = centre(i)
        lamps = [[round(x+(u-x)*.826,2),round(y+(v-y)*.826,2)] for u,v in ring(i)[:-1]]
    arena.append(dict(id=i, pitch=field, ring=ring(i), field=coords(pitch.exterior), center=centre(i),
                      colors=colours, bowl=bowl, lamps=lamps))
air = Polygon(ring('w64689452')).buffer(0)
airport=dict(id='w64689452', boundary=ring('w64689452'), strips=[], taxis=[], aprons=[], bridges=[], terminals=[], stands=[], north=[], tower=None)
for i,(t,p) in rows.items():
    k = t.get('aeroway')
    if not k or not air.buffer(12).contains(Point(p[0])):continue
    rec = item(i,t,p)
    if k=='runway':airport['strips'].append(rec)
    if k=='taxiway':
        rec['width']=min(55,max(15,float(t.get('width','23').split()[0])))
        airport['taxis'].append(rec)
    if k=='apron':airport['aprons'].append(rec)
    if k=='jet_bridge':airport['bridges'].append(rec)
    if k=='terminal':airport['terminals'].append(rec)
    if k=='tower':airport['tower']=rec
terminals=[Polygon(a['path']).buffer(0) for a in airport['terminals']]
apron=Polygon(ring('w52154579')).buffer(0)
for i,(t,p) in rows.items():
    if t.get('aeroway')!='parking_position' or len(p)!=1:continue
    ref=t.get('ref','').replace('Bay ','')
    if ref not in ['46','48AB','49AB','50','51','52','53','54','55','56','57','58','59','60','61','62','63']:continue
    loc=Point(p[0])
    if not apron.covers(loc):continue
    facade=min(terminals,key=lambda f:loc.distance(f))
    dest=nearest_points(loc,facade)[1]
    if loc.distance(dest)<12 or loc.distance(dest)>110:continue
    airport['stands'].append(dict(id=i,ref=ref,at=p[0],facing=point(dest)))
# The original square ends mid-runway. Add context only in the adjoining window.
extra=box(4450,-13900,8800,-12000)
for i,(t,p) in rows.items():
    if len(p)<2 or p[0][1]>-11700 or not extra.intersects(LineString(p)):continue
    k='road' if t.get('highway') in ('primary','secondary','tertiary','trunk','residential','unclassified','motorway') else 'water' if t.get('natural')=='water' else 'green' if t.get('landuse') in ('grass','forest','meadow') else 'b' if t.get('building') else None
    if not k:continue
    if k!='road' and (len(p)<4 or p[0]!=p[-1]):continue
    if k=='b' and Polygon(p).area<185:continue
    airport['north'].append([i,k,coords(LineString(p).simplify(1.8))])
parks=[]
regions = {i:Polygon(ring(i)).buffer(0) for i in ['w30990628','w31295382','w162339433','w469883540','w469886608','w35875337','w1553210364']}
for i,(t,p) in rows.items():
    k=t.get('golf') or ('fountain' if t.get('amenity')=='fountain' else None)
    if i=='w121988216': k='cricket'
    if i=='w1553210363': k='pool'
    if k not in ('fairway','hole','tee','bunker','green','pin','water_hazard','fountain','cricket','pool'):continue
    parent=next((key for key,g in regions.items() if g.covers(Point(p[0]))),None)
    if parent is None and k=='fountain' and -4200<p[0][0]<-3000 and -620<p[0][1]<2010:parent='public'
    if parent is None:continue
    if k=='fountain' and len(p)>1:
        if p[0]!=p[-1]:continue
        p=[centre(i)]
    parks.append([i,k,p,parent])
# Retain the shapes of mapped island and garden walks for clipped path borders.
for i,(t,p) in rows.items():
    if not -4100<p[0][0]<4200 or not -3400<p[0][1]<4850:continue
    if t.get('highway') not in ('footway','path','pedestrian') or len(p)<2:continue
    for key in ['w162339433','w469883540','w469886608','w35875337']:
        if regions[key].covers(Point(p[len(p)//2])):
            parks.append([i,'walk',p,key]);break
meta={k:manifest[k] for k in ['attribution','licence','snapshot','sha256','source']}
meta['method']='Airport perimeter and aviation geometry, pitches, park walks and golf features use OpenStreetMap. The airport edge extends beyond the original northern map boundary. Lights, architectural details, seating, player positions and simulated aircraft are illustrations. The adjoining DKS compound is interpreted as an open sports campus with estimated court and clubhouse layouts. Live positions come from a separate time-limited feed. Unsuitable for flight planning or navigation.'
# Retain road IDs for testing and a compact, simplified atlas for night lighting.
air_ids = {i for i,(t,p) in rows.items() if t.get('aeroway') in ('runway','taxiway')}
arteries = {}
for name in sorted(set(json.loads((data/'map.json').read_bytes())['files']) | {'wide.dat'}):
    with gzip.open(data/name) as stream:
        for kind,i,h,xy in json.load(stream):
            if kind!='avenue' or i in air_ids or i in arteries:continue
            path=LineString(zip(xy[::2],xy[1::2]))
            if path.length<72:continue
            arteries[i]=[[round(x),round(y)] for x,y in path.simplify(8).coords]
(data/'arteries.json').write_text(json.dumps(arteries,separators=(',',':')),encoding='utf8')
props={i:ring(i) for i in ('w35875337','w118514018','w469883540','w162339433','w30990628','w31295382')}
info=dict(meta=meta,airport=airport,grounds=arena,parks=parks,areas=props)
(data/'venues.json').write_text(json.dumps(info,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print({k:len(v) if isinstance(v,list) else bool(v) for k,v in airport.items()}, Counter(p[1] for p in parks))
print((data/'venues.json').stat().st_size,'bytes')
