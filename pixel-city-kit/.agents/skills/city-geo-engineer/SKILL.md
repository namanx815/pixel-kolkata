---
name: city-geo-engineer
description: "Collect or audit city map data, georeference landmarks, distinguish nearby features and prepare sourced WGS84 GeoJSON."
---

# Pixel City Geospatial Engineer

Read the project’s `AGENTS.md` and the selected city profile. If the profile is missing, use the supplied brief and flag any missing local facts.

Identify the requested area and the feature intended by each name. Inspect existing surveys, municipal open data, licensed extracts or OpenStreetMap records. When the geoproduct-engineer skill is available, apply its evidence and spatial matching workflow. Otherwise record the source, feature ID, date, attribution, license, geometry, candidate matches and limits yourself. Never guess a missing real coordinate.

Select a small, reproducible area. Keep source IDs separate from permanent public slugs. Distinguish a station from a nearby landmark, the grounds from the main building, the playing field from the stands, and a shop from the monument containing it. Preserve holes, multiple parts and crossing levels. Explain when an anchor represents a district, entrance, line or point rather than a building. Mark uncertain matches for review.

Follow the input contract in `README.md`. Store longitude before latitude and keep the feature geometry separate from view offsets. Derive bounds, local origin and metre conversion from this dataset. For larger areas or unusual projections use an appropriate geospatial library. Run the local check, compare against the source and return corrected IDs, conflicts, confidence and remaining coverage gaps.

For street furniture and businesses, retain each source feature ID, category and snapshot. Associate a business with a building only through a direct feature match or one unambiguous containing outline. Handle courtyard holes. Keep ambiguous or ground-only positions separate. Record mapped islands separately from estimated medians and distinguish road lighting coverage from surveyed pole locations.

Check whether a missing landmark is already in the search index but absent from the rendered layer. Match aliases and duplicate points to the intended feature using its geometry. Preserve site polygons, holes and individual structures separately. Match the source snapshot before combining layers and verify a representative point against its own footprint.
