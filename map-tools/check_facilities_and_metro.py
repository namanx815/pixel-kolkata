"""Offline integrity checks for the facility artwork and the passenger metro layer."""
from collections import Counter
import gzip, json, math
from pathlib import Path
from shapely.geometry import LineString, Point, Polygon
from shapely import affinity, box

data=Path(__file__).resolve().parents[1]/'pixel-kolkata/dist/client/data'
def read(name):
    path=data/name
    return json.loads(gzip.decompress(path.read_bytes()) if name.endswith('.dat') else path.read_bytes())
network=read('network.json')
ways,stops=read('metro.dat')
stops={s[3]:s for s in stops}
tracks={key:LineString(coords) for key,coords in ways}
assert set(stops)==set(network['stops'])|set(network['excluded'])
assert not set(network['stops'])&set(network['excluded'])
assert len({s['name'] for s in network['stops'].values()})==55
assert {line['name']:len(line['stops']) for line in network['lines']}==dict(Blue=25,Green=12,Purple=7,Orange=9,Yellow=4)
for line in network['lines']:
    trace=LineString(line['track'])
    offsets,positions=[],[]
    for k in line['stops']:
        s=network['stops'][k]
        assert s['bn'] and line['name'] in s['lines']
        assert [s['x'],s['y']]==stops[k][1:3]
        pt=Point(s['x'],s['y'])
        offsets.append(pt.distance(trace))
        positions.append(trace.project(pt))
    assert all(a<b for a,b in zip(positions,positions[1:]))
    assert max(offsets)<12
    assert positions[0]<1 and trace.length-positions[-1]<1
    for a,b in zip(line['track'],line['track'][1:]):
        midpoint=Point((a[0]+b[0])/2,(a[1]+b[1])/2)
        assert any(tracks[k].distance(midpoint)<.02 for k in line['ways'])
    print(line['name'], len(positions), 'in order, max offset', round(max(offsets),2))
layer=read('structures.json')
buildings=layer['buildings']
pois=layer['places']
assert all(abs(x)<12000 and abs(y)<12000 for _,_,_,x,y,_ in pois)
found=set()
for name in read('map.json')['files']+['wide.dat']:
    for kind,key,height,pts in read(name):
        if key not in buildings or kind!='b':continue
        found.add(key)
        profile=buildings[key]
        poly=Polygon(list(zip(pts[::2],pts[1::2])))
        if 'inset' in profile:
            x,y,a,w,d=profile['inset']
            rect=affinity.rotate(box(x-w/2,y-d/2,x+w/2,y+d/2),a,origin=(x,y),use_radians=True)
            assert poly.buffer(.1).covers(rect),key
        if 'drawWith' in profile:assert key==buildings[profile['drawWith']]['upperIllustration'][0]
        for section,z,coords in profile.get('parts',[]):
            assert z>0 and poly.covers(Polygon(list(zip(coords[::2],coords[1::2]))))
assert found==buildings.keys()
assert all(key not in found for key,_,_,_,_,_ in pois if key.startswith('n'))
print('All',len(found),'building IDs present.',len(pois),'in-bounds facility records.')
print(Counter(v['use'] for v in buildings.values()))
streets=read('streets.json')
rails=[LineString(s['deck']) for s in streets['spans']]
for span,rail in zip(streets['spans'],rails):
    assert LineString(span['points']).hausdorff_distance(rail)<12
    assert set(span['ways']).issubset(next(l['ways'] for l in network['lines'] if l['name']==span['line']))
for key,name,x,y,angle,length,width,color,outline,source in streets['stops']:
    station=network['stops'][key]
    assert (station['x'],station['y'])==(x,y)
    assert min(rail.distance(Point(x,y)) for rail in rails)<.5, (key,name)
    assert source in ('tagged','inferred','point') and (source=='point')==(outline is None)
assert len(streets['stops'])==34
assert not any(k in {'n5421545051','n11703282685','n5421543316','n5421543288'} for k,*_ in streets['stops'])
print(len(rails),'elevated sections. Station evidence',Counter(s[-1] for s in streets['stops']))
print(len(streets['roads']),'bridge-tagged road ways and',len(streets['fronts']),'storefront contexts.')
