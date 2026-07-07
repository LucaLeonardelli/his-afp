## Gateway routing dinamico con upstream

Per passare da `sio-backend-blue` a `sio-backend-green` senza modificare le `location`, Nginx usa un blocco `upstream`.

### Configurazione (default.conf)

```nginx
upstream backend_produzione {
    server sio-backend-blue:3000;         # attivo
    server sio-backend-green:3000 down;   # standby (flag down)
}

server {
    listen 80;
    location /api/ {
        rewrite ^/api/(.*)$ /$1 break;
        proxy_pass http://backend_produzione; # upstream dinamico
    }
}
```

Switch: togliere/aggiungere il flag "down" e ricaricare il gateway (es. docker-compose restart gateway). La route /api/ resta invariata.

--

## Migrazioni additive: pattern "Expand and Contract"

Problema: una migration che aggiunge una colonna NOT NULL può far fallire la versione attiva.

Soluzione in 3 passi:

1) Espandi
   - Aggiungi la colonna nullable o con DEFAULT.
   - Permetti a blue e green di coesistere; nessun downtime.

2) Switch e popola
   - Dirigi il traffico su green.
   - Esegui uno script background per popolare i record esistenti.

3) Restringi
   - Applica NOT NULL e rimuovi codice legacy.

Risultato: deploy sicuro e zero-downtime.

## Impatto sul frontend e sulle sessioni attive (JWT)
Durante lo switch tra `backend-blue` e `backend-green`, l'interfaccia e le sessioni restano attive.

### Frontend
- nessun reload richiesto
- l'app rimane una Single Page Application
- il browser invia richieste a `/api/`
- l'URL visibile non cambia
- il routing avviene completamente lato gateway

### Sessioni JWT
I medici rimangono connessi grazie a:

- JWT stateless: il token contiene le informazioni dell'utente e viaggia con ogni richiesta
- segreto condiviso: entrambi i backend usano la stessa variabile `JWT_SECRET`

```yaml
JWT_SECRET: "chiave_segreta_super_sicura_per_il_corso_segretissimissima"
```

Il container `backend-green` può validare i token emessi da `backend-blue` immediatamente, garantendo zero downtime.

## Docker: condivisione del DB senza conflitti
Nel docker-compose i due backend (blue/green) possono usare lo stesso database senza esporre porte pubbliche e senza collisioni.

Principi chiave:
- Rimuovere le porte pubbliche (ports): i container comunicano solo sulla rete privata (es. backend-net), niente binding sull'host.
- DNS interno Docker: ogni servizio risolve il nome del DB (DB_HOST: db) e si connette alla porta interna 5432 del container sio-postgres.

Risultato: più istanze dell'app possono accedere simultaneamente allo stesso DB senza conflitti di porta né configurazioni extra lato host.