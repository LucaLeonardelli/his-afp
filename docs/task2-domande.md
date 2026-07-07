# Modifica del Gateway

Documentazione e commenti nel file `default.conf`.

---

## Procedura di rollback

Se la versione "Green" presenta bug in produzione e si desidera tornare alla versione stabile (Blue), la procedura è la seguente:

- Modificare la riga `proxy_pass` nell'area PROD: sostituire `backend-green` con `backend-blue`.
- Riavviare il servizio gateway:

```bash
docker-compose restart gateway
```

Risultato: il traffico viene instradato immediatamente verso il motore stabile (`backend-blue`), che rimane attivo in background garantendo zero downtime.

---

## Riflessione sul database

Se la versione Green scrive dati sul database e poi si esegue un rollback, i dati rimangono nel database. Questo perché entrambi i servizi (`backend-blue` e `backend-green`) condividono lo stesso container del database: `sio-postgres`.