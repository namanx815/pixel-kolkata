# Pixel City Kit

Create a pixel-art map of your city with a project lead and ten specialist Codex agents. Start with a neighbourhood you know well. The kit turns a small map dataset into an interactive local preview. Use the team to check real places, add original art and build out the app.

**Try it first.** After extracting the ZIP, open [the fictional Paper Quay map](examples/demo/preview.html) in a browser. Drag the map, zoom, choose a landmark, switch between English and Spanish and reload a landmark link. No install or account is needed for the demo.

## Start in Codex

1. Extract the ZIP into a new folder. Open the **folder that contains this README** as a project in Codex. Keep the hidden `.codex` and `.agents` directories. If using a clone, open the kit as its own project. Review the agent instructions before trusting a project.
2. Start a chat and replace the two bracketed fields below. A neighbourhood or list of favourite places is optional.

> Use $city-lead to build Pixel [city] in [country or region]. Start with one neighbourhood, three verified landmarks and the surrounding streets. Use the appropriate local languages. Make a small interactive isometric map with pan, zoom, clickable landmarks and shareable links. Keep it local. Use the geography and QA agents to check your work.

3. Inspect the first version before expanding. Ask for a specific improvement such as “Use $city-mobility to check cars at the crossing near the station” or “Use $city-3d-architect to build an editable Blender model of the first landmark.”

The [agent roster](AGENTS.md#team) lists every shortcut. A shortcut applies a workflow. Ask for delegation if you want separate agents to work on independent tasks. The lead can also follow the workflows sequentially. Model and tool availability depend on your Codex environment.

## Rebuild the example

With Python 3.10 or later, run this in the extracted directory.

```sh
python tools/check_city.py --demo --html demo.html --svg demo.svg
```

Open `demo.html` for the interactive map or `demo.svg` for a static alignment drawing. Both use invented features and synthetic coordinates. The command runs without network access, paid APIs or additional libraries. It refuses to overwrite existing files.

## Use your own data

The lead can prepare these files. If you have your own data, you can supply them directly. The example files in [examples/demo](examples/demo) show the structure.

- Copy `city.template.json` to `city.json`. Provide a city name, region, a short description of the area, and an ordered list of language tags. The first language is the default. Use an IANA time zone for weather and clock features, or leave it null if unknown.
- Record each source with a unique `id`, descriptive `label`, source `url`, `license`, `attribution` and `date` in YYYY-MM-DD format. Check permissions for the intended use. The demo's fictional source is accepted only in demo mode.
- Supply `data/map.geojson` as a WGS84 FeatureCollection. Give each feature a unique, stable string `id` and properties `kind`, `source` (an ID in the profile) and `ref` (the original record ID). Coordinates are longitude then latitude. Keep original data and preprocessing steps separately.
- Use Point for `landmark`, LineString or MultiLineString for `road`, and Polygon or MultiPolygon for `park`, `water` and `building`. Landmark properties need a `names` object with at least the default language. Optional `slug` is a stable URL fragment. Optional `footprint` refers to a building feature ID. Omit that link when a site cannot be matched confidently. Optional building `heightM` is in metres and needs a `heightBasis` of `measured`, `estimated` or `illustrative`.

```sh
python tools/check_city.py
python tools/check_city.py --html my-city.html --svg alignment.svg
```

Open `my-city.html` in a browser. The HTML embeds the geometry, names and credits. Share only data you have permission to distribute. A local landmark link works on your device. Friends need their own copy of the file or a hosted version for remote access.

The tool checks basic structure, source references, ID uniqueness and geometry shape, then optionally draws an approximate local 2:1 view. It defaults to the first configured language. It cannot verify a source's accuracy, licensing or topological validity. Use a small, single-region extract for the drawing. Use a suitable projected coordinate system for wide areas, polar regions or antimeridian crossings.

## Growing a project

Keep language choices, place IDs, boundaries, art, providers and services specific to your city. The kit includes no production database, user posts, API keys, hosting identity, local city art or deployment. Use your own resources and credentials for optional services. Blender is only needed for Blender work. If available, the separate `geoproduct-engineer` skill can support source verification. The geographic workflow also works from supplied evidence without it.

Share a fresh, unconfigured copy of the kit with the next creator. Review data and asset rights before sharing a finished city project.
