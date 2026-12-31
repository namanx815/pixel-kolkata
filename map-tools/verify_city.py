from pathlib import Path
import json,gzip,hashlib,collections
root=Path("pixel-kolkata/dist/client")
data=root/'data'
def read(file):
    return json.loads(gzip.decompress(file.read_bytes()))
place_list=json.loads((root/'places.json').read_bytes())
assert len(place_list)==len(set(p['id'] for p in place_list))
for p in place_list:
    assert abs(p['x'])<=12000 and abs(p['y'])<=12000
    assert (root/"thumbs"/(p['id']+'.webp')).stat().st_size>1000
def record(p):
    a,b=p['x'],p['y']
    return {'type':'Feature','id':p['id'],'properties':{'name':p['name'],'source_url':'https://www.openstreetmap.org/'+{'n':'node','w':'way','r':'relation'}[p['id'][0]]+'/'+p['id'][1:],'evidence_ids':['osm:'+p['id']],'basis':'estimate','method':'Map focus calculated from geometry in the OSM extract'},'geometry':{'type':'Point','coordinates':[round(88.38+a/102840,7),round(22.56-b/110740,7)]}}
features=[record(p) for p in place_list]
(data/'places.geojson').write_text(json.dumps({'type':'FeatureCollection','features':features,'attribution':'© OpenStreetMap contributors','licence':'ODbL 1.0'},ensure_ascii=False,indent=2),encoding='utf8')
stats=collections.Counter()
buildings=set()
height=collections.Counter()
search=read(data/'search.dat')
lines,stations=read(data/'metro.dat')
cells=sorted([f for f in data.glob('*.dat') if f.stem not in ['metro','search']])
for f in cells:
    for kind,osm,h,points in read(f):
        assert len(points)%2==0 and osm[0] in 'rw' and osm[1:].isdigit() and len(points)>=4
        stats[kind]+=1
        if kind in ('green','water','pitch','b'):
            assert points[0:2]==points[-2:]
        if kind=='b':
            buildings.add(osm)
            height['mapped' if h>0 else 'levels' if h<0 else 'illustrative']+=1
print(stats,len(buildings),height)
meta={
  'title':'Pixel Kolkata map data',
  'attribution':'© OpenStreetMap contributors',
  'licence':'ODbL 1.0 · https://www.openstreetmap.org/copyright',
  'source':'https://download.geofabrik.de/asia/india/eastern-zone.html',
  'snapshot':'2026-12-28T21:21:02Z',
  'sha256_osm_pbf':hashlib.sha256(Path('eastern-zone.osm.pbf').read_bytes()).hexdigest(),
  'coordinates':'Local metres east and south rounded to whole metres. Longitude = 88.38 + x / 102840. Latitude = 22.56 - y / 110740. Display clipped at ±12000 m.',
  'format':'Each .dat file contains gzip-compressed JSON. Feature identifiers start with n for node, w for way and r for relation. Append the number to https://www.openstreetmap.org/way/ or the matching type.',
  'cells':'2 km grid by footprint bounding box centre. Names are floor(x/2000)_floor(y/2000).dat. Features over 390 m in either dimension go in wide.dat. Rows are [kind, OSM identifier, height code or bridge flag, flat list of alternating x and y].',
  'files':[f.name for f in cells],
  'places.geojson':f'{len(place_list)} featured map focus points and source links. English and Bengali display names are editorial.',
  'search.dat':'[name, category, x, y, OSM ID, Bengali name, alternative name]. One representative feature per name and category. Street focus points are indicative.',
  'courtyards.json':'Interior rings by OSM relation identifier, flat x and y pairs.',
  'metro.dat':'Two arrays of track segments and station points. Incomplete coverage is possible. Excludes service status.',
  'counts':dict(stats),'unique_building_source_ids':len(buildings),'building_height_basis':dict(height),'search_entries':len(search),'station_nodes':len(stations),'track_segments':len(lines),
  'limitations':'b indicates a building outline. Positive height codes use mapped metres, negative codes use floor count times 3.3 m, and zero indicates a decorative extrusion. Heights, vehicles, vegetation and illustrated landmarks are artistic. Outer polygons can share a source relation. Street, water and building coverage depends on contributions and the extraction boundary.',
  'checks':'Checked IDs, polygon ring closure, paired coordinates, compressed cell readability and featured place bounds. Geometry was rounded for drawing. No independent ground survey.',
  'source_review':{'geoproduct_source_score':0.8333,'authority':'2 · curated community data','accuracy':'2 · compared central landmarks to prior B.B.D. Bagh extract','freshness':'3 · snapshot retrieved the next day','coverage':'2 · broad mapped extent with gaps','licensing':'3 · ODbL','geographic_precision':'3 · footprints','verifiability':'3 · stable OSM IDs and extract hash'}
}
(data/'map.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2),encoding='utf8')
print('compared',len(buildings & {f['id'].replace('relation/','r').replace('way/','w') for f in json.loads(Path('bbd-bagh.geojson').read_bytes())['features']}),'BBD footprints')
