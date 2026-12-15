const mqtt = require("mqtt");
const { evaluateReading } = require("./logic");

function processReading(store, payload) {
  const slotId = Number(payload?.slot);
  const weight = Number(payload?.weight);
  if (!slotId || Number.isNaN(weight)) return { error: "Invalid slot or weight", statusCode: 400 };
  const slot = store.getSlot(slotId);
  if (!slot) return { error: `Unknown slot ${slotId}`, statusCode: 404 };
  const evaluation = evaluateReading(slot, weight);
  const outcome = store.applyEvaluation(slot, evaluation);
  if (outcome.change.type === "removed") {
    console.log(`slot ${slot.id}: ${outcome.change.items} ${slot.product} (${outcome.change.delta}g) -> removed`);
  }
  return { data: outcome, statusCode: 200 };
}

function startMqttService(store, options = {}) {
  const brokerUrl = options.brokerUrl || process.env.MQTT_BROKER || "mqtt://broker.hivemq.com";
  const topic = options.topic || process.env.MQTT_TOPIC || "smartshelf/team42/readings";
  const client = mqtt.connect(brokerUrl);
  client.on("connect", () => {
    console.log(`MQTT connected to ${brokerUrl}, subscribing to ${topic}`);
    client.subscribe(topic, (err) => { if (err) console.error("MQTT subscribe error:", err.message); });
  });
  client.on("message", (_t, msg) => {
    try { processReading(store, JSON.parse(msg.toString("utf8"))); } catch (err) { console.error("MQTT parse error:", err.message); }
  });
  client.on("error", (err) => console.error("MQTT client error:", err.message));
  return client;
}

module.exports = { processReading, startMqttService };
