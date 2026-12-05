const documentTypes = [
  ['PSC', /piano di sicurezza e coordinamento|\bPSC\b/i],
  ['POS', /piano operativo (?:di|della) sicurezza|\bPOS\b/i],
  ['DURC', /documento unico di regolarit[aà] contributiva|\bDURC\b/i],
  ['Visura camerale', /visura (?:camerale|ordinaria|storica)/i],
  ['Attestato di formazione', /attestato (?:di formazione|di frequenza)/i],
  ['DVR', /documento di valutazione dei rischi|\bDVR\b/i]
];
const profiles = {
  documents:['DURC','Visura camerale'],
  worksite:['DURC','Visura camerale','POS','Attestato di formazione'],
  compare:['PSC','POS']
};
const compareTopics = [
  ['Ponteggi', /pontegg\w*/i], ['Lavori in quota', /lavori? in quota|caduta dall.alto/i],
  ['Scavi', /scav[io]|splateamento/i], ['Sollevamento', /sollevamento|autogru|gru a torre/i],
  ['Rischio elettrico', /rischio elettrico|linee elettriche/i], ['Emergenze', /emergenz\w*/i]
];
const auditFiles = [];
let auditRun = 0;
const auditLimit = 12;

function clearAuditFiles() {
  auditRun++;
  for (const url of auditFiles.splice(0)) URL.revokeObjectURL(url);
}

function auditView(companyId) {
  const options = data.companies.map(item=>'<option value="'+esc(item.id)+'"'+(item.id===companyId?' selected':'')+'>'+esc(item.name)+'</option>').join('');
  return head('Controllo PDF','Raccogli i documenti, confronta i dati e apri il PDF sulla pagina del riscontro.') +
    section('Documenti da controllare','', '<div class="audit-form"><form id="audit-form">'+
    '<label>Impresa di riferimento<select name="company"><option value="">Nessuna impresa selezionata</option>'+options+'</select></label>'+
    '<label>Tipo di controllo<select name="profile"><option value="documents">DURC e visura</option><option value="worksite">Fascicolo impresa</option><option value="compare">Riscontri tra PSC e POS</option></select></label>'+
    '<label>Seleziona fino a 12 PDF, massimo 20 MB ciascuno<input name="pdfs" type="file" accept=".pdf,application/pdf" multiple required></label>'+
    '<button class="btn primary" type="submit">Analizza documenti</button>'+
    (document.body.dataset.preview==='true'?'<button class="btn" type="button" id="audit-sample">Prova con DURC e visura di esempio</button>':'')+
    '</form><p class="muted-line">I file vengono letti nel browser. Il controllo cerca testo nelle prime 60 pagine di ogni PDF. Usa il registro per archiviare gli allegati privati.</p>'+
    '<p class="muted-line">Gli elenchi sono tracce di lavoro. I riscontri dipendono dal testo trovato e vanno verificati prima di usare i risultati.</p>'+
    '<p id="audit-status" role="status"></p></div>')+'<div id="audit-results" aria-live="polite"></div>';
}

function findDate(text) {
  const match = /(?:scadenza(?:\s+validit[aà])?|scade|valid[oi] (?:fino )?al|validit[aà] fino al)\s*[:\-]?\s*(\d{1,2})[./-](\d{1,2})[./-](\d{4})\b/i.exec(text);
  if (!match) return '';
  const [,day,month,year] = match;
  const value = year+'-'+month.padStart(2,'0')+'-'+day.padStart(2,'0');
  return Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value ? value : '';
}

function evidence(pageText, number, result) {
  const cf = /(?:codice\s*fiscale|\bC\.?\s*F\.?)\s*[:.\-]?\s*([A-Z]{6}[0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]|\d{11})\b/i.exec(pageText);
  const vat = /(?:partita\s*i\.?v\.?a\.?|\bP\.?\s*I\.?V\.?A\.?)\s*[:.\-]?\s*(?:IT\s*)?(\d{11})\b/i.exec(pageText);
  const type = documentTypes.find(([,pattern])=>pattern.test(pageText));
  if (type && !result.type) result.type={value:type[0],page:number};
  const date = findDate(pageText);
  if (date && !result.expiry) result.expiry={value:date,page:number};
  for (const [field,match] of [['tax',cf],['vat',vat]]) {
    if (match && !result[field].some(item=>item.value===match[1].toUpperCase())) {
      result[field].push({value:match[1].toUpperCase(),page:number});
    }
  }
  for (const [topic,pattern] of compareTopics) {
    if (!result.topics[topic] && pattern.test(pageText)) result.topics[topic]=number;
  }
}

async function extractPdf(library,file,run) {
  const result={name:file.name,tax:[],vat:[],topics:{},hasText:false};
  let loading;
  try {
    if (file.size>20*1024*1024 || await file.slice(0,5).text()!=='%PDF-') throw Error('Seleziona un PDF valido entro 20 MB.');
    loading=library.getDocument({data:await file.arrayBuffer(),isEvalSupported:false});
    const pdf=await loading.promise;
    result.pages=Math.min(pdf.numPages,60);
    result.total=pdf.numPages;
    for (let number=1;number<=result.pages && run===auditRun;number++) {
      const current=await pdf.getPage(number);
      const content=await current.getTextContent();
      const text=content.items.map(item=>item.str||'').join(' ').replace(/\s+/g,' ').trim();
      result.hasText ||= Boolean(text);
      if (text) evidence(text,number,result);
      current.cleanup();
    }
    if (run===auditRun) {
      result.url=URL.createObjectURL(new Blob([file],{type:'application/pdf'}));
      auditFiles.push(result.url);
    }
    if (!result.hasText) result.error='Testo non estraibile. Potrebbe essere una scansione.';
  } catch (error) {
    result.error=error.message==='Seleziona un PDF valido entro 20 MB.'?error.message:'Impossibile leggere il PDF. Verifica che sia integro e senza password.';
  } finally {
    try { await loading?.destroy(); } catch {}
  }
  return result;
}

function source(doc,page,label) {
  return '<a class="btn" href="'+esc(doc.url)+(page?'#page='+page:'')+'" target="_blank" rel="noopener">'+esc(label || ('Apri pag. '+page))+'</a>';
}
function identityStatus(items,expected) {
  if (!expected || !items.length) return '';
  const normalized=expected.toUpperCase().replace(/^IT(?=\d{11}$)/,'').replace(/\s/g,'');
  if (items.every(item=>item.value===normalized)) return pill('Coincide con l’anagrafica','green');
  return pill('Identificativi da controllare','amber');
}
function renderAudit(records,profile,company) {
  const checklist=profiles[profile].map(type=>{
    const candidates=records.filter(doc=>doc.type?.value===type);
    const expired=candidates.some(doc=>doc.expiry?.value<today);
    const soon=candidates.some(doc=>doc.expiry?.value>=today && doc.expiry.value<=dateAfter(30));
    const state=!candidates.length?['Non individuato','red']:expired?['Data scaduta rilevata','red']:soon?['Data vicina rilevata','amber']:['Tipo individuato','green'];
    return '<div class="spread"><strong>'+esc(type)+'</strong>'+pill(...state)+'</div>';
  }).join('');
  const cards=records.map(doc=>{
    let result=doc.error?'<p class="error-box">'+esc(doc.error)+'</p>':'';
    if (doc.type) result+='<p><strong>'+esc(doc.type.value)+'</strong> · '+source(doc,doc.type.page)+'</p>';
    if (!doc.error && !doc.type) result+='<p>Tipo da identificare manualmente.</p>';
    if (doc.expiry) result+='<p>Scadenza rilevata · <strong class="'+whenClass(doc.expiry.value)+'">'+fmt(doc.expiry.value)+'</strong> '+source(doc,doc.expiry.page)+'</p>';
    for (const [label,items,expected] of [['Codice fiscale',doc.tax,company?.tax_code],['Partita IVA',doc.vat,company?.vat]]) {
      if (!items.length) continue;
      result+='<p>'+label+' '+identityStatus(items,expected)+'</p><ul>'+items.map(item=>'<li>'+esc(item.value)+' '+source(doc,item.page)+'</li>').join('')+'</ul>';
    }
    if (doc.total>60) result+='<p class="muted-line">Esaminate 60 pagine su '+doc.total+'.</p>';
    return '<article class="audit-card"><h3>'+esc(doc.name)+'</h3>'+result+(doc.url?source(doc,null,'Apri PDF'):'')+'</article>';
  });
  const conflicts=[['Codice fiscale','tax'],['Partita IVA','vat']].filter(([,key])=>new Set(records.flatMap(doc=>doc[key].map(item=>item.value))).size>1);
  const warnings=conflicts.length?'<p class="error-box">Valori diversi nei file per '+esc(conflicts.map(([label])=>label).join(' e '))+'. Apri le pagine indicate per verificare a chi si riferiscono.</p>':'';
  return '<div class="detail-card"><h2>Checklist del controllo</h2>'+checklist+warnings+'</div>'+
    (profile==='compare'?compareView(records):'')+'<div class="audit-grid">'+cards.join('')+'</div>';
}
function compareView(records) {
  const psc=records.filter(doc=>doc.type?.value==='PSC');
  const pos=records.filter(doc=>doc.type?.value==='POS');
  if (psc.length!==1 || pos.length!==1) {
    return '<div class="detail-card"><h2>Confronto PSC–POS</h2><p>Per confrontare i riferimenti carica un PSC e un POS riconoscibili.</p></div>';
  }
  function refs(doc,topic) {
    return doc.topics[topic]?source(doc,doc.topics[topic]):'Termine non rilevato';
  }
  const lines=compareTopics.filter(([topic])=>psc[0].topics[topic]||pos[0].topics[topic])
    .map(([topic])=>'<tr><td>'+esc(topic)+'</td><td>'+refs(psc[0],topic)+'</td><td>'+refs(pos[0],topic)+'</td></tr>');
  return '<div class="detail-card"><h2>Riferimenti testuali PSC–POS</h2><p>Apri le pagine e confronta il contesto. L’assenza di un termine richiede lettura manuale.</p>'+
    (lines.length?'<div class="table-scroll"><table><thead><tr><th>Tema</th><th>PSC</th><th>POS</th></tr></thead><tbody>'+lines.join('')+'</tbody></table></div>':empty('Nessuno dei temi predefiniti è stato individuato.'))+'</div>';
}

async function runAudit(files,profile,company) {
  clearAuditFiles();
  const run=auditRun;
  $('audit-results').replaceChildren();
  if (!files.length || files.length>auditLimit) {
    $('audit-status').textContent='Seleziona da 1 a '+auditLimit+' file.';
    return;
  }
  try {
    $('audit-status').textContent='Preparazione del lettore PDF…';
    const library=await import('../vendor/pdfjs/pdf.mjs');
    library.GlobalWorkerOptions.workerSrc=new URL('../vendor/pdfjs/pdf.worker.mjs',location.href).href;
    const records=[];
    for (const [index,file] of files.entries()) {
      if (run!==auditRun) return;
      $('audit-status').textContent='Lettura del file '+(index+1)+' di '+files.length+'…';
      records.push(await extractPdf(library,file,run));
    }
    if (run!==auditRun) return;
    $('audit-status').textContent='Controllo terminato · '+files.length+' file.';
    $('audit-results').innerHTML=renderAudit(records,profile,company);
  } catch {
    if (run===auditRun) $('audit-status').textContent='Il lettore PDF non è disponibile. Ricarica e riprova.';
  }
}
$('content').addEventListener('submit',event=>{
  if (event.target.id!=='audit-form') return;
  event.preventDefault();
  const fields=event.target.elements;
  void runAudit([...fields.pdfs.files],fields.profile.value,companyFor(fields.company.value));
});
$('content').addEventListener('click',async event=>{
  if (!event.target.closest('#audit-sample')) return;
  const sourceRun=auditRun;
  try {
    const names=['durc-esempio.pdf','visura-esempio.pdf'];
    const files=await Promise.all(names.map(async name=>{
      const response=await fetch('./'+name);
      if (!response.ok) throw Error();
      return new File([await response.blob()],name,{type:'application/pdf'});
    }));
    if (page==='audit' && sourceRun===auditRun) {
      $('audit-form').elements.company.value='c1';
      $('audit-form').elements.profile.value='documents';
      void runAudit(files,'documents',companyFor('c1'));
    }
  } catch {
    if (page==='audit' && sourceRun===auditRun) $('audit-status').textContent='I PDF dimostrativi non sono disponibili.';
  }
});
