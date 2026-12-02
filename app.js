/* ======================= CONSTANTS ======================= */
const STORAGE_KEY = 'garagem_v1';
const MESES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const ALERTA_DIAS = 30;

const ic = (p, s) => '<svg class="ic" viewBox="0 0 24 24" width="'+(s||22)+'" height="'+(s||22)+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
const ICON_PATHS = {
  dashboard: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  veiculos: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  manutencao: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  combustivel: '<line x1="3" x2="15" y1="22" y2="22"/><line x1="4" x2="14" y1="9" y2="9"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5"/>',
  documentos: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>'
};
const VIEWS = [
  { id:'dashboard',   label:'Painel' },
  { id:'veiculos',    label:'Veículos' },
  { id:'manutencao',  label:'Manutenção' },
  { id:'combustivel', label:'Combustível' },
  { id:'documentos',  label:'Documentos' }
];

/* ======================= DATA LAYER =======================
   Tudo o que a app lê ou grava passa por este objeto `db`.
   Hoje usa localStorage; as funções são async para poderem
   ser trocadas por outro armazenamento sem mexer no resto. */
function _vazio(){ return { vehicles:{}, records:{}, documents:{} }; }
function _lerTudo(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(!raw) return _vazio();
  try{
    const p = JSON.parse(raw);
    return { vehicles:p.vehicles||{}, records:p.records||{}, documents:p.documents||{} };
  }catch(e){ return _vazio(); }
}
function _gravarTudo(data){ localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
function _uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,8); }

const db = {
  async listVehicles(){
    return Object.values(_lerTudo().vehicles).sort((a,b)=>(a.criadoEm||0)-(b.criadoEm||0));
  },
  async saveVehicle(vehicle){
    const data = _lerTudo();
    const id = vehicle.id || _uid();
    const antigo = data.vehicles[id] || {};
    data.vehicles[id] = { ...antigo, ...vehicle, id, criadoEm: antigo.criadoEm || Date.now() };
    _gravarTudo(data);
    return data.vehicles[id];
  },
  async deleteVehicle(id){
    const data = _lerTudo();
    delete data.vehicles[id];
    for(const k in data.records){ if(data.records[k].vehicleId === id) delete data.records[k]; }
    for(const k in data.documents){ if(data.documents[k].vehicleId === id) delete data.documents[k]; }
    _gravarTudo(data);
  },
  async listRecords(vehicleId){
    return Object.values(_lerTudo().records)
      .filter(r => !vehicleId || r.vehicleId === vehicleId)
      .sort((a,b)=>(b.data||'').localeCompare(a.data||''));
  },
  async saveRecord(record){
    const data = _lerTudo();
    const id = record.id || _uid();
    data.records[id] = { ...record, id };
    _gravarTudo(data);
    return data.records[id];
  },
  async deleteRecord(id){
    const data = _lerTudo();
    delete data.records[id];
    _gravarTudo(data);
  },
  async listDocuments(vehicleId){
    return Object.values(_lerTudo().documents)
      .filter(d => !vehicleId || d.vehicleId === vehicleId)
      .sort((a,b)=>(b.criadoEm||0)-(a.criadoEm||0));
  },
  async saveDocument(doc){
    const data = _lerTudo();
    const id = doc.id || _uid();
    const antigo = data.documents[id] || {};
    data.documents[id] = { ...antigo, ...doc, id, criadoEm: antigo.criadoEm || Date.now() };
    _gravarTudo(data);
    return data.documents[id];
  },
  async deleteDocument(id){
    const data = _lerTudo();
    delete data.documents[id];
    _gravarTudo(data);
  }
};

/* ======================= HELPERS ======================= */
const $ = id => document.getElementById(id);
const num = v => Number(v) || 0;
const sum = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtEUR = new Intl.NumberFormat('pt-PT', { style:'currency', currency:'EUR' });
const eur = n => fmtEUR.format(n || 0);
const fmtNum = (n, d) => Number(n).toLocaleString('pt-PT', { minimumFractionDigits:d, maximumFractionDigits:d });
const fmtKm = n => num(n) ? Number(n).toLocaleString('pt-PT') + ' km' : '—';
function fmtDate(iso){ if(!iso) return '—'; const p = iso.split('-'); return p[2]+'/'+p[1]+'/'+p[0]; }
function hojeISO(){ const d = new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function diasAte(iso){
  const p = iso.split('-').map(Number);
  const alvo = new Date(p[0], p[1]-1, p[2]);
  const hoje = new Date(); hoje.setHours(0,0,0,0);
  return Math.round((alvo - hoje) / 86400000);
}
const isManut = r => r.tipo === 'manutencao';
const isComb = r => r.tipo === 'combustivel';
const fuelTotal = r => num(r.litros) * num(r.precoLitro);
const recCost = r => isComb(r) ? fuelTotal(r) : num(r.custo);
const vLabel = v => v.nome || [v.marca, v.modelo].filter(Boolean).join(' ') || 'Veículo';

let toastTimer;
function toast(msg){
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function prazoTag(label, iso){
  if(!iso) return '';
  const d = diasAte(iso);
  let cls = 'ok', txt = label + ': ' + fmtDate(iso);
  if(d < 0){ cls = 'bad'; txt = label + ' expirado'; }
  else if(d <= ALERTA_DIAS){ cls = 'warn'; txt = label + ': ' + d + ' d'; }
  return '<span class="tag '+cls+'">'+esc(txt)+'</span>';
}

/* ======================= ESTADO ======================= */
let DATA = { vehicles:[], records:[], documents:[] };
const ui = { view:'dashboard', fichaId:null, filtros:{ manut:'', comb:'', docs:'' } };
const vById = id => DATA.vehicles.find(v => v.id === id);
const vNome = id => { const v = vById(id); return v ? vLabel(v) : '—'; };

async function loadData(){
  const r = await Promise.all([db.listVehicles(), db.listRecords(), db.listDocuments()]);
  DATA = { vehicles:r[0], records:r[1], documents:r[2] };
}

/* ======================= CÁLCULOS ======================= */
function calcStats(recs){
  const manut = recs.filter(isManut), comb = recs.filter(isComb);
  const custoManut = sum(manut, r => num(r.custo));
  const custoComb = sum(comb, fuelTotal);
  const litros = sum(comb, r => num(r.litros));
  const total = custoManut + custoComb;
  let consumo = null;
  const cheios = comb.filter(r => r.cheio && num(r.km) > 0).sort((a,b) => num(a.km) - num(b.km));
  if(cheios.length >= 2){
    const k0 = num(cheios[0].km), k1 = num(cheios[cheios.length-1].km);
    if(k1 > k0){
      const lit = sum(comb.filter(r => num(r.km) > k0 && num(r.km) <= k1), r => num(r.litros));
      consumo = lit / (k1 - k0) * 100;
    }
  }
  const kms = recs.map(r => num(r.km)).filter(k => k > 0);
  let custoKm = null;
  if(kms.length >= 2){
    const span = Math.max.apply(null, kms) - Math.min.apply(null, kms);
    if(span >= 100) custoKm = total / span;
  }
  return { custoManut, custoComb, litros, total, consumo, custoKm, nManut:manut.length, nComb:comb.length };
}
const statsDe = vid => calcStats(DATA.records.filter(r => r.vehicleId === vid));

function recolherAlertas(){
  const out = [];
  DATA.vehicles.forEach(v => {
    [['Seguro', v.seguro], ['Inspeção (IPO)', v.ipo]].forEach(p => {
      if(p[1]){ const n = diasAte(p[1]); if(n <= ALERTA_DIAS) out.push({ label:p[0], quem:vLabel(v), data:p[1], dias:n }); }
    });
  });
  DATA.documents.forEach(d => {
    if(d.validade){ const n = diasAte(d.validade); if(n <= ALERTA_DIAS) out.push({ label:d.nome, quem:vNome(d.vehicleId), data:d.validade, dias:n }); }
  });
  return out.sort((a,b) => a.dias - b.dias);
}
function quandoTxt(n){ return n < 0 ? 'expirou há '+(-n)+' d' : n === 0 ? 'hoje' : 'em '+n+' d'; }

function ultimosMeses(n){
  const out = [], hoje = new Date();
  for(let i = n-1; i >= 0; i--){
    const x = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    out.push(x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'));
  }
  return out;
}

/* ======================= RENDER: PAINEL ======================= */
function renderDashboard(){
  const recs = DATA.records;
  const st = calcStats(recs);
  const mesAtual = hojeISO().slice(0,7);
  const custoMes = sum(recs.filter(r => (r.data||'').slice(0,7) === mesAtual), recCost);
  const consumos = DATA.vehicles.map(v => statsDe(v.id).consumo).filter(c => c != null);
  const consumoMedio = consumos.length ? sum(consumos, c => c) / consumos.length : null;
  const alertas = recolherAlertas();

  $('dash-hero').innerHTML =
    '<div class="hero"><div><div class="hero-label">Custo total registado</div><div class="hero-value">'+eur(st.total)+'</div></div>'+
    '<div class="hero-legend"><span class="tag">Manutenção '+eur(st.custoManut)+'</span><span class="tag">Combustível '+eur(st.custoComb)+'</span></div></div>';

  $('dash-kpis').innerHTML =
    '<div class="kpi"><div class="k-lbl">Custo este mês</div><div class="k-val">'+eur(custoMes)+'</div><div class="k-sub">'+MESES[new Date().getMonth()]+' '+new Date().getFullYear()+'</div></div>'+
    '<div class="kpi"><div class="k-lbl">Consumo médio</div><div class="k-val">'+(consumoMedio != null ? fmtNum(consumoMedio,1)+' L/100km' : '—')+'</div><div class="k-sub">'+(consumoMedio != null ? 'média dos veículos com dados' : 'precisa de 2 depósitos cheios')+'</div></div>'+
    '<div class="kpi"><div class="k-lbl">Alertas</div><div class="k-val '+(alertas.length ? 'neg' : 'pos')+'">'+alertas.length+'</div><div class="k-sub">'+DATA.vehicles.length+' veículo(s) na garagem</div></div>';

  $('dash-alertas').innerHTML = alertas.length
    ? '<div class="warn-list">'+alertas.map(a =>
        '<div class="warn-item'+(a.dias < 0 ? ' bad' : '')+'"><span class="dot"></span><div><b>'+esc(a.label)+'</b><div class="micro">'+esc(a.quem)+' · '+fmtDate(a.data)+'</div></div><span class="when">'+quandoTxt(a.dias)+'</span></div>'
      ).join('')+'</div>'
    : '<div class="warn-ok">Tudo em dia. Sem prazos a expirar nos próximos '+ALERTA_DIAS+' dias.</div>';

  const meses = ultimosMeses(12).map(k => {
    const rm = recs.filter(r => (r.data||'').slice(0,7) === k);
    return { k, m:sum(rm.filter(isManut), r => num(r.custo)), c:sum(rm.filter(isComb), fuelTotal) };
  });
  const max = Math.max.apply(null, meses.map(x => x.m + x.c));
  if(max <= 0){
    $('dash-meses').innerHTML = '<div class="empty">'+(recs.length ? 'Sem custos nos últimos 12 meses.' : 'Ainda sem custos registados.')+'</div>';
  }else{
    $('dash-meses').innerHTML =
      '<div class="pulse-wrap"><div class="pulse">'+meses.map(x => {
        const hc = x.c / max * 100, hm = x.m / max * 100;
        const topC = x.c > 0, topM = !topC && x.m > 0;
        const p = x.k.split('-');
        return '<div class="bar-col"><div class="tip">'+MESES[Number(p[1])-1]+' '+p[0]+' · '+eur(x.m + x.c)+'</div>'+
          '<div class="bar c'+(topC ? ' top' : '')+'" style="height:'+hc+'%"></div>'+
          '<div class="bar m'+(topM ? ' top' : '')+'" style="height:'+hm+'%"></div></div>';
      }).join('')+'</div>'+
      '<div class="pulse-axis">'+meses.map(x => { const p = x.k.split('-'); return '<span>'+MESES[Number(p[1])-1]+'</span>'; }).join('')+'</div></div>'+
      '<div class="chart-legend"><span class="item"><i class="dot" style="background:var(--dark)"></i>Manutenção</span><span class="item"><i class="dot" style="background:#8FA9BF"></i>Combustível</span></div>';
  }

  const porV = DATA.vehicles.map(v => ({ nome:vLabel(v), total:statsDe(v.id).total }));
  const maxV = Math.max.apply(null, porV.map(x => x.total).concat([0]));
  $('dash-veiculos').innerHTML = porV.length
    ? '<div class="barlist">'+porV.map(x =>
        '<div class="brow"><div class="name">'+esc(x.nome)+'</div><div class="track"><div class="fill" style="width:'+(maxV > 0 ? x.total / maxV * 100 : 0)+'%"></div></div><div class="amt">'+eur(x.total)+'</div></div>'
      ).join('')+'</div>'
    : '<div class="empty">Sem veículos. Adiciona o primeiro em "Veículos".</div>';
}

/* ======================= RENDER: VEÍCULOS ======================= */
function renderVeiculos(){
  const lista = $('veic-lista-wrap'), ficha = $('veic-ficha-wrap');
  if(ui.fichaId && vById(ui.fichaId)){
    lista.style.display = 'none'; ficha.style.display = 'block';
    renderFicha();
    return;
  }
  ui.fichaId = null;
  lista.style.display = 'block'; ficha.style.display = 'none';
  if(!DATA.vehicles.length){
    $('veic-lista').innerHTML = '<div class="card" style="grid-column:1/-1"><div class="empty">Ainda não tens veículos.<br>Toca em "+ Novo veículo" para adicionar o primeiro.</div></div>';
    return;
  }
  $('veic-lista').innerHTML = DATA.vehicles.map(v => {
    const st = statsDe(v.id);
    const meta = [v.nome ? [v.marca, v.modelo].filter(Boolean).join(' ') : '', v.ano].filter(Boolean).join(' · ');
    return '<div class="card veh-card" data-action="open-ficha" data-id="'+v.id+'">'+
      '<div class="veh-top"><div><div class="veh-name">'+esc(vLabel(v))+'</div><div class="veh-meta">'+esc(meta || fmtKm(v.km))+'</div></div>'+
      (v.matricula ? '<span class="tag plate">'+esc(v.matricula)+'</span>' : '')+'</div>'+
      '<div class="chips">'+prazoTag('Seguro', v.seguro)+prazoTag('IPO', v.ipo)+'</div>'+
      '<div class="veh-stats"><div><b>'+fmtKm(v.km)+'</b><span>Km atual</span></div>'+
      '<div><b>'+eur(st.total)+'</b><span>Custo total</span></div>'+
      '<div><b>'+(st.consumo != null ? fmtNum(st.consumo,1) : '—')+'</b><span>L/100km</span></div></div></div>';
  }).join('');
}

function renderFicha(){
  const v = vById(ui.fichaId), st = statsDe(v.id);
  const recs = DATA.records.filter(r => r.vehicleId === v.id).slice(0, 8);
  const docs = DATA.documents.filter(d => d.vehicleId === v.id);

  const linhasRecs = recs.length
    ? '<div><table><thead><tr><th>Data</th><th>Tipo</th><th>Descrição</th><th class="num">Valor</th></tr></thead><tbody>'+recs.map(r =>
        '<tr><td data-label="Data">'+fmtDate(r.data)+'</td><td data-label="Tipo"><span class="tag">'+(isComb(r) ? 'Combustível' : 'Manutenção')+'</span></td>'+
        '<td data-label="Descrição">'+(isComb(r) ? fmtNum(num(r.litros),2)+' L' : esc(r.desc))+(num(r.km) ? '<div class="micro">'+fmtKm(r.km)+'</div>' : '')+'</td>'+
        '<td class="num" data-label="Valor">'+eur(recCost(r))+'</td></tr>'
      ).join('')+'</tbody></table></div>'
    : '<div class="empty">Sem registos ainda.</div>';

  const linhasDocs = docs.length
    ? '<div><table><thead><tr><th>Nome</th><th>Categoria</th><th>Validade</th><th></th></tr></thead><tbody>'+docs.map(d =>
        '<tr><td data-label="Nome">'+esc(d.nome)+'</td><td data-label="Categoria"><span class="tag">'+esc(d.categoria)+'</span></td>'+
        '<td data-label="Validade">'+(d.validade ? prazoTag('', d.validade).replace('>: ', '>') : '—')+'</td>'+
        '<td><div class="row-actions">'+(d.fileData ? '<button class="btn secondary small" data-action="view-doc" data-id="'+d.id+'">Ver</button>' : '')+'</div></td></tr>'
      ).join('')+'</tbody></table></div>'
    : '<div class="empty">Sem documentos anexados.</div>';

  $('veic-ficha-wrap').innerHTML =
    '<div class="head-row"><button class="btn secondary small" data-action="back-lista">← Veículos</button>'+
    '<div class="row-actions"><button class="btn secondary small" data-action="edit-vehicle" data-id="'+v.id+'">Editar</button><button class="btn danger small" data-action="del-vehicle" data-id="'+v.id+'">Apagar</button></div></div>'+
    '<div class="hero" style="margin-top:14px;"><div><div class="hero-label">'+esc([v.marca, v.modelo, v.ano].filter(Boolean).join(' · ') || 'Veículo')+'</div><div class="hero-value">'+esc(vLabel(v))+'</div></div>'+
    '<div class="hero-legend">'+(v.matricula ? '<span class="tag plate">'+esc(v.matricula)+'</span>' : '')+prazoTag('Seguro', v.seguro)+prazoTag('IPO', v.ipo)+'</div></div>'+
    '<div class="kpis k4">'+
      '<div class="kpi"><div class="k-lbl">Custo total</div><div class="k-val">'+eur(st.total)+'</div><div class="k-sub">'+st.nManut+' manutenção(ões) · '+st.nComb+' abastecimento(s)</div></div>'+
      '<div class="kpi"><div class="k-lbl">Consumo médio</div><div class="k-val">'+(st.consumo != null ? fmtNum(st.consumo,1) : '—')+'</div><div class="k-sub">L/100km</div></div>'+
      '<div class="kpi"><div class="k-lbl">Custo por km</div><div class="k-val">'+(st.custoKm != null ? eur(st.custoKm) : '—')+'</div><div class="k-sub">entre o 1.º e o último registo</div></div>'+
      '<div class="kpi"><div class="k-lbl">Km atual</div><div class="k-val">'+fmtKm(v.km)+'</div></div>'+
    '</div>'+
    '<div class="row-actions" style="justify-content:flex-start; flex-wrap:wrap; gap:8px; margin-bottom:6px;">'+
      '<button class="btn small" data-action="add-manut" data-vid="'+v.id+'">+ Manutenção</button>'+
      '<button class="btn small" data-action="add-comb" data-vid="'+v.id+'">+ Abastecimento</button>'+
      '<button class="btn small" data-action="add-doc" data-vid="'+v.id+'">+ Documento</button></div>'+
    '<div class="card"><div class="card-title">Dados do veículo</div><div class="kv">'+
      '<div class="row"><span>Marca</span><span>'+esc(v.marca || '—')+'</span></div>'+
      '<div class="row"><span>Modelo</span><span>'+esc(v.modelo || '—')+'</span></div>'+
      '<div class="row"><span>Ano</span><span>'+esc(v.ano || '—')+'</span></div>'+
      '<div class="row"><span>Matrícula</span><span>'+esc(v.matricula || '—')+'</span></div>'+
      '<div class="row"><span>VIN / chassis</span><span>'+esc(v.vin || '—')+'</span></div>'+
      '<div class="row"><span>Seguro até</span><span>'+fmtDate(v.seguro)+'</span></div>'+
      '<div class="row"><span>Inspeção até</span><span>'+fmtDate(v.ipo)+'</span></div>'+
    '</div></div>'+
    '<div class="card"><div class="card-title">Últimos registos</div>'+linhasRecs+'</div>'+
    '<div class="card"><div class="card-title">Documentos</div>'+linhasDocs+'</div>';
}

/* ======================= RENDER: MANUTENÇÃO ======================= */
function renderManutencao(){
  const f = ui.filtros.manut;
  const rows = DATA.records.filter(r => isManut(r) && (!f || r.vehicleId === f));
  const total = sum(rows, r => num(r.custo));
  const ultima = rows[0];
  $('manut-kpis').innerHTML =
    '<div class="kpi"><div class="k-lbl">Custo total</div><div class="k-val">'+eur(total)+'</div></div>'+
    '<div class="kpi"><div class="k-lbl">Intervenções</div><div class="k-val">'+rows.length+'</div></div>'+
    '<div class="kpi"><div class="k-lbl">Última</div><div class="k-val">'+(ultima ? fmtDate(ultima.data) : '—')+'</div><div class="k-sub">'+(ultima ? esc(ultima.desc) : 'sem registos')+'</div></div>';
  $('manut-tabela').innerHTML = rows.length
    ? '<div><table><thead><tr><th>Data</th><th>Veículo</th><th>Descrição</th><th class="num">Km</th><th class="num">Custo</th><th></th></tr></thead><tbody>'+rows.map(r =>
        '<tr><td data-label="Data">'+fmtDate(r.data)+'</td><td data-label="Veículo">'+esc(vNome(r.vehicleId))+'</td>'+
        '<td data-label="Descrição">'+esc(r.desc)+(r.notas ? '<div class="micro">'+esc(r.notas)+'</div>' : '')+'</td>'+
        '<td class="num" data-label="Km">'+(num(r.km) ? Number(r.km).toLocaleString('pt-PT') : '—')+'</td>'+
        '<td class="num" data-label="Custo">'+eur(num(r.custo))+'</td>'+
        '<td><div class="row-actions"><button class="icon-btn edit" data-action="edit-reg" data-id="'+r.id+'" title="Editar">✎</button><button class="icon-btn" data-action="del-reg" data-id="'+r.id+'" title="Apagar">✕</button></div></td></tr>'
      ).join('')+'</tbody></table></div>'
    : '<div class="empty">Sem registos de manutenção.</div>';
}

/* ======================= RENDER: COMBUSTÍVEL ======================= */
function renderCombustivel(){
  const f = ui.filtros.comb;
  const rows = DATA.records.filter(r => isComb(r) && (!f || r.vehicleId === f));
  const gasto = sum(rows, fuelTotal), litros = sum(rows, r => num(r.litros));
  let consumo = null, subC = 'precisa de 2 depósitos cheios';
  if(f){ consumo = statsDe(f).consumo; }
  else{
    const cs = DATA.vehicles.map(v => statsDe(v.id).consumo).filter(c => c != null);
    if(cs.length){ consumo = sum(cs, c => c) / cs.length; subC = 'média dos veículos com dados'; }
  }
  if(consumo != null) subC = 'L/100km';
  $('comb-kpis').innerHTML =
    '<div class="kpi"><div class="k-lbl">Gasto total</div><div class="k-val">'+eur(gasto)+'</div><div class="k-sub">'+fmtNum(litros,1)+' L</div></div>'+
    '<div class="kpi"><div class="k-lbl">Consumo médio</div><div class="k-val">'+(consumo != null ? fmtNum(consumo,1) : '—')+'</div><div class="k-sub">'+subC+'</div></div>'+
    '<div class="kpi"><div class="k-lbl">Preço médio</div><div class="k-val">'+(litros > 0 ? fmtNum(gasto / litros,3)+' €/L' : '—')+'</div></div>';
  $('comb-tabela').innerHTML = rows.length
    ? '<div><table><thead><tr><th>Data</th><th>Veículo</th><th class="num">Litros</th><th class="num">€/L</th><th class="num">Total</th><th class="num">Km</th><th></th></tr></thead><tbody>'+rows.map(r =>
        '<tr><td data-label="Data">'+fmtDate(r.data)+(r.cheio ? ' <span class="tag">cheio</span>' : '')+'</td><td data-label="Veículo">'+esc(vNome(r.vehicleId))+'</td>'+
        '<td class="num" data-label="Litros">'+fmtNum(num(r.litros),2)+'</td>'+
        '<td class="num" data-label="€/L">'+fmtNum(num(r.precoLitro),3)+'</td>'+
        '<td class="num" data-label="Total">'+eur(fuelTotal(r))+'</td>'+
        '<td class="num" data-label="Km">'+(num(r.km) ? Number(r.km).toLocaleString('pt-PT') : '—')+'</td>'+
        '<td><div class="row-actions"><button class="icon-btn edit" data-action="edit-reg" data-id="'+r.id+'" title="Editar">✎</button><button class="icon-btn" data-action="del-reg" data-id="'+r.id+'" title="Apagar">✕</button></div></td></tr>'
      ).join('')+'</tbody></table></div>'
    : '<div class="empty">Sem abastecimentos registados.</div>';
}

/* ======================= RENDER: DOCUMENTOS ======================= */
function renderDocumentos(){
  const f = ui.filtros.docs;
  const rows = DATA.documents.filter(d => !f || d.vehicleId === f);
  $('docs-tabela').innerHTML = rows.length
    ? '<div><table><thead><tr><th>Nome</th><th>Veículo</th><th>Categoria</th><th>Validade</th><th></th></tr></thead><tbody>'+rows.map(d =>
        '<tr><td data-label="Nome">'+esc(d.nome)+(d.fileName ? '<div class="micro">'+esc(d.fileName)+'</div>' : '')+'</td>'+
        '<td data-label="Veículo">'+esc(vNome(d.vehicleId))+'</td>'+
        '<td data-label="Categoria"><span class="tag">'+esc(d.categoria)+'</span></td>'+
        '<td data-label="Validade">'+(d.validade ? prazoTag('', d.validade).replace('>: ', '>') : '—')+'</td>'+
        '<td><div class="row-actions">'+(d.fileData ? '<button class="btn secondary small" data-action="view-doc" data-id="'+d.id+'">Ver</button>' : '')+
        '<button class="icon-btn" data-action="del-doc" data-id="'+d.id+'" title="Apagar">✕</button></div></td></tr>'
      ).join('')+'</tbody></table></div>'
    : '<div class="empty">Sem documentos anexados.</div>';
  const mb = JSON.stringify(_lerTudo()).length / 1048576;
  $('docs-storage').textContent = 'Armazenamento local: '+fmtNum(mb,1)+' MB usados (o browser permite cerca de 5 MB). Exporta uma cópia de vez em quando.';
}

function fillFiltros(){
  [['filtro-manut','manut'], ['filtro-comb','comb'], ['filtro-docs','docs']].forEach(p => {
    if(ui.filtros[p[1]] && !vById(ui.filtros[p[1]])) ui.filtros[p[1]] = '';
    $(p[0]).innerHTML = '<option value="">Todos os veículos</option>'+DATA.vehicles.map(v => '<option value="'+v.id+'">'+esc(vLabel(v))+'</option>').join('');
    $(p[0]).value = ui.filtros[p[1]];
  });
}
function fillVehicleSelect(selId, selected){
  $(selId).innerHTML = DATA.vehicles.map(v => '<option value="'+v.id+'">'+esc(vLabel(v))+'</option>').join('');
  if(selected && vById(selected)) $(selId).value = selected;
}

async function renderAll(){
  await loadData();
  fillFiltros();
  renderDashboard();
  renderVeiculos();
  renderManutencao();
  renderCombustivel();
  renderDocumentos();
}

/* ======================= NAVEGAÇÃO ======================= */
function setView(name){
  ui.view = name;
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-'+name));
  document.querySelectorAll('#navlist button').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  window.scrollTo(0, 0);
}
async function goView(name, keepFicha){
  if(name === 'veiculos' && !keepFicha) ui.fichaId = null;
  setView(name);
  await renderAll();
}
function renderNav(){
  $('navlist').innerHTML = VIEWS.map(v =>
    '<button data-view="'+v.id+'"'+(v.id === ui.view ? ' class="active"' : '')+'>'+ic(ICON_PATHS[v.id])+'<span class="nl">'+v.label+'</span></button>'
  ).join('');
  document.querySelectorAll('#navlist button').forEach(b => b.addEventListener('click', () => goView(b.dataset.view)));
}
function openMoreSheet(){
  $('ms-grid').innerHTML = VIEWS.map(v =>
    '<button type="button" data-v="'+v.id+'" class="'+(v.id === ui.view ? 'on' : '')+'"><i>'+ic(ICON_PATHS[v.id], 26)+'</i><span>'+v.label+'</span></button>'
  ).join('');
  $('ms-grid').querySelectorAll('button').forEach(b => b.onclick = () => { closeMoreSheet(); goView(b.dataset.v); });
  const sh = $('more-sheet'); sh.classList.add('show'); sh.setAttribute('aria-hidden', 'false');
}
function closeMoreSheet(){ const sh = $('more-sheet'); sh.classList.remove('show'); sh.setAttribute('aria-hidden', 'true'); }

/* ======================= MODAIS ======================= */
const showModal = id => $(id).classList.add('show');
const hideModal = id => $(id).classList.remove('show');
let confirmDone = null;
function askConfirm(title, text, okLabel){
  return new Promise(res => {
    $('c-title').textContent = title;
    $('c-text').textContent = text;
    $('c-ok').textContent = okLabel || 'Confirmar';
    const done = v => { hideModal('modal-confirm'); confirmDone = null; res(v); };
    confirmDone = done;
    $('c-ok').onclick = () => done(true);
    $('c-cancel').onclick = () => done(false);
    showModal('modal-confirm');
  });
}

/* --- Veículo --- */
let editVehicleId = null;
function openVehicleModal(id){
  editVehicleId = id || null;
  const v = id ? vById(id) : {};
  $('mv-title').textContent = id ? 'Editar veículo' : 'Novo veículo';
  $('v-nome').value = v.nome || ''; $('v-marca').value = v.marca || ''; $('v-modelo').value = v.modelo || '';
  $('v-ano').value = v.ano || ''; $('v-matricula').value = v.matricula || ''; $('v-vin').value = v.vin || '';
  $('v-km').value = v.km || ''; $('v-seguro').value = v.seguro || ''; $('v-ipo').value = v.ipo || '';
  showModal('modal-veiculo');
}
async function saveVehicle(){
  const dados = {
    nome: $('v-nome').value.trim(), marca: $('v-marca').value.trim(), modelo: $('v-modelo').value.trim(),
    ano: $('v-ano').value, matricula: $('v-matricula').value.trim().toUpperCase(), vin: $('v-vin').value.trim().toUpperCase(),
    km: $('v-km').value, seguro: $('v-seguro').value, ipo: $('v-ipo').value
  };
  if(!dados.nome && !dados.marca && !dados.modelo){ toast('Indica pelo menos o nome ou a marca/modelo'); return; }
  if(editVehicleId) dados.id = editVehicleId;
  try{ await db.saveVehicle(dados); }catch(e){ toast('Erro ao guardar o veículo'); return; }
  hideModal('modal-veiculo');
  toast('Veículo guardado');
  await renderAll();
}

/* --- Manutenção / Abastecimento --- */
let regCtx = { tipo:'manutencao', id:null };
function updateTotalHint(){
  const t = num($('r-litros').value) * num($('r-preco').value);
  $('r-total-hint').textContent = t > 0 ? 'Total: '+eur(t) : '';
}
function openRegistoModal(tipo, id, vehicleId){
  if(!DATA.vehicles.length){ toast('Adiciona primeiro um veículo'); return; }
  regCtx = { tipo, id: id || null };
  const r = id ? DATA.records.find(x => x.id === id) : null;
  const filtro = tipo === 'manutencao' ? ui.filtros.manut : ui.filtros.comb;
  fillVehicleSelect('r-veiculo', r ? r.vehicleId : (vehicleId || ui.fichaId || filtro || DATA.vehicles[0].id));
  const comb = tipo === 'combustivel';
  $('mr-title').textContent = (r ? 'Editar ' : 'Novo ') + (comb ? 'abastecimento' : 'registo de manutenção');
  $('r-manut').style.display = comb ? 'none' : 'block';
  $('r-comb').style.display = comb ? 'block' : 'none';
  $('r-data').value = r ? r.data : hojeISO();
  $('r-desc').value = r && !comb ? (r.desc || '') : '';
  $('r-km').value = r && !comb ? (r.km || '') : '';
  $('r-custo').value = r && !comb ? (r.custo || '') : '';
  $('r-notas').value = r && !comb ? (r.notas || '') : '';
  $('r-litros').value = r && comb ? (r.litros || '') : '';
  $('r-preco').value = r && comb ? (r.precoLitro || '') : '';
  $('r-km2').value = r && comb ? (r.km || '') : '';
  $('r-cheio').checked = !!(r && comb && r.cheio);
  updateTotalHint();
  showModal('modal-registo');
}
async function saveRegisto(){
  const tipo = regCtx.tipo;
  const reg = { tipo, vehicleId: $('r-veiculo').value, data: $('r-data').value };
  if(regCtx.id) reg.id = regCtx.id;
  if(!reg.data){ toast('Indica a data'); return; }
  if(tipo === 'manutencao'){
    reg.desc = $('r-desc').value.trim();
    reg.km = $('r-km').value; reg.custo = $('r-custo').value; reg.notas = $('r-notas').value.trim();
    if(!reg.desc){ toast('Indica uma descrição'); return; }
  }else{
    reg.litros = $('r-litros').value; reg.precoLitro = $('r-preco').value;
    reg.km = $('r-km2').value; reg.cheio = $('r-cheio').checked;
    if(num(reg.litros) <= 0){ toast('Indica os litros'); return; }
  }
  try{
    await db.saveRecord(reg);
    const v = vById(reg.vehicleId);
    if(v && num(reg.km) > num(v.km)) await db.saveVehicle({ ...v, km: reg.km });
  }catch(e){ toast('Erro ao guardar o registo'); return; }
  hideModal('modal-registo');
  toast('Registo guardado');
  await renderAll();
}

/* --- Documento --- */
function openDocModal(vehicleId){
  if(!DATA.vehicles.length){ toast('Adiciona primeiro um veículo'); return; }
  fillVehicleSelect('d-veiculo', vehicleId || ui.fichaId || ui.filtros.docs || DATA.vehicles[0].id);
  $('d-nome').value = ''; $('d-categoria').value = 'Seguro'; $('d-validade').value = '';
  $('d-ficheiro').value = ''; $('d-info').textContent = '';
  showModal('modal-documento');
}
function lerFicheiro(file){
  return new Promise((resolve, reject) => {
    const rd = new FileReader();
    rd.onload = () => resolve(rd.result);
    rd.onerror = () => reject(rd.error);
    rd.readAsDataURL(file);
  });
}
async function saveDocumento(){
  const nome = $('d-nome').value.trim();
  if(!nome){ toast('Indica um nome para o documento'); return; }
  const doc = { vehicleId: $('d-veiculo').value, nome, categoria: $('d-categoria').value, validade: $('d-validade').value };
  const file = $('d-ficheiro').files[0];
  if(file){
    try{
      doc.fileData = await lerFicheiro(file);
      doc.fileName = file.name; doc.fileType = file.type;
    }catch(e){ toast('Erro a ler o ficheiro'); return; }
  }
  try{ await db.saveDocument(doc); }
  catch(e){ toast('Sem espaço: ficheiro demasiado grande para o armazenamento do browser'); return; }
  hideModal('modal-documento');
  toast('Documento guardado');
  await renderAll();
}
async function verDocumento(id){
  const d = DATA.documents.find(x => x.id === id);
  if(!d || !d.fileData){ toast('Sem ficheiro anexado'); return; }
  try{
    const blob = await (await fetch(d.fileData)).blob();
    const url = URL.createObjectURL(blob);
    const w = window.open(url, '_blank');
    if(!w){ const a = document.createElement('a'); a.href = url; a.download = d.fileName || d.nome; a.click(); }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }catch(e){ toast('Não foi possível abrir o ficheiro'); }
}

/* ======================= EXPORTAR / IMPORTAR / REPOR ======================= */
function exportar(){
  const blob = new Blob([JSON.stringify(_lerTudo(), null, 1)], { type:'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'garagem-copia-'+hojeISO()+'.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Cópia exportada');
}
async function importar(file){
  let p;
  try{ p = JSON.parse(await file.text()); }catch(e){ toast('Ficheiro inválido'); return; }
  if(!p || typeof p !== 'object' || typeof p.vehicles !== 'object' || typeof p.records !== 'object'){ toast('Isto não parece uma cópia da Garagem'); return; }
  const n = Object.keys(p.vehicles).length;
  const ok = await askConfirm('Importar cópia', 'Vais substituir todos os dados atuais por esta cópia ('+n+' veículo(s)). Exporta primeiro uma cópia dos dados atuais se quiseres guardá-los.', 'Importar');
  if(!ok) return;
  try{ _gravarTudo({ vehicles:p.vehicles, records:p.records, documents:p.documents || {} }); }
  catch(e){ toast('Sem espaço para importar esta cópia'); return; }
  toast('Cópia importada');
  await renderAll();
}
async function repor(){
  const ok = await askConfirm('Repor todos os dados', 'Apaga todos os veículos, registos e documentos deste dispositivo. Não pode ser anulado.', 'Apagar tudo');
  if(!ok) return;
  localStorage.removeItem(STORAGE_KEY);
  ui.fichaId = null;
  toast('Dados repostos');
  await renderAll();
}

/* ======================= EVENTOS ======================= */
document.addEventListener('click', async ev => {
  const close = ev.target.closest('[data-close]');
  if(close){ hideModal(close.dataset.close); return; }
  if(ev.target.classList && ev.target.classList.contains('modal-overlay')){
    if(ev.target.id === 'modal-confirm' && confirmDone) confirmDone(false); else hideModal(ev.target.id);
    return;
  }
  const a = ev.target.closest('[data-action]');
  if(!a) return;
  const id = a.dataset.id, vid = a.dataset.vid;
  switch(a.dataset.action){
    case 'new-vehicle': openVehicleModal(); break;
    case 'edit-vehicle': openVehicleModal(id); break;
    case 'open-ficha': ui.fichaId = id; await goView('veiculos', true); break;
    case 'back-lista': ui.fichaId = null; await renderAll(); window.scrollTo(0, 0); break;
    case 'del-vehicle':
      if(await askConfirm('Apagar veículo', 'Isto apaga também todos os registos e documentos deste veículo. Não pode ser anulado.', 'Apagar')){
        await db.deleteVehicle(id); ui.fichaId = null; toast('Veículo apagado'); await renderAll();
      }
      break;
    case 'add-manut': openRegistoModal('manutencao', null, vid); break;
    case 'add-comb': openRegistoModal('combustivel', null, vid); break;
    case 'edit-reg': { const r = DATA.records.find(x => x.id === id); if(r) openRegistoModal(r.tipo, id); break; }
    case 'del-reg':
      if(await askConfirm('Apagar registo', 'Queres apagar este registo?', 'Apagar')){ await db.deleteRecord(id); toast('Registo apagado'); await renderAll(); }
      break;
    case 'add-doc': openDocModal(vid); break;
    case 'view-doc': await verDocumento(id); break;
    case 'del-doc':
      if(await askConfirm('Apagar documento', 'Queres apagar este documento e o ficheiro anexado?', 'Apagar')){ await db.deleteDocument(id); toast('Documento apagado'); await renderAll(); }
      break;
  }
});
document.addEventListener('keydown', ev => {
  if(ev.key !== 'Escape') return;
  const o = document.querySelector('.modal-overlay.show');
  if(!o) return;
  if(o.id === 'modal-confirm' && confirmDone) confirmDone(false); else hideModal(o.id);
});

$('mv-save').addEventListener('click', saveVehicle);
$('mr-save').addEventListener('click', saveRegisto);
$('md-save').addEventListener('click', saveDocumento);
$('r-litros').addEventListener('input', updateTotalHint);
$('r-preco').addEventListener('input', updateTotalHint);
$('d-ficheiro').addEventListener('change', ev => {
  const f = ev.target.files[0];
  $('d-info').textContent = !f ? '' : f.name+' ('+Math.round(f.size / 1024)+' KB)'+(f.size > 2097152 ? ' — ficheiro grande, pode não caber no armazenamento local' : '');
});
$('filtro-manut').addEventListener('change', ev => { ui.filtros.manut = ev.target.value; renderManutencao(); });
$('filtro-comb').addEventListener('change', ev => { ui.filtros.comb = ev.target.value; renderCombustivel(); });
$('filtro-docs').addEventListener('change', ev => { ui.filtros.docs = ev.target.value; renderDocumentos(); });

$('btn-export').addEventListener('click', exportar);
$('btn-import').addEventListener('click', () => $('file-import').click());
$('file-import').addEventListener('change', ev => { const f = ev.target.files[0]; ev.target.value = ''; if(f) importar(f); });
$('btn-reset').addEventListener('click', repor);

document.querySelectorAll('#bottom-nav button').forEach(b => b.addEventListener('click', () => openMoreSheet()));
document.querySelector('#more-sheet .ms-scrim').addEventListener('click', closeMoreSheet);
document.querySelectorAll('#more-sheet [data-ms]').forEach(b => b.addEventListener('click', () => { closeMoreSheet(); $(b.dataset.ms).click(); }));

/* ======================= INIT ======================= */
renderNav();
setView('dashboard');
renderAll();
