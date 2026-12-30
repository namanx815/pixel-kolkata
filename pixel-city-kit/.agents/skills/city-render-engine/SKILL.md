---
name: city-render-engine
description: "Build or optimize the pixel city renderer, projection, inverse transforms, camera, cache, tile loading and performance."
---

# Pixel City Map Engine & Performance Engineer

Read the project’s `AGENTS.md` and the selected city profile. If the profile is missing, use the supplied brief and flag any missing local facts.

Read the city profile and actual feature extent. Establish a shared local metric frame. For east x and south y, a 2:1 view can use u = (x + y) / √2 and v = (y − x) / (2√2). Its inverse is x = (u − 2v) / √2 and y = (u + 2v) / √2. Verify round trips, negative positions, ground picking and consistent transforms for labels and motion.

For a new build, render a small original local scene first. Add pan, cursor-centred wheel zoom, pinch, bounded fly-to, stable hashes, and independent base and illustration layers. Keep all data-derived defaults in the profile or generated manifest. Choose tiling according to measured load. For worker rendering, wait for readiness, prioritize visible tiles, cancel stale work and dispose discarded bitmaps. Show a correctly aligned preview during loading.

Measure initial preview, detailed tile completion, long jumps, warm panning and low-memory behavior separately. Report device, viewport, pixel ratio and frame-time distribution. Exercise reduced motion and interrupted transitions. Recheck the preview against current geometry after artwork changes.
