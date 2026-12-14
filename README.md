
# Dispensa Familiare

Dispensapp è una PWA per gestire la dispensa, la spesa e il menù settimanale di un gruppo. 
La PWA è disponibile online grazie all'hosting su firebase.    

## Funzionalità

- Registrazione e accesso con email e password; creazione di un gruppo
- Gestione delle scorte, delle soglie minime, delle ricette e dei pasti
- Generazione e gestione della lista della spesa in base ai pasti, alle ricette
  e alle scorte
- Lettura degli scontrini da foto con revisione degli ingredienti
- Notifiche push e promemoria programmati, se configurati
## Requisiti

- Node.js 22.12 o successivo e npm.
- Firebase CLI.
- Configurazione locale fornita separatamente (da incollare nella root del progetto).

## Avvio in locale

Dalla cartella principale del progetto, installare le dipendenze:

```sh
npm ci
```

In un terminale avviare gli emulatori Auth e Firestore:

```sh
firebase emulators:start --only auth,firestore
```

In un secondo terminale avviare l’applicazione:

```sh
npm run dev
```

L’app si collega automaticamente agli emulatori Auth e Firestore sulle porte
`9099` e `8080`. L’indirizzo locale per accedere all’applicazione viene
mostrato da Vite nel terminale.

Gli emulatori partono senza account né dati applicativi preconfigurati e i dati
locali non vengono conservati dopo l’arresto.

Per caricare il catalogo degli ingredienti nell’emulatore, avviare prima
Firestore con il comando precedente e, in un altro terminale, eseguire dalla
cartella principale:

```sh
npm run catalog:emulator
```

Il comando popola la raccolta `catalog` dell’emulatore Firestore sulla porta
`8080` usando i dati di `scripts/catalog.json`.

## Account di prova e utilizzo

Per accedere all’account di prova, usare le credenziali fornite separatamente.

La dispensa contiene alcuni ingredienti di esempio; nella sezione **Ricette**
sono già configurate alcune ricette, utilizzate anche per popolare gli slot di
pranzo e cena del **Menu**.

Per provare la sezione **Spesa**, selezionare un giorno della settimana: sarà il
giorno scelto per il promemoria. Poi generare la lista e selezionare **Scatta lo
scontrino** per provare il riconoscimento dell’immagine. Si potrà verificare le
righe riconosciute prima di confermarle. Nella repo sono disponibili degli scontrini di esempio nella  cartella `scontrini/`

L’account e i relativi dati sono distinti da quelli degli emulatori locali:
avviando l’app con gli emulatori, l’account di prova e i suoi dati non vengono
copiati automaticamente.

Le funzioni basate sul catalogo richiedono che il catalogo degli ingredienti
sia disponibile in Firestore. Il dataset iniziale si trova in
`scripts/catalog.json`.

## Build

```sh
npm run build
```

La build viene generata in `dist/` e può essere avviata localmente con:

```sh
npm run preview
```

## Servizio notifiche programmato

Il servizio indipendente si trova in `notifier/`.

Le notifiche vengono inviate da un workflow schedulato su github ai seguenti orari:  
- 8:10 per l'invio del promemoria della spesa
- 14:10 per registrare il pranzo
- 21:10 per registrare la cena 
Installazione e avvio:

```sh
cd notifier
npm ci
npm start
```

È richiesto `FIREBASE_SERVICE_ACCOUNT` con le credenziali del servizio Firebase.
Per eseguire una simulazione senza inviare notifiche, impostare `DRY_RUN=1`.
`FORCE_SLOT` è facoltativa e accetta `pranzo`, `cena` o `spesa`. Il workflow
programmato di GitHub Actions utilizza il secret `FIREBASE_SERVICE_ACCOUNT`.
Una run manuale con `FORCE_SLOT` invia lo slot selezionato a tutti i dispositivi
registrati in Firestore, ignorando i filtri di selezione dei gruppi da notificare. Senza
`FORCE_SLOT`, la run manuale segue la normale selezione basata sull'orario.

## Struttura

```text
src/          applicazione web
notifier/     invio programmato delle notifiche push
scripts/      strumenti e dati iniziali del catalogo
```
