"""Extract mapped cafés, markets and tram rails. Coordinates in local metres."""
import json, osmium as osm
from pathlib import Path
from shapely.geometry import LineString, Polygon
root=Path(__file__).resolve().parents[1]
client=root/'pixel-kolkata/dist/client'
def point(n):
    return round((n.lon-88.38)*102840),round((22.56-n.lat)*110740)
def inside(p):
    return max(map(abs,p))<12000
pois=[]
tracks=[]
def process(obj):
    tags=obj.tags
    is_way=obj.is_way()
    if tags.get("railway")=="tram" and is_way:
        pts=[point(n) for n in obj.nodes]
        if len(pts)>1 and all(map(inside,pts)) and not tags.get('service'):
            tracks.append(dict(way=obj.id,points=list(LineString(pts).simplify(.75).coords)))
        return
    kind={'marketplace':'market','cafe':'cafe'}.get(tags.get('amenity'))
    if not kind:return
    name=tags.get('name:en') or tags.get('name') or tags.get('name:bn')
    if not name:return
    if is_way:
        pts=[point(n) for n in obj.nodes]
        if len(pts)<2 or not inside(pts[0]):return
        g=Polygon(pts) if len(pts)>=4 and pts[0]==pts[-1] else LineString(pts)
        focus=g.representative_point()
        x,y=round(focus.x),round(focus.y)
    else:x,y=point(obj)
    if inside((x,y)):
        pois.append([name,kind,x,y,('w' if is_way else 'n')+str(obj.id),tags.get('name:bn',''),tags.get('alt_name','')])
pbf=str(root/'eastern-zone.osm.pbf')
for obj in osm.FileProcessor(pbf,osm.osm.NODE|osm.osm.WAY).with_locations().with_filter(osm.filter.TagFilter(('amenity','marketplace'),('amenity','cafe'),('railway','tram'))):
    process(obj)
source={'attribution':'© OpenStreetMap contributors, ODbL 1.0 via Geofabrik','snapshot':'2026-12-28','scope':'Named nodes and ways, non-service tram infrastructure. No service or opening status implied.'}
(client/'data/extras.json').write_text(json.dumps(dict(pois=pois,trams=tracks,meta=source),ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(len(pois),'POIs and',len(tracks),'tram track sections')
