// Staff dashboard + admin page (WBS 1.4.1, 1.4.2) - owner: Peter Adepoju
const Dashboard = (() => {
  const $ = id => document.getElementById(id);
  const token = () => sessionStorage.getItem('token');
  const role = () => sessionStorage.getItem('role');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const time = iso => iso ? new Date(iso).toLocaleTimeString() : '';

  async function api(method, url, body) {
    const res = await fetch(url, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${token()}` }, body: body ? JSON.stringify(body) : undefined });
    if (res.status === 401) { sessionStorage.clear(); location.href = 'index.html'; throw new Error('Login required'); }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || res.statusText);
    return data;
  }
  function logoutButton() {
    const b = $('logout'); if (!b) return;
    b.hidden = false; b.onclick = () => { sessionStorage.clear(); location.href = 'index.html'; };
  }

  function slotCard(s) {
    const pct = s.count === null ? 0 : Math.min(100, Math.round(100 * s.count / s.capacity));
    const status = s.mismatch ? 'mismatch' : s.status;
    const label = { ok: 'OK', low: 'Low stock', empty: 'Empty', mismatch: 'Check: wrong item', unknown: 'No data yet' }[status];
    return `<div class="card slot"><h3>Slot ${s.id}: ${esc(s.product)}</h3>
      <div class="count">${s.count ?? '-'} <span class="muted">/ ${s.capacity}</span></div>
      <div class="bar"><span style="width:${pct}%"></span></div>
      <span class="badge ${status}">${label}</span> <span class="muted">${pct}% full · ${s.weight ?? '-'} g</span></div>`;
  }

  async function refresh() {
    try {
      const [slots, alerts, restock, events] = await Promise.all([
        api('GET', '/api/slots'), api('GET', '/api/alerts?open=1'), api('GET', '/api/restock'), api('GET', '/api/events')]);
      $('slots').innerHTML = slots.map(slotCard).join('');
      $('alerts').innerHTML = alerts.length ? alerts.map(a => `<tr><td>${time(a.createdAt)}</td><td>${a.slotId}</td>
        <td><span class="badge ${a.type}">${a.type}</span> ${esc(a.message)}</td><td><button class="small" data-ack="${a.id}">Done</button></td></tr>`).join('')
        : '<tr><td colspan="4" class="muted">No active alerts</td></tr>';
      $('restock').innerHTML = restock.length ? restock.map(r => `<tr><td>${r.slotId}</td><td>${esc(r.product)}</td><td>${r.count}</td><td><b>${r.needed}</b></td></tr>`).join('')
        : '<tr><td colspan="4" class="muted">All slots full</td></tr>';
      $('events').innerHTML = events.slice(0, 15).map(e => `<tr><td>${time(e.at)}</td><td>${e.slotId}</td><td>${e.type}${e.items ? ` (${e.items} item${e.items > 1 ? 's' : ''})` : ''}</td></tr>`).join('');
      $('updated').textContent = `· updated ${new Date().toLocaleTimeString()}`;
    } catch (e) { console.error(e); }
  }

  function initStaff() {
    if (!token()) {
      $('loginView').hidden = false;
      $('loginBtn').onclick = async () => {
        const res = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: $('user').value, password: $('pass').value }) });
        const d = await res.json();
        if (!res.ok) { $('loginErr').textContent = d.error; return; }
        sessionStorage.setItem('token', d.token); sessionStorage.setItem('role', d.role); location.reload();
      };
      return;
    }
    $('appView').hidden = false; logoutButton();
    if (role() === 'admin') $('adminLink').hidden = false;
    $('alerts').onclick = async e => { const id = e.target.dataset.ack; if (id) { await api('POST', `/api/alerts/${id}/ack`); refresh(); } };
    refresh(); setInterval(refresh, 2000);   // 2 s polling keeps updates inside the 5 s requirement
  }

  async function initAdmin() {
    if (role() !== 'admin') { document.querySelector('main').innerHTML = '<p class="error">Admin only. Log in as the shop manager.</p>'; return; }
    logoutButton();
    const slots = await api('GET', '/api/slots');
    const field = (s, k, label, type = 'number') => `<label>${label}<input data-slot="${s.id}" data-key="${k}" type="${type}" value="${esc(s[k])}"></label>`;
    $('forms').innerHTML = slots.map(s => `<div class="card form"><h3>Slot ${s.id}</h3>
      ${field(s, 'product', 'Product', 'text')}${field(s, 'unitWeight', 'Unit weight (g)')}${field(s, 'capacity', 'Capacity (items)')}
      ${field(s, 'lowThreshold', 'Low-stock alert at (items)')}${field(s, 'tolerancePct', 'Mismatch tolerance (%)')}${field(s, 'tare', 'Empty slot weight (g)')}
      <button data-save="${s.id}">Save slot ${s.id}</button></div>`).join('');
    $('forms').onclick = async e => {
      const id = e.target.dataset.save; if (!id) return;
      const patch = {};
      document.querySelectorAll(`[data-slot="${id}"]`).forEach(i => patch[i.dataset.key] = i.value);
      try { await api('PUT', `/api/slots/${id}`, patch); $('msg').textContent = `Slot ${id} saved.`; } catch (err) { $('msg').textContent = err.message; }
    };
  }
  return { initStaff, initAdmin };
})();
