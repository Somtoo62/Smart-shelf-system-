# Change Request (CR) Log

CCB for this project: Sixtus (Project Manager and group leader), Fatima (technical lead for the API), Peter (QA lead), Muhammed (IoT lead); the instructor is consulted for baseline changes.

| CR | Date | Change | Reason | Impact (scope / schedule / effort / risk) | Decision |
|---|---|---|---|---|---|
| CR-01 | 11 Dec 2026 | Device-to-server transport changed from HTTP to MQTT through a public broker (HTTP endpoint kept for tests) | Risk R2: the Wokwi simulator cannot reach a server on a laptop without extra set-up | Scope: 1.2.3 and 1.3.1 change; schedule: removes a blocker on the critical path; effort: +2 h; risk: public broker has no auth (logged as tech debt) | Approved by squad CCB |
| CR-02 | 11 Dec 2026 | Schedule re-baseline: build compressed into 11–16 Dec with all streams in parallel (fast-tracking) using a shared starter code base | EVM at 11 Dec: SPI 0.49, build work not started; original sprints missed | Scope: unchanged; schedule: new build window, end date kept; effort: same estimate; risk: higher integration risk, handled by daily merges and CI | Approved by squad CCB; instructor informed |
| CR-03 | 11 Dec 2026 | Data stored in a JSON file instead of a database server | Deadline; a database server adds set-up time and hosting risk | Scope: 1.3.1 simplified; effort: −4 h; risk: not suitable for many shelves (logged as tech debt) | Approved by squad CCB; superseded by CR-04 |
| CR-04 | 16 Dec 2026 | Data kept in server memory instead of a JSON file (as built in PR #6) | Found by QA: the merged server stores data in memory only; the device heartbeat rebuilds all counts within about 10 s after a restart, so a file adds little for the demo | Scope: 1.3.1 simplified further; effort: none (already built); risk: alerts, events and logins are lost on restart (logged as tech debt) | Proposed 16 Dec; approved when the CCB merges this PR |
