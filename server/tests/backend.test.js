const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { computeCount, computeStatus, evaluateReading } = require("../src/logic");
const { createStore } = require("../src/store");
const { processReading } = require("../src/service");
const { createApp } = require("../server");

function requestJson(app, method, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.listen(0, "127.0.0.1", async () => {
      try {
        const { port } = server.address();
        const res = await fetch(`http://127.0.0.1:${port}${path}`, {
          method,
          headers: {
            ...(body !== undefined ? { "content-type": "application/json" } : {}),
            ...headers
          },
          body: body !== undefined ? JSON.stringify(body) : undefined
        });
        const text = await res.text();
        let data = null;
        try { data = text ? JSON.parse(text) : null; } catch { data = text; }
        resolve({ status: res.status, data });
      } catch (err) {
        reject(err);
      } finally {
        server.close();
      }
    });
  });
}

test("1. counting formula rounds net weight and clamps at 0", () => {
  assert.equal(computeCount(250, 0, 50), 5);
  assert.equal(computeCount(260, 0, 50), 5);
  assert.equal(computeCount(-20, 0, 50), 0);
});

test("2. tare subtraction and re-evaluation work", () => {
  assert.equal(computeCount(230, 30, 50), 4);
  const store = createStore();
  processReading(store, { slot: 1, weight: 230 });
  const updated = store.updateSlot(1, { tare: 30, unitWeight: 50 });
  assert.equal(updated.count, 4);
});

test("3. noise below tolerance is ignored", () => {
  const slot = { unitWeight: 50, tare: 0, lowThreshold: 2, tolerancePct: 10, weight: 200, count: 4, mismatch: false };
  const res = evaluateReading(slot, 202);
  assert.equal(res.change.type, "none");
  assert.equal(res.count, 4);
});

test("4. removing items triggers removed change and decrements count", () => {
  const store = createStore();
  processReading(store, { slot: 1, weight: 200 });
  const out = processReading(store, { slot: 1, weight: 150 });
  assert.equal(out.data.change.type, "removed");
  assert.equal(out.data.change.items, 1);
  assert.equal(out.data.slot.count, 3);
});

test("5. adding items triggers added change and increments count", () => {
  const store = createStore();
  processReading(store, { slot: 1, weight: 150 });
  const out = processReading(store, { slot: 1, weight: 250 });
  assert.equal(out.data.change.type, "added");
  assert.equal(out.data.change.items, 2);
  assert.equal(out.data.slot.count, 5);
});

test("6. non-unit step triggers mismatch and keeps prior count", () => {
  const slot = { unitWeight: 50, tare: 0, lowThreshold: 2, tolerancePct: 10, weight: 200, count: 4, mismatch: false };
  const res = evaluateReading(slot, 225);
  assert.equal(res.mismatch, true);
  assert.equal(res.status, "mismatch");
  assert.equal(res.change.type, "mismatch");
  assert.equal(res.count, 4);
});

test("7. valid whole-item reading clears mismatch", () => {
  const store = createStore();
  processReading(store, { slot: 1, weight: 200 });
  processReading(store, { slot: 1, weight: 225 });
  assert.equal(store.getSlot(1).mismatch, true);
  const fixed = processReading(store, { slot: 1, weight: 150 });
  assert.equal(fixed.data.slot.mismatch, false);
  assert.equal(fixed.data.slot.count, 3);
});

test("8. computeStatus returns ok, low, empty, and mismatch", () => {
  assert.equal(computeStatus(5, 2, false), "ok");
  assert.equal(computeStatus(2, 2, false), "low");
  assert.equal(computeStatus(0, 2, false), "empty");
  assert.equal(computeStatus(4, 2, true), "mismatch");
});

test("9. low-stock alert opens when at/below threshold and resolves when replenished", () => {
  const store = createStore();
  processReading(store, { slot: 1, weight: 100 });
  assert.equal(store.getAlerts(true).some((a) => a.slotId === 1 && a.type === "low"), true);
 processReading(store, { slot: 1, weight: 300 });
  assert.equal(store.getAlerts(true).some((a) => a.slotId === 1 && a.type === "low"), false);
});

test("10. empty-slot alert opens when count reaches 0", () => {
  const store = createStore();
  processReading(store, { slot: 1, weight: 50 });
  processReading(store, { slot: 1, weight: 0 });
  assert.equal(store.getAlerts(true).some((a) => a.slotId === 1 && a.type === "empty"), true);
});

test("11. mismatch alert opens and can be acknowledged", () => {
  const store = createStore();
  processReading(store, { slot: 1, weight: 200 });
  processReading(store, { slot: 1, weight: 225 });
  const open = store.getAlerts(true).find((a) => a.slotId === 1 && a.type === "mismatch");
  assert.ok(open);
  const acked = store.ackAlert(open.id);
  assert.equal(acked.acked, true);
});

test("12. getRestock reports needed items per slot", () => {
  const store = createStore();
  processReading(store, { slot: 1, weight: 200 });
  const item = store.getRestock().find((r) => r.slotId === 1);
  assert.equal(item.count, 4);
  assert.equal(item.needed, 16);
});

test("13. events record state changes up to 100 entries", () => {
  const store = createStore();
  for (let i = 0; i < 110; i++) {
    processReading(store, { slot: 1, weight: i % 2 === 0 ? 150 : 200 });
  }
  assert.ok(store.events.length <= 100);
  assert.ok(store.events.length > 0);
});

test("14. login validates credentials and issues verifiable token", () => {
  const store = createStore({ adminPassword: "secret", staffPassword: "pw" });
  assert.equal(store.login("admin", "wrong"), null);
  const admin = store.login("admin", "secret");
  assert.equal(admin.role, "admin");
  assert.deepEqual(store.verifyToken(admin.token), { username: "admin", role: "admin" });
});

test("15. HTTP API enforces authentication and role permissions", async () => {
  const { app } = createApp(createStore({ adminPassword: "secret", staffPassword: "pw" }));
  const unauth = await requestJson(app, "GET", "/api/slots");
  assert.equal(unauth.status, 401);

  const staffLogin = await requestJson(app, "POST", "/api/login", { username: "staff", password: "pw" });
  assert.equal(staffLogin.status, 200);

  const forbidden = await requestJson(
    app,
    "PUT",
    "/api/slots/1",
    { product: "Blocked" },
    { authorization: `Bearer ${staffLogin.data.token}` }
  );
  assert.equal(forbidden.status, 403);
});

test("16. admin can update slot configuration over HTTP", async () => {
  const { app } = createApp(createStore({ adminPassword: "secret", staffPassword: "pw" }));
  const adminLogin = await requestJson(app, "POST", "/api/login", { username: "admin", password: "secret" });
  const res = await requestJson(
    app,
    "PUT",
    "/api/slots/1",
    { product: "Coffee Bags", lowThreshold: 1 },
    { authorization: `Bearer ${adminLogin.data.token}` }
  );
  assert.equal(res.status, 200);
  assert.equal(res.data.product, "Coffee Bags");
});

test("17. POST /api/readings validates payload and unknown slots", async () => {
  const { app } = createApp(createStore());
  const bad = await requestJson(app, "POST", "/api/readings", { slot: "abc", weight: "xyz" });
  assert.equal(bad.status, 400);
  const missingSlot = await requestJson(app, "POST", "/api/readings", { slot: 99, weight: 100 });
  assert.equal(missingSlot.status, 404);
  const ok = await requestJson(app, "POST", "/api/readings", { slot: 1, weight: 200 });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.slot.count, 4);
});