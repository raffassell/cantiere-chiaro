const paths = {
  mark: '<path d="M4 20V9l8-5 8 5v11M8 20v-6h8v6M3 20h18M12 4v5"/>',
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  checklist: '<path d="m3 6 2 2 3-4m-5 9 2 2 3-4m-5 9 2 2 3-4M12 6h9m-9 7h9m-9 7h9"/>',
  building: '<path d="M3 21h18M5 21V5l10-2v18M15 10h4v11M8 8h3m-3 4h3m-3 4h3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h3m3 0h3m-9 3h3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert: '<path d="M10 4 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L14 4a2.3 2.3 0 0 0-4 0zM12 9v4m0 3h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  caret: '<path d="m9 6 6 6-6 6"/>',
  arrow: '<path d="m10 5-7 7 7 7M3 12h18"/>'
};
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const icon = name => '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + paths[name] + '</svg>';
for (const node of document.querySelectorAll('[data-icon]')) node.innerHTML = icon(node.dataset.icon);

const team = [
  { name:'Elena Riva', initials:'ER' }, { name:'Matteo Sala', initials:'MS' },
  { name:'Giulia Conti', initials:'GC' }, { name:'Luca Greco', initials:'LG' }
];
const pages = {dashboard:'Panoramica',practices:'Pratiche',activities:'Attività',companies:'Imprese',deadlines:'Scadenze',audit:'Controllo PDF',reports:'Verbali',cse:'Registro CSE'};
const taskStates = {'Da fare':'', 'In corso':'blue', 'Completata':'green'};
const practiceStates = {'Da avviare':'', 'In corso':'blue', 'In attesa':'amber', 'Chiusa':'green'};
function dateAfter(days) {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() + days)).toISOString().slice(0,10);
}
const today = dateAfter(0);
const formatDate = new Intl.DateTimeFormat('it-IT',{dateStyle:'medium',timeZone:'UTC'});
const fmt = value => value ? formatDate.format(new Date(value)) : '—';
const seed = {
  practices:[
    {id:'p1', ref:'CC-026',title:'Riqualificazione Officine Verdi',kind:'Direzione lavori',client:'Comune di Valleverde',address:'Via delle Officine 12, Bergamo',phase:'Esecuzione',state:'In corso',people:[0,1,2],companies:['c1','c2'],date:dateAfter(18)},
    {id:'p2', ref:'CC-031',title:'Consolidamento di Villa Olmo',kind:'Progetto strutturale',client:'Famiglia Bianchi',address:'Via del Parco 8, Monza',phase:'Progettazione',state:'In attesa',people:[1,3],companies:['c3'],date:dateAfter(27)},
    {id:'p3', ref:'CC-018',title:'Adeguamento Polo artigianale',kind:'Coordinamento sicurezza',client:'Consorzio Aurora',address:'Via dei Tigli 4, Brescia',phase:'Consegna',state:'In corso',people:[0,2],companies:['c1'],date:dateAfter(10)}
  ],
  companies:[
    {id:'c1',name:'Edil Futura S.r.l.',trade:'Opere edili',vat:'01234567890',email:'ufficio@edilfutura.example',person:'Anna Morelli',phone:'',city:'Bergamo',durc:dateAfter(-3)},
    {id:'c2',name:'Impianti Quercia S.r.l.',trade:'Impianti elettrici e meccanici',vat:'02345678901',email:'tecnico@quercia.example',person:'Paolo Serra',phone:'',city:'Milano',durc:dateAfter(8)},
    {id:'c3',name:'Strutture Nord S.r.l.',trade:'Consolidamenti strutturali',vat:'03456789012',email:'lavori@strutturenord.example',person:'Sara Villa',phone:'',city:'Monza',durc:dateAfter(45)}
  ],
  tasks:[
    {id:'t1',practice:'p1',title:'Verificare il DURC di Edil Futura',phase:'Esecuzione',person:2,state:'In corso',date:dateAfter(-2)},
    {id:'t2',practice:'p1',title:'Verbalizzare il sopralluogo',phase:'Esecuzione',person:0,state:'Da fare',date:dateAfter(3)},
    {id:'t3',practice:'p2',title:'Confermare le tavole strutturali',phase:'Progettazione',person:1,state:'In corso',date:dateAfter(7)},
    {id:'t4',practice:'p3',title:'Verificare gli elaborati di chiusura',phase:'Consegna',person:0,state:'Da fare',date:dateAfter(10)},
    {id:'t5',practice:'p1',title:'Acquisire il verbale di consegna',phase:'Avvio',person:0,state:'Completata',date:dateAfter(-10)},
    {id:'t6',practice:'p1',title:'Approvare il piano dei lavori',phase:'Avvio',person:1,state:'Completata',date:dateAfter(-8)},
    {id:'t7',practice:'p2',title:'Completare il rilievo',phase:'Rilievo',person:3,state:'Completata',date:dateAfter(-6)},
    {id:'t8',practice:'p3',title:'Svolgere il sopralluogo finale',phase:'Consegna',person:2,state:'Completata',date:dateAfter(-2)},
    {id:'t9',practice:'p3',title:'Raccogliere i verbali',phase:'Consegna',person:2,state:'Completata',date:dateAfter(-5)}
  ]
};
const storageKey = 'cantiere-studio-anteprima-v1';
let data = { practices: [], tasks: [], companies: [], sites: [] };
let studioCloud;
let activeUser;
let saveBlocked = false;
let modalBusy = false;
let page = 'dashboard';
let currentId;
let query = '';
let filter = '';
let period = '30';
let toastTimer;
const show = (msg) => {
  $('toast').textContent = msg;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2500);
};
async function persist(message) {
  try {
    if (studioCloud) await studioCloud.save(data);
    else localStorage.setItem(storageKey,JSON.stringify(data));
    show(message);
  } catch (error) {
    if (studioCloud) {
      saveBlocked = true;
      $('sync-error').textContent = error.message;
      $('sync-error').hidden = false;
    } else {
      show('Modifica disponibile per questa sessione.');
    }
  }
}
function go(next, id, preset = '') {
  if (page === 'audit') clearAuditFiles();
  if (page === 'reports') clearReport();
  page = next;
  currentId = id;
  filter = preset;
  query = '';
  render();
  if (page==='cse') void loadCse();
  window.scrollTo(0,0);
}
const practiceFor = id => data.practices.find(item => item.id === id);
const companyFor = id => data.companies.find(item => item.id === id);
const progress = id => {
  const tasks = data.tasks.filter(task => task.practice === id);
  const completed = tasks.filter(task => task.state === 'Completata').length;
  return {completed,total:tasks.length,percent:tasks.length ? Math.round(completed/tasks.length*100) : 0};
};
const initials = name => name.trim().split(/\s+/).slice(0,2).map(part => part[0] || '').join('').toUpperCase();
const avatar = ({name,initials}, n) => '<span class="avatar a' + n%4 + '" title="' + esc(name) + '" aria-label="' + esc(name) + '">' + esc(initials) + '</span>';
const avatars = people => '<div class="avatars">' + people.filter(index => team[index]).map(index => avatar(team[index],index)).join('') + '</div>';
const pill = (text,color='') => '<span class="pill ' + color + '">' + esc(text) + '</span>';
const button = (label, action, id='', primary=false, glyph='') =>
  '<button class="btn' + (primary?' primary':'') + '" data-action="' + action + '" data-id="' + esc(id) + '">' + (glyph?icon(glyph):'') + esc(label) + '</button>';
const actionText = (label, action, id) => '<button class="text-btn" data-action="' + action + '" data-id="' + esc(id) + '">' + esc(label) + '</button>';
const head = (title,description,actions='') => '<div class="page-head"><div><h1>' + esc(title) + '</h1><p>' + esc(description) + '</p></div>' + actions + '</div>';
const section = (title,right,body) => '<section class="section"><div class="section-title"><h2>' + esc(title) + '</h2>' + right + '</div>' + body + '</section>';
const empty = text => '<div class="empty"><p>' + esc(text) + '</p></div>';
const progressBar = percent => '<div class="bar" role="progressbar" aria-label="Attività completate" aria-valuenow="' + percent + '"><span style="width:' + percent + '%"></span></div>';
const whenClass = (date,active=true) => !active||!date ? '' : date<today ? 'red-text' : date<=dateAfter(10) ? 'amber-text' : '';
const itemMatches = (...fields) => fields.join(' ').toLocaleLowerCase('it').includes(query.toLocaleLowerCase('it').trim());

function metric(label,value,detail,glyph,color,target,preset='') {
  return '<button class="metric" data-action="' + target + '" data-id="' + preset + '"><span class="metric-top"><span class="metric-label">' + esc(label) + '</span><span class="tile ' + color + '">' + icon(glyph) + '</span></span><strong>' + value + '</strong><small>' + esc(detail) + '</small></button>';
}

function activityTable(tasks, showPractice=true) {
  if (!tasks.length) return empty('Nessuna attività da mostrare.');
  return '<div class="table-scroll"><table><thead><tr><th>Attività</th>' +(showPractice?'<th>Pratica</th>':'')+ '<th>Responsabile</th><th>Scadenza</th><th>Stato</th><th></th></tr></thead><tbody>' +
    tasks.map(task => '<tr><td>' + actionText(task.title,'task',task.id) + '<small>' + esc(task.phase) + '</small></td>' +
      (showPractice?'<td>' + actionText(practiceFor(task.practice)?.title || 'Pratica','practice',task.practice) + '</td>':'') +
      '<td><div class="row-label">' + (team[task.person]?avatar(team[task.person],task.person)+esc(team[task.person].name):'—') + '</div></td><td class="nowrap '+whenClass(task.date,task.state!=='Completata')+'">'+fmt(task.date)+'</td><td>'+pill(task.state,taskStates[task.state])+'</td><td>'+button('Apri','task',task.id)+'</td></tr>').join('') + '</tbody></table></div>';
}

function practiceCard(item) {
  const stats = progress(item.id);
  return '<article class="practice-card"><div class="spread"><span class="tile">' + icon('folder') + '</span>' +
    pill(item.state,practiceStates[item.state]) + '</div><div><p>' + esc(item.ref) + ' · ' + esc(item.kind) +
    '</p><h3>' + actionText(item.title,'practice',item.id) + '</h3></div><div><div class="spread"><p>' + esc(item.phase || 'Fase da impostare') +
    '</p><strong>' + stats.percent + '%</strong></div>' + progressBar(stats.percent) +
    '</div><div class="spread">' + avatars(item.people) + button('Apri pratica','practice',item.id) + '</div></article>';
}

function dashboard() {
  const open = data.tasks.filter(task => task.state !== 'Completata');
  const overdue = open.filter(task => task.date && task.date < today);
  const upcoming = open.filter(task => task.date && task.date <= dateAfter(30)).sort(byDate);
  const active = data.practices.filter(item => item.state !== 'Chiusa').length;
  const durc = data.companies.filter(company => company.durc && company.durc <= dateAfter(30)).length;
  return head('Panoramica','Pratiche, attività aperte e scadenze dello studio.',button('Nuova pratica','new-practice','',true,'plus')) +
    '<div class="metrics">' +
    metric('Pratiche attive',active,'Tutte le pratiche dello studio','folder','','practices') +
    metric('Attività aperte',open.length,'Da fare o in lavorazione','checklist','blue','activities','open') +
    metric('Attività in ritardo',overdue.length,'Scadenza superata','alert','red','activities','late') +
    metric('DURC da verificare',durc,'Scaduti o entro 30 giorni','calendar','amber','deadlines') +
    '</div>' + section('Priorità e prossime scadenze',button('Tutte le attività','activities'),activityTable(upcoming.slice(0,5))) +
    '<div class="section-title" style="padding-left:0;padding-right:0"><h2>Pratiche in evidenza</h2>'+button('Tutte le pratiche','practices')+'</div><div class="cards">' +
    (data.practices.length ? data.practices.slice(0,3).map(practiceCard).join('') : empty('Nessuna pratica presente.')) + '</div>';
}

function filters(label, options) {
  return '<div class="filters"><input id="query" type="search" aria-label="' + esc(label) + '" placeholder="' + esc(label) + '" value="' +
    esc(query) + '">' + (options ? '<select id="filter" aria-label="Filtra per stato">' +
    options.map(([value,name])=>'<option value="' + esc(value) + '"' + (value === filter?' selected':'') + '>' + esc(name) + '</option>').join('') +
    '</select>':'') + '</div>';
}

function byDate(a,b) { return (a.date || '9999').localeCompare(b.date || '9999'); }

function list() {
  if (page === 'practices') {
    const records = data.practices.filter(item => (!filter || item.state === filter) && itemMatches(item.ref,item.title,item.client,item.kind,item.address));
    return head('Pratiche','Controlla fase, responsabili e percentuale di completamento.',button('Nuova pratica','new-practice','',true,'plus')) +
      filters('Cerca per pratica, cliente o indirizzo',[['','Tutti gli stati'],...Object.keys(practiceStates).map(state=>[state,state])]) +
      '<div class="cards">' + (records.length ? records.map(practiceCard).join('') : empty('Nessuna pratica corrisponde alla ricerca.')) + '</div>';
  }
  if (page === 'activities') {
    const records = data.tasks.filter(task => itemMatches(task.title,task.phase,practiceFor(task.practice)?.title,team[task.person]?.name) &&
      (!filter || (filter === 'open' && task.state !== 'Completata') || (filter === 'late' && task.state !== 'Completata' && task.date && task.date < today) || task.state === filter));
    return head('Attività','Organizza il lavoro per pratica, responsabile e scadenza.',button('Nuova attività','new-task','',true,'plus')) +
      filters('Cerca attività o responsabile',[['','Tutte le attività'],['open','Attività aperte'],['late','In ritardo'],...Object.keys(taskStates).map(state=>[state,state])]) +
      section('Elenco attività','',activityTable(records.sort(byDate)));
  }
  const records = data.companies.filter(item => itemMatches(item.name,item.trade,item.vat,item.city,item.person));
  return head('Anagrafica imprese','Ragioni sociali, referenti, pratiche collegate e documenti.',button('Nuova impresa','new-company','',true,'plus')) +
    filters('Cerca impresa, partita IVA o referente') + section('Imprese registrate','',
      records.length ? '<div class="table-scroll"><table><thead><tr><th>Impresa</th><th>Referente</th><th>Partita IVA</th><th>DURC</th><th></th></tr></thead><tbody>' +
      records.map((item,index)=>'<tr><td><div class="row-label">'+avatar({name:item.name,initials:initials(item.name)},index)+
      '<div>'+actionText(item.name,'company',item.id)+'<small>'+esc([item.trade,item.city].filter(Boolean).join(' · '))+'</small></div></div></td><td>'+esc(item.person || '—')+
      '<small>'+esc(item.email)+'</small></td><td>'+esc(item.vat||'—')+'</td><td class="nowrap '+whenClass(item.durc)+'">'+fmt(item.durc)+'</td><td>'+
      button('Apri scheda','company',item.id)+'</td></tr>').join('')+'</tbody></table></div>' : empty('Nessuna impresa corrisponde alla ricerca.'));
}

function registryLink(item) {
  const params = new URLSearchParams({registro:'1'});
  if (item.site_id) params.set('cantiere',item.site_id);
  return '<a class="btn" href="./?' + esc(params.toString()) + '">Registro del cantiere</a>';
}
function practiceDetail(item) {
  const stats = progress(item.id);
  const associated = item.companies.map(companyFor).filter(Boolean);
  return '<div class="back">'+button('Tutte le pratiche','practices','','','arrow')+'</div>' +
    head(item.title, [item.ref,item.kind,item.address].filter(Boolean).join(' · '),'<div class="actions">' + (item.site_id ? registryLink(item) : '') + button('Modifica pratica','edit-practice',item.id) + '</div>') +
    '<div class="detail-grid"><article class="detail-card"><div class="spread"><h2>Avanzamento</h2>' +
    pill(item.state,practiceStates[item.state]) + '</div><div class="spread"><span>' + stats.completed + ' di ' + stats.total +
    ' attività completate</span><strong>' + stats.percent + '%</strong></div>' + progressBar(stats.percent) + '<p>Fase · <strong>' +
    esc(item.phase || 'Da impostare') + '</strong></p><p>Scadenza pratica · '+fmt(item.date)+'</p></article><article class="detail-card"><h2>Persone e imprese</h2>' +
    '<p>Committente · ' + esc(item.client || 'Da indicare') + '</p>' + avatars(item.people) + (associated.length ?
    '<ul>'+associated.map(company=> {
      const parent=companyFor(item.subcontracts?.[company.id]);
      return '<li>'+actionText(company.name,'company',company.id)+(parent?' <span class="sub">Subappalto da '+esc(parent.name)+'</span>':'')+'</li>';
    }).join('')+'</ul>' : '<p>Nessuna impresa collegata.</p>') +
    button('Collega impresa','link-company',item.id)+'</article></div>' +
    section('Attività della pratica',button('Nuova attività','new-task',item.id,true,'plus'),activityTable(data.tasks.filter(task=>task.practice===item.id).sort(byDate),false));
}

function companyDetail(item) {
  const linked = data.practices.filter(practice => practice.companies.includes(item.id));
  const status = !item.durc ? ['Da registrare',''] : item.durc<today ? ['Scaduto','red'] : item.durc<=dateAfter(30) ? ['In scadenza','amber'] : ['Scadenza registrata','green'];
  return '<div class="back">'+button('Tutte le imprese','companies','','','arrow')+'</div>' +
    head(item.name,[item.trade,item.city].filter(Boolean).join(' · '),'<div class="actions">' + button('Controlla PDF','audit-company',item.id) + button('Modifica anagrafica','edit-company',item.id) + '</div>') +
    '<div class="detail-grid"><article class="detail-card"><h2>Anagrafica e contatti</h2><p>Partita IVA · '+esc(item.vat||'Da indicare')+
    '</p><p>Codice fiscale · '+esc(item.tax_code||'Da indicare')+'</p><p>Referente · '+esc(item.person||'Da indicare')+'</p><p>Email · '+esc(item.email||'Da indicare')+'</p><p>Telefono · '+esc(item.phone||'Da indicare')+
    '</p></article><article class="detail-card"><div class="spread"><h2>DURC</h2>'+pill(...status)+'</div><p>Scadenza registrata · '+fmt(item.durc)+
    '</p><p>Il riepilogo usa la data inserita nell’anagrafica.</p>'+button('Aggiorna scadenza','edit-company',item.id)+'</article></div>' +
    '<div class="section-title" style="padding-left:0"><h2>Pratiche collegate</h2></div><div class="cards">'+(linked.length?linked.map(practiceCard).join(''):empty('Nessuna pratica collegata.'))+'</div>';
}

function deadlines() {
  const cutoff = dateAfter(Number(period));
  const entries = [
    ...data.tasks.filter(task=>task.date&&task.state!=='Completata').map(task=>({...task,type:'Attività',scope:practiceFor(task.practice)?.title||'',action:'task'})),
    ...data.companies.filter(company=>company.durc).map(company=>({id:company.id,date:company.durc,title:'DURC · '+company.name,type:'Documento',scope:company.trade,action:'company'})),
    ...data.practices.filter(item=>item.date&&item.state!=='Chiusa').map(item=>({...item,type:'Pratica',scope:item.phase,action:'practice'}))
  ].filter(item=>item.date<=cutoff).sort(byDate);
  function group(title, records) {
    return section(title,pill(records.length + (records.length===1?' voce':' voci'), title==='Scadute'?'red':'amber'),
      records.length?'<div class="table-scroll"><table><thead><tr><th>Voce</th><th>Tipo</th><th>Data</th><th></th></tr></thead><tbody>'+records.map(item=>'<tr><td>'+
      actionText(item.title,item.action,item.id)+'<small>'+esc(item.scope)+'</small></td><td>'+esc(item.type)+'</td><td class="nowrap '+whenClass(item.date)+'">'+fmt(item.date)+'</td><td>'+
      button('Apri',item.action,item.id)+'</td></tr>').join('')+'</tbody></table></div>':empty('Nessuna voce in questo gruppo.'));
  }
  return head('Scadenze','Controlla attività, consegne e DURC in un’unica vista.') +
    '<div class="filters"><label>Mostra scadenze entro <select id="period">'+['7','15','30','60'].map(n=>'<option '+(period===n?'selected':'')+' value="'+n+'">'+n+' giorni</option>').join('')+'</select></label></div>'+
    group('Scadute',entries.filter(item=>item.date<today))+group('In arrivo',entries.filter(item=>item.date>=today));
}

function render(keepFocus=false) {
  if ($('content').ariaBusy === 'true') return;
  const active = page==='practice'?'practices':page==='company'?'companies':page;
  for (const button of $('nav').querySelectorAll('button')) button.setAttribute('aria-current',button.dataset.page===active?'page':'false');
  $('trail').innerHTML = '<span class="crumb">Area di lavoro</span> &nbsp;/&nbsp; ' + esc(pages[active]);
  const contents = page==='dashboard'?dashboard():page==='deadline'||page==='deadlines'?deadlines():
    page==='practice'?practiceDetail(practiceFor(currentId)):page==='company'?companyDetail(companyFor(currentId)):
    page==='audit'?auditView(currentId):page==='reports'?reportView():page==='cse'?cseView():list();
  $('content').innerHTML = contents;
  if (keepFocus && $('query')) {
    $('query').focus();
    $('query').setSelectionRange(query.length,query.length);
  }
}

const dialog = $('dialog');
let saveModal;
const field = (label,name,value='',type='text',required=false) =>
  '<label>'+esc(label)+'<input type="'+type+'" name="'+name+'" value="'+esc(value)+'" maxlength="160"'+(required?' required':'')+'></label>';
const choices = (label,name,options,selected,multiple=false) =>
  '<label>'+esc(label)+'<select name="'+name+'" '+(multiple?' multiple':' required')+'>'+
  options.map(([key,text])=>'<option value="'+esc(key)+'"'+((multiple?selected.includes(key):String(selected)===String(key))?' selected':'')+'>'+esc(text)+'</option>').join('')+
  '</select></label>';
const foot = '<div class="actions"><button type="button" class="btn" data-action="close">Annulla</button><button type="submit" class="btn primary">Salva</button></div>';
function modal(title,fields,onSave) {
  if (saveBlocked) { show('Ricarica la pagina prima di modificare.'); return; }
  $('modal-title').textContent = title;
  $('modal-content').innerHTML = '<form id="modal-form" class="field-list">'+fields+'<p id="modal-error" role="alert" hidden></p>'+foot+'</form>';
  saveModal = onSave;
  dialog.showModal();
}
const selectValues = values => values.map(value => [value,value]);
const selectTeam = () => team.map((person,index)=>[index,person.name]);
function editPractice(id) {
  const item = practiceFor(id) || {kind:'Direzione lavori',state:'Da avviare',people:[0],companies:[]};
  const fields = field('Titolo della pratica','title',item.title,'text',true) +
    field('Codice pratica','ref',item.ref || 'CC-'+String(data.practices.length+32).padStart(3,'0')) +
    field('Tipologia','kind',item.kind) + field('Committente','client',item.client) + field('Indirizzo','address',item.address) +
    field('Fase','phase',item.phase) + choices('Stato pratica','state',selectValues(Object.keys(practiceStates)),item.state) +
    choices('Responsabile','owner',selectTeam(),item.people[0]??0) + field('Scadenza pratica','date',item.date,'date') +
    (studioCloud ? '<label>Cantiere del registro (facoltativo)<select name="site_id"><option value="">Nessuno</option>' +
      data.sites.map(site=>'<option value="'+esc(site.id)+'"'+(site.id===item.site_id?' selected':'')+'>'+esc(site.name)+'</option>').join('')+'</select></label>' : '');
  modal(id?'Modifica pratica':'Nuova pratica',fields,(values)=>{
    const saved = {...item,...values,id:id||crypto.randomUUID(),people:[Number(values.owner),...item.people.slice(1).filter(person=>person!==Number(values.owner))]};
    delete saved.owner;
    if (id) Object.assign(item,saved); else data.practices.unshift(saved);
    go('practice',saved.id);
    return persist('Pratica salvata.');
  });
}
function editCompany(id) {
  const item = companyFor(id) || {};
  modal(id?'Modifica anagrafica':'Nuova impresa',
    field('Ragione sociale','name',item.name,'text',true)+field('Settore','trade',item.trade)+field('Partita IVA','vat',item.vat)+
    field('Codice fiscale','tax_code',item.tax_code)+field('Comune','city',item.city)+field('Referente','person',item.person)+field('Email','email',item.email,'email')+
    field('Telefono','phone',item.phone,'tel')+field('Scadenza DURC','durc',item.durc,'date'),
    async (values)=>{
      const saved = studioCloud ? await studioCloud.saveCompany(item,{...values,durc:values.durc||null})
        : {...item,...values,id:id||crypto.randomUUID()};
      if (id) Object.assign(item,saved); else data.companies.unshift(saved);
      go('company',saved.id);
      if (studioCloud) show('Anagrafica salvata.'); else await persist('Anagrafica salvata.');
    });

}
function editTask(id, practice) {
  if (!data.practices.length) {
    show('Crea una pratica prima di aggiungere un’attività.');
    return;
  }
  const task = data.tasks.find(item=>item.id===id) || {practice:practice||data.practices[0].id,person:0,state:'Da fare',phase:practiceFor(practice)?.phase};
  modal(id?'Scheda attività':'Nuova attività', field('Titolo','title',task.title,'text',true) +
    choices('Pratica','practice',data.practices.map(item=>[item.id,item.title]),task.practice)+field('Fase','phase',task.phase)+
    choices('Responsabile','person',selectTeam(),task.person)+field('Scadenza','date',task.date,'date')+
    choices('Stato','state',selectValues(Object.keys(taskStates)),task.state),(values)=>{
      const saved = {...task,...values,id:id||crypto.randomUUID(),person:Number(values.person)};
      if (id) Object.assign(task,saved); else data.tasks.push(saved);
      if (page==='practice') go('practice',saved.practice); else render();
      return persist('Attività salvata. Avanzamento ricalcolato.');
    });
}
function linkCompany(id) {
  const item = practiceFor(id);
  if (!data.companies.length) {
    show('Registra prima un’impresa in Anagrafica imprese.');
    return;
  }
  const available = data.companies.filter(company=>!item.companies.includes(company.id));
  if (!available.length) {
    show('Tutte le imprese registrate sono già collegate.');
    return;
  }
  modal('Collega impresa',choices('Impresa in anagrafica','company',available.map(company=>[company.id,company.name]),available[0].id) +
    choices('Incaricata da','parent',[['direct','Affidamento diretto'],...item.companies.map(companyFor).filter(Boolean).map(company=>[company.id,company.name])],'direct'),
    ({company,parent})=>{
      item.companies.push(company);
      if (parent!=='direct') {
        item.subcontracts ||= {};
        item.subcontracts[company]=parent;
      }
      render();
      return persist('Impresa collegata alla pratica.');
    });
}
$('nav').addEventListener('click',event=>{
  const button = event.target.closest('[data-page]');
  if (button) go(button.dataset.page);
});
$('content').addEventListener('input',event=>{
  if (event.target.id==='query') {
    query=event.target.value;
    render(true);
  }
});
$('content').addEventListener('change',event=>{
  if (event.target.id==='filter') {filter=event.target.value;render();}
  if (event.target.id==='period') {period=event.target.value;render();}
});
$('content').addEventListener('click',event=>{
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const {action,id}=target.dataset;
  if (action in pages) go(action,undefined,id);
  if (action==='practice' || action==='company') go(action,id);
  if (action==='audit-company') go('audit',id);
  if (action==='task') editTask(id);
  if (action==='new-task') editTask(undefined,id);
  if (action==='new-practice' || action==='edit-practice') editPractice(id);
  if (action==='new-company' || action==='edit-company') editCompany(id);
  if (action==='link-company') linkCompany(id);
  if (action.startsWith('cse-')) cseActions(action,id);
});
dialog.addEventListener('submit',async event=>{
  event.preventDefault();
  if (modalBusy) return;
  const values = Object.fromEntries([...new FormData(event.target)].filter(([,value])=>typeof value==='string').map(([key,value])=>[key,value.trim()]));
  const required = event.target.querySelector('input[required]');
  if (required && !values[required.name]) {
    required.value = '';
    required.reportValidity();
    return;
  }
  const submit = event.target.querySelector('[type=submit]');
  const message = $('modal-error');
  modalBusy = submit.disabled = true;
  message.hidden = true;
  try {
    await saveModal(values,event.target);
    dialog.close();
  } catch (error) {
    message.textContent = error.message;
    message.hidden = false;
  } finally {
    modalBusy = submit.disabled = false;
  }
});
dialog.addEventListener('click',event=>{
  if (!modalBusy && event.target.closest('[data-action="close"],#close')) dialog.close();
});

dialog.addEventListener('cancel',event=>{ if (modalBusy) event.preventDefault(); });

async function startStudio() {
  const preview = document.body.dataset.preview === 'true';
  if (preview) {
    data = structuredClone(seed);
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey));
      if (stored?.practices && stored?.companies && stored?.tasks) data = stored;
    } catch {}
    $('profile-initials').textContent = 'ER';
    $('profile-label').textContent = 'Elena Riva';
    $('environment-label').textContent = 'Anteprima · dati di esempio';
  } else {
    try {
      const config = window.cantiereConfig;
      if (!config?.supabaseUrl || !config.supabasePublishableKey) throw Error('Configurazione Supabase mancante.');
      const client = window.supabase.createClient(config.supabaseUrl,config.supabasePublishableKey);
      const {data:sessionData,error} = await client.auth.getSession();
      if (error) throw error;
      activeUser = sessionData.session?.user;
      if (!activeUser) {
        location.replace('./?studio=1');
        return;
      }
      client.auth.onAuthStateChange((_event,session) => {
        if (!session || session.user.id !== activeUser.id) location.replace('./?studio=1');
      });
      $('studio-logout').hidden = false;
      $('studio-logout').addEventListener('click',async event=>{
        const button=event.currentTarget;
        button.disabled=true;
        const {error}=await client.auth.signOut({scope:'local'});
        if (error) {
          show('Uscita non riuscita. Riprova.');
          button.disabled=false;
        } else location.replace('./');
      });
      const name = activeUser.email?.split('@')[0] || 'Tecnico';
      team.splice(0,team.length,{name,initials:initials(name)});
      $('profile-initials').textContent = initials(name);
      $('profile-label').textContent = name;
      $('environment-label').textContent = 'Area Studio personale';
      studioCloud = createStudioCloud(client,activeUser);
      data = await studioCloud.load();
    } catch {
      $('content').innerHTML = empty('Area Studio non disponibile. Verifica la migrazione 04-studio.sql e riprova.');
      $('content').ariaBusy = 'false';
      saveBlocked = true;
      for (const control of $('nav').querySelectorAll('button')) control.disabled = true;
      return;
    }
  }
  $('content').ariaBusy = 'false';
  render();
}
document.addEventListener('DOMContentLoaded',startStudio);
