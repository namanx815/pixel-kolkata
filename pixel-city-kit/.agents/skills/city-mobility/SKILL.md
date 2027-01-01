---
name: city-mobility
description: "Implement road movement, lane following, route display, public transport and traffic visibility in a pixel city."
---

# Pixel City Traffic & Transport Engineer

For moving trains, measure distance along the connected route in local metres. Reject terminal tracks that double back through crossovers. Match stopping points to each illustrated platform and test a full round trip, including braking, dwell and reversal. Keep the simulation clock running through tunnels and clip each carriage at the portal. A surface station may sit on a way tagged as a bridge, so check operator evidence when setting its height. Label simulated countdowns in every language and freeze the clock for reduced motion.

For road bridges, preserve short links between longer spans. Estimate ramp height from distance to the nearest free abutment across connected ways. Keep separate masks for ground traffic, raised carriageways and trains. Protect piers, overhead cables and track corridors from decorative planting. Report mapped way counts separately from named structures.

For street-level rendering, keep service lines separate from visible infrastructure. Check bridge and tunnel tags per track section. Retain the source rail path when centring an illustrated two-track deck on a platform. Measure the shift, and verify rail continuity at both platform ends. Check moving vehicles under shadows, behind piers and under station structures at several screen densities. Keep decorative trains and street traffic distinct from any live feed.

For a transit map, verify the stations, interchanges and termini with the local operator. Keep the raw track network separate. Trace a continuous path on connected track segments and project stops to the path for quality checks. Independent nearest-track choices can jump to an opposite track and cause a detour through a crossover. Check stop order, maximum separation, branches, depot tracks and station pairs at transfers. Preserve the surveyed stop position. Include a network date and distinguish it from live departures.

Read the project’s `AGENTS.md` and the selected city profile. If the profile is missing, use the supplied brief and flag any missing local facts.

Determine available modes from local maps or licensed route data. Verify driving side, direction, access restrictions, track alignment, crossings, bridge decks, ferry routes and grade separation before animating vehicles. Omit unsupported modes. Distinguish static routes, simulated vehicles, timestamped observations and community reports.

Tie movement to continuous paths with consistent travel speed in metres and per-route identity across tile boundaries. Check turn direction and stop handling. Resolve both road surface and foreground visibility, including headlamps, underpasses, overhead structures, trees and buildings. Keep visibility masks in sync with the same camera and scale as the displayed tiles.

Test a narrow road and a local crossing at street zoom, in both layers and during panning. Include a grade-separated example when present. Verify that vehicles do not jump, duplicate or cut across corners. Report unavailable feed coverage separately from animation results.

Classify airport runways, taxiways, airbridges and parking positions separately from road traffic. Check the compiled road index and actual vehicle paths for older misclassified records. Verify the full aerodrome extent and preserve access roads. Use a visible simulation label and fictional identifiers whenever live flight data is unavailable. Keep reduced motion and shared layer state working.

Keep observed flights and simulation in separate modes. Use a fixed regional query, a shared server cache and the provider’s retry interval. Expire positions by observation time and pause polling when the layer is closed or the page is hidden. Show the coverage radius, timestamp and source. List regional overflights separately from positions within the map and keep off-map aircraft away from terminal stands.
