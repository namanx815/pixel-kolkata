"""Make independent map cells, the place gazetteer and the zoomed-out land raster."""
import gzip
import json
import re
from pathlib import Path
from collections import Counter, defaultdict
from PIL import Image, ImageDraw

out = Path("pixel-kolkata/dist/client")
data = out / "data"
data.mkdir(exist_ok=True)
cells = defaultdict(list)
large = []
search = {}
stations = []
metro = []
counts = Counter()
bounds = 12000
size = 2000
featured = {
    'w36165294': ('Victoria Memorial', 'ভিক্টোরিয়া মেমোরিয়াল', 2.15),
    'w325369042': ('Howrah Bridge', 'হাওড়া সেতু', 1.24),
    'w102784449': ('Eden Gardens', 'ইডেন গার্ডেন্স', 1.55),
    'r5408972': ("Writers’ Building", 'মহাকরণ', 2.15),
    'w656173035': ('Park Street', 'পার্ক স্ট্রিট', 3.1),
    'w112025097': ("St. Paul’s Cathedral", 'সেন্ট পলস ক্যাথিড্রাল', 3.0),
    'w213852696': ('New Market', 'নিউ মার্কেট', 2.5),
    'w291865633': ('Dakshineswar', 'দক্ষিণেশ্বর', 2.0),
    'r2900062': ('Indian Museum', 'ভারতীয় জাদুঘর', 2.8),
    'w52097620': ('Lal Dighi', 'লালদীঘি', 2.2),
    'w146081534': ('Kalighat', 'কালীঘাট', 3.1),
    'n2703679634': ('College Street', 'কলেজ স্ট্রিট', 3.4),
    'w28223030': ('Salt Lake Stadium', 'সল্ট লেক স্টেডিয়াম', 1.6),
    'w356008793': ('Belur Math', 'বেলুড় মঠ', 2.35),
    'w52153075': ('Howrah Junction', 'হাওড়া জংশন', 1.5),
    'n7029094686': ('Jorasanko', 'জোড়াসাঁকো', 3.3),
    'w530538854': ('Science City', 'সায়েন্স সিটি', 2.4),
    'n1074604649': ('Prinsep Ghat', 'প্রিন্সেপ ঘাট', 1.8),
    'w573336195': ('Marble Palace', 'মার্বেল প্যালেস', 3),
    'n6914595709': ('Biswa Bangla Gate', 'বিশ্ব বাংলা গেট', 2.5),
    'n6134509064': ('Maidan', 'ময়দান', 1.5),
}
places = {}
overview = defaultdict(list)
def emit(name, obj):
    raw = json.dumps(obj, separators=(',',':'), ensure_ascii=False).encode()
    (data / (name+'.dat')).write_bytes(gzip.compress(raw, compresslevel=5, mtime=0))

def classify(t, points):
    if t.get("building") and t["building"] not in ("no", "demolished"):
        return 'b'
    if t.get('natural')=='water' or t.get('waterway')=='riverbank' or t.get('landuse') in ('basin','reservoir'):
        return 'water'
    if t.get('waterway') in ('stream','canal'):
        return 'canal'
    if t.get('railway') in ('rail','tram','light_rail') and not t.get('tunnel'):
        return 'rail'
    h = t.get('highway','')
    if h and 'tunnel' not in t and h not in ('construction','proposed','platform'):
        if h in ('pedestrian','footway','path','cycleway','steps','track','bridleway'):return 'path'
        if h in ('motorway','trunk','primary','secondary'):return 'avenue'
        if h in ('tertiary','primary_link','trunk_link','secondary_link','motorway_link'):return 'street'
        return 'lane'
    if t.get('leisure') in ('pitch','stadium','track','golf_course'):return 'pitch'
    if t.get('natural') in ('wood','scrub','wetland','grassland') or t.get('landuse') in ('forest','grass','meadow','recreation_ground','cemetery','orchard','village_green') or t.get('leisure') in ('garden','park','playground','nature_reserve'):
        return 'green'
    # Civil aviation paths are rendered from venues.json, outside the road graph.
    if t.get('aeroway') in ('taxiway','runway'):return None

def position(points):
    if len(points)==1:
        return points[0]
    if points[0]!=points[-1] and len(points)>2:
        return points[len(points)//2]
    return [round((min(axis)+max(axis))/2) for axis in zip(*points)]

for line in open("kolkata-source.jsonl",encoding="utf8"):
    key, tags, coords = json.loads(line)
    if not coords:
        continue
    name = tags.get('name:en',tags.get('name',''))
    if name or key in featured:
        x,y = position(coords)
        if key in featured:
            title,bengali,zoom = featured[key]
            places[key] = dict(name=title,bn=bengali,x=x,y=y,z=zoom,id=key)
        if abs(x)<bounds and abs(y)<bounds and len(name)>1:
            category = tags.get('place') or tags.get('tourism') or tags.get('amenity') or tags.get('shop') or tags.get('leisure')
            if tags.get('highway') and key[0]=='w': category='street'
            if tags.get('railway')=='station':
                category='station'
                if tags.get('station')=='subway':stations.append([name,x,y,key])
            if not category:category='building' if tags.get('building') else 'place'
            identity=(name.casefold(),category)
            if identity not in search or len(coords)>search[identity][0]:
                search[identity]=(len(coords),[name,category,x,y,key,tags.get('name:bn',''),tags.get('alt_name','')])
    if key.startswith('n') or len(coords)<2:continue
    if tags.get('railway')=='subway':
        metro.append([key,coords])
    kind=classify(tags,coords)
    if not kind:continue
    if kind in ['water','pitch','green','b'] and (len(coords)<4 or coords[0]!=coords[-1]):continue
    xs,ys=zip(*coords)
    x0,y0,x1,y1=min(xs),min(ys),max(xs),max(ys)
    if x0>bounds or y0>bounds or x1<-bounds or y1<-bounds:continue
    cx,cy=(x0+x1)//2,(y0+y1)//2
    height=0
    if kind=='b':
        for tag,factor in [('height',1),('building:levels',-3.3)]:
            match=re.fullmatch(r'([\d]+(?:\.\d+)?)\s*m?',tags.get(tag,''))
            if match and 0<float(match[1])<=300:
                height=round(float(match[1])*factor)
                break
    elif tags.get('bridge'):height=1
    record=[kind,key,height,[p for point in coords for p in point]]
    if x1-x0>390 or y1-y0>390:
        large.append(record)
    else:
        cells[cx//size,cy//size].append(record)
    counts[kind]+=1
    if kind=='b':
        overview[kind].append((cx,cy))
    elif kind!='path':
        overview[kind].append(coords)
assert places.keys()==featured.keys(),featured.keys()-places.keys()
for x in range(-6,6):
    for y in range(-6,6):
        emit(f'{x}_{y}',cells[x,y])
emit('wide',large)
emit('search',[r[1] for r in search.values()])
emit('metro',[metro,stations])
with open(out/'places.json','w',encoding='utf8') as f:
    json.dump([places[k] for k in featured],f,ensure_ascii=False,indent=2)
# Rasterize the low zoom layer directly from the same geometries.
im=Image.new('RGB',(4800,4800),'#d4bb98')
draw=ImageDraw.Draw(im)
for kind,color in [('green','#82ac69'),('pitch','#a5c677'),('water','#47a6bd'),('canal','#56a8bf'),('b','#a58473'),('rail','#948681'),('lane','#e9d6b6'),('street','#f3dcba'),('avenue','#fff3cf')]:
    if kind=='b':
        draw.point([((x+bounds)//5,(y+bounds)//5) for x,y in overview[kind]],fill=color)
        continue
    for pts in overview[kind]:
        path=[((x+bounds)//5,(y+bounds)//5) for x,y in pts]
        if kind in ('water','green','pitch'):draw.polygon(path,fill=color)
        else:draw.line(path,fill=color,width={'avenue':3,'street':2,'canal':2}.get(kind,1))
im.save(out/'overview.webp',lossless=True,method=2)
print(counts,len(large),'places',len(search),'metro',len(metro),len(stations),'bytes',sum(f.stat().st_size for f in data.glob('*.dat')))
print([(p['name'],p['x'],p['y']) for p in places.values()])
