# Pixel Kolkata · পিক্সেল কলকাতা

<img align="right" src="pixel-kolkata/dist/client/previews/w325369042.webp" width="320" alt="An isometric view of Howrah Bridge crossing the Hooghly">

Explore Kolkata in an isometric map with Bengali and English labels. Follow a train along five Metro lines, find a flyover by name, switch map styles or open a 3D landmark. The map uses OpenStreetMap geometry. Trains, traffic and arrival countdowns are simulated.

[Explore the live map](https://pixel-kolkata.inquisitiveash16384.chatgpt.site/) · [Bengal Chemical Metro](https://pixel-kolkata.inquisitiveash16384.chatgpt.site/#22.580193,88.401433,3.3000,n7976140066,metro) · [Maa Flyover](https://pixel-kolkata.inquisitiveash16384.chatgpt.site/#22.540450,88.381935,2.8000,w549861282)

Try [Lake Town Clock Tower](https://pixel-kolkata.inquisitiveash16384.chatgpt.site/#lake-town-clock-tower), [The 42](https://pixel-kolkata.inquisitiveash16384.chatgpt.site/#the-42), [Kole Market](https://pixel-kolkata.inquisitiveash16384.chatgpt.site/#kole-market) and [Eco Park’s Rose Garden](https://pixel-kolkata.inquisitiveash16384.chatgpt.site/#rose-garden). The clock shows Kolkata time. Buildings, planting and market scenes are illustrations. The [design references](pixel-kolkata/dist/client/data/design-sources.json) describe their sources and limitations.

### Explore Kolkata Airport and the stadiums

Open [the integrated terminal](https://pixel-kolkata.inquisitiveash16384.chatgpt.site/#kolkata-airport) and switch to [the full airfield](https://pixel-kolkata.inquisitiveash16384.chatgpt.site/#ccu-airfield) to see both runways. Use **Layers → Flights** to return to the airport.

**Live** lists recent [ADSB.lol](https://www.adsb.lol/docs/open-data/api) observations within 100 nautical miles of CCU, including overflights. Only aircraft inside the city map appear on the canvas. Ground coverage varies and reports can be delayed. **Simulated** shows fictional PK flights on mapped taxiways and runways. The map is for exploration only.

Visit [Salt Lake Stadium](https://pixel-kolkata.inquisitiveash16384.chatgpt.site/#salt-lake-stadium), [Mohun Bagan Ground](https://pixel-kolkata.inquisitiveash16384.chatgpt.site/#mohun-bagan-ground) or [Central Park](https://pixel-kolkata.inquisitiveash16384.chatgpt.site/#central-park). Press **0** for the numbered city overview. On larger screens, click the locator in the lower right to jump to another neighbourhood.

## Try the map locally

Run the following commands with Python 3.11 or newer.

```sh
git clone https://github.com/namanx815/pixel-kolkata.git
cd pixel-kolkata
python -m http.server 8794 --bind 127.0.0.1 --directory pixel-kolkata/dist/client
```

Open [the local map](http://127.0.0.1:8794/) in a modern browser. Press **M** for the Metro, **/** to search and **L** to switch styles. The compiled map cells, model assets and viewer are included. The static preview runs without npm, Blender or a new map download. Weather, visitor counts and community features require the Worker described in the [development guide](docs/development.md).

To try live flight data locally with Node.js 20 or newer, run `node map-tools/preview_airport.mjs` from the repository root and open [the airport preview](http://127.0.0.1:8795/#kolkata-airport). This preview disables community writes.

<br clear="right">

## Project layout

| Path | Contents |
| --- | --- |
| [pixel-kolkata/dist/client](pixel-kolkata/dist/client/) | Editable HTML, CSS and JavaScript, map workers, compressed data, previews and models |
| [pixel-kolkata/viewer.js](pixel-kolkata/viewer.js) | Three.js source for the interactive 3D viewer |
| [pixel-kolkata/deep-zoom.js](pixel-kolkata/deep-zoom.js) | OpenSeadragon integration for tile selection and navigation |
| [pixel-kolkata/worker](pixel-kolkata/worker/) | Worker source for public sharing, moderation and the API |
| [pixel-kolkata/dist/server](pixel-kolkata/dist/server/) | Compiled Worker API for weather, visits, memories, feedback and traffic |
| [pixel-kolkata/drizzle](pixel-kolkata/drizzle/) | Database migrations without visitor or community records |
| [map-tools](map-tools/) | Data extraction, route tracing, bridge geometry, Blender generation and validation |
| [examples/bbd-bagh](examples/bbd-bagh/) | Early neighbourhood study with source geometry and quality notes |
| [pixel-city-kit](pixel-city-kit/) | Portable city template, 11 agents, matching workflows and a fictional demo |
| [AGENTS.md](AGENTS.md) | Kolkata team guide, [agent definitions](.codex/agents/) and [skills](.agents/skills/) |

## Check a contribution

Run these offline checks from the repository root with Python 3.11+ and Node.js 20+.

```sh
python map-tools/check_project.py
```

See [development and verification](docs/development.md) for viewer builds, geographic checks, local browser tests and data refreshes.

## Build another city

Start with the [Pixel City Kit guide](pixel-city-kit/README.md). Open that directory as its own project to use the city-neutral workflows. To generate the standalone starter archive, run `python map-tools/package_city_kit.py` from this repository's root.

## Sources and credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), distributed under ODbL 1.0. The [map manifest](pixel-kolkata/dist/client/data/map.json) records the source snapshot, coordinates and limitations. The [Metro network](pixel-kolkata/dist/client/data/network.json), [street scenes](pixel-kolkata/dist/client/data/streets.json) and [crossing inventory](pixel-kolkata/dist/client/data/crossings.json) retain source references. Heights, architectural details and bridge profiles include artistic estimates.

The client includes the licence notices for [Three.js](pixel-kolkata/dist/client/three-license.txt), [DM Sans](pixel-kolkata/dist/client/dmsans-license.txt) and [Jersey](pixel-kolkata/dist/client/jersey-license.txt). The optional [GeoProduct Engineer skill](https://github.com/Ppp2048/geoproduct-engineer-skill) is maintained separately.
