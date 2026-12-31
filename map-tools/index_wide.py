"""Keep the source wide.dat intact. Cache only the long features needed near each detailed view."""
import json,gzip,math
from pathlib import Path
data=Path(__file__).resolve().parents[1]/'pixel-kolkata/dist/client/data'
out=data/'regions'
out.mkdir(exist_ok=True)
source=json.load(gzip.open(data/'wide.dat'))
regions={(i,j):[] for i in range(-3,4) for j in range(-3,4)}
for item in source:
    xy=item[3]
    xs,ys=xy[0::2],xy[1::2]
    left,top,right,bottom=min(xs),min(ys),max(xs),max(ys)
    # Each centre covers 2 km either way plus the maximum detail-tile fetch radius.
    for (i,j),items in regions.items():
        if left<=i*4000+3350 and right>=i*4000-3350 and top<=j*4000+3350 and bottom>=j*4000-3350:
            items.append(item)
for (i,j),items in regions.items():
    path=out/f'{i}_{j}.dat'
    path.write_bytes(gzip.compress(json.dumps(items,separators=(',',':')).encode(),mtime=0))
print(len(regions),'regions,',sum(p.stat().st_size for p in out.glob('*.dat')),'bytes')
print('Central Kolkata', (out/'-1_0.dat').stat().st_size,'bytes')
