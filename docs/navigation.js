let page = 'sites';
let tab = 'summary';
let category = '';

const tabs = [
  ['summary', 'Panoramica'], ['documents', 'Documenti'], ['Impresa', 'Impresa'],
  ['Personale', 'Personale'], ['Macchinari', 'Macchinari'], ['POS', 'POS'],
  ['deadlines', 'Scadenze'], ['sites', 'Cantieri collegati']
];

function navigationButton(label, callback, primary = false) {
  const button = action(label, callback);
  button.className = primary ? 'primary' : '';
  return button;
}

function navigate(next, siteId = '', companyId = '', section = 'summary', message = '') {
  page = next;
  tab = section;
  category = tabs.some(([id]) => id === section) && ['Impresa', 'Personale', 'Macchinari', 'POS'].includes(section) ? section : '';
  siteFilter.value = siteId;
  refreshSelectors();
  companyFilter.value = companyId;
  filter = 'all';
  search.value = '';
  showMessage(byId('navigation-message'), message);
  render();
  byId('page-title').focus();
}

function card(title, description, button) {
  const article = document.createElement('article');
  article.className = 'entry';
  const heading = document.createElement('h3');
  heading.textContent = title;
  const text = document.createElement('p');
  text.textContent = description;
  article.append(heading, text);
  if (button) article.append(button);
  return article;
}

function empty(directory, title, description, button) {
  const item = card(title, description, button);
  item.classList.add('empty');
  directory.append(item);
}

function total(count, singular, plural) {
  return count + ' ' + (count === 1 ? singular : plural);
}

function renderNavigation() {
  const site = currentSite();
  const company = companies.find(item => item.id === companyFilter.value);
  const ownSite = site?.owner_id === currentUser;
  const inDirectory = page === 'sites' || page === 'companies' || page === 'site';
  const isCompany = page === 'company';
  const canAdd = !workspaceBusy && (company ? company.owner_id === currentUser || membership(site?.id)?.role === 'collaborator'
    : companies.some(item => item.owner_id === currentUser));
  const directory = byId('directory');
  directory.hidden = !inDirectory;
  directory.replaceChildren();
  byId('detail-tabs').hidden = !isCompany;
  byId('summary').hidden = !isCompany || !['summary', 'sites'].includes(tab);
  byId('document-section').hidden = inDirectory || (isCompany && ['summary', 'sites'].includes(tab));
  byId('deadline-controls').hidden = byId('deadline-groups').hidden = tab !== 'deadlines';
  byId('document-list').hidden = tab === 'deadlines';
  byId('verification-note').hidden = byId('document-section').hidden || tab === 'deadlines';
  byId('go-sites').setAttribute('aria-current', page === 'sites' || site ? 'page' : 'false');
  byId('go-companies').setAttribute('aria-current', page === 'companies' || (isCompany && !site) ? 'page' : 'false');
  byId('go-register').setAttribute('aria-current', page === 'register' ? 'page' : 'false');

  const actions = byId('page-actions');
  actions.replaceChildren();
  const selectSite = item => navigate('site', item.id);
  const addSite = () => openWorkspaceEditor('site');
  const newCompany = () => openWorkspaceEditor('company');
  const addCompany = () => openWorkspaceEditor('link');
  let title = 'Registro generale';
  let context = 'Area di lavoro';
  let description = 'Consulta i documenti accessibili al tuo account.';
  if (page === 'sites') {
    title = 'Cantieri';
    description = 'Apri un cantiere per vedere le imprese e i loro documenti.';
    actions.append(navigationButton('Nuovo cantiere', addSite, true));
    for (const item of sites) {
      const count = total(linkedCompanies(item.id).length, 'impresa', 'imprese');
      directory.append(card(item.name, [item.address, count].filter(Boolean).join(' · '),
        navigationButton('Apri cantiere', () => selectSite(item))));
    }
    if (!sites.length) empty(directory, 'Crea il tuo primo cantiere', 'Dopo averlo salvato potrai aggiungere le imprese che ci lavorano.');
  }
  if (page === 'companies') {
    title = 'Anagrafica imprese';
    description = 'Registra ogni impresa una volta e associala ai cantieri in cui lavora.';
    actions.append(navigationButton('Nuova impresa', newCompany, true));
    for (const item of companies) {
      const ids = links.filter(link => link.company_id === item.id);
      directory.append(card(item.name, total(ids.length, 'cantiere associato', 'cantieri associati'),
        navigationButton('Apri scheda', () => navigate('company', '', item.id))));
    }
    if (!companies.length) empty(directory, 'Nessuna impresa registrata', 'Aggiungi un’impresa qui oppure dalla scheda di un cantiere.');
  }
  if (page === 'site' && site) {
    title = site.name;
    context = 'Scheda cantiere';
    const linked = linkedCompanies(site.id);
    description = [site.address, total(linked.length, 'impresa associata', 'imprese associate')].filter(Boolean).join(' · ');
    actions.append(navigationButton('Tutti i cantieri', () => navigate('sites')));
    if (ownSite) {
      actions.append(navigationButton('Gestisci accessi', () => openWorkspaceEditor('invite')));
      actions.append(navigationButton('Aggiungi impresa', addCompany, true));
    }
    for (const item of linked) {
      const records = documents.filter(doc => doc.company_id === item.id && (!doc.site_id || doc.site_id === site.id));
      const deadlines = records.filter(expiryStatus).length;
      directory.append(card(item.name, total(records.length, 'documento', 'documenti') + ' · ' +
        total(deadlines, 'scadenza da controllare', 'scadenze da controllare'),
        navigationButton('Apri scheda impresa', () => navigate('company', site.id, item.id))));
    }
    if (!linked.length) empty(directory, 'Nessuna impresa associata', ownSite
      ? 'Usa Aggiungi impresa per scegliere un’impresa esistente o registrarne una nuova.'
      : 'Le imprese associate compariranno qui quando avrai accesso.');
  }
  if (isCompany && company) {
    title = company.name;
    context = site ? 'Impresa nel cantiere · ' + site.name : 'Scheda impresa';
    description = site ? 'Vedi i documenti generali dell’impresa e quelli specifici di questo cantiere a cui hai accesso.'
      : 'Consulta i documenti e i cantieri associati a questa impresa.';
    actions.append(site ? navigationButton('Torna al cantiere', () => navigate('site', site.id))
      : navigationButton('Tutte le imprese', () => navigate('companies')));
    if (canAdd) {
      actions.append(navigationButton('Usa un modello', openChecklistTemplate));
      actions.append(navigationButton('Aggiungi documento', () => openEditor(), true));
    }
    const details = byId('detail-tabs');
    details.replaceChildren();
    for (const [id, label] of tabs) {
      const button = navigationButton(label, () => navigate('company', site?.id || '', company.id, id));
      button.setAttribute('aria-pressed', String(tab === id));
      details.append(button);
    }
    renderCompanySummary(site, company, canAdd);
  }
  if (page === 'register' && canAdd) actions.append(navigationButton('Aggiungi documento', () => openEditor(), true));
  for (const button of actions.querySelectorAll('button')) button.disabled = workspaceBusy;
  byId('page-title').textContent = title;
  byId('page-context').textContent = context;
  byId('page-description').textContent = description;
  if (tab === 'deadlines') renderDeadlines();
}

function renderCompanySummary(site, company, canAdd) {
  const panel = byId('summary');
  panel.replaceChildren();
  if (tab === 'sites') {
    const ids = new Set(links.filter(link => link.company_id === company.id).map(link => link.site_id));
    for (const item of sites.filter(entry => ids.has(entry.id))) {
      panel.append(card(item.name, item.address || 'Cantiere associato', navigationButton('Apri cantiere', () => navigate('site', item.id))));
    }
    if (!panel.children.length) empty(panel, 'Nessun cantiere associato', 'Puoi associare questa impresa dalla scheda di un cantiere.');
    return;
  }
  if (tab !== 'summary') return;
  const records = scopedDocuments();
  if (!records.length) {
    const add = canAdd ? navigationButton('Aggiungi documento', () => openEditor(), true) : undefined;
    empty(panel, 'La checklist è vuota', 'Aggiungi una voce per registrare un documento ricevuto o segnalarne uno mancante.', add);
    return;
  }
  const go = section => navigate('company', site?.id || '', company.id, section);
  panel.append(
    card('Checklist documenti', total(records.length, 'documento', 'documenti') + ' · ' +
      total(records.filter(doc => doc.review === 'missing').length, 'mancante', 'mancanti'),
    navigationButton('Apri checklist', () => go('documents'))),
    card('Scadenze', total(records.filter(doc => expiryStatus(doc) === 'expired').length, 'scaduto', 'scaduti') + ' · ' +
      total(records.filter(doc => expiryStatus(doc) === 'soon').length, 'in scadenza', 'in scadenza'),
    navigationButton('Vedi scadenze', () => go('deadlines')))
  );
}

function daysLabel(doc) {
  const day = Math.round((Date.parse(doc.expiry) - Date.parse(localDate())) / 86400000);
  if (!day) return 'Scade oggi';
  return day < 0 ? 'Scaduto da ' + total(-day, 'giorno', 'giorni') : 'Scade tra ' + total(day, 'giorno', 'giorni');
}

function renderDeadlines() {
  const container = byId('deadline-groups');
  container.replaceChildren();
  const records = scopedDocuments();
  for (const [state, label] of [['expired', 'Scaduti'], ['soon', 'In scadenza']]) {
    const group = document.createElement('section');
    group.className = 'deadline-group';
    const items = records.filter(doc => expiryStatus(doc) === state).sort((a, b) => a.expiry.localeCompare(b.expiry));
    const heading = document.createElement('h2');
    heading.textContent = label + ' · ' + items.length;
    const list = document.createElement('div');
    list.className = 'deadline-list';
    group.append(heading, list);
    for (const doc of items) {
      const item = card(doc.title, doc.company + ' · ' + labelFor(doc));
      item.classList.add('deadline-entry');
      const status = tagged(state);
      status.textContent = daysLabel(doc);
      item.append(status);
      if (canEdit(doc)) item.append(navigationButton('Apri scheda', () => openEditor(doc)));
      if (doc.attachment) item.append(navigationButton('Apri PDF', () => openAttachment(doc)));
      list.append(item);
    }
    if (!items.length) empty(list, 'Nessun documento', state === 'soon' ? 'Nessuna scadenza nel periodo selezionato.' : 'Non risultano scadenze superate.');
    container.append(group);
  }
}

for (const [id, target] of [['go-sites', 'sites'], ['go-companies', 'companies'], ['go-register', 'register']]) {
  byId(id).addEventListener('click', () => navigate(target));
}
byId('create-and-link').addEventListener('click', () => {
  workspaceEditor.close();
  openWorkspaceEditor('company-link');
});

function openChecklistTemplate() {
  byId('checklist-form').reset();
  showMessage(byId('checklist-status'),'');
  byId('checklist-template').showModal();
}
byId('checklist-cancel').addEventListener('click',()=>byId('checklist-template').close());
byId('checklist-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const version=generation;
  const form=event.target;
  const submit=form.querySelector('[type=submit]');
  const siteId=siteFilter.value;
  const companyId=companyFilter.value;
  const preset=form.elements.preset.value;
  submit.disabled=true;
  showMessage(byId('checklist-status'),'Salvataggio…');
  try {
    const {data:count,error}=await supabaseClient.rpc('add_cantiere_checklist',{
      target_company:companyId,target_site:siteId||null,preset
    });
    if (error) throw error;
    if (generation!==version) return;
    byId('checklist-template').close();
    showMessage(byId('navigation-message'),count ? (count===1?'1 voce aggiunta.':count+' voci aggiunte.') : 'Le voci del modello sono già presenti.');
    try {
      await loadWorkspace(version);
      if (generation===version) navigate('company',siteId,companyId,'documents',byId('navigation-message').textContent);
    } catch {
      if (generation===version) showMessage(byId('registry-message'),'Checklist salvata. Ricarica per aggiornare il registro.');
    }
  } catch {
    if (generation===version) showMessage(byId('checklist-status'),'Impossibile creare la checklist. Verifica che la migrazione 04-studio.sql sia stata applicata.');
  } finally {
    submit.disabled=false;
  }
});
