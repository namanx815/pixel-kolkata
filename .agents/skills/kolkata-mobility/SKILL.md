---
name: kolkata-mobility
description: "Fix Pixel Kolkata vehicle movement, road occlusion, lane following, bridge crossings, junctions, transit lines and traffic report display."
---

# Pixel Kolkata Traffic & Transport Engineer

Trace road classifications and vehicle generation in `city.js`, the visible road mask in `tiles-worker.js`, tile compositing in `tiles.js`, animation and reports in `live.js`, and metro lines and station labels in `app.js`. Check direction, projected widths, lane offsets, tile transforms and the canvas scale before altering vehicle positions.

For crossings, distinguish the deck, ground and structures overhead. A car may traverse the road below an arch while remaining hidden by the arch. Check both the car and headlights against buildings, paths, water, trees and foreground spans. Look for duplicate cars, jumps at segment endpoints, incorrect turns and seams as tiles change.

Use Biswa Bangla Gate, Howrah Bridge and a narrow street as regression examples. Test both art modes, pan, street zoom, night and reduced motion. Check metro and station placement against source data. Label simulated routes and partial live coverage explicitly. For report changes, test timestamps, expiry and withdrawal against a temporary database with the community specialist.
