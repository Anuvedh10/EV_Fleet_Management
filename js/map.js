/* ============================================================
   map.js — Module 4 (Live GPS Tracking) & Module 6 (station map).
   In production this wraps the Google Maps / OpenStreetMap JS SDK.
   For a dependency-free demo it renders an abstract SVG city grid
   with the same function signatures: initMap, plotVehicles,
   plotStations, drawGeofence — swap the internals for the real
   SDK without touching calling code.
   ============================================================ */

function initMap(svgEl){
  svgEl.innerHTML = `
    <rect x="0" y="0" width="100" height="100" fill="none"/>
    ${Array.from({length:9}).map((_,i)=>`<line x1="${(i+1)*10}" y1="0" x2="${(i+1)*10}" y2="100" stroke="#1B2E40" stroke-width="0.3"/>`).join('')}
    ${Array.from({length:9}).map((_,i)=>`<line x1="0" y1="${(i+1)*10}" x2="100" y2="${(i+1)*10}" stroke="#1B2E40" stroke-width="0.3"/>`).join('')}
  `;
  svgEl.setAttribute('viewBox','0 0 100 100');
}

/* deterministic pseudo-position so markers stay put between renders */
function _hashPos(id){
  let h = 0;
  for(const ch of id) h = (h*31 + ch.charCodeAt(0)) % 997;
  return { x: 8 + (h % 84), y: 12 + ((h*7) % 76) };
}

function plotVehicles(svgEl, vehicles, onSelect){
  const colorFor = s => ({ 'on-trip':'#6C8CF5', charging:'#F5A93B', idle:'#2FD7C4', maintenance:'#F2604D' }[s] || '#8FA3B3');
  vehicles.forEach(v=>{
    const {x,y} = _hashPos(v.id);
    const g = document.createElementNS('http://www.w3.org/2000/svg','g');
    g.setAttribute('transform', `translate(${x},${y})`);
    g.style.cursor = 'pointer';
    g.innerHTML = `
      <circle r="2.6" fill="${colorFor(v.status)}" opacity="0.25">
        <animate attributeName="r" values="2.6;4.2;2.6" dur="2.4s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.25;0;0.25" dur="2.4s" repeatCount="indefinite"/>
      </circle>
      <circle r="1.8" fill="${colorFor(v.status)}" stroke="#0B1420" stroke-width="0.4"/>
      <text y="-3.5" font-size="2.6" fill="#E7EDF2" text-anchor="middle" font-family="JetBrains Mono, monospace">${v.id}</text>
    `;
    g.addEventListener('click', ()=> onSelect && onSelect(v));
    svgEl.appendChild(g);
  });
}

function plotStations(svgEl, stations, onSelect){
  stations.forEach(s=>{
    const {x,y} = _hashPos(s.id + 'station');
    const free = s.slots - s.occupied;
    const g = document.createElementNS('http://www.w3.org/2000/svg','g');
    g.setAttribute('transform', `translate(${x},${y})`);
    g.style.cursor = 'pointer';
    g.innerHTML = `
      <rect x="-2" y="-2" width="4" height="4" rx="1" fill="${free>0 ? '#2FD7C4' : '#F2604D'}" fill-opacity="0.9"/>
      <text y="5.5" font-size="2.4" fill="#8FA3B3" text-anchor="middle">${s.id}</text>
    `;
    g.addEventListener('click', ()=> onSelect && onSelect(s));
    svgEl.appendChild(g);
  });
}

/** Module 4: geofencing — draws a soft radius ring around a point. */
function drawGeofence(svgEl, centerId, radius=14){
  const {x,y} = _hashPos(centerId);
  const c = document.createElementNS('http://www.w3.org/2000/svg','circle');
  c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', radius);
  c.setAttribute('fill', 'rgba(47,215,196,0.06)');
  c.setAttribute('stroke', '#2FD7C4'); c.setAttribute('stroke-width', '0.3'); c.setAttribute('stroke-dasharray','1,1');
  svgEl.appendChild(c);
}
