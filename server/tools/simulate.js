// Sends test readings over HTTP so the dashboard can be tested without Wokwi.
// Usage: npm run simulate   (server must be running)
const base = process.env.BASE_URL || 'http://localhost:3000';
const send = (slot, weight) => fetch(`${base}/api/readings`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slot, weight }) }).then(r => r.json());
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const steps = [
    ['Stock slot 1 with 12 bags (600 g)', 1, 600], ['Stock slot 2 with 6 packs (720 g)', 2, 720], ['Stock slot 3 with 4 bottles', 3, 2080],
    ['Customer takes 1 bag from slot 1', 1, 550], ['Customer takes 6 more bags (low stock)', 1, 250],
    ['Wrong item (120 g) put on slot 1', 1, 370], ['Wrong item removed', 1, 250],
    ['Slot 3 emptied', 3, 0], ['Slot 3 restocked', 3, 4160],
  ];
  for (const [label, slot, w] of steps) {
    const r = await send(slot, w);
    console.log(`${label}: ${r.change ? r.change.type : r.error} -> count ${r.slot ? r.slot.count : '-'}`);
    await wait(2500);
  }
})();
