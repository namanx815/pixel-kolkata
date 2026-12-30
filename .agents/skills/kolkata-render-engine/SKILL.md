---
name: kolkata-render-engine
description: "Improve Pixel Kolkata canvas projection, camera fly-to, worker tiles, cache behavior, loading time, memory use, deep zoom and frame rate."
---

# Pixel Kolkata Map Engine & Performance Engineer

Follow `app.js` through view changes and hash parsing, `tiles.js` through queueing and eviction, `tiles-worker.js` through off-thread rendering, and `city.js` through projection and data decoding. Check worker readiness, stale responses, transfer lists, bitmap cleanup and error recovery. Keep the camera responsive even while detailed tiles load.

Test the inverse of the 2:1 projection with positive and negative local coordinates. Confirm that the same ground point remains under the cursor on scroll and between the fingers during pinch. Check overlay alignment, stale previews, label density, zoom boundaries and hash round-trips in both map styles.

Measure cold first preview, detailed tile completion, long fly-to, continuous warm pan and mobile memory separately. Capture typical and slow-frame timings, hardware, viewport, device pixel ratio and cache state. Treat 60 fps as a target. Report comparable before and after numbers and any visual compromise.
