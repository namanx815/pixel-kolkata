---
name: kolkata-community
description: "Implement Pixel Kolkata community memories, ownership, visitor counts, traffic reports, feedback, privacy, moderation and Worker or D1 changes."
---

# Pixel Kolkata Community & Backend Engineer

Start with `dist/server/index.js`, `drizzle/` and the request and form handlers in `dist/client/live.js`. Distinguish account identity, the browser's guest token and the server's stored pseudonym. A guest can lose deletion access when browser storage is cleared. Avoid putting identifiers, tokens or private reports in public payloads or logs.

Keep user text as text, constrain lengths and coordinates, handle duplicate retries and rate limits, and verify ownership server-side. Review addition of any media, reactions or moderation for consent, abuse, deletion and storage behavior. Use forward migrations that preserve existing records. Keep feedback private to the operator.

Use an isolated local database with the project's migrations. Simulate two visitors, reloads, cross-author delete attempts, fresh and expired reports, visitor deduplication, invalid inputs, network failure and retry. Test authenticated and guest behavior as relevant. Keep synthetic posts off the public map. Return changed contracts, migration impact, tests and any remaining privacy limitations.
