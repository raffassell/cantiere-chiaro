let recentReport;
let docxLibrary;
let audioUrl;

function reportView() {
  const options=data.practices.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.title)+'</option>').join('');
  const sites=cseSites().map(item=>'<option value="'+esc(item.id)+'">'+esc(item.name)+'</option>').join('');
  return head('Verbali','Prepara una bozza di sopralluogo a partire dalle tue osservazioni.')+
    section('Dati del sopralluogo','', '<div class="report-view"><form class="report-form" id="report-form">'+
    '<label>Pratica<select name="practice"><option value="">Nessuna pratica selezionata</option>'+options+'</select></label>'+
    '<label>Cantiere per il fascicolo<select name="site"><option value="">Scegli un cantiere</option>'+sites+'</select></label>'+
    '<label>Luogo del sopralluogo<input name="place" maxlength="160" placeholder="Indica il luogo se diverso dalla pratica"></label>'+
    '<label>Data<input name="date" type="date" value="'+today+'" required></label>'+
    '<label>Presenti<textarea name="people" maxlength="600" placeholder="Nomi o ruoli delle persone presenti"></textarea></label>'+
    '<label>Osservazioni<textarea name="notes" maxlength="4000" required placeholder="Descrivi ciò che hai osservato"></textarea></label>'+
    '<label>Azioni concordate<textarea name="actions" maxlength="2000" placeholder="Indica cosa fare, chi se ne occupa e quando"></textarea></label>'+
    '<label>Foto (JPEG o PNG, max 8 MB)<input name="photo" type="file" accept="image/jpeg,image/png"></label>'+
    '<label>Audio di supporto da ascoltare (facoltativo)<input name="audio" type="file" accept="audio/*"></label><audio id="report-audio" controls hidden></audio>'+
    '<p class="muted-line">La foto può essere inclusa nella bozza. Puoi riascoltare l’audio e riportare i punti utili nelle osservazioni. I file e la bozza restano in questa scheda fino a quando la chiudi o cambi sezione.</p>'+
    '<div class="actions"><button type="submit" class="btn primary">Prepara bozza</button></div></form><p id="reports-status" role="status"></p></div>')+
    '<div id="report-result"></div>';
}

function clearReport() {
  recentReport=undefined;
  if (audioUrl) URL.revokeObjectURL(audioUrl);
  audioUrl=undefined;
}

function readPhoto(file) {
  return new Promise((resolve,reject)=>{
    if (!['image/jpeg','image/png'].includes(file.type)||file.size>8*1024*1024) {
      reject(Error('Scegli una foto JPEG o PNG entro 8 MB.'));
      return;
    }
    const reader=new FileReader();
    reader.addEventListener('error',()=>reject(Error('Impossibile leggere la foto.')));
    reader.addEventListener('load',()=>{
      const img=new Image();
      img.onload=()=>{
        const scale=Math.min(1,1240/img.width,950/img.height);
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(img.width*scale));
        canvas.height=Math.max(1,Math.round(img.height*scale));
        const context=canvas.getContext('2d');
        if (!context) {reject(Error('Impossibile preparare la foto.'));return;}
        context.fillStyle='white';
        context.fillRect(0,0,canvas.width,canvas.height);
        context.drawImage(img,0,0,canvas.width,canvas.height);
        resolve({src:canvas.toDataURL('image/jpeg',.84),width:canvas.width,height:canvas.height});
      };
      img.onerror=()=>reject(Error('La foto non è leggibile.'));
      img.src=reader.result;
    });
    reader.readAsDataURL(file);
  });
}

function reportSections(report) {
  return [['Sopralluogo', [report.practice,report.place,fmt(report.date)].filter(Boolean).join(' · ')],
    ['Presenti',report.people||'Da completare'],['Osservazioni',report.notes],['Azioni concordate',report.actions||'Da completare']];
}
function reportBody(report) {
  return '<h1>Verbale di sopralluogo</h1><p>Bozza da verificare</p>'+
    reportSections(report).map(([title,text])=>'<h2>'+esc(title)+'</h2><p style="white-space:pre-wrap">'+esc(text)+'</p>').join('')+
    (report.photo?'<h2>Foto allegata</h2><img class="report-photo" src="'+report.photo.src+'" alt="Foto allegata al verbale">':'')+
    '<p style="margin-top:30px">Firma del tecnico ___________________________</p>';
}
function loadDocx() {
  if (window.docx) return Promise.resolve(window.docx);
  if (!docxLibrary) docxLibrary=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='./docx.js';
    script.onload=()=>window.docx?resolve(window.docx):reject(Error());
    script.onerror=()=>{docxLibrary=undefined;reject(Error());};
    document.head.append(script);
  });
  return docxLibrary;
}
async function downloadReport(report) {
  const {Document,Packer,Paragraph,TextRun,HeadingLevel,ImageRun}=await loadDocx();
  const children=[
    new Paragraph({text:'Verbale di sopralluogo',heading:HeadingLevel.TITLE}),
    new Paragraph({text:'Bozza da verificare'})
  ];
  for (const [title,text] of reportSections(report)) {
    children.push(new Paragraph({text:title,heading:HeadingLevel.HEADING_1}));
    for (const line of text.split('\n')) children.push(new Paragraph({children:[new TextRun(line)]}));
  }
  if (report.photo) {
    const {src,width,height}=report.photo;
    const scale=Math.min(1,470/width,420/height);
    const bytes=Uint8Array.from(atob(src.split(',')[1]),character=>character.charCodeAt(0));
    children.push(new Paragraph({text:'Foto allegata',heading:HeadingLevel.HEADING_1}),new Paragraph({
      children:[new ImageRun({type:'jpg',data:bytes,transformation:{width:Math.round(width*scale),height:Math.round(height*scale)}})]
    }));
  }
  children.push(new Paragraph({text:'Firma del tecnico ___________________________',spacing:{before:400}}));
  const file=await Packer.toBlob(new Document({sections:[{children}]}));
  const url=URL.createObjectURL(file);
  const link=document.createElement('a');
  link.href=url;
  link.download='verbale-'+report.date+'.docx';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}

$('content').addEventListener('change',event=>{
  if (event.target.name!=='audio' || event.target.form?.id!=='report-form') return;
  if (audioUrl) URL.revokeObjectURL(audioUrl);
  const file=event.target.files[0];
  audioUrl=file?URL.createObjectURL(file):undefined;
  const audio=$('report-audio');
  if (audioUrl) audio.src=audioUrl;
  else audio.removeAttribute('src');
  audio.hidden=!audioUrl;
});

$('content').addEventListener('submit',async event=>{
  const form=event.target;
  if (form.id!=='report-form') return;
  event.preventDefault();
  const status=$('reports-status');
  const submit=form.querySelector('[type=submit]');
  const fields=form.elements;
  submit.disabled=true;
  status.textContent='';
  try {
    const notes=fields.notes.value.trim();
    if (!notes) throw Error('Aggiungi almeno un’osservazione.');
    const practice=practiceFor(fields.practice.value);
    const report={notes,site:fields.site.value||practice?.site_id,practice:practice?.title,place:fields.place.value.trim()||practice?.address,
      date:fields.date.value,people:fields.people.value.trim(),actions:fields.actions.value.trim()};
    if (fields.photo.files[0]) report.photo=await readPhoto(fields.photo.files[0]);
    if (!form.isConnected) return;
    recentReport=report;
    $('report-result').innerHTML=section('Anteprima della bozza',
      '<div class="audit-actions"><button type="button" class="btn" id="report-word">Scarica Word</button><button type="button" class="btn" id="report-print">Stampa o salva PDF</button>'+(report.site?'<button type="button" class="btn primary" id="archive-report">Salva nel fascicolo</button>':'')+'</div>',
      '<div class="report-view print-report">'+reportBody(report)+'</div>');
    $('report-result').scrollIntoView({block:'start'});
  } catch (error) {
    status.textContent=error.message;
  } finally {
    submit.disabled=false;
  }
});
$('content').addEventListener('click',async event=>{
  if (!recentReport) return;
  if (event.target.closest('#archive-report')) {
    const report=recentReport;
    if (!cseLoaded) await loadCse();
    if (page!=='reports') return;
    if (cseFailure) { show(cseFailure);return; }
    const files={};
    if (report.photo) files.photo=new File([await (await fetch(report.photo.src)).blob()],'sopralluogo.jpg',{type:'image/jpeg'});
    if (page!=='reports') return;
    showCseEditor('inspection',undefined,{site_id:report.site,title:report.practice||'Verbale di sopralluogo',
      payload:{date:report.date,status:'Svolto',notes:[report.place,report.people,report.notes,report.actions].filter(Boolean).join('\n')},files});
    return;
  }
  if (event.target.closest('#report-print')) {
    document.body.classList.add('printing-report');
    try {window.print();} finally {document.body.classList.remove('printing-report');}
  }
  const exportButton=event.target.closest('#report-word');
  if (!exportButton) return;
  exportButton.disabled=true;
  try {await downloadReport(recentReport);}
  catch {show('Impossibile generare il file Word. Riprova.');}
  finally {exportButton.disabled=false;}
});
