# Pixel Kolkata agent guide

Use the repository root for the project team. The `pixel-kolkata/` directory contains the web application. In the original authoring workspace it is a separate hosted checkout. This GitHub repository contains a portable copy without hosting credentials.

## Design for other cities

Pixel Kolkata is the first implementation of a city map other creators should be able to build with the same team. Keep the current Kolkata experience and its `$kolkata-*` shortcuts working.

- When changing a workflow, separate the reusable technique from local decisions. Share the technique with the matching `$city-*` role in [Pixel City Kit](pixel-city-kit/README.md). Keep the city name, scripts and languages, time zone, boundaries, sources, local landmarks, transport rules, art and provider choices in city-specific inputs. Avoid embedding a fixed landmark count or a particular city in new shared code.
- For work that touches shared behavior, check the local use case and a contrasting city profile. Existing city code can move toward this boundary incrementally. Do not replace working local data with demo data.
- Keep the portable kit independent of the Sites checkout. With Python 3.11 or newer, rebuild the shareable ZIP and demo with `python map-tools/package_city_kit.py` after changing the kit. Export only the starter files, generic agent workflows and synthetic example. Exclude local history, credentials, submissions, hosting IDs and private assets.

## Shared learning across iterations

All roles below, their skill shortcuts and the main chat use the same [learning.md](learning.md) in the outer workspace. Before starting work, read the latest entry and search for the relevant role, landmark or subsystem. Apply earlier lessons and check for unresolved issues.

- Record each meaningful iteration, including failed attempts that changed the approach. An iteration is a change or investigation with a distinct outcome. Combine routine commands and retries. A request to read the log does not need its own entry.
- The main chat owns the log unless it explicitly assigns one writer. On team tasks, specialists send their findings, evidence and lessons to that writer in their normal handoff. The writer consolidates them once. A specialist working alone maintains the log directly.
- At each iteration boundary, reread the end of the file and append using the format in [learning.md](learning.md#entry-format). Reference earlier entries when a fix is verified, a regression returns or a conclusion changes. Preserve the original observations and other contributors' edits.
- Keep maintenance silent. Do not announce, quote or summarize the log in updates or final answers unless the user asks about it. Continue to report material problems with the requested work itself. Keep credentials, personal data, visitor identifiers and private submissions out of the log.

## Start a task

- For a coordinated review, ask “Use $kolkata-lead to coordinate the geography, mobility and QA agents. Investigate cars crossing landmarks and report the causes before editing.”
- For one specialty, ask “Use $kolkata-3d-architect to improve the Victoria Memorial dome and check the exported model.”
- For independent testing, ask “Use $kolkata-qa to check the current map and report any broken assets.”

A `$kolkata-…` shortcut loads the matching workflow in the current chat. To request independent work, ask Codex to delegate to the named agents. Each native role is defined in `.codex/agents/` and its workflow lives in `.agents/skills/`. The project team runs on demand.

## Roster

| Role | Shortcut | Main responsibility |
| --- | --- | --- |
| Project Lead | `$kolkata-lead` | Coordinate Pixel Kolkata specialists and integrate their work |
| Geospatial Engineer | `$kolkata-geo-engineer` | Check Kolkata landmarks against mapped geometry |
| Procedural 3D Architect | `$kolkata-3d-architect` | Build Blender landmarks from verified footprints |
| Pixel Art Director | `$kolkata-art-director` | Keep Kolkata pixel art consistent across zoom levels |
| Environment & Shader Engineer | `$kolkata-environment` | Tune weather, water, PBR lighting and color grading |
| Traffic & Transport Engineer | `$kolkata-mobility` | Keep vehicles on mapped roads and verify transit overlays |
| Map Engine & Performance Engineer | `$kolkata-render-engine` | Profile map tiles, deep zoom and camera movement |
| UI/UX Designer | `$kolkata-interface` | Design accessible mobile and bilingual map controls |
| Community & Backend Engineer | `$kolkata-community` | Protect guest memories, reports and visitor data |
| Kolkata Cultural Historian | `$kolkata-historian` | Verify local history and write English and Bengali notes |
| Quality Assurance Agent | `$kolkata-qa` | Test map regressions, guest flows and rendering quality |

## Shared conventions

- The map, controls and data live in `pixel-kolkata/dist/client/`. Edit `pixel-kolkata/worker/` and run `npm run build:worker` from the application directory to generate `pixel-kolkata/dist/server/index.js`, with D1 migrations in `pixel-kolkata/drizzle/`.
- See [development](docs/development.md) for rebuilding the scenery, OpenSeadragon and preview layers. Keep checks against raw extracts separate from portable offline validation.
- Change `pixel-kolkata/viewer.js` for WebGL work, then run `npm run build:viewer` from the site directory. The generated bundle is served from the client directory.
- The Blender generator, map compilers and validators live in `map-tools/`. Inspect paths and outputs before running a generator. Some scripts rewrite checked-in assets or expect extracts that may be absent.
- For Kolkata's building and street layers, use the dated regional PBF with `extract_facilities.py` and `extract_streets.py` from `map-tools/`. Run `build_network.py`, `build_structures.py` and then `build_streets.py` to refresh the derived JSON. Review changes to station service and elevated sections against evidence. Run `check_facilities_and_metro.py`, then test the street-level artwork and update affected previews. Keep raw extracts and release archives outside the hosted checkout.
- For road decks run `map-tools/extract_crossings.py` against the same PBF after street extraction, then `map-tools/build_crossings.py` after the streets build. Verify stop order, dwell times, tunnel transitions and the crossing index with `node map-tools/check_train_service.mjs`. Use `map-tools/check_moving_map.py` against a local client on port 8794 for browser checks.
- Preserve stable links, evidence, OpenStreetMap attribution, Bengali text and public guest access when making unrelated changes. Treat community submissions as untrusted user content.
- On team tasks, assign one writer to each shared file. Geography and history share `places.json`. Art, transport and rendering share `city.js`. Environment, community and interface share `live.js`. Agree on handoffs before simultaneous edits.
- Keep production data out of tests. Use the Sites workflow when a website change or release is requested. Agent setup by itself does not authorize a deployment or an access change.

## Read-only smoke test

Run `python .agents/skills/kolkata-qa/scripts/check_map.py` from the workspace root. It uses Python's standard library and checks map assets without writing files or contacting the public site. Browser testing and geographic review remain separate checks.
