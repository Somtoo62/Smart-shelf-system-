function computeCount(weight, tare = 0, unitWeight = 50) {
  if (typeof weight !== "number" || Number.isNaN(weight)) return 0;
  const safeUnit = unitWeight > 0 ? unitWeight : 50;
  const net = weight - (tare || 0);
  return Math.max(0, Math.round(net / safeUnit));
}

function computeStatus(count, lowThreshold = 2, mismatch = false) {
  if (mismatch) return "mismatch";
  if (count <= 0) return "empty";
  if (count <= lowThreshold) return "low";
  return "ok";
}

function evaluateReading(slot, rawWeight) {
  const weight = Number(rawWeight);
  const prevWeight = typeof slot.weight === "number" ? slot.weight : slot.tare || 0;
  const prevCount = typeof slot.count === "number" ? slot.count : 0;
  const unitWeight = slot.unitWeight > 0 ? slot.unitWeight : 50;
  const tare = slot.tare || 0;
  const tolerance =
    typeof slot.tolerance === "number" && slot.tolerance >= 0
      ? slot.tolerance
      : unitWeight * ((slot.tolerancePct ?? 10) / 100);

  const delta = Number((weight - prevWeight).toFixed(2));
  const absDelta = Math.abs(delta);

  if (slot.weight === null || slot.weight === undefined) {
    const count = computeCount(weight, tare, unitWeight);
    const status = computeStatus(count, slot.lowThreshold, false);
    return {
      weight,
      count,
      mismatch: false,
      status,
      change: { type: "initial", items: count, delta }
    };
  }

  if (absDelta < tolerance) {
    const status = computeStatus(prevCount, slot.lowThreshold, Boolean(slot.mismatch));
    return {
      weight,
      count: prevCount,
      mismatch: Boolean(slot.mismatch),
      status,
      change: { type: "none", items: 0, delta }
    };
  }

  const net = Math.max(0, weight - tare);
  const exactUnits = net / unitWeight;
  const nearestUnits = Math.round(exactUnits);
  const expectedNet = nearestUnits * unitWeight;
  const isWholeItemStep = Math.abs(net - expectedNet) <= tolerance;

  if (!isWholeItemStep) {
    return {
      weight,
      count: prevCount,
      mismatch: true,
      status: computeStatus(prevCount, slot.lowThreshold, true),
      change: { type: "mismatch", items: 0, delta }
    };
  }

  const newCount = Math.max(0, nearestUnits);
  const diffItems = newCount - prevCount;
  const type = diffItems < 0 ? "removed" : diffItems > 0 ? "added" : "none";

  return {
    weight,
    count: newCount,
    mismatch: false,
    status: computeStatus(newCount, slot.lowThreshold, false),
    change: { type, items: Math.abs(diffItems), delta }
  };
}

module.exports = { computeCount, computeStatus, evaluateReading };
