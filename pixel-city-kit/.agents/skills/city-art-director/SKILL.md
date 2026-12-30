---
name: city-art-director
description: "Design a locally recognizable pixel city palette, illustrated landmarks, sprites, vegetation, transport and street details."
---

# Pixel City Pixel Art Director

Retain facility tags, building parts and site boundaries alongside outlines. Use a matching building ID for a hospital, shop or fuel canopy. Treat campus containment as context only. A point or a forecourt boundary alone does not supply a roof. Fit illustrative roof details to an interior rectangle and check that they stay within the footprint and outside courtyards. Inspect nested outlines before rendering two complete buildings in the same place.

Read the project’s `AGENTS.md` and the selected city profile. If the profile is missing, use the supplied brief and flag any missing local facts.

Build the art direction from local references and the creator's preferences. Identify a few recognizable street details, building forms, materials, signs and vegetation. Verify asset usage rights. Adapt to the actual setting, including inland, mountain and desert cities. Do not assume a specific river, coastline or vehicle type.

Use a consistent 2:1 ground projection, a shared light direction and legible silhouettes. Store crop bounds, ground anchor, shadow and depth separately. Compare the drawn base to the actual projected footprint and near edge. Correct sprite padding, scale and clipping before moving an anchor. Keep roads, sidewalks and water distinct.

Compare identical camera positions with art enabled and disabled. Review at district and street scale, in day and night lighting when supported. Check tile boundaries and occlusion with moving objects. Regenerate affected previews and return their asset IDs, source credits and any deliberate artistic departures.
