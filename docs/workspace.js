const byId = id => document.getElementById(id);
const form = byId('document-form');
const editor = byId('editor');
const workspaceEditor = byId('workspace-editor');
const workspaceForm = byId('workspace-form');
const siteFilter = byId('site-filter');
const companyFilter = byId('company-filter');
const search = byId('search');
const rows = byId('rows');

const labels = {
  missing: 'Mancante', pending: 'Da esaminare', reviewed: 'Esaminato',
  integrate: 'Da integrare', soon: 'In scadenza', expired: 'Scaduto'
};

let supabaseClient;
let currentUser;
let generation = 0;
let documents = [];
let sites = [];
let companies = [];
let links = [];
let memberships = [];
let filter = 'all';
let workspaceMode;
let selectedDocument;
let workspaceBusy = false;
let savingDocument = false;
let savingWorkspace = false;

function showMessage(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function localDate(offset = 0) {
  const today = new Date();
  return new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + offset))
    .toISOString().slice(0, 10);
}

function expiryStatus(doc) {
  if (!doc.expiry) return '';
  if (doc.expiry < localDate()) return 'expired';
  return doc.expiry <= localDate(Number(byId('deadline').value)) ? 'soon' : '';
}

function resetWorkspace() {
  documents = [];
  sites = [];
  companies = [];
  links = [];
  memberships = [];
  filter = 'all';
  search.value = '';
  page = 'sites';
  tab = 'summary';
  category = '';
  showMessage(byId('navigation-message'), '');
  siteFilter.replaceChildren();
  companyFilter.replaceChildren();
  for (const dialog of [editor, workspaceEditor, byId('report'), byId('checklist-template')]) {
    if (dialog.open) dialog.close();
  }
  render();
}

function setWorkspaceBusy(busy) {
  workspaceBusy = busy;
  siteFilter.disabled = companyFilter.disabled = busy;
  render();
}

async function listRows(table, fields, order, version) {
  const result = [];
  const pageSize = 250;
  for (let offset = 0; ; offset += pageSize) {
    let query = supabaseClient.from(table).select(fields);
    for (const column of order) query = query.order(column);
    const { data, error } = await query.range(offset, offset + pageSize - 1);
    if (version !== generation) return [];
    if (error) throw error;
    result.push(...data);
    if (data.length < pageSize) return result;
  }
}

async function loadWorkspace(version) {
  const results = await Promise.all([
    listRows('documents', 'id,owner_id,title,company,company_id,site_id,category,expiry,review,notes,attachment,attachment_name', ['created_at', 'id'], version),
    listRows('sites', 'id,owner_id,name,address', ['name', 'id'], version),
    listRows('companies', 'id,owner_id,name', ['name', 'id'], version),
    listRows('site_companies', 'site_id,company_id', ['site_id', 'company_id'], version),
    listRows('site_members', 'site_id,company_id,email,role', ['site_id', 'email'], version)
  ]);
  if (version !== generation) return;
  [documents, sites, companies, links, memberships] = results;
  refreshSelectors();
  render();
}

function options(select, choices, previous = select.value) {
  select.replaceChildren(...choices.map(([value, name]) => new Option(name, value)));
  if (choices.some(([value]) => value === previous)) select.value = previous;
}

function companyChoices(available) {
  return available.map(company => [company.id, company.name]);
}

function currentSite() {
  return sites.find(site => site.id === siteFilter.value);
}

function linkedCompanies(siteId) {
  const ids = new Set(links.filter(link => link.site_id === siteId).map(link => link.company_id));
  return companies.filter(company => ids.has(company.id));
}

function refreshSelectors() {
  options(siteFilter, [['', 'Tutti i cantieri'], ['general', 'Solo documenti generali'], ...sites.map(site => [site.id, site.name])]);
  const site = currentSite();
  options(companyFilter, [['', 'Tutte le imprese'], ...companyChoices(site ? linkedCompanies(site.id) : companies)]);
}

function scopedDocuments() {
  const site = currentSite();
  const linked = new Set(site ? linkedCompanies(site.id).map(company => company.id) : []);
  return documents.filter(doc => (
    (!site || doc.site_id === site.id || (!doc.site_id && linked.has(doc.company_id))) &&
    (siteFilter.value !== 'general' || !doc.site_id) &&
    (!companyFilter.value || doc.company_id === companyFilter.value)
  ));
}

function matchesState(doc, state) {
  if (state === 'all') return true;
  return state === 'soon' || state === 'expired' ? expiryStatus(doc) === state : doc.review === state;
}

function visibleDocuments() {
  const query = search.value.trim().toLocaleLowerCase('it');
  return scopedDocuments().filter(doc => (!category || doc.category === category) && matchesState(doc, filter) &&
    [doc.title, doc.company, doc.category].join(' ').toLocaleLowerCase('it').includes(query));
}

function cell(row, value = '') {
  const td = row.insertCell();
  td.textContent = value;
  return td;
}

function labelFor(doc) {
  return doc.site_id ? sites.find(site => site.id === doc.site_id)?.name || 'Cantiere' : 'Documento generale';
}

function tagged(state) {
  const tag = document.createElement('span');
  tag.className = 'tag ' + state;
  tag.textContent = labels[state];
  return tag;
}

function membership(siteId) {
  return memberships.find(member => member.site_id === siteId && member.email === currentEmail);
}

function canEdit(doc) {
  return doc.owner_id === currentUser || membership(doc.site_id)?.role === 'collaborator';
}

function render() {
  const scope = scopedDocuments().filter(doc => !category || doc.category === category);

  for (const button of document.querySelectorAll('[data-state]')) {
    const state = button.dataset.state;
    const count = scope.filter(doc => matchesState(doc, state)).length;
    if (state === 'missing') button.textContent = 'Documenti mancanti (' + count + ')';
    else button.querySelector('strong').textContent = count;
    button.setAttribute('aria-pressed', String(state === filter));
  }
  rows.replaceChildren();
  for (const doc of visibleDocuments()) {
    const row = rows.insertRow();
    const category = document.createElement('small');
    category.textContent = doc.category + ' · ' + labelFor(doc);
    cell(row, doc.title).append(category);
    cell(row, doc.company);
    cell(row, doc.expiry ? new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(doc.expiry)) : '—');
    const status = cell(row);
    status.append(tagged(doc.review));
    const deadline = expiryStatus(doc);
    if (deadline) {
      const details = document.createElement('small');
      details.append(tagged(deadline));
      status.append(details);
    }
    const actions = cell(row);
    actions.className = 'actions';
    if (canEdit(doc)) actions.append(action('Apri scheda', () => openEditor(doc)));
    else if (membership(doc.site_id)?.role === 'supplier') actions.append(action('Carica PDF', () => openEditor(doc)));
    if (doc.attachment) actions.append(action('Apri PDF', () => openAttachment(doc)));
  }
  if (!rows.rows.length) {
    cell(rows.insertRow(), workspaceBusy ? 'Caricamento…' : 'Nessuna voce corrisponde alla selezione.').colSpan = 5;
  }
  renderNavigation();
}

function action(label, handler) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'edit';
  button.textContent = label;
  button.addEventListener('click', handler);
  return button;
}

function editorCompanies(siteId) {
  return siteId ? linkedCompanies(siteId) : companies.filter(company => company.owner_id === currentUser);
}

function field(name) {
  return form.elements.namedItem(name);
}

function openEditor(doc) {
  if (savingDocument) return;
  selectedDocument = doc;
  form.reset();
  for (const id of ['editor-message', 'pdf-suggestion']) showMessage(byId(id), '');
  const site = currentSite();
  const supplier = Boolean(doc && !canEdit(doc));
  const owned = sites.filter(item => item.owner_id === currentUser);
  const general = [['', 'Generale per l’impresa']];
  let choices = [...general, ...owned.map(item => [item.id, item.name])];
  if (!doc && page === 'company') {
    const company = companies.find(item => item.id === companyFilter.value);
    const associated = owned.filter(item => links.some(link => link.site_id === item.id && link.company_id === company?.id));
    choices = company?.owner_id === currentUser
      ? [...general, ...(site ? [[site.id, site.name]] : associated.map(item => [item.id, item.name]))]
      : [[site.id, site.name]];
  }
  if (doc?.site_id && !choices.some(([id]) => id === doc.site_id)) choices.push([doc.site_id, labelFor(doc)]);
  options(field('site_id'), choices, doc ? doc.site_id || '' : site?.id || '');
  refreshEditorCompanies(doc?.company_id || companyFilter.value);
  for (const name of ['title', 'category', 'expiry', 'review', 'notes']) {
    field(name).value = doc?.[name] ?? (name === 'category' ? (category || 'Impresa') : name === 'review' ? 'missing' : '');
    field(name).disabled = supplier;
  }
  field('company_id').disabled = Boolean(doc) || page === 'company';
  field('site_id').disabled = Boolean(doc);
  field('pdf').required = supplier;
  byId('inspect-pdf').hidden = supplier;
  byId('apply-pdf').hidden = true;
  showMessage(byId('existing-pdf'), doc?.attachment_name ? 'PDF attuale · ' + doc.attachment_name : '');
  byId('editor-title').textContent = supplier ? 'Carica PDF per ' + doc.title : doc ? 'Verifica documento' : 'Aggiungi voce alla checklist';
  editor.showModal();
}

function refreshEditorCompanies(previous = (page === 'company' ? companyFilter.value : field('company_id').value)) {
  options(field('company_id'), [['', 'Seleziona impresa'], ...companyChoices(editorCompanies(field('site_id').value))], previous);
}

async function validatePdf(file) {
  if (!file || file.size > 10 * 1024 * 1024 || !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Scegli un file PDF di massimo 10 MB.');
  }
  if (await file.slice(0, 5).text() !== '%PDF-') throw new Error('Il file selezionato non è un PDF valido.');
}

const bucket = () => supabaseClient.storage.from('cantiere-pdf');

async function openAttachment(doc) {
  const tab = window.open('about:blank', '_blank');
  if (tab) tab.opener = null;
  try {
    const { data, error } = await bucket().createSignedUrl(doc.attachment, 60);
    if (error) throw error;
    if (tab) tab.location.replace(data.signedUrl);
    else location.assign(data.signedUrl);
  } catch {
    tab?.close();
    showMessage(byId('registry-message'), 'Apertura del PDF non riuscita.');
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!currentUser || savingDocument) return;
  const version = generation;
  const old = selectedDocument;
  const supplier = old && !canEdit(old);
  const values = {};
  for (const name of ['title', 'category', 'expiry', 'notes', 'review']) values[name] = field(name).value.trim();
  values.expiry ||= null;
  const companyId = old?.company_id || field('company_id').value;
  const siteId = old ? old.site_id : field('site_id').value || null;
  const company = companies.find(item => item.id === companyId);
  const attachedFile = field('pdf').files[0];
  const submit = form.querySelector('[type=submit]');
  savingDocument = submit.disabled = true;
  showMessage(byId('editor-message'), '');
  try {
    if (!supplier && (!company || !values.title)) throw new Error('Inserisci il nome del documento e seleziona un’impresa.');
    if (attachedFile) {
      await validatePdf(attachedFile);
      if (version !== generation) return;
      values.attachment = currentUser + '/' + crypto.randomUUID() + '.pdf';
      values.attachment_name = attachedFile.name.slice(0, 255);
      const upload = await bucket().upload(values.attachment, attachedFile, { contentType: 'application/pdf' });
      if (upload.error) throw upload.error;
      if (version !== generation) return;
      if (values.review === 'missing') values.review = 'pending';
    }
    const table = supabaseClient.from('documents');
    let write;
    if (supplier) {
      write = supabaseClient.rpc('submit_cantiere_pdf', { document_id: old.id, pdf_path: values.attachment, pdf_name: values.attachment_name });
    } else if (old) {
      write = table.update(values).eq('id', old.id).select('id').single();
    } else {
      write = table.insert({ ...values, company: company.name, company_id: companyId, site_id: siteId,
        ...(siteId ? { owner_id: sites.find(item => item.id === siteId).owner_id } : {}) }).select('id').single();
    }
    const result = await write;
    if (result.error) {
      if (values.attachment && version === generation && result.error.code && result.error.code !== 'PGRST116') {
        await bucket().remove([values.attachment]);
      }
      throw result.error;
    }
    if (version !== generation) return;
    if (values.attachment && old?.attachment?.startsWith(currentUser + '/')) {
      await bucket().remove([old.attachment]);
    }
    editor.close();
    if (!old && page === 'company' && tab === 'summary') tab = 'documents';
    showMessage(byId('navigation-message'), 'Documento salvato.');
    try {
      await loadWorkspace(version);
    } catch {
      if (version === generation) showMessage(byId('registry-message'), 'Modifica salvata. Ricarica la pagina per aggiornare la checklist.');
    }
  } catch (error) {
    if (version === generation) showMessage(byId('editor-message'),
      error instanceof Error ? error.message : 'Salvataggio non riuscito. Riprova.');
  } finally {
    savingDocument = submit.disabled = false;
  }
});

function entityField(name, visible, required = visible) {
  const element = workspaceForm.elements.namedItem(name);
  element.closest('label').hidden = element.disabled = !visible;
  element.required = required;
  return element;
}

function refreshInviteCompanies() {
  const supplier = workspaceForm.elements.namedItem('role').value === 'supplier';
  const select = entityField('company_id', supplier);
  if (supplier) options(select, [['', 'Seleziona impresa'], ...companyChoices(linkedCompanies(siteFilter.value))]);
}

function openWorkspaceEditor(mode) {
  if (savingWorkspace) return;
  workspaceMode = mode;
  workspaceForm.reset();
  const siteName = currentSite()?.name || '';
  const titles = { site: 'Nuovo cantiere', company: 'Nuova impresa', 'company-link': 'Registra e associa una nuova impresa', link: 'Aggiungi impresa al cantiere', invite: 'Invita al cantiere' };
  const hints = {
    site: 'Dai un nome al cantiere. Dopo il salvataggio potrai aggiungere le imprese.',
    company: 'Inserisci il nome o la ragione sociale. Potrai scegliere questa impresa in qualunque cantiere.',
    'company-link': 'L’impresa sarà registrata e aggiunta al cantiere ' + siteName + '.',
    link: 'Scegli un’impresa già registrata oppure creane una nuova per ' + siteName + '.',
    invite: 'Abilita una persona ad accedere a ' + siteName + ' con la propria email.'
  };
  byId('workspace-title').textContent = titles[mode];
  byId('workspace-help').textContent = hints[mode];
  byId('workspace-submit').textContent = mode === 'link' ? 'Associa impresa' : mode === 'invite' ? 'Abilita accesso' : mode === 'company-link' ? 'Crea e associa' : 'Salva';
  byId('workspace-submit').hidden = false;
  byId('create-and-link').hidden = mode !== 'link';
  showMessage(byId('workspace-message'), '');
  entityField('name', ['site', 'company', 'company-link'].includes(mode));
  byId('entity-name-label').textContent = mode === 'site' ? 'Nome del cantiere' : 'Nome o ragione sociale';
  entityField('address', mode === 'site', false);
  entityField('email', mode === 'invite');
  entityField('role', mode === 'invite');
  const select = entityField('company_id', mode === 'link');
  if (mode === 'link') {
    const linked = new Set(linkedCompanies(siteFilter.value).map(company => company.id));
    const available = companies.filter(company => company.owner_id === currentUser && !linked.has(company.id));
    options(select, [['', 'Seleziona impresa'], ...companyChoices(available)]);
    if (!available.length) {
      entityField('company_id', false);
      byId('workspace-submit').hidden = true;
      byId('workspace-help').textContent = 'Crea un’impresa per aggiungerla al cantiere ' + siteName + '.';
    }
  }
  refreshInvites();
  workspaceEditor.showModal();
}

function refreshInvites() {
  const panel = byId('invite-list');
  panel.hidden = workspaceMode !== 'invite';
  panel.replaceChildren();
  if (panel.hidden) return;
  for (const member of memberships.filter(item => item.site_id === siteFilter.value)) {
    const role = member.role === 'supplier' ? 'impresa' : 'collaboratore';
    panel.append(action('Revoca ' + member.email + ' (' + role + ')', async () => {
      if (!confirm('Revocare l’accesso a ' + member.email + '?')) return;
      const version = generation;
      const { error } = await supabaseClient.from('site_members').delete()
        .eq('site_id', member.site_id).eq('email', member.email);
      if (version !== generation) return;
      if (error) {
        showMessage(byId('workspace-message'), 'Impossibile revocare l’accesso.');
        return;
      }
      memberships = memberships.filter(item => item.site_id !== member.site_id || item.email !== member.email);
      refreshInvites();
      showMessage(byId('workspace-message'), 'Accesso revocato.');
    }));
  }
}

workspaceForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!currentUser || savingWorkspace) return;
  const version = generation;
  const mode = workspaceMode;
  const siteId = siteFilter.value;
  const data = Object.fromEntries(new FormData(workspaceForm));
  const submit = workspaceForm.querySelector('[type=submit]');
  savingWorkspace = submit.disabled = true;
  showMessage(byId('workspace-message'), '');
  try {
    let query;
    if (['site', 'company', 'company-link'].includes(mode)) {
      const name = data.name.trim();
      if (!name) throw new Error('Inserisci un nome.');
      const values = mode === 'site' ? { name, address: data.address.trim() } : { name };
      query = supabaseClient.from(mode === 'site' ? 'sites' : 'companies').insert(values).select('id').single();
    } else if (mode === 'link') {
      query = supabaseClient.from('site_companies').insert({ site_id: siteFilter.value, company_id: data.company_id });
    } else {
      query = supabaseClient.from('site_members').upsert({ site_id: siteFilter.value, email: data.email.trim().toLowerCase(),
        role: data.role, company_id: data.company_id || null }, { onConflict: 'owner_id,site_id,email' });
    }
    const { data: saved, error } = await query;
    if (error) throw error;
    if (version !== generation) return;
    if (mode === 'company-link') {
      const association = await supabaseClient.from('site_companies').insert({ site_id: siteId, company_id: saved.id });
      if (version !== generation) return;
      if (association.error) {
        try {
          await loadWorkspace(version);
        } catch {
          // The company is saved even if the registry could not refresh.
        }
        if (version !== generation) return;
        workspaceEditor.close();
        showMessage(byId('navigation-message'), 'Impresa creata. Per associarla, riapri Aggiungi impresa e selezionala dall’elenco.');
        return;
      }
    }
    try {
      await loadWorkspace(version);
    } catch {
      if (version === generation) showMessage(byId('registry-message'), 'Modifica salvata. Ricarica la pagina per aggiornare il registro.');
    }
    if (version !== generation) return;
    if (mode === 'invite') {
      refreshInvites();
      showMessage(byId('workspace-message'), 'Accesso abilitato. Invia questo indirizzo all’invitato: ' + location.origin + location.pathname);
    } else {
      workspaceEditor.close();
      if (mode === 'site' && sites.some(item => item.id === saved.id)) {
        navigate('site', saved.id, '', 'summary', 'Cantiere creato. Ora puoi aggiungere un’impresa.');
      }
      const companyId = mode === 'link' ? data.company_id : saved?.id;
      if (mode !== 'site' && companies.some(item => item.id === companyId)) {
        navigate('company', mode === 'company' ? '' : siteId, companyId, 'summary',
          mode === 'company' ? 'Impresa registrata.' : 'Impresa associata. Ora puoi aggiungere i suoi documenti.');
      }
    }
  } catch (error) {
    if (version === generation) showMessage(byId('workspace-message'), error.code === '23505'
      ? 'Questa voce esiste già.' : error instanceof Error ? error.message : 'Salvataggio non riuscito.');
  } finally {
    savingWorkspace = submit.disabled = false;
  }
});

function csvField(value) {
  const safe = /^[\s]*[=+\-@]|^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function exportCsv() {
  const lines = [
    ['Documento', 'Impresa', 'Ambito', 'Categoria', 'Scadenza', 'Revisione', 'Note'],
    ...visibleDocuments().map(doc => [doc.title, doc.company, labelFor(doc), doc.category,
      doc.expiry || '', labels[doc.review], doc.notes])
  ];
  const url = URL.createObjectURL(new Blob(['\uFEFF', lines.map(row => row.map(csvField).join(';')).join('\r\n')],
    { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'registro-cantiere-chiaro.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

byId('deadline-report').addEventListener('click', () => {
  const records = scopedDocuments().filter(expiryStatus).sort((a, b) => a.expiry.localeCompare(b.expiry));
  byId('report-text').value = records.map(doc =>
    doc.expiry + ' · ' + labels[expiryStatus(doc)] + ' · ' + doc.company + ' · ' + doc.title
  ).join('\n') || 'Nessun documento scaduto o in scadenza nel periodo selezionato.';
  byId('report').showModal();
});
siteFilter.addEventListener('change', () => { refreshSelectors(); render(); });
companyFilter.addEventListener('change', render);
byId('deadline').addEventListener('change', render);
search.addEventListener('input', render);
for (const button of document.querySelectorAll('[data-state]')) {
  button.addEventListener('click', () => {
    filter = filter === button.dataset.state ? 'all' : button.dataset.state;
    render();
  });
}

field('site_id').addEventListener('change', () => refreshEditorCompanies());
byId('cancel').addEventListener('click', () => { if (!savingDocument) editor.close(); });
byId('export').addEventListener('click', exportCsv);
byId('workspace-cancel').addEventListener('click', () => { if (!savingWorkspace) workspaceEditor.close(); });
workspaceForm.elements.namedItem('role').addEventListener('change', refreshInviteCompanies);
editor.addEventListener('cancel', event => { if (savingDocument) event.preventDefault(); });
workspaceEditor.addEventListener('cancel', event => { if (savingWorkspace) event.preventDefault(); });
