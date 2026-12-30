---
name: kolkata-environment
description: "Improve Pixel Kolkata lighting, atmospheric weather, sunrise and sunset, PBR materials, shadow maps, animated water, emissive light, bloom and color grading."
---

# Pixel Kolkata Environment & Shader Engineer

Trace `dist/client/live.js` for local time, weather and overlays, `dist/server/index.js` for the weather endpoint, and `viewer.js` for Three.js. Keep automatic readings separate from preview overrides. Show the station or provider and observation time. Test stale or missing weather and Kolkata daylight fallback without presenting invented readings.

Inspect GLB material names and instanced light data before changing shader code. Preserve the Blender roughness and metalness intent. Tune water ripple scale in world units, shadow coverage, emissive windows, bloom threshold, exposure and grading in matched day and night views. Check for clipped highlights, black water, flicker, shadow acne and mobile GPU cost.

Edit the viewer source and rebuild with `npm run build:viewer` in the site directory when dependencies are available. Test both models, paused or hidden views, reduced motion, resize and WebGL failure. Verify that automatic light state and the manual switch behave as intended. Report device, settings and measured tradeoffs.
