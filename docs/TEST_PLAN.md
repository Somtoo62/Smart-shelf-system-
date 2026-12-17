# Test plan and traceability (WBS 1.5.1)

| Test ID | Requirement (Milestone 1 acceptance criterion) | Level | How | Result |
|---|---|---|---|---|
| T1 | Item removal lowers the count by one | Unit + integration | `npm test` (removal test); Wokwi T2 scenarios 2, 9, 13 | Passed, 16 Dec (17/17 server tests; Wokwi) |
| T2 | Counts correct in at least 95% of scenarios | Unit + system | `npm test` counting tests + Wokwi run of 20 scenarios | Passed, 16 Dec: 20/20 (100%) |
| T3 | Low-stock and empty alerts appear | Integration + E2E + system | `npm test` alert tests; `qa` E2E test T3; Wokwi scenarios 5, 6, 10, 14, 15 | Passed, 16 Dec |
| T4 | Mismatched item raises an alert and clears when removed | Integration + E2E + system | `npm test` mismatch tests; `qa` E2E test T4; Wokwi scenarios 17–20 | Passed, 16 Dec |
| T5 | Only the admin can change slot settings | Integration + E2E | `npm test` role tests; `qa` E2E tests T5a, T5b | Passed, 16 Dec (staff gets 403; admin change shows on dashboard) |
| T6 | Dashboard updates within 5 seconds of a removal | System | `qa` E2E test T6 (10 runs); Wokwi + stopwatch, 10 runs | Passed, 16 Dec: E2E avg 1.99 s, max 2.00 s; Wokwi avg 3.98 s, max 4.23 s |
| T7 | Noise below the tolerance is ignored | Unit + system | `npm test` noise test; Wokwi scenario 16 | Passed, 16 Dec |
| T8 | Restock list shows units needed | Integration + E2E | `npm test` restock test; `qa` E2E test T8 | Passed, 16 Dec |
| T9 | Device reconnects after Wi-Fi/MQTT loss | System | Broker drops during runs; Wokwi stop/start; server restart | Passed, 16 Dec; found defect D10, fixed and retested the same day |
| T10 | Staff can learn the dashboard quickly (usability) | Acceptance | 2 classmates complete "find the shelf to restock" without help; time it | Passed, 16 Dec: 27 s and 15 s, no help |

## Defect log
| ID | Found by / when | Description | Severity | Status |
|---|---|---|---|---|
| D1 | Code review of starter build, 13 Dec | Mismatch compared against the wrong (mismatched) weight, so one wrong item caused repeated alerts | Major | Fixed in starter build before hand-over |
| D2 | Code review of starter build, 13 Dec | Low/empty alert closing logic duplicated and could leave an empty alert open | Minor | Fixed in starter build before hand-over |
| D3 | First test run, 13 Dec | `npm test` script pointed at a folder Node 22 does not accept | Minor | Fixed in starter build before hand-over |
| D4 | Integration review of PR #6, 15 Dec | `server/.env.example` was empty, so the server used the old topic `smartshelf/team42/readings` and would not receive Wokwi data | Critical | Fixed in PR #7 |
| D5 | Integration review, 15 Dec | `tools/simulate.js` was empty; the next version lost its template strings and crashed with a syntax error | Major | Fixed in PR #7 |
| D6 | E2E run against team server, 15 Dec | API field names did not match the dashboard (`slot`/`slotId`, `at`/`createdAt`, no `items`): Slot and Time columns showed "undefined" or were blank | Major | Fixed in PR #7 |
| D7 | E2E test T8, 15 Dec | Slot products and capacities differed from the specification, so the restock test failed | Minor | Fixed in PR #7 |
| D8 | Dashboard check, 16 Dec | Removal events stored a negative item count ("removed (-3 item)") | Minor | Fixed in PR #7 |
| D9 | Repository check, 16 Dec | Duplicate `simulate.js` committed in the repository root | Minor | Fixed in PR #7 |
| D10 | System test T9, 16 Dec | Firmware calls `tare()` on every start. If the device restarts with products on the shelf, the stock is set to zero and the server records false removals (log: "18 Lays (-900g) -> removed") | Major | Fixed in PR #8 (`set_offset(0)` instead of `tare()`); retest 16 Dec: restart with 1.00 kg on slot 1 kept Lays at 20, no removal logged |
| D11 | System test T2, scenarios 6 and 15, 16 Dec | When a slot becomes empty, its low-stock alert stays open next to the empty alert | Minor | Open, known limitation (staff can close it with "Done") |

## Observations (not defects)
| ID | Observation | Action |
|---|---|---|
| O1 | Campus Wi-Fi blocks MQTT ports 1883 and 8000 (risk R14 occurred) | Demo runs on a phone hotspot with MQTT over WebSockets (`ws://broker.hivemq.com:8000/mqtt`) |
| O2 | Dragging a Wokwi slider passes through in-between weights, which can create short-lived mismatch events and, once, an extra count (21/20) | Change weights with the arrow keys in tests and in the demo; a real shelf changes by whole items |
| O3 | A `#` in a password in `.env` starts a comment, so the password was cut short and login failed | README now says to put such passwords in quotes |
| O4 | Server restart logs users out (sessions kept in memory) | Accepted with in-memory storage (CR-04) |
| O5 | Wokwi end-to-end time is 3.7–4.2 s, close to the 5 s limit | Logged as tech debt TD5 (read each load cell once per cycle; faster dashboard refresh) |
