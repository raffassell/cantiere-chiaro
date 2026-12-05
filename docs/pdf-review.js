const types = [
  { title: 'Piano operativo di sicurezza', category: 'POS', pattern: /piano operativo (?:di|della) sicurezza/i },
  { title: 'DURC', category: 'Impresa', pattern: /documento unico di regolarit[aà] contributiva|\bDURC\b/i },
  { title: 'Visura camerale', category: 'Impresa', pattern: /visura (?:camerale|ordinaria|storica)/i },
  { title: 'Attestato di formazione', category: 'Personale', pattern: /attestato (?:di formazione|di frequenza|di partecipazione)/i },
  { title: 'Verbale di verifica dell’attrezzatura', category: 'Macchinari', pattern: /verbale (?:di |della )verifica (?:periodica|dell.attrezzatura|del mezzo)/i }
];

function findExpiry(text) {
  const match = /(?:scadenza|scade|valido fino al|validit[aà] fino al)\s*[:\-]?\s*(\d{1,2})[./-](\d{1,2})[./-](\d{4})\b/i.exec(text);
  if (!match) return '';
  const [, day, month, year] = match;
  const value = year + '-' + month.padStart(2, '0') + '-' + day.padStart(2, '0');
  const date = new Date(value);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value ? value : '';
}

let suggestions;
byId('inspect-pdf').addEventListener('click', async () => {
  const button = byId('inspect-pdf');
  const output = byId('pdf-suggestion');
  const apply = byId('apply-pdf');
  const file = field('pdf').files[0];
  const doc = selectedDocument;
  const version = generation;
  if (!file && !doc?.attachment) {
    showMessage(output, 'Seleziona un PDF da leggere.');
    return;
  }
  button.disabled = true;
  apply.hidden = true;
  suggestions = undefined;
  showMessage(output, 'Lettura del PDF in corso…');
  let task;
  try {
    let source = file;
    if (source) await validatePdf(source);
    else {
      const result = await bucket().download(doc.attachment);
      if (result.error) throw result.error;
      source = result.data;
    }
    const pdfjs = await import('./vendor/pdfjs/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.mjs', location.href).href;
    task = pdfjs.getDocument({ data: await source.arrayBuffer(), isEvalSupported: false });
    const pdf = await task.promise;
    let type;
    let expiry;
    let hasText = false;
    const pages = Math.min(pdf.numPages, 60);
    for (let number = 1; number <= pages && !(type && expiry); number++) {
      if (version !== generation || !editor.open || selectedDocument !== doc) return;
      const page = await pdf.getPage(number);
      const content = await page.getTextContent();
      const text = content.items.map(item => item.str || '').join(' ').replace(/\s+/g, ' ');
      hasText ||= Boolean(text.trim());
      const typeMatch = types.find(item => item.pattern.test(text));
      const dateMatch = findExpiry(text);
      if (!type && typeMatch) type = { ...typeMatch, page: number };
      if (!expiry && dateMatch) expiry = { value: dateMatch, page: number };
    }
    if (version !== generation || !editor.open || selectedDocument !== doc) return;
    if (!type && !expiry) {
      showMessage(output, hasText ? 'Nessun suggerimento nelle prime ' + pages + ' pagine.'
        : 'Il PDF non contiene testo estraibile. Per una scansione controlla i dati manualmente.');
      return;
    }
    suggestions = { type, expiry };
    const messages = [];
    if (type) messages.push(type.title + ' · pagina ' + type.page);
    if (expiry) messages.push('Scadenza proposta ' + expiry.value + ' · pagina ' + expiry.page);
    showMessage(output, messages.join(' | ') + '. Controlla il PDF prima di applicare i suggerimenti.');
    apply.hidden = false;
  } catch {
    if (version === generation && editor.open && selectedDocument === doc) showMessage(output, 'Impossibile leggere il PDF. Verifica che il file sia integro e accessibile.');
  } finally {
    try { await task?.destroy(); } finally { button.disabled = false; }
  }
});

byId('apply-pdf').addEventListener('click', () => {
  if (!suggestions) return;
  if (suggestions.type) {
    field('title').value = suggestions.type.title;
    field('category').value = suggestions.type.category;
  }
  if (suggestions.expiry) field('expiry').value = suggestions.expiry.value;
  byId('apply-pdf').hidden = true;
});
field('pdf').addEventListener('change', () => {
  byId('apply-pdf').hidden = true;
  showMessage(byId('pdf-suggestion'), '');
});
