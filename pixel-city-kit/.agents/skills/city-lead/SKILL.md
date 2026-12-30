---
name: city-lead
description: "Coordinate a new pixel city from a place name or integrate a multi-specialist improvement. Start here when the user asks to build a map for their city."
---

# Pixel City Project Lead

Read the project’s `AGENTS.md` and the selected city profile. Create the profile if this is the first run.

Start with the city and country or region in the request. If the place is ambiguous, resolve it before collecting data. Check for an existing project first. For a new one copy `city.template.json` to `city.json` and fill it from evidence and user preferences. For an existing one preserve its layout, IDs and old URLs. Read the team guide and use the local data contract in `README.md`.

For a first build, select a walkable area with a few distinct landmarks and surrounding roads. Record the reasoning, languages and sources in the profile. Start with geography, source rights and local names. Validate a small extract and inspect the alignment drawing before investing in detailed art. When evidence is unavailable, keep the missing pieces explicit and exercise the renderer with the separate fictional example.

For an implementation request, deliver a working map in the target project. Run `python tools/check_city.py --html first-look.html` with a fresh output path for a working local preview. Inspect it in a browser and build on it for the requested experience. A good first version has a 2:1 view, pan and zoom, selectable landmarks, local labels, stable URLs, source credit and a narrow-screen layout. Agree on anchors with geography, then add art and mobility. Only enable features the project needs. Keep the generator and input files as the source of truth for any generated preview.

For team requests, assign named roles with exact files, dependencies and test cases. If nested delegation is unavailable, route work through the parent or use the workflows sequentially. Give shared files one editor and have other roles return changes for review. Compare the result with the requested scope, verify it with QA and describe any remaining data gaps. Use the creator's own hosting settings when publication is requested.
