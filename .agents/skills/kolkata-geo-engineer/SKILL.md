---
name: kolkata-geo-engineer
description: "Verify or correct Pixel Kolkata landmark coordinates, OSM IDs, footprints, roads, water boundaries, map extracts and source provenance."
---

# Pixel Kolkata Geospatial Engineer

Use `$geoproduct-engineer` and its map integration workflow. Read `data/map.json` in the web client for the snapshot, attribution, numeric units and source limits. Local x increases east and y increases south. Keep map coordinates separate from latitude and longitude, projected screen positions, sprite lift and camera offsets.

Check the target ID in `places.json`, `data/places.geojson`, the compressed search index and matching geometry cells, including `wide.dat`. Distinguish entrances, stations, nearby businesses, buildings, grounds and courtyards. A station beside a monument is a different destination. Compare mapped ways and relations with candidate records before selecting an anchor. For compound sites record whether the focus represents the campus or a building.

Use `python map-tools/check_anchors.py` with Shapely for a read-only comparison. `map-tools/validate_places.py` rewrites two public data files and currently assumes 21 places. Review its assumptions before a roster change. Keep approved fixes in the source pipeline as well as the served data. Document previous IDs, stable links, evidence and estimated precision.

Return the exact discrepancy, the chosen geometry or unresolved candidates, and whether the issue needs a data correction, art adjustment or camera change.
