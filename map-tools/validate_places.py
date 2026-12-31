"""Regenerate focus evidence and check active presets against the OSM extract."""
import gzip,json
from pathlib import Path
from shapely.geometry import Point,LineString,Polygon
root=Path(__file__).resolve().parents[1]/'pixel-kolkata'/'dist'/'client'
data=root/'data'
rows=json.loads((root/'places.json').read_bytes())
def read(path):
    return json.loads(gzip.decompress(path.read_bytes()))
def save(path,obj):
    path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
search={row[4]:row for row in read(data/'search.dat')}
features=[]
byid={p['id']:p for p in rows}
assert len(rows)==len(byid)>=23
mapped={}
for path in data.glob('*.dat'):
    if path.stem in ['metro','search']:continue
    for kind,key,h,xy in read(path):
        if key not in byid:continue
        points=list(zip(xy[::2],xy[1::2]))
        g=Polygon(points).buffer(0) if points[0]==points[-1] else LineString(points)
        mapped[key]=g
for p in rows:
    k=p['id']
    x,y=p['x'],p['y']
    assert max(abs(x),abs(y))<=12000
    assert (root/'previews'/(k+'.webp')).stat().st_size>1000
    if k in mapped:
        assert mapped[k].distance(Point(x,y))<1
        method='Focus checked against the mapped outline or way in the local OSM extract'
    else:
        assert search[k][2:4]==[x,y]
        method='Focus checked against the matching OSM ID in the local place index'
    url='https://www.openstreetmap.org/'+dict(n='node',w='way',r='relation')[k[0]]+'/'+k[1:]
    props={'name':p['name'],'source_url':url,'evidence_ids':['osm:'+k],'basis':'estimate','method':method,'note_source':p['source']}
    if 'previousId' in p:props['previous_focus_id']=p['previousId']
    features.append({'type':'Feature','id':k,'properties':props,'geometry':{'type':'Point','coordinates':[round(88.38+x/102840,7),round(22.56-y/110740,7)]}})
save(data/'places.geojson',{'type':'FeatureCollection','features':features,'attribution':'© OpenStreetMap contributors','licence':'ODbL 1.0'})
meta=json.loads((data/'map.json').read_bytes())
meta['venues.json']={'scope':'Airport, grounds, golf, parks and northern map extension. See venues.json meta for the separate source snapshot and methods.','extent':'The base atlas spans ±12000 m. The airport layer also covers x 4450 to 8800 and y -13900 to -12000.','references':'design-sources.json'}
meta['arteries.json']='Simplified avenue geometry for illustrative low-zoom illumination. Aviation paths excluded.'
meta['landmark_review']={'outline_or_way':len(mapped),'matching_place_index':len(rows)-len(mapped),'scope':'Comparison against the local extract. Building checks use the overall outline, including courtyards. Street and area pins indicate a focus within the feature. Decorative models approximate actual geometry.','changes':['Eden Gardens now uses the outer stands','Prinsep Ghat now uses the James Prinsep memorial','Biswa Bangla Gate now uses the viewing gallery and crossing arches'],'evidence':'places.geojson'}
save(data/'map.json',meta)
print('Map checks',len(mapped),'geometries and',len(rows)-len(mapped),'index matches, all passed.')
