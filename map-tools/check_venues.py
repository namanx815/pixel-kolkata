"""Offline checks for venue references, duplicate surfaces and aviation paths."""
from pathlib import Path
from collections import Counter
import json, math

client = Path(__file__).resolve().parents[1]/'pixel-kolkata/dist/client'
data = client/'data'
def read(name):
    return json.loads((data/name).read_bytes())

venues = read('venues.json')
assert venues['meta']['sha256'] == read('structures.json')['meta']['sha256']
air = venues['airport']
assert air['boundary'][0] == air['boundary'][-1]
assert {w['ref'] for w in air['strips'] if w['ref']} == {'01R/19L','01L/19R'}
assert {'w52154859','w27124169','w981283309','w1252353122'} <= {w['id'] for w in air['strips']+air['taxis']}
paths = {w['id'] for w in air['strips']+air['taxis']}
assert paths.isdisjoint(read('arteries.json'))
for w in air['strips']+air['taxis']:
    assert len(w['path'])>1 and sum(math.dist(a,b) for a,b in zip(w['path'],w['path'][1:])) > 0
    for x,y in w['path']:
        assert abs(x)<12000 and (-12000<y<12000 or (4450<x<8800 and -13900<y<=-12000))
assert len({s['ref'] for s in air['stands']})==len(air['stands'])>0
for s in air['stands']:
    assert math.dist(s['at'],s['facing'])>12
sites={p['id']:p for p in read('../places.json')}
refs={i for f in read('design-sources.json')['records'] for i in f['ids']}
assert all(s['id'] in refs for s in sites.values() if s.get('span'))
for g in venues['grounds']:
    assert g['ring'][0]==g['ring'][-1] and len(g['field'])==5
    assert g['id'] in sites and g['pitch'] in refs
    assert math.dist(g['center'],[sites[g['id']]['x'],sites[g['id']]['y']])<18
    assert not g['bowl'] or len(g['lamps'])==len(g['ring'])-1
holes=Counter(parent for _,kind,_,parent in venues['parks'] if kind=='hole')
assert holes=={'w30990628':18,'w31295382':18}
print('PASS  Venue geometry, references, on-map flight paths,',len(air['stands']),'stands,',
      len(venues['grounds']),'football grounds and',sum(holes.values()),'golf holes')
