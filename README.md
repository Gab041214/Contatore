# Contatore
Conta anni, mesi, giorni e ore mancanti o trascorsi a partire da una data


PWA: più date con nome, conteggio di anni, mesi, giorni e ore, ricorrenze annuali, ordinamento e backup.

Deploy: Cloudflare > Workers & Pages > Create > Import a repository.

## Sincronizzazione

Il Worker (`src/worker.js`) salva le date su Cloudflare KV (binding `DATI`). Il codice scelto dall'utente non viene salvato: la chiave è il suo hash. Per ogni data vince la modifica più recente; le cancellazioni restano 90 giorni.
