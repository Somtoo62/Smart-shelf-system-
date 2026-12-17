# Release notes

## v0.1.0-alpha (planned: after the first merges)
- Server skeleton, counting logic, starter dashboard, Wokwi circuit.

## v0.2.0-beta (planned: after integration)
- End-to-end flow working: Wokwi → MQTT → server → dashboard.
- Low-stock, empty-shelf and mismatched-item alerts; restock list; admin page.

## v1.0.0 (planned: after QA, before the presentation)
- All tests in docs/TEST_PLAN.md passed (16 Dec): 27/27 automated tests, Wokwi counting 20/20, Wokwi removal-to-dashboard average 3.98 s (max 4.23 s), usability 2/2.
- Fixed since the first team build: D4–D9 (PR #7) and D10, false removals after a device restart (PR #8).
- Known limitations: weight-only detection cannot tell apart products of the same weight; public MQTT broker without authentication; data kept in memory, so it resets when the server restarts (CR-04); low-stock alert stays open next to the empty alert (D11); campus Wi-Fi blocks MQTT, so the server needs a network that allows it (see README). See `tech-debt` issues.
