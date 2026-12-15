const crypto = require("crypto");
const { computeCount, computeStatus } = require("./logic");

function createStore(config = {}) {
  const tokens = new Map();
  let alertSeq = 1;

  const slots = [
    { id: 1, product: "Lays", unitWeight: 50, tare: 0, capacity: 20, lowThreshold: 5, tolerancePct: 10, weight: null, count: 0, mismatch: false, status: "empty" },
    { id: 2, product: "Doritos", unitWeight: 120, tare: 0, capacity: 15, lowThreshold: 4, tolerancePct: 10, weight: null, count: 0, mismatch: false, status: "empty" },
    { id: 3, product: "Water", unitWeight: 520, tare: 0, capacity: 8, lowThreshold: 2, tolerancePct: 10, weight: null, count: 0, mismatch: false, status: "empty" }
  ];

  const alerts = [];
  const events = [];

  function addEvent(type, slotId, message, items = 0) {
    events.unshift({ id: events.length + 1, type, slotId, items, message, at: new Date().toISOString() });
    if (events.length > 100) events.length = 100;
  }

  function raiseAlert(type, slot, message) {
    const existing = alerts.find((a) => !a.acked && a.slotId === slot.id && a.type === type);
    if (existing) {
      existing.message = message;
      existing.createdAt = new Date().toISOString();
      return existing;
    }
    const alert = { id: alertSeq++, type, slotId: slot.id, product: slot.product, message, acked: false, createdAt: new Date().toISOString() };
    alerts.unshift(alert);
    return alert;
  }

  function resolveAlertsForSlot(slot, types = ["low", "empty", "mismatch"]) {
    for (const a of alerts) {
      if (!a.acked && a.slotId === slot.id && types.includes(a.type)) {
        if (a.type === "mismatch" && !slot.mismatch) a.acked = true;
        if (a.type === "empty" && slot.count > 0) a.acked = true;
        if (a.type === "low" && slot.count > slot.lowThreshold) a.acked = true;
      }
    }
  }

  function login(username, password) {
    const adminUser = config.adminUser || "admin";
    const adminPass = config.adminPassword || "";
    const staffUser = config.staffUser || "staff";
    const staffPass = config.staffPassword || "";
    let role = null;
    if (username === adminUser && adminPass && password === adminPass) role = "admin";
    else if (username === staffUser && staffPass && password === staffPass) role = "staff";
    if (!role) return null;
    const token = crypto.randomBytes(24).toString("hex");
    tokens.set(token, { username, role });
    return { token, role };
  }

  function verifyToken(token) {
    return token ? tokens.get(token) || null : null;
  }

  function getSlot(id) {
    return slots.find((s) => s.id === Number(id)) || null;
  }

  function updateSlot(id, patch = {}) {
    const slot = getSlot(id);
    if (!slot) return null;
    if (typeof patch.product === "string" && patch.product.trim()) slot.product = patch.product.trim();
    if (patch.unitWeight !== undefined && Number(patch.unitWeight) > 0) slot.unitWeight = Number(patch.unitWeight);
    if (patch.tare !== undefined && Number(patch.tare) >= 0) slot.tare = Number(patch.tare);
    if (patch.capacity !== undefined && Number(patch.capacity) >= 0) slot.capacity = Number(patch.capacity);
    if (patch.lowThreshold !== undefined && Number(patch.lowThreshold) >= 0) slot.lowThreshold = Number(patch.lowThreshold);
    if (patch.tolerancePct !== undefined && Number(patch.tolerancePct) >= 0) slot.tolerancePct = Number(patch.tolerancePct);
    else if (patch.tolerance !== undefined && Number(patch.tolerance) >= 0 && slot.unitWeight > 0) {
      slot.tolerancePct = Number(((Number(patch.tolerance) / slot.unitWeight) * 100).toFixed(2));
    }
    if (slot.weight !== null) {
      slot.count = computeCount(slot.weight, slot.tare, slot.unitWeight);
      slot.mismatch = false;
      slot.status = computeStatus(slot.count, slot.lowThreshold, false);
    }
    addEvent("config-changed", slot.id, `Slot ${slot.id} (${slot.product}) updated`, 0);
    return slot;
  }

  function applyEvaluation(slot, result) {
    slot.weight = result.weight;
    slot.count = result.count;
    slot.mismatch = result.mismatch;
    slot.status = result.status;
    const { type, items, delta } = result.change;
    const itemCount = Number(items) || 0;
    if (type === "removed") addEvent("removed", slot.id, `slot ${slot.id}: ${itemCount} ${slot.product} (${delta}g) -> removed`, -itemCount);
    else if (type === "added") addEvent("added", slot.id, `slot ${slot.id}: ${itemCount} ${slot.product} (+${delta}g) -> added`, itemCount);
    else if (type === "mismatch") {
      addEvent("mismatch", slot.id, `slot ${slot.id}: weight mismatch (${slot.weight}g)`, 0);
      raiseAlert("mismatch", slot, `Slot ${slot.id} (${slot.product}) weight mismatch at ${slot.weight}g`);
    }
    if (slot.count === 0) raiseAlert("empty", slot, `Slot ${slot.id} (${slot.product}) is empty`);
    else if (slot.count <= slot.lowThreshold) raiseAlert("low", slot, `Slot ${slot.id} (${slot.product}) is low (${slot.count} left)`);
    resolveAlertsForSlot(slot);
    return { slot: { ...slot }, change: result.change };
  }

  function getRestock() {
    return slots.filter((s) => s.count < s.capacity).map((s) => ({ slotId: s.id, product: s.product, count: s.count, capacity: s.capacity, needed: Math.max(0, s.capacity - s.count) }));
  }

  function getAlerts(openOnly = false) {
    return openOnly ? alerts.filter((a) => !a.acked) : [...alerts];
  }

  function ackAlert(id) {
    const alert = alerts.find((a) => a.id === Number(id));
    if (!alert) return null;
    alert.acked = true;
    return alert;
  }

  return { slots, events, login, verifyToken, getSlot, updateSlot, applyEvaluation, getRestock, getAlerts, ackAlert };
}

module.exports = { createStore };