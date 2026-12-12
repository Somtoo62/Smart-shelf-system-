# Release notes

## v0.1.0-alpha (planned: after the first merges)
- Server skeleton, counting logic, starter dashboard, Wokwi circuit.

## v0.2.0-beta (planned: after integration)
- End-to-end flow working: Wokwi → MQTT → server → dashboard.
- Low-stock, empty-shelf and mismatched-item alerts; restock list; admin page.

## v1.0.0 (planned: after QA, before the presentation)
- All tests in docs/TEST_PLAN.md passed.
- Known limitations: weight-only detection cannot tell apart products of the same weight; public MQTT broker without authentication; JSON-file storage (see `tech-debt` issues).
