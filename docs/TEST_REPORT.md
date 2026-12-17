# Test report (WBS 1.5.1), owner: Peter Adepoju

**Build tested:** team build on `main` at commit `e1fe3bf` (after PR #7). **Dates:** 15–16 December 2026.

**Environment:**
- Automated tests: Node.js 22, Chromium (Playwright 1.49), server on localhost.
- System tests: Wokwi ESP32 project (`MQTT_TOPIC = smartshelf/halic-sen4100/readings`, `CAL_FACTOR = 0.42`) → public broker `broker.hivemq.com` → server on a Windows laptop → staff dashboard in Chrome.
- The laptop ran on a **phone hotspot** with `MQTT_BROKER=ws://broker.hivemq.com:8000/mqtt`, because the campus Wi-Fi blocks MQTT ports 1883 and 8000 (risk R14). Wokwi itself connects on port 1883 through Wokwi's own network.

## Summary
| Suite | How to run | Tests | Passed |
|---|---|---|---|
| Server unit tests (counting logic, status) | `cd server && npm test` (tests 1–8) | 8 | 8 |
| Server service and store tests (alerts, restock, events, login) | `cd server && npm test` (tests 9–14) | 6 | 6 |
| Server HTTP API tests (roles, admin update, validation) | `cd server && npm test` (tests 15–17) | 3 | 3 |
| End-to-end dashboard tests (browser) | start server, then `cd qa && npm run e2e` | 10 | 10 |
| **Total automated** | | **27** | **27** |
| T2: Wokwi counting scenarios (system) | manual, see below | 20 | 20 |
| T6: Wokwi removal → dashboard time (system) | manual, stopwatch, 10 runs | 10 | 10 |
| T9: reconnection (system) | manual | 4 | 4 (defect D10 found and fixed) |
| T10: usability (acceptance) | 2 classmates | 2 | 2 |

## End-to-end results (team build, 16 Dec)
| ID | Test | Result |
|---|---|---|
| E1 | Wrong password is refused | Pass |
| E2 | Staff dashboard shows all 3 slots after login | Pass |
| T6 | Removal visible on the dashboard within 5 s, 10 runs (server + dashboard path) | Pass: average 1.99 s, maximum 2.00 s |
| T3 | Low-stock and empty alerts appear on the dashboard | Pass |
| T8 | Restock list shows units needed | Pass |
| T4 | Mismatch badge appears, count stays correct, badge clears when the item is removed | Pass |
| E3 | Staff can mark an alert as done | Pass |
| T5a | Staff cannot use the admin page (page blocked, API returns 403) | Pass |
| T5b | Admin changes slot 2's product and the staff view shows it | Pass |
| E4 | Log out returns to the login form | Pass |

## Calibration check (16 Dec)
Load cell 1 set to 0.60 kg in Wokwi → Serial Monitor `grams=600.0` → dashboard **Lays 12 / 20**. A setting of 0.61 kg read 609.5 g (error 0.5 g, 0.1%) and was correctly flagged as a wrong item, because 9.5 g is more than the 5 g tolerance for a 50 g bag.

## T2: counting scenarios in Wokwi (16 Dec)
Slots: 1 = Lays 50 g (capacity 20, low at 5), 2 = Doritos 120 g (capacity 15, low at 4), 3 = Water 520 g (capacity 8, low at 2). All load cells started at 0.

| # | Slot | Weight read (g) | Expected | Dashboard | Result |
|---|---|---|---|---|---|
| 1 | 1 | 600.0 | 12, OK | 12, OK | Pass |
| 2 | 1 | 550.0 | 11 | 11, OK | Pass |
| 3 | 1 | 450.0 | 9 | 9, OK | Pass |
| 4 | 1 | 500.0 | 10 | 10, OK | Pass |
| 5 | 1 | 250.0 | 5, low alert | 5, Low stock + low alert | Pass |
| 6 | 1 | 0.0 | 0, empty alert | 0, Empty + empty alert | Pass |
| 7 | 1 | 1000.0 | 20, alerts clear | 20, OK, alerts cleared | Pass |
| 8 | 2 | 1200.0 | 10 | 10, OK, empty alert cleared | Pass |
| 9 | 2 | 1078.6 | 9 | 9, OK | Pass |
| 10 | 2 | 478.6 | 4, low alert | 4, Low stock + low alert | Pass |
| 11 | 2 | 1800.0 | 15, alert clears | 15, OK | Pass |
| 12 | 3 | 4159.5 | 8 | 8, OK, "All slots full" | Pass |
| 13 | 3 | 3638.1 | 7 | 7, OK | Pass |
| 14 | 3 | 1038.1 | 2, low alert | 2, Low stock + low alert | Pass |
| 15 | 3 | 0.0 | 0, empty alert | 0, Empty + empty alert | Pass |
| 16 | 3 | 28.6 | stays 0 (noise) | 0, Empty | Pass |
| 17 | 1 | 1119.0 | mismatch, count kept | "Check: wrong item" + mismatch alert, count kept | Pass |
| 18 | 1 | 1000.0 | 20, mismatch clears | 20, OK | Pass |
| 19 | 2 | 1850.0 | mismatch, stays 15 | "Check: wrong item" + mismatch alert, 15 | Pass |
| 20 | 2 | 1800.0 | 15, mismatch clears | 15, OK | Pass |

**Result: 20 / 20 correct (100%; criterion ≥ 95%).** Scenario 16 was run on slot 3: the Wokwi slider moves in about 10 g steps, which is larger than slot 1's 5 g tolerance, so a small "noise" change could only be made on the 520 g slot (tolerance 52 g).

## T6: removal to dashboard time with Wokwi (16 Dec)
Slot 1 from 1.00 kg down to 0.50 kg, one bag (50 g) per step. Time measured with a phone stopwatch in lap mode, so each time also includes the key presses and the tester's reaction time (an upper bound).

| Run | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Seconds | 4.13 | 3.77 | 3.97 | 4.05 | 3.94 | 4.07 | 3.94 | 4.23 | 4.01 | 3.72 |

**Result: 10 / 10 under 5 s; average 3.98 s, maximum 4.23 s.** The extra time compared with the server + dashboard path (about 2 s) comes from the firmware reading three load cells per cycle, the public broker and the phone hotspot. The margin is 0.77 s, so a speed improvement is logged as tech debt (TD5).

## T9: reconnection (16 Dec)
| Step | Result |
|---|---|
| Public broker dropped the device connection several times during T2 ("Publish failed") | Firmware reconnected by itself and re-sent the current weight; no reading was lost. Pass |
| Wokwi simulation stopped for 10 s and started again | Device reconnected to Wi-Fi and MQTT, readings reached the dashboard. Pass, **but defect D10 found** |
| Retest after the D10 fix (PR #8): slot 1 at 1.00 kg, Wokwi stopped and started without changing the slider | Lays stayed at 20 / 20 (1000.0 g), no removal in the server log. Pass |
| Server stopped (Ctrl+C) and started again | Counts were back on the dashboard within about 10 s from the device heartbeat. Pass. Users must log in again, because sessions are kept in memory |

## T10: usability (16 Dec)
Two classmates who are not on the team were given the logged-in staff dashboard and asked only: "Which shelf needs restocking, and how many items does it need?" (Correct answer: slot 1, Lays, 15 needed.) Target: correct answer without help, under 30 s.

| Person | Time | Help with the dashboard | Result |
|---|---|---|---|
| P1 | 27 s | None (asked to hear the question again once) | Pass |
| P2 | 15 s | None | Pass |

## Defects
See the defect log in `TEST_PLAN.md`. Integration and system testing on 15–16 Dec found 8 defects (D4–D11): D4–D9 fixed in PR #7, D10 fixed in PR #8 and retested, D11 open as a known limitation.

## Notes for the demo
- Run the server on a phone hotspot with `MQTT_BROKER=ws://broker.hivemq.com:8000/mqtt` (campus Wi-Fi blocks MQTT).
- Change weights with the arrow keys (10 g per press) rather than dragging; dragging passes through in-between weights and can create short-lived mismatch events.
