# B.B.D. Bagh footprint study

The Blender scene covers a few blocks around Lal Dighi in Kolkata. It contains
28 editable building meshes and one water mesh. The Writers’ Building retains
all four courtyards. Buildings that cross the query boundary retain their full
outlines.

## Coverage and confidence

The Overpass snapshot is dated 29 December 2026 at 10:23:38 UTC. The WGS 84
query box is `[88.34745, 22.57065, 88.35105, 22.57425]` in west, south, east,
north order. The query selected ways and relations tagged `building` and ways
tagged `natural=water`. All 29 returned features have OSM IDs and feature
links in the GeoJSON. The local GeoProduct dataset checker reported zero
errors and zero warnings. Blender verified all 28 building meshes were
manifold and had positive volume.

## Needs attention

All 28 buildings lack mapped heights and floor counts in this extract.
Their uniform 12 m extrusion is a visual estimate. Use a survey or
authoritative building-height data to replace it. Imagery or a survey would
also be needed to assess footprint currency, positional accuracy, and the
number of buildings missing from OpenStreetMap.

## Sources and licences

© OpenStreetMap contributors. [OpenStreetMap copyright and ODbL](https://www.openstreetmap.org/copyright).
The raw Overpass response is included and its SHA-256 hash is recorded in
the GeoJSON. The source scores 0.717 (medium) using GeoProduct’s source rubric.
Community mapping offers traceable, detailed geometry and a clear licence.
Completeness and survey accuracy for this area are unverified.

## Method and limits

GeoProduct Engineer was used in method-only mode with a direct Overpass
download and local validation scripts. The Blender script uses a local
metre-scale approximation with east along X and north along Y. The ground
is flat, and the materials and lighting are illustrative.

To rebuild, run Blender in background mode with
`blender -b --python-exit-code 1 --python build_bbd_bagh.py`.
The script reads the saved extract and writes the Blender scene, render,
and GeoJSON beside it.
