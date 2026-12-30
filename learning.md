# Pixel Kolkata learning log

Shared by the [project team](AGENTS.md#roster). The numbered entries record decisions and outcomes in order. The first seven entries reconstruct earlier work from the project history, files and test results. Their role labels identify who should use the lesson today, without implying those agents ran earlier. Historical commit IDs refer to the original hosted checkout.

## Agent map

| Agent | What to track | Starting entries |
| --- | --- | --- |
| [kolkata-lead](.codex/agents/kolkata-lead.toml) | Scope, handoffs, integration, release decisions and unresolved risks | 06, 07, 08 |
| [kolkata-geo-engineer](.codex/agents/kolkata-geo-engineer.toml) | Evidence, feature IDs, coordinate errors and anchor corrections | 01, 02, 05 |
| [kolkata-3d-architect](.codex/agents/kolkata-3d-architect.toml) | Footprints, geometry, scale, mesh reuse and exports | 01, 03, 06 |
| [kolkata-art-director](.codex/agents/kolkata-art-director.toml) | Sprite bounds, silhouette, shadows, palette and clipping | 02, 05 |
| [kolkata-environment](.codex/agents/kolkata-environment.toml) | Weather sources, stale readings, water, materials and lighting | 04, 06 |
| [kolkata-mobility](.codex/agents/kolkata-mobility.toml) | Road alignment, crossing depth, vehicle visibility and feed coverage | 03, 05 |
| [kolkata-render-engine](.codex/agents/kolkata-render-engine.toml) | Projection, tile readiness, loading and measured frame times | 05, 06 |
| [kolkata-interface](.codex/agents/kolkata-interface.toml) | Touch and keyboard behavior, language, layout and share links | 03, 06 |
| [kolkata-community](.codex/agents/kolkata-community.toml) | Ownership, guest access, persistence, privacy and reports | 03, 06 |
| [kolkata-historian](.codex/agents/kolkata-historian.toml) | Landmark identity, source quality and bilingual accuracy | 05, 06 |
| [kolkata-qa](.codex/agents/kolkata-qa.toml) | Reproduction steps, verification scope, regressions and outstanding tests | 04, 05, 06, 07 |

## Entry format

Append the next number, local date, short title and outcome. Use the exact agent names from the table for search. Identify responsibility separately from actual participation when needed.

~~~markdown
### NN · YYYY-MM-DD · Change or investigation · Outcome

**Roles** — Relevant agent names
**Work** — Goal, changes and affected files or commit.
**Mistake or limitation** — Observed failure, impact and cause if established.
**Improvement** — What changed and what to repeat or avoid.
**Verification** — Specific check, result and anything untested.
**Follow-up** — Open issue or earlier entry resolved, with an owner where useful.
~~~

Omit inapplicable lines. Distinguish observations from suspected causes. Keep follow-ups in later entries linked by number so the original record remains intact.

## Iterations

### 01 · 2026-12-29 · B.B.D. Bagh footprint study · Completed

**Roles** — kolkata-geo-engineer, kolkata-3d-architect

**Work** — Converted the local OpenStreetMap extract around Lal Dighi into GeoJSON and an editable Blender scene.

**Improvement** — Retained complete outlines at the query boundary and preserved the four courtyards of Writers’ Building. Keep the source footprint separate from estimated height and decorative detail.

**Verification** — The [study report](examples/bbd-bagh/bbd-bagh-quality.md) records 28 building meshes and one water mesh. The reported coverage applies to this study area.

### 02 · 2026-12-29 · First city map · Released privately

**Roles** — kolkata-geo-engineer, kolkata-art-director, kolkata-render-engine

**Work** — Site commit `2a2e46a` introduced the isometric map, search, featured places and illustrated landmarks over a 24 km by 24 km extract.

**Mistake or limitation** — A plausible place name and a visually centered sprite could conceal a wrong feature ID or oversized artwork. Users later reported landmarks sitting across roads.

**Improvement** — Compare the source feature, projected footprint and visible art separately. Entry 05 records the corrections.

### 03 · 2026-12-29 · Community features and 3D viewer · Released with traffic limitations

**Roles** — kolkata-community, kolkata-interface, kolkata-mobility, kolkata-3d-architect

**Work** — Site commit `507675c` added persistent memories, visitor counts, traffic reports, weather and two orbitable Blender scenes.

**Mistake or limitation** — Keyboard shortcuts interfered with typing in the memory form. The embedded Waze map loaded while its incident request returned HTTP 403 in automated testing.

**Improvement** — Excluded editable fields from map shortcuts and added community reports that expire after 30 minutes. Keep decorative vehicles, community observations and provider incidents distinct.

**Verification** — Local tests covered typed text, reload persistence, visitor deduplication, author-only deletion and traffic report withdrawal. The external incident feed remained unverified.

### 04 · 2026-12-29 · Weather recovery · Fallback verified

**Roles** — kolkata-environment, kolkata-qa

**Mistake or limitation** — Local weather checks passed, but the hosted endpoint returned HTTP 503. A successful deployment alone did not establish that weather worked.

**Improvement** — Site commit `1cbe24d` added labelled Kolkata airport observations and solar daylight calculations. The browser can also request Open-Meteo directly. Show source and observation time when available.

**Verification** — Simulated provider failure locally, tested direct browser recovery and confirmed a hosted airport reading. Intermittent failures recurred during entry 06.

### 05 · 2026-12-29 · Landmark alignment and vehicle occlusion · Corrected

**Roles** — kolkata-geo-engineer, kolkata-art-director, kolkata-mobility, kolkata-render-engine, kolkata-historian, kolkata-qa

**Mistake or limitation** — Prinsep Ghat focused on the station, Biswa Bangla Gate on a restaurant, and Eden Gardens on the pitch. Fixed sprite widths exceeded some building outlines. Moving cars were drawn over foreground objects.

**Improvement** — In `77a81e3`, selected the memorial, viewing gallery and outer stands. Used the 2:1 projection, clipped art to mapped footprints and masked vehicles and headlights to visible road pixels. For elevated structures, test the road beneath the span as well as the span itself.

**Verification** — The [map review](pixel-kolkata/dist/client/data/map.json) records 16 geometry checks and five matching place-index checks. The [feature evidence](pixel-kolkata/dist/client/data/places.geojson) preserves previous IDs. These checks validate consistency with the extract, not a ground survey.

### 06 · 2026-12-29 · Tiled map, improved scenes and public release · Published

**Roles** — kolkata-lead, kolkata-render-engine, kolkata-interface, kolkata-historian, kolkata-community, kolkata-3d-architect, kolkata-environment, kolkata-qa

**Work** — Site commit `77a81e3` also added numbered navigation, bilingual notes, guest posting and richer 3D scenes. Blender and Three.js now use shared lamp geometry, PBR materials, shadow maps, animated water, emissive lighting, bloom and color grading.

**Mistake or limitation** — Tile requests sent before worker initialization could leave the loader visible. Detailed tiles took time to arrive on long jumps. The audience changed during release, so the private deployment path could not be used.

**Improvement** — Wait for worker readiness, show a georeferenced preview while tiles render, and verify the current audience before publishing an already saved version. Test guest access from a signed-out browser.

**Verification** — One desktop Chrome pan test averaged about 60 fps. Mobile layout and both 3D scenes were inspected. Two isolated local guests could read a memory and only the author could remove it. A signed-out production retry opened the composer and showed weather after an initial timeout and HTTP 503. No test memory was published.

**Follow-up** — Recheck cold starts separately from warm panning. Guest deletion relies on retaining browser storage. Keep a regression case for unavailable weather from entry 04.

### 07 · 2026-12-29 · Reusable project team · Configured

**Roles** — kolkata-lead, kolkata-qa

**Work** — Added a lead and ten specialist definitions under `.codex/agents/`, matching skill shortcuts and a read-only QA script. Assigned a single writer to files shared by multiple roles.

**Verification** — Codex discovered all 11 agents and skills. The [asset check](.agents/skills/kolkata-qa/scripts/check_map.py) passed for 21 bilingual places, 147 compressed data files and two models. It does not test live services, browser rendering or historical accuracy.

### 08 · 2026-12-29 · Shared learning log · Configured

**Roles** — kolkata-lead, kolkata-qa

**Work** — Linked all 11 roles to this workspace log through [AGENTS.md](AGENTS.md#shared-learning-across-iterations). Consolidated the earlier changes, mistakes, checks and follow-ups here.

**Improvement** — The task owner records each outcome once, using specialist handoffs for team work. Review earlier evidence before repeating a fix. Keep routine maintenance silent and provide the learning history only on request.

### 09 · 2026-12-30 · Portable project team · Packaged

**Roles** — kolkata-lead, kolkata-geo-engineer, kolkata-render-engine, kolkata-qa

**Work** — Added [Pixel City Kit](pixel-city-kit/README.md) and an allowlisted [archive builder](map-tools/package_city_kit.py). Each local specialist has a city-neutral counterpart. Keep new shared techniques in sync with that counterpart. Only the empty iteration template is distributed.

**Mistake or limitation** — The earlier team assumed Kolkata place IDs, Bengali labels, a specific hosted checkout and a 21-place test. The first demo also showed rear walls through roofs. City profiles now supply local decisions, and face winding controls wall visibility.

**Verification** — All 11 skills validated. In this trusted workspace Codex discovered 11 native roles and 11 matching skills. In a fresh untrusted extraction only skills were visible. Validated the 42-file archive in isolation with a bilingual fictional district and a one-language, one-landmark inland variant. Tested escaped labels, invalid links, refusal to replace files, demo regeneration, pan, zoom and hash reload in Chrome.

### 10 · 2026-12-30 · Facility geometry and metro network · Checked locally

**Roles** — kolkata-geo-engineer, kolkata-art-director, kolkata-mobility, kolkata-render-engine, kolkata-qa, kolkata-lead

**Work** — Read-only facility and Metro research informed the [tag extract](map-tools/extract_facilities.py), [building matcher](map-tools/build_structures.py), [network compiler](map-tools/build_network.py) and city renderer. Matched source IDs or marked campus containment separately. Added a bilingual line selector, station links, route colours, transfer markers and direct stop selection.

**Mistake or limitation** — Compiled map cells lacked building use. Displaying every subway way in one colour included non-passenger infrastructure. Snapping stops to opposite tracks introduced a 5.4 km detour. Trace one connected path, check stop order and measure lateral errors. Quest Mall had two overlapping same-name polygons. Use one illustration with a documented approximate upper tier. A stale search result was clickable during debounce. Clear old results immediately.

**Improvement** — High-density backing stores, resolution-aware tiles, bounded caching, lazy worker image loading and requests while dragging. Large facilities use projected bounds to fit mobile screens. Propagated the matching and track-selection lessons to the portable art and mobility workflows.

**Verification** — [Offline checks](map-tools/check_facilities_and_metro.py) matched 2,821 building IDs and 632 facility records, five lines with 55 station names and 56 positions. Maximum departure from the representative track was 11.68 m. Both browser sizes passed facility searches, style changes, line selection, Bengali interchange reload and station search. At 1200×800 DPR 1 and 390×844 DPR 2, local headless Chrome warm alternating keyboard pans took 16.7 ms median and approximately 16.9 ms at the 95th percentile after changes. Local timings are sensitive to machine load. Facades and unrecorded heights remain illustrative.

### 11 · 2026-12-30 · Illustrated transport and street life · Published

**Roles** — kolkata-art-director, kolkata-mobility, kolkata-geo-engineer, kolkata-render-engine, kolkata-qa, kolkata-lead

**Work** — Version 5 combined the facility and network work in 478f9fd with the [elevated structures](pixel-kolkata/dist/client/elevated.js), [street scenes](pixel-kolkata/dist/client/street-art.js) and [vehicle atlas](pixel-kolkata/dist/client/vehicles.js) in 6d979c3. The [street extract](map-tools/extract_streets.py) supplies mapped bridge and shop context. Trains, vehicles, shopfront details and pedestrians are illustrations.

**Mistake or limitation** — Following one of the parallel tracks took the illustration off centre under some canopies. Overlapping round shadow caps made dark spots, and treating every shadow as an obstruction hid passing vehicles. A stair landing also appeared in a traffic lane.

**Improvement** — Keep source tracks intact and taper the illustrated centreline back to the rails over 80 m. Draw a continuous shadow and distinguish road shading from solid pillars during traffic occlusion. Place decorative stairs only on clear ground.

**Verification** — [Offline checks](map-tools/check_facilities_and_metro.py) covered seven elevated sections, a maximum 11.7 m deviation from source rails, 34 station scenes (28 tagged, four inferred, two point-only), 524 bridge-tagged road ways and 583 storefront contexts. Inspected Bengal Chemical, City Centre, Hemanta Mukhopadhyay and underground Esplanade, both styles and 390×844 and 1200×800 viewports. The simulated high-density phone kept 780-pixel backing widths for both the map and moving layer. Sites confirmed successful public deployment of version 5.

### 12 · 2026-12-30 · Train movement and road crossings · Published

**Roles** — kolkata-mobility, kolkata-geo-engineer, kolkata-render-engine, kolkata-art-director, kolkata-interface, kolkata-qa, kolkata-lead

**Work** — Commit 094e9bf replaces the parked trains from 11 with a [route simulation](pixel-kolkata/dist/client/rail-service.js). Trains brake, dwell, reverse at termini and keep time underground. Station glazing lights up as carriages pass. The [bridge compiler](map-tools/build_crossings.py) joins directions, lanes and names from [the dated OSM way extract](map-tools/extract_crossings.py) to the original road cells. The [road renderer](pixel-kolkata/dist/client/crossings.js) uses those ways for ramps, traffic, railings and distinct illustrations of Howrah Bridge, Vidyasagar Setu, Nivedita Setu and Vivekananda Setu.

**Mistake or limitation** — The closest track at Noapara made the Yellow Line double back through a crossover. A bridge tag alone overstated the height at Jessore Road and Mahanayak Uttam Kumar. Matching just the red colour channel put decorative trees on cables. The original 18 m road cutoff also removed short spans between neighbouring decks. Cold desktop startup exceeded a 14-second QA timeout once during simultaneous Chrome runs. The isolated rerun loaded Bengal Chemical in 6.38 seconds.

**Improvement** — Reject route reversals and choose a continuous terminal track within the station tolerance. Use [Indian Railways surface mapping](https://rb.indianrailways.gov.in/uploads/directorate/civil_engg/pdf/2022/Metro%20Kolkata%20Zonal%20Rly%20System%20Map%20-%202022.pdf) and [reported airport line elevations](https://timesofindia.indiatimes.com/city/kolkata/airport-hub-six-more-stations-all-set-to-redefine-kols-metro-commute-experience/amp_articleshow/123416753.cms) for exceptions. Check complete terrain colours and reserve rail space before planting. Estimate approach height over connected ways. Keep separate rendering masks for the ground, bridge and rail layers. Added these checks to the portable mobility workflow and repackaged the 42-file starter.

**Verification** — [Full round-trip test](map-tools/check_train_service.mjs) passed all 104 timed calls across five lines, six tunnel transitions, 888 mapped road segments and 45 named search destinations including ramps. The [Chrome checks](map-tools/check_moving_map.py) covered approach, platform dwell and departure at Bengal Chemical, a Green Line portal, underground Esplanade, surface Jessore Road, four Hooghly crossings, Maa Flyover, bridge aliases, Biswa Bangla Gate, both map styles, reduced motion, night and Bengali reload at 390×844. Regenerated six landmark previews. The read-only map smoke test and geometry checks passed. Sites confirmed public version 6.

**Follow-up** — Movement and countdowns are accelerated simulations. The mapped ways set the route and tunnel boundaries. Ramp geometry, tower positions, omitted lane widths and train sizes are estimates. Recheck tags and operator stop lists on each source refresh.

### 13 · 2026-12-30 · GitHub source distribution · Verified locally

**Roles** — kolkata-lead, kolkata-qa, kolkata-render-engine, kolkata-community

**Work** — Prepared a standalone source checkout at `github/pixel-kolkata` for the private repository. The app source matches hosted commit 094e9bf. Included a reproducible npm lockfile, an offline project check, map tools, agent workflows, the portable city kit and a development guide.

**Mistake or limitation** — The workspace contains a nested hosted Git checkout. Staging it directly in the outer repository could leave readers with a Git link instead of application files. The hosted manifest is specific to its project. A GitHub copy also needs separate hosting configuration for the API.

**Improvement** — Copy tracked app sources and an explicit list of toolkit files into a standalone repository. Exclude hosting identifiers, credentials, raw regional extracts, local archives and community data. Check for nested Git entries and broken relative links. Keep the original Sites checkout independent.

**Verification** — The viewer built from locked packages matched the published bundle byte for byte. Both agent teams, the synthetic demo, JavaScript syntax, disposable database migrations, map and model smoke checks, transport tests and facility checks passed. Source and data files matched the original application.
