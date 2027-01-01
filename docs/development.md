# Development guide

Run the commands below from the repository root. The checked-in client is ready to serve. Edit the client modules in `pixel-kolkata/dist/client/` and Worker source in `pixel-kolkata/worker/`. Regenerate the bundles when editing their source.

## Choose the right file

| Change | Start here |
| --- | --- |
| Camera, labels, search and links | [app.js](../pixel-kolkata/dist/client/app.js) |
| Map drawing, tile cache and workers | [city.js](../pixel-kolkata/dist/client/city.js), [tiles.js](../pixel-kolkata/dist/client/tiles.js), [tiles-worker.js](../pixel-kolkata/dist/client/tiles-worker.js) |
| Buildings and street life | [structures.js](../pixel-kolkata/dist/client/structures.js), [street-art.js](../pixel-kolkata/dist/client/street-art.js), [vehicles.js](../pixel-kolkata/dist/client/vehicles.js) |
| Skyline, monuments, markets and parks | [skyline.js](../pixel-kolkata/dist/client/skyline.js), [street-sculpture.js](../pixel-kolkata/dist/client/street-sculpture.js), [bazaars.js](../pixel-kolkata/dist/client/bazaars.js), [gardens.js](../pixel-kolkata/dist/client/gardens.js) |
| Airport and sport | [venues.js](../pixel-kolkata/dist/client/venues.js), [grounds.js](../pixel-kolkata/dist/client/grounds.js), [air-traffic.js](../pixel-kolkata/dist/client/air-traffic.js) |
| Overview and navigation | [locator.js](../pixel-kolkata/dist/client/locator.js), [venue-ui.css](../pixel-kolkata/dist/client/venue-ui.css) |
| Transport | [rail-service.js](../pixel-kolkata/dist/client/rail-service.js), [metro.js](../pixel-kolkata/dist/client/metro.js), [elevated.js](../pixel-kolkata/dist/client/elevated.js), [crossings.js](../pixel-kolkata/dist/client/crossings.js) |
| Weather and community | [live.js](../pixel-kolkata/dist/client/live.js), [Worker](../pixel-kolkata/worker/index.js), [migrations](../pixel-kolkata/drizzle/) |

## Application builds

From the root, install the locked dependencies. Rebuild the affected bundle for edits to `viewer.js`, `deep-zoom.js` or `worker/` using Node.js 20+ and npm.

```sh
npm --prefix pixel-kolkata ci
npm --prefix pixel-kolkata run build:viewer
npm --prefix pixel-kolkata run build:zoom
npm --prefix pixel-kolkata run build:worker
```

Commit the source and regenerated bundle together. The client loads the existing compressed GLB models from [models](../pixel-kolkata/dist/client/models/). To change their geometry, inspect [the Blender generator](../map-tools/build_landmarks.py) first. It resets the Blender scene and writes model assets and local render files. Run it in a new background Blender process.

## Local checks

```sh
python map-tools/check_project.py
node map-tools/check_community.mjs
node map-tools/check_flights.mjs
```

This checks application syntax, both teams' workflow references, migrations in an empty in-memory SQLite database, landmarks, geometry cells, GLB headers, train timing, crossings and the portable city example.

For optional geography, data generation and browser tooling, install [the Python dependencies](../map-tools/requirements.txt) in a virtual environment. Run the geographic checks against the included files.

```sh
python -m pip install -r map-tools/requirements.txt
python map-tools/check_facilities_and_metro.py
python map-tools/check_anchors.py
```

For browser checks, start [the static preview](../README.md#try-the-map-locally) on port 8794. The test uses installed Chrome through Playwright and intercepts API requests locally. Run each test in a separate invocation to avoid competing for the same browser resources.

```sh
python map-tools/check_airport.py
python map-tools/check_airport_zoom.py
python map-tools/check_flight_ui.py
python map-tools/measure_airport.py
python map-tools/check_heritage.py
python map-tools/check_offline.py
python map-tools/smoke_explore.py
python map-tools/check_moving_map.py bengal wait tunnel esplanade airport
python map-tools/check_moving_map.py setu maa find howrah north gate
python map-tools/check_moving_map.py network mobile station
python map-tools/check_moving_map.py bengal mobile still night styles
```

## Worker and data privacy

Use a Worker-compatible runtime with the static client bound as `ASSETS` and a development D1 database bound as `DB`. Apply every SQL file in [drizzle](../pixel-kolkata/drizzle/) to an empty development database in filename order, including `0002_trust_and_shares.sql`. The original hosting project, environment values, database contents and deployment credentials are excluded from this repository.

The Worker expects a trusted gateway to supply `oai-authenticated-user-id`. Strip any client-supplied version of this header before forwarding requests. If no trusted account integration is configured, leave it unset. The guest identifier is tied to local browser storage. Only use synthetic records for tests.

## Map refresh

The [map manifest](../pixel-kolkata/dist/client/data/map.json) records projection, snapshot and input checksum. Local coordinates are metres east and south of the origin. Keep original OSM IDs, English and Bengali labels, attribution and source evidence when updating data.

The map compilers overwrite checked-in assets. Work on a branch with a clean checkout. A new extract may change object IDs and stop sequences. Review assumptions and adjust snapshot metadata before replacing any published data.

1. Obtain the Eastern Zone PBF from the provider linked in the manifest and place it at `eastern-zone.osm.pbf`. Confirm its checksum and date. The raw regional extract is excluded from Git.
2. For a full base-map rebuild, review `extract_city.py`, `compile_map.py` and `courtyards.py` in [map-tools](../map-tools/). The base compiler uses an earlier preset list. Preserve the current editorial entries in `places.json` and reconcile the results by ID. The scripts `verify_city.py` and `validate_places.py` also write output files.
3. Run `extract_facilities.py`, `extract_streets.py` and `extract_crossings.py` on the same snapshot. Build the derived layers in order with `build_network.py`, `build_structures.py`, `build_streets.py` and `build_crossings.py`. Run each as `python map-tools/<script>`.
4. Regenerate wide-area cells with `index_wide.py` after compiling base geometry. Use `extract_public_realm.py` and `extract_scenery.py` against the same PBF. After the street layer, run `build_public_realm.py`, `build_scenery.py` and `check_public_realm.py`. The last check needs the local source extracts. Run `check_scenery.py` on the distributed map at any time. Rebuild the Worker after changes to the report boundary generated by `build_report_boundary.py`.
5. Check the diff, transport tests and source offsets. Review tunnel portals, short connecting spans and station buildings in the browser. Regenerate affected previews with `python map-tools/build_previews.py <OSM-ID>` against the local preview.
6. To regenerate the full preview and thumbnail set with installed Chrome, run `node map-tools/build_pixel_art.mjs <directory-with-puppeteer-core>` from the root against the static preview on port 8794. The directory argument is a Node project with puppeteer-core installed. Run `python map-tools/validate_places.py` and review the resulting files.
7. Keep the source attribution and ODbL notice with any redistributed map database. Review [the OpenStreetMap copyright guidance](https://www.openstreetmap.org/copyright) before redistribution.

### Airport and sports layers

The [flight endpoint](../pixel-kolkata/worker/flights.js) requests a fixed region around CCU. It shares responses for 45 seconds per Worker instance and respects provider retry delays. The [flight controls](../pixel-kolkata/dist/client/flight-feed.js) stop polling when hidden and discard positions older than 90 seconds. The flight list includes overflights, so counts can exceed the number visible over the city. Data comes from [ADSB.lol](https://www.adsb.lol/docs/open-data/api) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). For higher traffic, review provider limits and configure any optional `ADSB_LOL_API_KEY` as a Worker secret.

The airport zoom test holds back detail tiles and checks both terminal roofs, with and without a ready preview worker. It also verifies that the lights stay centred on aircraft stands. Run the timing probe on its own to measure short wheel bursts and full terminal-to-airfield trips. Compare results on the same device and viewport.

Run `python map-tools/extract_venues.py` and then `python map-tools/build_venues.py` from the root after compiling the base cells. These tools use the PBF checksum in `structures.json`. The older base atlas and the newer venue extract have different snapshot dates. Check each against its own metadata. Keep `venues-source.jsonl.gz` outside Git.

The airport extends past the original northern edge. `data/venues.json` holds the additional context, venue polygons, mapped stands, golf and park paths. `data/arteries.json` contains simplified streets for the low-zoom night view. For existing atlas cells, exclude runway and taxiway IDs at runtime as well as in the compiler. Preserve independent public road traffic. Keep the on-screen simulation notice and the shared layer state consistent.

Run `python map-tools/check_venues.py` offline. The separate browser check exercises aircraft, navigation, mobile framing and airport road separation. Append OSM IDs to the pixel art build command to regenerate selected previews only, or pass `--locator` for the small overview.

The separate [B.B.D. Bagh study](../examples/bbd-bagh/bbd-bagh-quality.md) includes its own input, Blender script and sample GeoJSON. It is independent of the city-wide generation path.
