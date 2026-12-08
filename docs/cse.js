const cseDefinitions = {
  site: { label:'Scheda cantiere', title:'Codice cantiere', fields:[
    ['client','Committente'],['rup','RUP'],['manager','Responsabile lavori'],['amount','Importo lavori (€)','number'],
    ['start','Data inizio','date'],['end','Fine prevista','date'],['status','Stato',['Attivo','Sospeso','Chiuso']],
    ['expected','Numero imprese previste','number'],['pscDate','Data PSC','date'],['pscRev','Revisione PSC'],
    ['planner','Coordinatore progettazione'],['noticeDate','Invio notifica preliminare','date'],
    ['protocol','Protocollo notifica'],['noticeUpdates','Aggiornamenti notifica','textarea'],['notes','Note','textarea']] },
  company: { label:'Imprese e affidamenti', title:'Riferimento incarico', fields:[
    ['company','Impresa','company',true],['role','Ruolo nel cantiere',['Affidataria','Subappaltatrice','Lavoratore autonomo']],
    ['assignment','Modalità',['Affidamento diretto','Subappalto']],['parent','Impresa che ha conferito l’incarico','company'],
    ['start','Ingresso','date'],['end','Uscita','date'],
    ['pos','Stato POS',['Mancante','Da verificare','Verificato','Da integrare']],['posDate','Consegna POS','date'],
    ['posReviewed','Verifica POS','date'],['durc','Scadenza DURC per il cantiere','date'],
    ['eligibility','Idoneità tecnico-professionale',['Da verificare','Verificata','Da integrare']],
    ['insurance','Scadenza polizza','date'],['notes','Note','textarea']] },
  worker: { label:'Lavoratori e attestati', title:'Nome e cognome', fields:[
    ['company','Impresa','company',true],['role','Mansione'],['start','Ingresso in cantiere','date'],
    ['basic','Formazione base · data attestato','date'],['basicExpiry','Formazione base · scadenza registrata','date'],['special','Formazione specifica · scadenza','date'],
    ['fitness','Idoneità · scadenza','date'],['badge','Numero tesserino'],['ppe','Consegna DPI','date'],
    ['basicFile','Attestato di formazione base','file'],['specialFile','Attestato di formazione specifica','file'],
    ['notes','Note operative','textarea']] },
  inspection: { label:'Sopralluoghi', title:'Oggetto del sopralluogo', fields:[
    ['date','Data sopralluogo','date',true],['number','Numero verbale'],['status','Stato',['Programmato','Svolto']],
    ['companies','Imprese presenti','multi-company'],['work','Lavorazioni in corso','textarea'],
    ['notes','Osservazioni','textarea'],['photo','Foto del sopralluogo','image'],
    ['minutes','Verbale firmato','file'],['ack','Presa visione dell’impresa','date'],['ackFile','Evidenza della presa visione','file']] },
  finding: { label:'Non conformità e prescrizioni', title:'Oggetto della non conformità', fields:[
    ['inspection','Sopralluogo di origine','inspection'],['date','Data rilevazione','date',true],
    ['company','Impresa incaricata','company',true],['severity','Gravità',['Bassa','Media','Alta','Sospensione lavori']],
    ['notes','Descrizione ed evidenze','textarea',true],['action','Prescrizione impartita','textarea',true],
    ['due','Termine di adeguamento','date',true],['before','Foto prima','image'],['after','Foto dopo','image'],
    ['closed','Data chiusura','date'],['verifier','Verificato da'],['outcome','Esito della verifica','textarea']] },
  incident: { label:'Infortuni e near miss', title:'Oggetto della segnalazione', fields:[
    ['date','Data','date',true],['time','Ora','time'],['company','Impresa','company'],['worker','Lavoratore','worker'],
    ['type','Tipo evento',['Near miss','Infortunio','Malattia professionale']],['notes','Dinamica','textarea',true],
    ['reportDate','Data denuncia, se pertinente','date'],['reportRef','Riferimento denuncia'],
    ['action','Azioni correttive','textarea'],['closed','Data chiusura','date']] },
  equipment: { label:'Macchine e attrezzature', title:'Nome macchina o attrezzatura', fields:[
    ['type','Tipo'],['serial','Matricola'],['company','Impresa proprietaria','company',true],
    ['operator','Operatore','worker'],['qualified','Abilitazione',['Da verificare','Verificata','Non applicabile']],
    ['certificate','Omologazione o documento equivalente','file'],['book','Libretto','file'],
    ['operatorCertificate','Attestato operatore','file'],['checked','Ultima verifica','date'],['next','Prossima verifica','date'],
    ['checkFile','Verbale verifica','file'],['start','Data ingresso','date'],['end','Data uscita','date'],['notes','Note','textarea']] },
  scaffold: { label:'Ponteggi e opere provvisionali', title:'Nome opera provvisionale', fields:[
    ['location','Posizione'],['company','Impresa montatrice','company',true],['pimus','PiMUS','file'],
    ['mounted','Data montaggio','date'],['checked','Verifica dopo montaggio / ultima verifica','date'],
    ['next','Prossima verifica','date'],['weather','Verifica dopo maltempo','date'],
    ['checkFile','Verbale di verifica','file'],['removed','Data smontaggio','date'],['notes','Note e riscontri','textarea']] },
  meeting: { label:'Riunioni di coordinamento', title:'Oggetto della riunione', fields:[
    ['date','Data','date',true],['people','Partecipanti','textarea'],['agenda','Ordine del giorno','textarea'],
    ['risks','Interferenze esaminate','textarea'],['decisions','Decisioni e incarichi','textarea'],
    ['minutes','Verbale firmato','file']] },
  revision: { label:'Documenti e revisioni', title:'Titolo del documento', fields:[
    ['type','Tipo',['PSC','POS','Notifica preliminare','DURC','PiMUS','Verbale','Altro']],
    ['company','Impresa di riferimento','company'],['date','Data documento','date'],
    ['version','Revisione'],['due','Scadenza','date'],['document','File PDF','file'],['notes','Note','textarea']] }
};
let cseRows = [];
let cseSite = '';
let cseKind = '';
let cseLoaded = false;
let cseLoading = false;
let cseFailure = '';
const cseSampleSite = {id:'sample-cse-1',name:'Officine Verdi',address:'Via delle Officine 12, Bergamo'};

function cseSites() {
  return studioCloud ? data.sites : [cseSampleSite,{id:'sample-cse-2',name:'Villa Olmo',address:'Via del Parco 8, Monza'}];
}
function sampleCse() {
  return [
    {id:'sample-inspection',site_id:cseSampleSite.id,kind:'inspection',title:'Sopralluogo area ponteggi',payload:{date:dateAfter(-3),status:'Svolto',number:'V-004',companies:['c1']}},
    {id:'sample-finding',site_id:cseSampleSite.id,kind:'finding',title:'Ripristinare la protezione del bordo',payload:{date:dateAfter(-3),due:dateAfter(-1),severity:'Alta',company:'c1',inspection:'sample-inspection',notes:'Protezione incompleta sul lato nord.',action:'Ripristinare la protezione e allegare una foto.'}},
    {id:'sample-machinery',site_id:cseSampleSite.id,kind:'equipment',title:'Gru a torre · settore A',payload:{serial:'GT-418',company:'c1',next:dateAfter(9),qualified:'Da verificare'}},
    {id:'sample-company',site_id:cseSampleSite.id,kind:'company',title:'Opere edili · affidamento',payload:{company:'c1',role:'Affidataria',assignment:'Affidamento diretto',pos:'Da verificare',durc:dateAfter(9)}}
  ];
}
async function loadCse() {
  if (cseLoaded||cseLoading) return;
  cseLoading=true;
  cseFailure='';
  try {
    if (studioCloud) cseRows=await studioCloud.listCse();
    else {
      try { cseRows=JSON.parse(localStorage.getItem('cantiere-cse-preview')) || sampleCse(); }
      catch { cseRows=sampleCse(); }
    }
    cseLoaded=true;
  } catch {
    cseFailure='Il registro CSE non è disponibile. Controlla che la migrazione 05-cse.sql sia stata eseguita.';
  } finally {
    cseLoading=false;
    if (page==='cse') render();
  }
}
function cseState(row) {
  const values=row.payload;
  if (row.kind==='finding') return values.closed ? ['Chiusa','green'] : values.due && values.due<today ? ['In ritardo','red'] : ['Aperta','amber'];
  if (row.kind==='company') return [values.assignment||'Da definire',values.assignment==='Subappalto'?'blue':'green'];
  if (values.status) return [values.status,values.status==='Svolto'?'green':'blue'];
  if (values.next && values.next<today) return ['Verifica scaduta','red'];
  return null;
}
function cseContext(row) {
  const parts=[cseSites().find(site=>site.id===row.site_id)?.name, companyFor(row.payload.company)?.name];
  const type=cseDefinitions[row.kind].fields.find(([field])=>field==='date') ? row.payload.date : row.payload.next;
  if (type) parts.push(fmt(type));
  if (row.kind==='company' && row.payload.assignment==='Subappalto') parts.push('Incaricata da '+(companyFor(row.payload.parent)?.name||'da indicare'));
  return parts.filter(Boolean).join(' · ');
}
function cseTable(rows) {
  if (!rows.length) return empty('Nessuna voce in questa sezione.');
  return '<div class="table-scroll"><table><thead><tr><th>Voce</th><th>Cantiere e riferimenti</th><th>Stato</th><th>Termine / verifica</th><th>Azioni</th></tr></thead><tbody>'+
    rows.map(row=>{
      const state=cseState(row);
      const due=row.kind==='finding'?row.payload.due:row.payload.next;
      return '<tr><td>'+actionText(row.title,'cse-edit',row.id)+'</td><td>'+esc(cseContext(row))+'</td><td>'+(state?pill(...state):'—')+
        '</td><td class="'+whenClass(due,!row.payload.closed)+'">'+fmt(due)+'</td><td><div class="audit-actions">'+
        button('Apri scheda','cse-edit',row.id)+(row.kind==='inspection'?button('Prescrizione','cse-finding',row.id):'')+
        '</div></td></tr>';
    }).join('')+'</tbody></table></div>';
}
const cseIndicators = [
    ['Non conformità aperte','finding',row=>!row.payload.closed],
    ['Non conformità in ritardo','finding',row=>!row.payload.closed&&row.payload.due&&row.payload.due<today],
    ['POS da controllare','company',row=>row.payload.pos!=='Verificato'],
    ['DURC entro 15 giorni','company',row=>row.payload.durc&&row.payload.durc>=today&&row.payload.durc<=dateAfter(15)],
    ['Formazione entro 30 giorni','worker',row=>[row.payload.basicExpiry,row.payload.special].some(date=>date&&date>=today&&date<=dateAfter(30))],
    ['Verifiche ponteggi scadute','scaffold',row=>row.payload.next&&row.payload.next<today&&!row.payload.removed],
    ['Verifiche macchine scadute','equipment',row=>row.payload.next&&row.payload.next<today&&(!row.payload.end||row.payload.end>=today)]
  ];
let cseIndicator=-1;
function cseView() {
  if (cseFailure) return head('Registro CSE',cseFailure,button('Riprova','cse-retry'));
  if (!cseLoaded) return head('Registro CSE','Caricamento dei dati…');
  const sites=cseSites();
  const current=sites.find(site=>site.id===cseSite);
  const rows=cseRows.filter(row=>!cseSite||row.site_id===cseSite);
  const options=sites.map(site=>'<option value="'+esc(site.id)+'"'+(site.id===cseSite?' selected':'')+'>'+esc(site.name)+'</option>').join('');
  const tabs=[['','Dashboard CSE'],...Object.entries(cseDefinitions).map(([key,value])=>[key,value.label])];
  let actions='';
  if (cseKind && current) {
    const existing=cseKind==='site' && rows.find(row=>row.kind==='site');
    actions=existing?button('Modifica scheda','cse-edit',existing.id,true):button(cseKind==='site'?'Compila scheda':'Aggiungi voce','cse-new',cseKind,true,'plus');
  }
  const header=head(cseKind?cseDefinitions[cseKind].label:'Dashboard CSE',current?[current.name,current.address].filter(Boolean).join(' · '):'Vista di tutti i cantieri',actions)+
    '<div class="filters"><label>Cantiere <select id="cse-site"><option value="">Tutti i cantieri</option>'+options+'</select></label></div>'+
    '<div class="cse-tabs" aria-label="Sezioni CSE">'+tabs.map(([key,label])=>'<button class="btn" aria-pressed="'+(key===cseKind)+'" data-action="cse-tab" data-id="'+key+'">'+esc(label)+'</button>').join('')+'</div>';
  if (!sites.length) return header+empty('Crea un cantiere nel Registro documenti, poi riapri questa sezione.');
  if (cseKind) {
    const active=cseIndicators[cseIndicator];
    const title=active?.[0]||cseDefinitions[cseKind].label;
    const content=section(title,active?button('Mostra tutte le voci','cse-tab',cseKind):'',
      cseTable(rows.filter(row=>row.kind===cseKind&&(!active||active[2](row)))));
    return header+(!current?'<p class="muted-line">Seleziona un cantiere per aggiungere una voce.</p>':'')+content;
  }
  const stats=cseIndicators.map(([label,kind,match],index)=>metric(label,rows.filter(row=>row.kind===kind&&match(row)).length,'Apri le voci','checklist','','cse-indicator',String(index))).join('');
  const upcoming=rows.filter(row=>row.kind==='inspection'&&row.payload.status==='Programmato'&&row.payload.date>=today)
    .sort((a,b)=>a.payload.date.localeCompare(b.payload.date)).slice(0,3);
  return header+'<div class="metrics">'+stats+'</div>'+section('Prossimi sopralluoghi','',cseTable(upcoming))+
    section('Non conformità da seguire','',cseTable(rows.filter(row=>row.kind==='finding'&&!row.payload.closed)));
}
const cseUploadTypes={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png'};
const previewAttachments=new Map();
function acceptCseFile(file,format) {
  const extension=cseUploadTypes[file.type];
  if (!extension || (format==='image'&&extension==='pdf') || file.size>25*1024*1024) {
    throw Error('Scegli un file nel formato indicato, fino a 25 MB.');
  }
  return extension;
}
function cseField(siteId, [key,label,mode='text',required=false], payload) {
  const value=payload[key];
  if (Array.isArray(mode)) return choices(label,key,selectValues(mode),value||mode[0]);
  if (['company','multi-company','inspection','worker'].includes(mode)) {
    const choicesList=mode.includes('company')?data.companies.map(item=>[item.id,item.name]):
      cseRows.filter(row=>row.site_id===siteId&&row.kind===mode).map(row=>[row.id,row.title]);
    if (mode==='multi-company') {
      const current=Array.isArray(value)?value:[];
      return '<fieldset class="cse-options"><legend>'+esc(label)+'</legend>'+
        (choicesList.map(([id,text])=>'<label><input type="checkbox" name="'+key+'" value="'+esc(id)+'" '+
        (current.includes(id)?'checked':'')+'> '+esc(text)+'</label>').join('')||'<span>Registra prima un’impresa.</span>')+'</fieldset>';
    }
    return '<label>'+esc(label)+'<select name="'+key+'" '+(required?'required':'')+'><option value="">Seleziona</option>'+
      choicesList.map(([id,text])=>'<option value="'+esc(id)+'" '+(id===value?'selected':'')+'>'+esc(text)+'</option>').join('')+'</select></label>';
  }
  if (mode==='file'||mode==='image') {
    const attachment=value?.path?'<button type="button" class="btn" data-cse-file="'+esc(value.path)+'">'+esc(value.name||'Apri allegato')+'</button>':'';
    return '<label>'+esc(label)+'<input type="file" name="'+key+'" accept="'+(mode==='image'?'image/jpeg,image/png':'application/pdf')+'"></label>'+attachment;
  }
  if (mode==='textarea') return '<label>'+esc(label)+'<textarea name="'+key+'" maxlength="4000" '+(required?'required':'')+'>'+esc(value)+'</textarea></label>';
  return field(label,key,value,mode,required);
}

function showCseEditor(kind,existing,initial={}) {
  const siteId=existing?.site_id||initial.site_id||cseSite;
  if (!siteId) { show('Seleziona il cantiere prima di aggiungere una voce.'); return; }
  const definition=cseDefinitions[kind];
  const payload=existing?.payload||initial.payload||{};
  const site=cseSites().find(item=>item.id===siteId);
  let fields='<p class="muted-line">Cantiere · '+esc(site?.name)+'</p>'+
    field(definition.title,'title',existing?.title||initial.title,'text',true);
  fields+=definition.fields.map(item=>cseField(siteId,item,payload)).join('');
  modal(existing?'Modifica · '+definition.label:definition.label,fields,async (values,form)=>{
    const startValues={...payload};
    for (const [key,,mode] of definition.fields) {
      if (mode==='multi-company') startValues[key]=new FormData(form).getAll(key);
      else if (mode!=='file'&&mode!=='image') startValues[key]=values[key]||'';
    }
    if (kind==='company'&&startValues.assignment==='Subappalto'&&(!startValues.parent||startValues.parent===startValues.company)) {
      throw Error('Per il subappalto seleziona un’impresa incaricante diversa.');
    }
    if (kind==='company'&&startValues.assignment==='Affidamento diretto') startValues.parent='';
    if (kind==='finding'&&startValues.closed&&(!startValues.verifier||!startValues.outcome)) {
      throw Error('Per chiudere indica chi ha verificato e l’esito.');
    }
    const uploads=[];
    try {
      for (const [key,,mode] of definition.fields) {
        if (mode!=='file'&&mode!=='image') continue;
        const file=form.elements.namedItem(key).files[0] || initial.files?.[key];
        if (!file) continue;
        if ((mode==='file'&&file.type!=='application/pdf')) throw Error('Per questo allegato scegli un PDF.');
        const extension=acceptCseFile(file,mode);
        const attachment=studioCloud?await studioCloud.uploadCse(file,extension):{
          path:crypto.randomUUID(),name:file.name
        };
        if (!studioCloud) previewAttachments.set(attachment.path,file);
        startValues[key]=attachment;
        uploads.push(attachment.path);
      }
      const record={site_id:siteId,kind,title:values.title,payload:startValues};
      const saved=studioCloud ? await studioCloud.saveCse(record,existing) : {
        ...record,id:existing?.id||crypto.randomUUID(),revision:(existing?.revision||0)+1
      };
      cseRows=[saved,...cseRows.filter(row=>row.id!==saved.id)];
      if (!studioCloud) {
        try {localStorage.setItem('cantiere-cse-preview',JSON.stringify(cseRows));} catch {}
      }
      cseSite=siteId;
      cseKind=kind;
      cseIndicator=-1;
      if (page!=='cse') go('cse'); else render();
      show('Scheda salvata.');
    } catch (error) {
      if (error.safeToClean&&uploads.length&&studioCloud) await studioCloud.removeCse(uploads).catch(()=>{});
      throw error;
    }
  });
}
async function openCseFile(path) {
  const tab=window.open('about:blank','_blank');
  if (tab) tab.opener=null;
  try {
    let url;
    if (studioCloud) url=await studioCloud.openCse(path);
    else {
      const file=previewAttachments.get(path);
      if (!file) throw Error('L’allegato dimostrativo è disponibile solo nella sessione in cui lo hai caricato.');
      url=URL.createObjectURL(file);
      setTimeout(()=>URL.revokeObjectURL(url),120000);
    }
    if (tab) tab.location.replace(url); else location.assign(url);
  } catch (error) {
    tab?.close();
    show(error.message||'Allegato non disponibile.');
  }
}
function cseActions(action,id) {
  if (action==='cse-retry') void loadCse();
  if (action==='cse-tab') { cseKind=id; cseIndicator=-1; render(); }
  if (action==='cse-indicator') { cseIndicator=Number(id); cseKind=cseIndicators[cseIndicator][1]; render(); }
  if (action==='cse-new') showCseEditor(id);
  if (action==='cse-edit') {
    const row=cseRows.find(item=>item.id===id);
    if (row) showCseEditor(row.kind,row);
  }
  if (action==='cse-finding') {
    const inspection=cseRows.find(row=>row.id===id);
    if (inspection) showCseEditor('finding',undefined,{site_id:inspection.site_id,payload:{inspection:id,date:today}});
  }
}
$('content').addEventListener('change',event=>{
  if (event.target.id==='cse-site') { cseSite=event.target.value; render(); }
});
dialog.addEventListener('click',event=>{
  const button=event.target.closest('[data-cse-file]');
  if (button) void openCseFile(button.dataset.cseFile);
});
