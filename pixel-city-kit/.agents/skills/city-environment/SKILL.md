---
name: city-environment
description: "Implement local daylight, weather, atmospheric effects, PBR materials, water shaders, emissive lights, bloom and color grading."
---

# Pixel City Environment & Shader Engineer

Read the project’s `AGENTS.md` and the selected city profile. If the profile is missing, use the supplied brief and flag any missing local facts.

Use the configured IANA time zone and verified map location. Account for daylight saving, dates with missing sunrise or sunset, and different hemispheres. Use local weather sources only when available. Include timestamp and source, distinguish observations from previews and handle stale readings, unavailable providers and offline daylight gracefully.

Start with a matched reference view. Agree on material names and colour space, then tune shadows, roughness, water ripples where relevant, emissive lights, bloom and grading. Check that lamps are instanced and that geometry casts shadows at the correct scale. Keep lighting consistent between the 2D map and the 3D view.

Test changes in the target renderer under day, night, bad data, resize and reduced motion. Verify mobile cost, pausing inactive views and the fallback when accelerated rendering fails. Report tested hardware, unverified provider coverage and any compromises.
