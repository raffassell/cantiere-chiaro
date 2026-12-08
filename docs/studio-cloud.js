function createStudioCloud(client, user) {
  let revision = 0;
  let queue = Promise.resolve();
  let stopped = false;

  async function load() {
    const [studio, companies, sites] = await Promise.all([
      client.from('studio_workspaces').select('state,revision').eq('owner_id',user.id).maybeSingle(),
      listOwned('companies', 'id,name,trade,vat,tax_code,email,person,phone,city,durc'),
      listOwned('sites', 'id,name,address')
    ]);
    if (studio.error) throw studio.error;
    revision = studio.data?.revision || 0;
    const state = studio.data?.state || {};
    return {
      practices: Array.isArray(state.practices) ? state.practices : [],
      tasks: Array.isArray(state.tasks) ? state.tasks : [],
      companies,
      sites
    };
  }

  async function listOwned(table, fields) {
    const records = [];
    const size = 200;
    for (let offset=0; ; offset+=size) {
      const {data,error} = await client.from(table).select(fields).eq('owner_id',user.id)
        .order('name').order('id').range(offset,offset+size-1);
      if (error) throw error;
      records.push(...data);
      if (data.length < size) return records;
    }
  }

  function save(state) {
    const snapshot = structuredClone({practices:state.practices,tasks:state.tasks});
    const result = queue.then(async () => {
      if (stopped) throw Error('Modifica non salvata. Ricarica la pagina per riprendere.');
      const table = client.from('studio_workspaces');
      const request = revision
        ? table.update({state:snapshot,revision:revision+1}).eq('owner_id',user.id).eq('revision',revision)
        : table.insert({state:snapshot});
      const {data,error} = await request.select('revision').maybeSingle();
      if (error || !data) {
        stopped = true;
        if (!data && (!error || error.code === '23505')) {
          throw Error('La pratica è stata aggiornata in un’altra scheda. Ricarica prima di modificare.');
        }
        throw Error('Salvataggio online non riuscito. Ricarica per verificare l’ultima versione salvata.');
      }
      revision = data.revision;
    });
    queue = result.catch(() => {});
    return result;
  }

  async function saveCompany(item, values) {
    const table = client.from('companies');
    const request = item.id ? table.update(values).eq('id',item.id).eq('owner_id',user.id) : table.insert(values);
    const {data,error} = await request.select('id,name,trade,vat,tax_code,email,person,phone,city,durc').single();
    if (error || !data) throw Error(error?.code==='23505' ? 'Esiste già un’impresa con questo nome.' : 'Anagrafica non salvata. Riprova.');
    return data;
  }

  async function listCse() {
    const results=[];
    for (let offset=0; ; offset+=200) {
      const {data,error}=await client.from('cse_records').select('id,site_id,kind,title,payload,revision')
        .eq('owner_id',user.id).order('changed_at',{ascending:false}).order('id').range(offset,offset+199);
      if (error) throw error;
      results.push(...data);
      if (data.length<200) return results;
    }
  }

  async function saveCse(record,existing) {
    const table=client.from('cse_records');
    const request=existing?table.update({title:record.title,payload:record.payload,revision:existing.revision+1,
      changed_at:new Date().toISOString()}).eq('id',existing.id).eq('revision',existing.revision):table.insert(record);
    const {data,error}=await request.select('id,site_id,kind,title,payload,revision').maybeSingle();
    if (error||!data) {
      const conflict=!error||error.code==='23505';
      const failure=Error(conflict?'Scheda già presente o modificata altrove. Ricarica prima di riprovare.':'Impossibile salvare la scheda.');
      failure.safeToClean=conflict||/^[0-9A-Z]{5}$/.test(error?.code||'');
      throw failure;
    }
    return data;
  }

  const cseBucket=()=>client.storage.from('cantiere-cse');
  async function uploadCse(file,extension) {
    const path=user.id+'/'+crypto.randomUUID()+'.'+extension;
    const {error}=await cseBucket().upload(path,file,{contentType:file.type});
    if (error) throw Error('Caricamento non riuscito. Verifica tipo e dimensione del file.');
    return {path,name:file.name.slice(0,200)};
  }
  async function openCse(path) {
    const {data,error}=await cseBucket().createSignedUrl(path,60);
    if (error) throw Error('Impossibile aprire l’allegato.');
    return data.signedUrl;
  }
  const removeCse=paths=>cseBucket().remove(paths);
  return {load,save,saveCompany,listCse,saveCse,uploadCse,openCse,removeCse};
}
