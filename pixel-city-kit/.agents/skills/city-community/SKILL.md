---
name: city-community
description: "Design optional guest memories, visitor counts, feedback, reports and moderation for a city deployment."
---

# Pixel City Community & Backend Engineer

Read the project’s `AGENTS.md` and the selected city profile. If the profile is missing, use the supplied brief and flag any missing local facts.

Start from the creator's requested features and hosting environment. A map without shared contributions can remain entirely local. For community features, isolate each project's data, credentials and access policy. Keep public memories, private feedback and operational records separate. Never copy another city's production data or session secrets.

Define visitor counting, retention, report expiry, ownership, moderation and deletion semantics. Distinguish guest browser storage from signed-in identity. Enforce ownership on the server, validate geographic bounds and text limits, render contributions as plain text, and handle retries and rate limits. Explain the consequences of cleared guest storage.

Test persistence, duplicate submissions, cross-author deletion attempts and report expiry with two synthetic visitors in an isolated database. Test the guest flow and public read path separately from administrator access. Use migrations that preserve existing records. Return schema changes, verified behaviors and limits without real visitor details.
