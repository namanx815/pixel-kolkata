import osmium as osm
import json
from collections import defaultdict

def project(loc):
    return round((loc.lon-88.38)*102840),round((22.56-loc.lat)*110740)

holes=defaultdict(list)
proc=osm.FileProcessor("eastern-zone.osm.pbf").with_locations().with_areas()
proc.with_filter(osm.filter.EntityFilter(osm.osm.AREA)).with_filter(osm.filter.KeyFilter("building"))
for area in proc:
    if area.from_way():continue
    for outer in area.outer_rings():
        if not any(88.255<=n.lon<=88.505 and 22.44<=n.lat<=22.68 for n in list(outer)[::10]):continue
        for inner in area.inner_rings(outer):
            ring=[p for n in inner for p in project(n.location)]
            holes["r"+str(area.orig_id())].append(ring)
print(len(holes),len(holes['r5408972']))
with open('pixel-kolkata/dist/client/data/courtyards.json','w') as f:
    json.dump(holes,f,separators=(',',':'))
