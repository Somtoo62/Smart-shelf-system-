require("dotenv").config();
const path = require("path");
const express = require("express");
const { createStore } = require("./src/store");
const { processReading, startMqttService } = require("./src/service");

function createApp(customStore) {
  const store = customStore || createStore({
    adminUser: process.env.ADMIN_USER || "admin",
    adminPassword: process.env.ADMIN_PASSWORD || "admin123",
    staffUser: process.env.STAFF_USER || "staff",
    staffPassword: process.env.STAFF_PASSWORD || "staff123"
  });

  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, "public")));

  function requireAuth(roles = ["staff", "admin"]) {
    return (req, res, next) => {
      const auth = req.headers.authorization || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
      const user = store.verifyToken(token);
      if (!user) return res.status(401).json({ error: "Unauthorized" });
      if (!roles.includes(user.role)) return res.status(403).json({ error: "Forbidden" });
      req.user = user;
      next();
    };
  }

  app.get("/api/health", (_req, res) => res.json({ ok: true }));

  app.post("/api/login", (req, res) => {
    const { username, password } = req.body || {};
    const session = store.login(username, password);
    if (!session) return res.status(401).json({ error: "Invalid credentials" });
    res.json(session);
  });

  app.post("/api/readings", (req, res) => {
    const requiredKey = process.env.DEVICE_KEY;
    if (requiredKey && req.headers["x-device-key"] !== requiredKey) {
      return res.status(401).json({ error: "Invalid device key" });
    }
    const result = processReading(store, req.body);
    if (result.error) return res.status(result.statusCode).json({ error: result.error });
    res.json(result.data);
  });

  app.get("/api/slots", requireAuth(["staff", "admin"]), (_req, res) => res.json(store.slots));
  app.put("/api/slots/:id", requireAuth(["admin"]), (req, res) => {
    const updated = store.updateSlot(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Slot not found" });
    res.json(updated);
  });

  app.get("/api/alerts", requireAuth(["staff", "admin"]), (req, res) => {
    const openOnly = req.query.open === "1" || req.query.open === "true";
    res.json(store.getAlerts(openOnly));
  });

  app.post("/api/alerts/:id/ack", requireAuth(["staff", "admin"]), (req, res) => {
    const alert = store.ackAlert(req.params.id);
    if (!alert) return res.status(404).json({ error: "Alert not found" });
    res.json(alert);
  });

  app.get("/api/restock", requireAuth(["staff", "admin"]), (_req, res) => res.json(store.getRestock()));
  app.get("/api/events", requireAuth(["staff", "admin"]), (_req, res) => res.json(store.events.slice(0, 100)));

  return { app, store };
}

if (require.main === module) {
  const parsedPort = Number(process.env.PORT); const port = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 3000;
  const { app, store } = createApp();
  app.listen(port, () => {
    console.log(`SmartShelf server listening on http://localhost:${port}`);
    if (process.env.DISABLE_MQTT !== "1") startMqttService(store);
  });
}

module.exports = { createApp };

