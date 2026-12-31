"""Offline source-link checks after rebuilding the street features from the local extract."""
from pathlib import Path
import gzip,json,re,collections
base=Path(__file__).resolve().parents[1]
d=base/'pixel-kolkata/dist/client/data'
realm=json.loads((d/'public-realm.json').read_bytes())
street=json.loads((d/'streets.json').read_bytes())
crossings=set(json.loads((d/'crossings.json').read_bytes())['roads'])
source={r[0]:r[1:] for r in map(json.loads,gzip.open(base/'public-realm-source.jsonl.gz'))}
shops={i:t for i,t,p in map(json.loads,gzip.open(base/'street-source.jsonl.gz'))}
assert set(realm['fronts'])==set(street['fronts'])
for building,(i,k,n,bn) in realm['fronts'].items():
    assert street['fronts'][building]==[i,k]
    assert not n or n in [shops[i].get(key,'').strip() for key in ('name','name:en','name:bn')]
for i,k,x,y,n,bn in realm['stalls']:
    assert k=='kiosk' or re.search(r'\b(stall|kiosk)\b',n,re.I)
for i,k,x,y,*a in realm['items']:
    assert i in source and max(abs(x),abs(y))<=12000
    if i.startswith('n'):assert [x,y]==source[i][2][0]
for i,j,pts in realm['dividers']:
    assert len(pts)>=3 and i!=j and not {i,j}&crossings
    for a in (i,j):assert source[a][1].get('oneway')=='yes'
assert all(source[i][1].get('lit')=='yes' for i in realm['lit'])
assert all(source[i][2]==p for i,p in realm['islands'])
print('All mapped shops, points, street lighting, islands and divider source associations checked.')
print('Directory',len(realm['directory']),'extra search rows. Named frontage types',collections.Counter(v[1] for v in realm['fronts'].values() if v[2]).most_common(8))
