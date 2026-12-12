# Test report (WBS 1.5.1), owner: Peter Adepoju

**Build tested:** starter build, before merge into the team repository. **Date:** 13 December 2026.
**Environment:** Node.js 22, Chromium (Playwright 1.49), server on localhost, readings sent over HTTP (the same handler the MQTT subscriber calls).

## Summary
| Suite | How to run | Tests | Passed |
|---|---|---|---|
| Server unit tests (logic) | `cd server && npm test` | 12 | 12 |
| Server integration tests (API + service + login) | `cd server && npm test` | 5 | 5 |
| End-to-end dashboard tests (browser) | start server, then `cd qa && npm run e2e` | 10 | 10 |
| **Total automated** | | **27** | **27** |

## End-to-end results
| ID | Test | Result |
|---|---|---|
| E1 | Wrong password is refused | Pass |
| E2 | Staff dashboard shows all 3 slots after login | Pass |
| T6 | Removal visible on the dashboard within 5 s, 10 runs | Pass: average 1.99 s, maximum 2.00 s |
| T3 | Low-stock and empty alerts appear on the dashboard | Pass |
| T8 | Restock list shows units needed | Pass |
| T4 | Mismatch badge appears, count stays correct, badge clears when the item is removed | Pass |
| E3 | Staff can mark an alert as done | Pass |
| T5a | Staff cannot use the admin page (page blocked, API returns 403) | Pass |
| T5b | Admin changes slot 2's product and the staff view shows it | Pass |
| E4 | Log out returns to the login form | Pass |

**T6 note:** the delay is set by the dashboard's 2-second refresh, so the worst case on this path is about 2 s. The Wokwi → MQTT leg adds the firmware loop (0.5 s) and broker delay; it must be timed with Wokwi to close T6.

## Still to run
| ID | Test | Needs | Owner |
|---|---|---|---|
| T2 | 20 counting scenarios in Wokwi | Wokwi project running | Muhammed, Peter |
| T4, T6 | Same tests with Wokwi as the input | Wokwi + server | Peter |
| T9 | Reconnection after the simulation is stopped and restarted | Wokwi + server | Muhammed |
| T10 | Two classmates find the low-stock slot without help | Running demo | Peter |

## Defects
No new defects found by the end-to-end tests. Defects D1–D3 (found earlier by review and the first test run) are fixed; see TEST_PLAN.md.
