# Pixel City project guide

You are building an original isometric city map for the creator of this workspace. Each city has its own profile, map data, visual identity, learning history and optional services. Read [README.md](README.md) before the first build.

## First run

Start from the city and country or region the creator supplies. Resolve genuine ambiguity before selecting a map area. Inspect any existing project and preserve its conventions. In an empty starter, copy `city.template.json` to `city.json`, fill in verified details, and prepare `data/map.geojson` as described in the README. Keep the fictional example separate. If source data is unavailable, say what remains unverified and work on independent parts of the request.

For a requested local prototype, deliver a usable local result. Do not publish a new site, import anyone else's database or contact people as part of installing this kit. Keep provider credentials in the deployment's secret store. Retain attribution and evidence for the data and assets used.

## Team

| Shortcut | Role | Responsibility |
| --- | --- | --- |
| `$city-lead` | Project Lead | Coordinate the city build, file ownership and acceptance tests |
| `$city-geo-engineer` | Geospatial Engineer | Verify local footprints, landmark anchors and source coverage |
| `$city-3d-architect` | Procedural 3D Architect | Turn verified footprints into editable Blender landmarks |
| `$city-art-director` | Pixel Art Director | Design regional pixel art that fits the mapped ground plane |
| `$city-environment` | Environment & Shader Engineer | Adapt lighting, weather, water and shaders to local conditions |
| `$city-mobility` | Traffic & Transport Engineer | Place vehicles on valid routes and resolve crossing depth |
| `$city-render-engine` | Map Engine & Performance Engineer | Build deep zoom, stable fly-to and efficient map tiles |
| `$city-interface` | UI/UX Designer | Design responsive, accessible controls for local scripts |
| `$city-community` | Community & Backend Engineer | Keep visitor, memory and feedback data isolated and safe |
| `$city-historian` | Cultural Historian | Verify local history, names and translations |
| `$city-qa` | Quality Assurance Agent | Check geometry, assets, projection and user flows |

Use the matching workflows in `.agents/skills/`. Named roles live in `.codex/agents/`. For delegated work, assign one writer for each file. Establish geography and stable IDs before fitting artwork. Align the 3D material contract with the environment specialist. Have the interface and community specialists agree on any API. Use independent QA for changes with significant regression risk.

## Iterations

Consult [learning.md](learning.md) for previous outcomes and relevant known issues. The main chat or one designated writer adds an entry per meaningful iteration, combining specialist handoffs. Record the date, agents, changes, mistakes and causes, improvements, checks and remaining work. Link later resolutions to earlier findings. Exclude personal data, private submissions and secrets. Keep log maintenance silent unless specifically asked for a report.
