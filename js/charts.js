/* ============================================================
   charts.js — Chart.js wrappers + the "charge ring" gauge that
   is reused everywhere a single vehicle's battery is shown.
   ============================================================ */

const CHART_COLORS = {
  teal:  '#2FD7C4',
  amber: '#F5A93B',
  coral: '#F2604D',
  indigo:'#6C8CF5',
  grid:  '#24384B',
  text:  '#8FA3B3',
};

/** Renders (or updates) the weekly energy-consumption line chart. Module 11/13. */
function renderEnergyChart(canvasId, data){
  const ctx = document.getElementById(canvasId);
  if(!ctx) return null;
  return new Chart(ctx, {
    type:'line',
    data:{
      labels:data.labels,
      datasets:[{
        label:'kWh consumed',
        data:data.kwh,
        borderColor:CHART_COLORS.teal,
        backgroundColor:'rgba(47,215,196,0.12)',
        tension:0.35, fill:true, pointRadius:3, pointBackgroundColor:CHART_COLORS.teal,
      }],
    },
    options:{
      plugins:{ legend:{ display:false } },
      scales:{
        x:{ grid:{ color:'transparent' }, ticks:{ color:CHART_COLORS.text } },
        y:{ grid:{ color:CHART_COLORS.grid }, ticks:{ color:CHART_COLORS.text } },
      },
    },
  });
}

/** Fleet status breakdown donut. Module 13. */
function renderStatusDonut(canvasId, counts){
  const ctx = document.getElementById(canvasId);
  if(!ctx) return null;
  return new Chart(ctx, {
    type:'doughnut',
    data:{
      labels:['On trip','Charging','Idle','Maintenance'],
      datasets:[{
        data:[counts.onTrip, counts.charging, counts.idle, counts.maintenance],
        backgroundColor:[CHART_COLORS.indigo, CHART_COLORS.amber, CHART_COLORS.teal, CHART_COLORS.coral],
        borderWidth:0,
      }],
    },
    options:{
      cutout:'68%',
      plugins:{ legend:{ position:'bottom', labels:{ color:CHART_COLORS.text, boxWidth:10, font:{ size:11 } } } },
    },
  });
}

/**
 * Signature widget: circular battery gauge.
 * container: DOM element to render into.
 * pct: 0-100 battery percentage.
 * size: pixel diameter.
 */
function renderChargeRing(container, pct, size=64, sublabel='battery'){
  const stroke = size*0.11;
  const r = (size - stroke)/2;
  const c = 2*Math.PI*r;
  const offset = c - (Math.max(0,Math.min(100,pct))/100)*c;
  const color = pct > 55 ? CHART_COLORS.teal : pct > 25 ? CHART_COLORS.amber : CHART_COLORS.coral;

  container.innerHTML = `
    <div class="charge-ring" style="width:${size}px;height:${size}px;">
      <svg width="${size}" height="${size}">
        <circle class="ring-bg" cx="${size/2}" cy="${size/2}" r="${r}" stroke-width="${stroke}"></circle>
        <circle class="ring-fg" cx="${size/2}" cy="${size/2}" r="${r}" stroke-width="${stroke}"
          stroke="${color}" stroke-dasharray="${c}" stroke-dashoffset="${offset}"></circle>
      </svg>
      <div class="ring-label" style="color:${color}; font-size:${size*0.22}px;">
        ${Math.round(pct)}%
        <small>${sublabel}</small>
      </div>
    </div>`;
}
