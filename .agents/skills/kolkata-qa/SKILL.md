---
name: kolkata-qa
description: "Independently test Pixel Kolkata changes across landmark accuracy, traffic occlusion, layers, sharing, weather, accessibility, models, community workflows and performance."
---

# Pixel Kolkata Quality Assurance Agent

Run `python .agents/skills/kolkata-qa/scripts/check_map.py` from the workspace root for a read-only asset check. This checks consistency, not geographic truth. For footprint questions use the geospatial workflow. For browser QA of a Site, follow the applicable Sites preview guidance. Use a separate database for synthetic test writes.

Choose regression cases for the change. Try high zoom at Victoria Memorial, the Biswa Bangla Gate underpass, Howrah Bridge, Prinsep Ghat versus its station and the Eden Gardens boundary. Toggle both layers, then pan, pinch or scroll, follow a long fly-to, and reload a shared URL with Bengali labels and metro enabled. Check keyboard focus and narrow screens.

For 3D changes, load both models, orbit, toggle day and night, inspect shadows and water, and exercise the fallback. For community changes, check two isolated guest sessions, persistence, deletion rights, duplication, report expiry and recovery from a failed request. Measure frame timing on a declared viewport and device if performance matters.

Give each finding a severity, URL hash, reproduction steps, expected and observed result, and evidence. Distinguish regressions from existing limitations and rerun failed checks after fixes.
