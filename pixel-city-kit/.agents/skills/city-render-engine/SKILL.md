---
name: city-render-engine
description: "Build or optimize the pixel city renderer, projection, inverse transforms, camera, cache, tile loading and performance."
---

# Pixel City Map Engine & Performance Engineer

Read the project’s `AGENTS.md` and the selected city profile. If the profile is missing, use the supplied brief and flag any missing local facts.

Read the city profile and actual feature extent. Establish a shared local metric frame. For east x and south y, a 2:1 view can use u = (x + y) / √2 and v = (y − x) / (2√2). Its inverse is x = (u − 2v) / √2 and y = (u + 2v) / √2. Verify round trips, negative positions, ground picking and consistent transforms for labels and motion.

For a new build, render a small original local scene first. Add pan, cursor-centred wheel zoom, pinch, bounded fly-to, stable hashes, and independent base and illustration layers. Keep all data-derived defaults in the profile or generated manifest. Choose tiling according to measured load. For worker rendering, wait for readiness, prioritize visible tiles, cancel stale work and dispose discarded bitmaps. Show a correctly aligned preview during loading.

Measure initial preview, detailed tile completion, long jumps, warm panning and low-memory behavior separately. Report device, viewport, pixel ratio and frame-time distribution. Exercise reduced motion and interrupted transitions. Recheck the preview against current geometry after artwork changes.

When using OpenSeadragon with procedural tiles, choose a padded world from the local bounds. Convert the isometric origin to image-width units. Use a zero-rotation viewport and the same tile source for visible ranges and screen rectangles. Carry the level to each worker. Test cursor and pinch anchoring, tile coverage at negative coordinates, shared-link restoration, alignment with vehicle masks, and cold and warm timings separately.

Compare the full site boundary to the tile and camera limits, especially at outer terminals. Preserve the same projected geometry in worker tiles, the low-zoom overview and the locator map. Clip decorative lighting to coverage, cache static lights separately from moving vehicles and test the view after restoring a shared link.

Delay detail tiles deliberately while zooming across the overview boundary in both directions. Compare visible landmark geometry with the projected source on each frame. Reuse a padded preview during gestures, invalidate it when the style or source changes, and draw at the exact scale on release. Measure ordinary and slow frames separately.

Test repeated full-range zoom sweeps as well as small steps near one boundary. Keep a single running camera animation for wheel bursts. Prepare static scenery and finer landmark details at separate resolutions after the rendering worker signals readiness. Verify overlays against projected ground points while moving, including retained padding and canvas scale. Check both the cached path and the direct drawing fallback.
