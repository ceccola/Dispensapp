# Dispensa Familiare

Dispensa Familiare è una web app installabile (PWA) per organizzare la dispensa e
la spesa insieme alle persone del proprio gruppo. Gli aggiornamenti dei dati
vengono sincronizzati con Firebase.

## Funzionalità principali

- **Account e gruppi**: registrazione e accesso con email e password; creazione
  di un gruppo o ingresso in un gruppo esistente tramite ID condiviso.
- **Dispensa**: catalogo degli ingredienti disponibili, quantità presenti,
  soglie minime e aggiornamento delle scorte.
- **Ricette**: creazione, modifica e archiviazione delle ricette con ingredienti
  e quantità.
- **Menu**: pianificazione dei pasti e conferma di quelli consumati.
- **Lista della spesa**: generazione del fabbisogno a partire dai pasti
  pianificati, dalle ricette e dalle scorte in dispensa; le righe acquistate
  possono essere confermate per aggiornare le quantità.
- **Lettura degli scontrini**: acquisizione di un’immagine, riconoscimento delle
  righe tramite Gemini e revisione manuale prima di aggiornare la dispensa.
- **Notifiche**: notifiche push per i dispositivi supportati, con attivazione
  dalle impostazioni. Il servizio `notifier` invia i promemoria programmati.
- **PWA**: installabile su browser e dispositivi compatibili; il service worker
  gestisce la cache delle risorse e le notifiche.

## Tecnologie

- React, TypeScript e Vite
- Firebase Authentication e Cloud Firestore
- Firebase App Check e Firebase Cloud Messaging
- Gemini tramite Firebase AI Logic per la lettura degli scontrini
- Tailwind CSS e componenti Base UI
- Workbox e `vite-plugin-pwa` per la PWA
- Node.js e Firebase Admin SDK per il servizio `notifier`

## Requisiti

- Node.js compatibile con le versioni richieste dai pacchetti del progetto
  (consigliato Node.js 22 o successivo).
- npm.
- Un progetto Firebase configurato con Authentication (provider email/password),
  Cloud Firestore, App Check e Firebase Cloud Messaging.
- Firebase CLI se si desidera avviare gli emulatori o distribuire con Firebase.

## Configurazione locale

1. Installa le dipendenze:

   ```sh
   npm install
   ```

2. Crea `.env.local` nella radice del progetto e inserisci la configurazione
   Firebase. Le variabili client lette dall’app sono:

   ```dotenv
   VITE_FIREBASE_API_KEY=
   VITE_FIREBASE_AUTH_DOMAIN=
   VITE_FIREBASE_PROJECT_ID=
   VITE_FIREBASE_STORAGE_BUCKET=
   VITE_FIREBASE_MESSAGING_SENDER_ID=
   VITE_FIREBASE_APP_ID=
   VITE_RECAPTCHA_SITE_KEY=
   VITE_FIREBASE_VAPID_KEY=
   ```

   I valori si recuperano dalla configurazione dell’app Web Firebase e dalle
   impostazioni di App Check e Cloud Messaging. Non inserire mai chiavi private
   o credenziali del service account nelle variabili `VITE_*`: queste variabili
   vengono incluse nel bundle del browser. `.env.local` è escluso da Git.

3. In modalità sviluppo l’app si connette agli emulatori Auth e Firestore sugli
   indirizzi `localhost:9099` e `localhost:8080`. In un terminale avvia:

   ```sh
   firebase emulators:start --only auth,firestore
   ```

4. In un altro terminale avvia Vite:

   ```sh
   npm run dev
   ```

   Apri l’indirizzo locale stampato da Vite. Per usare i servizi Firebase reali
   in sviluppo, modifica consapevolmente la configurazione in
   `src/firebase.ts`, che attualmente collega gli emulatori quando
   `import.meta.env.DEV` è attivo.

## Build e controlli

```sh
npm run build
npm run lint
```

Per eseguire i test locali del notifier (slot e finestra di recupero):

```sh
npm run test:notifier
```

Il comando non avvia workflow GitHub e non invia notifiche.

La build di produzione viene scritta in `dist/`. Per provarla localmente:

```sh
npm run preview
```

I test delle regole Firestore avviano l’emulatore tramite Firebase CLI:

```sh
npm run test:rules
```

La PWA e le notifiche push richiedono un contesto sicuro (HTTPS in produzione;
`localhost` è considerato sicuro dai browser). Le notifiche dipendono anche dal
supporto del browser e dai permessi concessi dall’utente.

## Servizio notifiche

Il servizio Node.js indipendente si trova in `notifier/`. Per installare le sue
dipendenze:

```sh
cd notifier
npm ci
```

Per eseguirlo servono:

- `FIREBASE_SERVICE_ACCOUNT`: contenuto JSON del service account Firebase.
- `DRY_RUN=1`: esegue il controllo senza inviare notifiche.
- `FORCE_SLOT`: opzionale; accetta `pranzo`, `cena` o `spesa` per selezionare
  manualmente il promemoria.

Avvio:

```sh
npm start
```

Non committare il JSON del service account, token o altri segreti. Il workflow
GitHub Actions usa il secret `FIREBASE_SERVICE_ACCOUNT`; le esecuzioni manuali
supportano anche `FORCE_SLOT` e `DRY_RUN`.

## Struttura del progetto

```text
src/
  auth/          autenticazione e profilo
  groups/        creazione e ingresso nei gruppi
  ingredients/   catalogo ingredienti e gestione scorte
  pantry/        schermata e stato della dispensa
  recipes/       ricette
  meals/         pianificazione e conferma dei pasti
  shopping/      calcolo e gestione della lista della spesa
  receipt/       acquisizione e revisione degli scontrini
  notifications/ registrazione delle notifiche push
  settings/      impostazioni utente, gruppo e notifiche
  sw.ts          service worker PWA
notifier/        invio programmato delle notifiche push
```

Le regole di accesso a Firestore sono definite in `firestore.rules`; gli
emulatori e Firebase Hosting sono configurati in `firebase.json`.
