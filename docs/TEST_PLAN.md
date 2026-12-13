# Test plan and traceability (WBS 1.5.1)

| Test ID | Requirement (Milestone 1 acceptance criterion) | Level | How | Result |
|---|---|---|---|---|
| T1 | Item removal lowers the count by one | Unit + integration | `npm test` (counting and removal-flow tests) | Passed, 13 Dec (17/17 server tests) |
| T2 | Counts correct in at least 95% of scenarios | Unit + system | `npm test` counting tests + Wokwi run of 20 scenarios | Unit part passed, 13 Dec; Wokwi runs pending (Muhammed) |
| T3 | Low-stock and empty alerts appear | Integration + E2E | `npm test` removal flow; `qa` E2E test T3 | Passed, 13 Dec |
| T4 | Mismatched item raises an alert and clears when removed | Integration + E2E | `npm test` mismatch test; `qa` E2E test T4; Wokwi: add 120 g to a 50 g slot | Passed (server + dashboard), 13 Dec; Wokwi run pending |
| T5 | Only the admin can change slot settings | Integration + E2E | `npm test` admin test; `qa` E2E tests T5a, T5b | Passed, 13 Dec (staff gets 403; admin change shows on dashboard) |
| T6 | Dashboard updates within 5 seconds of a removal | System (E2E) | `qa` E2E test T6 (10 runs); then Wokwi + stopwatch, 10 runs | Server + dashboard path passed, 13 Dec: avg 1.99 s, max 2.00 s; Wokwi→MQTT leg pending |
| T7 | Noise below the tolerance is ignored | Unit (boundary values) | `npm test` boundary tests (4 g, 44 g, 45 g) | Passed, 13 Dec |
| T8 | Restock list shows units needed | Integration + E2E | `npm test` restock test; `qa` E2E test T8 | Passed, 13 Dec |
| T9 | Device reconnects after Wi-Fi/MQTT loss | System | Stop and restart the simulation during a Wokwi run | Pending (needs Wokwi) |
| T10 | Staff can learn the dashboard quickly (usability) | Acceptance | 2 classmates complete "find the low-stock slot" without help; time it | Pending |

## Defect log
| ID | Found by / when | Description | Severity | Fixed in |
|---|---|---|---|---|
| D1 | Code review of starter build | Mismatch compared against the wrong (mismatched) weight, so one wrong item caused repeated alerts | Major | service.js |
| D2 | Code review of starter build | Low/empty alert closing logic duplicated and could leave an empty alert open | Minor | service.js |
| D3 | First test run | `npm test` script pointed at a folder Node 22 does not accept | Minor | package.json |
