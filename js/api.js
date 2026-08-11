/* ============================================================
   api.js — client-side data layer.
   In production every function here does `fetch('/api/...')`
   against the FastAPI backend. For this demo build the same
   function signatures are kept, but they resolve against an
   in-memory mock dataset so every page works standalone.
   Swap MOCK_MODE = false and point BASE_URL at your server
   to go live — no other code needs to change.
   ============================================================ */

const BASE_URL  = '/api';
const MOCK_MODE = true;

/* ---------- seed data ---------- */
const _db = {
  vehicles: [
    { id:'EV-101', model:'Tata Ace EV', driver:'Ravi Kumar',   status:'on-trip',    battery:72, health:96, odo:18234, station:null },
    { id:'EV-104', model:'Mahindra eSupro', driver:'Anita Rao', status:'charging',  battery:41, health:91, odo:9021,  station:'ST-02' },
    { id:'EV-108', model:'Tata Ace EV', driver:'Suresh Patil', status:'idle',       battery:88, health:98, odo:4310,  station:null },
    { id:'EV-112', model:'Piaggio Ape E', driver:'—',           status:'maintenance', battery:12, health:63, odo:31220, station:null },
    { id:'EV-115', model:'Mahindra eSupro', driver:'Deepa Iyer', status:'on-trip',   battery:56, health:89, odo:14872, station:null },
  ],
  stations: [
    { id:'ST-01', name:'Whitefield Hub',    type:'DC Fast', slots:6, occupied:4, price:14.5, wait:6,  lat:12.97, lng:77.75 },
    { id:'ST-02', name:'Koramangala Depot', type:'AC',      slots:10,occupied:9, price:9.2,  wait:22, lat:12.93, lng:77.62 },
    { id:'ST-03', name:'HSR Layout Point',  type:'DC Fast', slots:4, occupied:1, price:15.0, wait:0,  lat:12.91, lng:77.64 },
    { id:'ST-04', name:'Electronic City',   type:'AC',      slots:8, occupied:3, price:8.5,  wait:3,  lat:12.85, lng:77.66 },
  ],
  trips: [
    { id:'TR-2201', vehicle:'EV-101', driver:'Ravi Kumar', from:'Warehouse A', to:'Sector 12', status:'active',   distance:14.2, eta:'18 min' },
    { id:'TR-2198', vehicle:'EV-115', driver:'Deepa Iyer', from:'Depot 3',     to:'MG Road',    status:'active',  distance:9.6,  eta:'11 min' },
    { id:'TR-2190', vehicle:'EV-108', driver:'Suresh Patil', from:'Depot 1',   to:'Depot 1',    status:'completed', distance:22.0, eta:'—' },
  ],
  alerts: [
    { id:1, level:'critical', text:'EV-112 battery health dropped to 63% — schedule replacement.' },
    { id:2, level:'warning',  text:'EV-104 charging slower than expected at ST-02.' },
    { id:3, level:'info',     text:'ST-03 has 3 free fast chargers right now.' },
  ],
  energy: { labels:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], kwh:[120,134,110,142,158,99,87] },
};

function _delay(ms){ return new Promise(res=>setTimeout(res, ms)); }

/* ---------- generic fetch wrapper (used once MOCK_MODE=false) ---------- */
async function apiFetch(path, options={}){
  const res = await fetch(BASE_URL + path, {
    headers:{ 'Content-Type':'application/json', ...(options.headers||{}) },
    ...options,
  });
  if(!res.ok) throw new Error(`API error ${res.status} on ${path}`);
  return res.json();
}

/* ============================================================
   Module 2/3 — Fleet & Driver Management
   ============================================================ */
const FleetAPI = {
  async list(){
    if(MOCK_MODE){ await _delay(150); return structuredClone(_db.vehicles); }
    return apiFetch('/vehicles');
  },
  async add(vehicle){
    if(MOCK_MODE){
      await _delay(120);
      _db.vehicles.push({ status:'idle', battery:100, health:100, odo:0, station:null, ...vehicle });
      return { ok:true };
    }
    return apiFetch('/vehicles', { method:'POST', body:JSON.stringify(vehicle) });
  },
  async update(id, patch){
    if(MOCK_MODE){
      await _delay(100);
      const v = _db.vehicles.find(v=>v.id===id);
      if(v) Object.assign(v, patch);
      return { ok:true };
    }
    return apiFetch(`/vehicles/${id}`, { method:'PATCH', body:JSON.stringify(patch) });
  },
  async remove(id){
    if(MOCK_MODE){
      await _delay(100);
      _db.vehicles = _db.vehicles.filter(v=>v.id!==id);
      return { ok:true };
    }
    return apiFetch(`/vehicles/${id}`, { method:'DELETE' });
  },
  async assignDriver(vehicleId, driverName){
    return FleetAPI.update(vehicleId, { driver:driverName });
  },
};

/* ============================================================
   Module 5 — Battery Monitoring
   ============================================================ */
const BatteryAPI = {
  async live(){
    if(MOCK_MODE){
      await _delay(80);
      // simulate small live drift so the dashboard feels alive
      _db.vehicles.forEach(v=>{
        if(v.status==='on-trip') v.battery = Math.max(2, v.battery - (Math.random()*1.2).toFixed(1)*1);
        if(v.status==='charging') v.battery = Math.min(100, v.battery + (Math.random()*2).toFixed(1)*1);
      });
      return structuredClone(_db.vehicles);
    }
    return apiFetch('/battery/live');
  },
  predictReplacement(vehicle){
    // toy predictive-maintenance heuristic standing in for the trained model
    const cyclesLeft = Math.round((vehicle.health - 55) * 18);
    return cyclesLeft <= 0
      ? 'Replace now — health below safe threshold.'
      : `~${cyclesLeft} charge cycles remaining before service is recommended.`;
  },
};

/* ============================================================
   Module 6/7 — Charging Optimization & Station Management
   ============================================================ */
const ChargingAPI = {
  async stations(){
    if(MOCK_MODE){ await _delay(120); return structuredClone(_db.stations); }
    return apiFetch('/stations');
  },
  /** Module 6 core: rank stations for a given vehicle by a
   *  weighted cost of wait time, price, and occupancy. */
  async recommend(vehicle){
    const stations = await ChargingAPI.stations();
    const scored = stations.map(s=>{
      const occupancyRatio = s.occupied / s.slots;
      const score = (s.wait*0.5) + (s.price*1.2) + (occupancyRatio*20);
      return { ...s, score:Math.round(score*10)/10 };
    }).sort((a,b)=>a.score-b.score);
    return scored;
  },
  async reserve(stationId, vehicleId){
    if(MOCK_MODE){
      await _delay(150);
      const s = _db.stations.find(s=>s.id===stationId);
      if(s && s.occupied < s.slots) s.occupied += 1;
      return { ok:true, confirmation:`RSV-${Math.floor(1000+Math.random()*9000)}` };
    }
    return apiFetch('/charging/reserve', { method:'POST', body:JSON.stringify({ stationId, vehicleId }) });
  },
};

/* ============================================================
   Module 8 — Trip Management
   ============================================================ */
const TripAPI = {
  async list(){ if(MOCK_MODE){ await _delay(100); return structuredClone(_db.trips); } return apiFetch('/trips'); },
  async create(trip){
    if(MOCK_MODE){
      await _delay(120);
      _db.trips.unshift({ id:'TR-'+Math.floor(2000+Math.random()*9000), status:'active', ...trip });
      return { ok:true };
    }
    return apiFetch('/trips', { method:'POST', body:JSON.stringify(trip) });
  },
  async end(id){
    if(MOCK_MODE){
      await _delay(100);
      const t = _db.trips.find(t=>t.id===id);
      if(t) t.status = 'completed';
      return { ok:true };
    }
    return apiFetch(`/trips/${id}/end`, { method:'POST' });
  },
};

/* ============================================================
   Module 10 — AI predictions (range, demand)
   ============================================================ */
const AiAPI = {
  predictRange(vehicle){
    // simplified stand-in for the real XGBoost inference call
    const kmPerPercent = 2.6 - (100-vehicle.health)/100;
    return Math.round(vehicle.battery * kmPerPercent);
  },
};

/* ============================================================
   Module 13/14 — Analytics & Reports
   ============================================================ */
const AnalyticsAPI = {
  async energyWeekly(){ if(MOCK_MODE){ await _delay(100); return structuredClone(_db.energy); } return apiFetch('/reports/energy'); },
  async alerts(){ if(MOCK_MODE){ await _delay(80); return structuredClone(_db.alerts); } return apiFetch('/alerts'); },
  async kpis(){
    const vehicles = await FleetAPI.list();
    const active = vehicles.filter(v=>v.status==='on-trip').length;
    const charging = vehicles.filter(v=>v.status==='charging').length;
    const avgBattery = Math.round(vehicles.reduce((s,v)=>s+Number(v.battery),0)/vehicles.length);
    const co2SavedKg = Math.round(vehicles.reduce((s,v)=>s+v.odo,0) * 0.12);
    return { total:vehicles.length, active, charging, avgBattery, co2SavedKg };
  },
  exportReport(type, rows){
    // Module 14: client-side CSV export (server would also offer PDF/Excel)
    const header = Object.keys(rows[0]||{}).join(',');
    const body = rows.map(r=>Object.values(r).join(',')).join('\n');
    const csv = header + '\n' + body;
    const blob = new Blob([csv], { type:'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${type}-report.csv`; a.click();
    URL.revokeObjectURL(url);
  },
};

/* ---------- tiny shared UI helper: toast ---------- */
function showToast(message){
  let el = document.getElementById('toast');
  if(!el){
    el = document.createElement('div');
    el.id = 'toast'; el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(()=>el.classList.remove('show'), 2600);
}
