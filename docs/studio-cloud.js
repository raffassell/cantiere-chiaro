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

  return {load,save,saveCompany};
}
