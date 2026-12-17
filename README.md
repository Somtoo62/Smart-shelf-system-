# SmartShelf: IoT-Based Shelf Inventory Monitoring System

SEN4100 Software Project Management, team project. A shelf with load cells (simulated in Wokwi) reports weight changes; the server turns them into item counts and alerts; staff see everything on a web dashboard.

```
Wokwi ESP32 + 3 HX711 load cells ──MQTT──▶ broker.hivemq.com ──▶ Node.js server ──REST──▶ Staff dashboard / Admin page
```

| Folder | WBS | Owner |
|---|---|---|
| `firmware/smartshelf-wokwi/` | 1.2.1, 1.2.2, 1.2.3 | Muhammed Yilmaz |
| `server/src/` (API, logic, MQTT) | 1.3.1, 1.3.2, 1.3.3 | Fatima Yusuf Mustapha |
| `server/public/` (dashboard, admin), `qa/` (end-to-end tests), `docs/TEST_PLAN.md`, `docs/TEST_REPORT.md` | 1.4.1, 1.4.2, 1.5.1 | Peter Adepoju |
| `docs/`, `.github/`, releases, EVM | 1.1.x, 1.5.2 | Sixtus Somtochukwu Onwunanzo |

## Run the server and dashboard
Needs Node.js 18 or newer.
```bash
cd server
cp .env.example .env        # Windows: copy .env.example .env  - then change the passwords
npm ci
npm test                    # all tests must pass
npm start                   # open http://localhost:3000
```
Log in as `admin` or `staff` with the passwords from `.env`. Without Wokwi you can test with `npm run simulate` in a second terminal.

**`.env` tips**
- If a password contains `#`, put it in quotes (`STAFF_PASSWORD="abc#123"`). Without quotes, everything after `#` is treated as a comment.
- If your network blocks MQTT port 1883 (the campus Wi-Fi does), use MQTT over WebSockets: `MQTT_BROKER=ws://broker.hivemq.com:8000/mqtt`. If port 8000 is blocked too, use a phone hotspot. The Wokwi device can stay on port 1883.
- The server reads `.env` only when it starts, so restart it after a change.

## Run the end-to-end dashboard tests
With the server running (`npm start` in `server/`):
```bash
cd qa
npm install
npx playwright install chromium
ADMIN_PASSWORD=<from .env> STAFF_PASSWORD=<from .env> npm run e2e
```
On Windows PowerShell set the passwords first: `$env:ADMIN_PASSWORD="..."; $env:STAFF_PASSWORD="..."`.

## Run the shelf in Wokwi
1. Go to https://wokwi.com, create a new **ESP32** project.
2. Replace `sketch.ino` and `diagram.json` with the files in `firmware/smartshelf-wokwi/`. Add a file `libraries.txt` with the same content as ours (HX711, PubSubClient).
3. `MQTT_TOPIC` in `sketch.ino` must be exactly the same as `MQTT_TOPIC` in `server/.env`. Both are set to `smartshelf/halic-sen4100/readings`.
4. Start the simulation. Click a load cell and set its weight with the slider; after clicking the slider, the arrow keys move it in exact 10 g steps. The Serial Monitor shows `Sent {"slot":1,"weight":...}` and the dashboard updates.
5. **Calibration:** done; `CAL_FACTOR = 0.42` (0.60 kg reads 600.0 g). To check it again, set load cell 1 to 1000 g, read `raw=` in the Serial Monitor; the factor is `raw / 1000`.

Slot setup used in the demo (change on the admin page): slot 1 = Lays 50 g (capacity 20, low at 5), slot 2 = Doritos 120 g (capacity 15, low at 4), slot 3 = Water 520 g (capacity 8, low at 2).

Test results: `docs/TEST_REPORT.md`.

## Git workflow (GitHub Flow)
- `main` is protected: no direct pushes, every change comes through a pull request with 1 approval and green CI.
- One branch per issue: `feature/<issue#>-short-name`, `fix/<issue#>-short-name`.
- Commit messages start with the issue: `#12 add mismatch alert`.
- Releases are tagged: `v0.1.0-alpha`, `v0.2.0-beta`, `v1.0.0` (see `docs/RELEASE_NOTES.md`).
- Shortcuts get an issue with the `tech-debt` label. Scope changes go through `docs/CHANGE_REQUEST_LOG.md`.

See `docs/DEFINITION_OF_DONE.md`, `docs/API.md` and `docs/TEST_PLAN.md`.
