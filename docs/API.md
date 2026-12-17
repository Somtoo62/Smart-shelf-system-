# SmartShelf API contract (design baseline, WBS 1.3.1)

Base URL: `http://localhost:3000`. JSON in and out. Staff and admin calls need `Authorization: Bearer <token>`.

## Device data
**MQTT (used by the Wokwi ESP32):** topic `smartshelf/halic-sen4100/readings`, payload `{"slot": 1, "weight": 600.0}` (grams). The server connects to `MQTT_BROKER` (default `mqtt://broker.hivemq.com:1883`; `ws://broker.hivemq.com:8000/mqtt` on networks that block port 1883) and subscribes to `MQTT_TOPIC`.

**HTTP (tests and simulator):** `POST /api/readings` with the same body. Optional header `x-device-key` if `DEVICE_KEY` is set.
Response: `{ "slot": {...}, "change": { "type": "initial|none|removed|added|mismatch", "items": n, "delta": g } }`

## Staff and admin
| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | /api/login | anyone | `{username, password}` → `{token, role}` |
| GET | /api/slots | staff, admin | All slots: product, unitWeight, capacity, lowThreshold, tolerancePct, weight, count, status, mismatch |
| PUT | /api/slots/:id | admin | Change product, unitWeight, tare, capacity, lowThreshold, tolerancePct |
| GET | /api/alerts?open=1 | staff, admin | Open alerts: `{id, type (low, empty, mismatch), slotId, product, message, acked, createdAt}` |
| POST | /api/alerts/:id/ack | staff, admin | Mark an alert done |
| GET | /api/restock | staff, admin | Slots below capacity: `{slotId, product, count, capacity, needed}` |
| GET | /api/events | staff, admin | Last 100 events: `{id, type (removed, added, mismatch, config-changed), slotId, items, message, at}` |
| GET | /api/health | anyone | `{ok: true}` |

## Rules
- Count = round((weight − tare) ÷ unitWeight), never below 0.
- A change smaller than the tolerance (default 10% of unit weight) is noise.
- A change that is not a whole number of unit weights (± tolerance) is a **mismatch**: the count is kept and the slot is flagged until the weight is valid again.
- Status: `empty` at 0, `low` at or below `lowThreshold`, otherwise `ok`.
- Data is kept in server memory (CR-04): it resets when the server restarts and is rebuilt from the device heartbeat within about 10 s.
