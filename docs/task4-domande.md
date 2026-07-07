# Task 4: Il Tunnel per il Database (Layer 4 TCP Proxy)

Configurazione di un **Reverse Proxy TCP a Livello 4** per consentire al team di Data Analysis di connettersi al database (DBeaver, TablePlus) rispettando l'isolamento della rete interna.

---

## Architettura: TCP vs HTTP

| Aspetto | HTTP (Layer 7) | TCP (Layer 4) |
|---------|----------------|---------------|
| **Tipo** | Protocollo applicativo | Stream binario grezzo |
| **Server Postgres** | ❌ Non è un server web | ✅ Comunica direttamente su TCP |
| **Modulo Nginx** | Blocco `http` | Modulo nativo `stream` |
| **Ruolo** | Elabora richieste/risposte | Passacarte pacchetti |

Il modulo `stream` si posiziona gerarchicamente fuori dal blocco `http`, operando come puro relay di traffico.

---

## Implementazione

### 1️⃣ Configurazione Gateway (`nginx.conf`)

```nginx
stream {
    server {
        listen 5432;
        proxy_pass sio-postgres:5432; 
    }
}
```

### 2️⃣ Mapping in `docker-compose.yml`

```yaml
gateway:
  image: nginx:alpine
  container_name: sio-gateway
  ports:
    - "80:80"
    - "8080:8080"
    - "8999:8999"
    - "5432:5432"  # ← Porta DB esposta solo via Gateway
  volumes:
    - ./gateway/nginx.conf:/etc/nginx/nginx.conf:ro
    - ./gateway:/etc/nginx/conf.d/:ro
  networks:
    - frontend-net
    - backend-net
```

---

## Benefici di Sicurezza

| # | Vincolo | Implementazione |
|---|---------|-----------------|
| **1** | Punto di controllo unico | Commentare `listen 5432;` revoca accesso immediato senza riavviare il database |
| **2** | Isolamento database | Container `sio-postgres` invisibile all'esterno, solo in `backend-net` |
| **3** | Zero downtime | Backend medici continua su porte 80/8080/8999 anche se DB client offline |

---

## Test di Validazione

### ✅ Test 1: Connessione External Client
```
Host: localhost
Port: 5432
User: sio_user
Password: sio_password
Risultato: Connessione riuscita
```

### ✅ Test 2: Verifica Isolamento
```bash
docker ps
```
- `sio-postgres`: nessuna porta esposta
- `sio-gateway`: `0.0.0.0:5432→5432/tcp` visibile

### ✅ Test 3: Interruzione Immediata
1. Commentare `listen 5432;` in `nginx.conf`
2. Eseguire `docker-compose restart gateway`
3. DBeaver: `Connection refused` ✓
4. Portali medici: funzionanti ✓