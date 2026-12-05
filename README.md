# Cantiere Chiaro

Registro dei subappaltatori con cantieri, anagrafica imprese e checklist. GitHub Pages pubblica il sito statico. Supabase gestisce account, dati e PDF privati.

## Supabase

1. Crea un progetto Supabase e apri il suo SQL Editor. Esegui in ordine `supabase/schema.sql`, `supabase/02-cantieri.sql` e `supabase/03-condivisione.sql`. Per un database già configurato con la prima versione, esegui le ultime due migrazioni. I documenti precedenti vengono associati alle imprese corrispondenti come documenti generali.
2. In Authentication abilita il provider Email e la conferma dell’indirizzo. Gli inviti si basano sull’indirizzo email confermato. In URL Configuration imposta come Site URL l’indirizzo completo di GitHub Pages (per esempio `https://NOME.github.io/cantiere-chiaro/`) e aggiungilo tra i Redirect URLs.
3. In `docs/config.js` imposta Project URL e Publishable key. Questi due valori sono pubblici. Conserva le chiavi segrete e `service_role` fuori dal repository.
4. Per inviare conferme e recuperi password a utenti esterni al team Supabase, configura un provider SMTP in Authentication.

## GitHub Pages

1. Dal tuo account GitHub crea un repository pubblico e trasferisci il contenuto della cartella conservandone la struttura.
2. In Settings → Pages, scegli **Deploy from a branch**, poi **main** e **/docs**.
3. Verifica che l’URL mostrato da GitHub coincida con quello impostato in Supabase, compresa la barra finale.

## Flusso di prova

1. Crea un cantiere e un’impresa, poi associa l’impresa al cantiere. La stessa impresa può essere associata a più cantieri.
2. Aggiungi una voce alla checklist. Scegli un documento generale per l’impresa o uno specifico del cantiere. Usa lo stato Mancante per pianificare i documenti da richiedere.
3. Allega un PDF fino a 10 MB e registra l’esito e le note. La lettura assistita lavora nel browser sulle prime 60 pagine e indica la pagina del riscontro. Supporta i PDF con testo estraibile. Per le scansioni usa la verifica manuale.
4. Scegli la finestra di 7, 15 o 30 giorni e prepara il riepilogo delle scadenze da condividere.
5. Seleziona un cantiere e usa Invita per abilitare l’indirizzo di un collaboratore o dell’impresa associata. Invia manualmente il link mostrato. Il collaboratore può modificare la checklist del cantiere. L’impresa può caricare PDF sulle proprie voci specifiche. Il proprietario può revocare l’accesso.

I PDF sono salvati in un bucket privato. Il sito crea link di apertura validi per 60 secondi. Il database applica i permessi anche alle richieste dirette.
