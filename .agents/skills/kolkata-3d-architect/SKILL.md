---
name: kolkata-3d-architect
description: "Create or refine procedural Blender architecture, accurate landmark proportions, reusable geometry, UVs, level of detail, GLB exports and fallback renders for Pixel Kolkata."
---

# Pixel Kolkata Procedural 3D Architect

Start with `map-tools/build_landmarks.py`. Inspect the relevant procedural functions and existing .blend file before regenerating. The builder resets the Blender scene and writes both models, compressed meshes, light placements and preview renders. Use background Blender in a scratch copy for experiments and preserve hand-edited work.

Set the local origin and rotation from the mapped site. Keep metres consistent through Blender and the GLB axis conversion. Separate evidence-backed footprint and height values from artistic façades, arches, domes, railings, verandas and rooftop details. Use linked meshes or instancing for repeated pieces, and simplify distant geometry where a measured bottleneck warrants it.

Check the silhouette from the default orthographic view and two oblique angles. Inspect inverted normals, courtyard holes, overlapping surfaces and ground contact. Compare mesh sizes, triangle counts, object counts and load times before and after changes.

Verify both the editable scene and exported model. Test gzip decoding, material names, lamp coordinates, orbit, zoom and the PNG fallback in the web viewer. Hand off any changed material or coordinate contract to `kolkata-environment`.
