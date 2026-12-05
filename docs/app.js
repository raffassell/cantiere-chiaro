const access = document.getElementById('access');
const dashboard = document.getElementById('dashboard');
const logout = document.getElementById('logout');
const authForm = document.getElementById('auth-form');
const authTitle = document.getElementById('access-title');
const authMessage = document.getElementById('access-message');
const authSubmit = document.getElementById('auth-submit');
const authOptions = document.getElementById('auth-options');
const authToggle = document.getElementById('auth-toggle');
const authReset = document.getElementById('auth-reset');
const emailLabel = document.getElementById('email-label');
const passwordLabel = document.getElementById('password-label');
const registryMessage = document.getElementById('registry-message');
const email = authForm.elements.namedItem('email');
const password = authForm.elements.namedItem('password');
const returnUrl = new URL(location.pathname, location.origin).href;
let mode = 'login';
let currentEmail = '';

function setMode(next) {
  mode = next;
  const titles = {
    login: 'Accedi', signup: 'Crea un account', reset: 'Recupera password', update: 'Imposta la password'
  };
  authTitle.textContent = titles[next];
  authSubmit.textContent = next === 'reset' ? 'Invia link di recupero' : titles[next];
  emailLabel.hidden = email.disabled = next === 'update';
  passwordLabel.hidden = password.disabled = next === 'reset';
  password.autocomplete = next === 'login' ? 'current-password' : 'new-password';
  password.minLength = next === 'signup' || next === 'update' ? 8 : 0;
  password.value = '';
  authToggle.textContent = next === 'login' ? 'Crea un account' : 'Torna all’accesso';
  authOptions.hidden = next === 'update';
  authReset.hidden = next !== 'login';
  authForm.hidden = false;
  showMessage(authMessage, '');
}

async function syncSession(event, session) {
  if (event === 'PASSWORD_RECOVERY') setMode('update');
  const user = mode === 'update' ? undefined : session?.user?.id;
  if (user === currentUser && dashboard.hidden === !user) return;
  currentUser = user;
  currentEmail = session?.user?.email?.toLowerCase() || "";
  const version = ++generation;
  resetWorkspace();
  access.hidden = Boolean(user);
  dashboard.hidden = !user;
  logout.hidden = !session;
  showMessage(registryMessage, '');
  if (!user) {
    if (mode !== 'update') setMode('login');
    return;
  }

  const params = new URLSearchParams(location.search);
  if (params.get('registro') !== '1' && document.body.dataset.demoRegistry !== 'true') {
    location.replace('./studio.html');
    return;
  }
  setWorkspaceBusy(true);
  try {
    await loadWorkspace(version);
    if (version === generation) {
      setWorkspaceBusy(false);
      const target = params.get('cantiere');
      if (target && sites.some(site => site.id === target)) navigate('site',target);
    }
  } catch {
    if (version === generation) showMessage(registryMessage, 'Caricamento non riuscito. Ricarica la pagina per riprovare.');
  }
}

authToggle.addEventListener('click', () => setMode(mode === 'login' ? 'signup' : 'login'));
authReset.addEventListener('click', () => setMode('reset'));
logout.addEventListener('click', async () => {
  logout.disabled = true;
  try {
    const { error } = await supabaseClient.auth.signOut({ scope: 'local' });
    if (error) throw error;
    setMode('login');
    await syncSession('SIGNED_OUT', null);
  } catch {
    showMessage(dashboard.hidden ? authMessage : registryMessage, 'Uscita non riuscita. Riprova.');
  } finally {
    logout.disabled = false;
  }
});

authForm.addEventListener('submit', async event => {
  event.preventDefault();
  const address = email.value.trim();
  const secret = password.value;
  authSubmit.disabled = authToggle.disabled = authReset.disabled = true;
  showMessage(authMessage, '');
  try {
    let result;
    if (mode === 'signup') {
      result = await supabaseClient.auth.signUp({ email: address, password: secret, options: { emailRedirectTo: returnUrl } });
      if (!result.error && !result.data.session) {
        setMode('login');
        showMessage(authMessage, 'Controlla la tua posta per confermare l’indirizzo email.');
      }
    } else if (mode === 'reset') {
      result = await supabaseClient.auth.resetPasswordForEmail(address, { redirectTo: returnUrl });
      if (!result.error) {
        setMode('login');
        showMessage(authMessage, 'Se l’indirizzo è registrato, riceverai un link per cambiare la password.');
      }
    } else if (mode === 'update') {
      result = await supabaseClient.auth.updateUser({ password: secret });
      if (!result.error) {
        setMode('login');
        const { data } = await supabaseClient.auth.getSession();
        await syncSession('USER_UPDATED', data.session);
      }
    } else {
      result = await supabaseClient.auth.signInWithPassword({ email: address, password: secret });
    }
    if (result.error) throw result.error;
  } catch (error) {
    const messages = {
      invalid_credentials: 'Email o password errata.',
      email_not_confirmed: 'Conferma l’indirizzo email prima di accedere.',
      weak_password: 'Scegli una password più sicura.',
      over_email_send_rate_limit: 'Attendi qualche minuto prima di richiedere un altro messaggio.'
    };
    showMessage(authMessage, messages[error.code] || 'Operazione non riuscita. Riprova.');
  } finally {
    authSubmit.disabled = authToggle.disabled = authReset.disabled = false;
  }
});

const config = window.cantiereConfig;
if (window.supabase && config?.supabaseUrl && config.supabasePublishableKey) {
  try {
    supabaseClient = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey);
    setMode('login');
    supabaseClient.auth.onAuthStateChange((event, session) => {
      setTimeout(() => void syncSession(event, session), 0);
    });
  } catch {
    showMessage(authMessage, 'La configurazione del registro non è valida.');
  }
} else {
  showMessage(authMessage, 'Il registro sarà disponibile dopo il collegamento al database.');
}
