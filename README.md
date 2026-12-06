# Dispensa Familiare

Applicazione web installabile (PWA) per gestire la dispensa e la spesa di un
gruppo. I dati sono sincronizzati tramite Firebase.

## Funzionalità

- Registrazione e accesso con email e password; creazione o condivisione di un
  gruppo.
- Gestione delle scorte, delle soglie minime, delle ricette e dei pasti.
- Generazione e gestione della lista della spesa in base ai pasti, alle ricette
  e alle scorte.
- Lettura degli scontrini con Gemini e revisione dei risultati prima
  dell’aggiornamento della dispensa.
- Notifiche push e promemoria programmati, se configurati.

## Requisiti

- Node.js 22.12 o successivo e npm.
- Firebase CLI.
- Configurazione Firebase locale fornita separatamente.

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

## Account di prova e utilizzo

Non sono presenti credenziali di test predefinite. Per creare un account
nell’emulatore, selezionare **Creane uno** nella schermata di accesso e
completare la registrazione. Ad esempio, possono essere utilizzati
`utente@example.test` e `DispensaTest123!`; l’account esiste solo dopo la
registrazione.

Dopo l’accesso:

1. Creare un gruppo oppure inserire l’ID di un gruppo esistente.
2. Per condividere il gruppo, comunicare il relativo ID, disponibile in
   **Impostazioni**.
3. Gestire scorte, ricette e pasti nelle sezioni **Dispensa**, **Ricette** e
   **Menu**.
4. Alla prima apertura della lista della spesa, impostare il giorno della spesa.
   In **Spesa** è possibile controllare e aggiornare la lista oppure acquisire
   uno scontrino e verificarne le righe prima della conferma.
5. Abilitare le notifiche da **Impostazioni**, se supportate dal browser e
   configurate nel progetto Firebase.

Le funzioni basate sul catalogo richiedono che il catalogo degli ingredienti
sia disponibile in Firestore. Il dataset iniziale si trova in
`scripts/catalog.json`.

## Servizi Firebase

Per l’utilizzo con i servizi reali sono necessari Authentication con il
provider email/password, Cloud Firestore e App Check. La lettura degli
scontrini richiede Firebase AI Logic con accesso a Gemini; le notifiche
richiedono Firebase Cloud Messaging e una chiave Web Push (VAPID).

Le regole Firestore sono definite in `firestore.rules`. Per l’uso in produzione
sono necessari HTTPS e un browser compatibile per le notifiche.

## Build e test

```sh
npm run build
npm run lint
npm run test:notifier
npm run test:rules
```

`npm run test:rules` avvia l’emulatore Firestore per la durata dei test. La
build viene generata in `dist/` e può essere avviata localmente con:

```sh
npm run preview
```

## Servizio notifiche programmato

Il servizio indipendente si trova in `Notifier/`.

Il workflow programmato è previsto alle 08:10, 14:10 e 21:10 (ora di Roma).
Il notifier tollera fino a 59 minuti di ritardo; il trigger dell’offset
stagionale non attivo viene ignorato.

Installazione e avvio:

```sh
cd Notifier
npm ci
npm start
```

È richiesto `FIREBASE_SERVICE_ACCOUNT` con le credenziali del servizio Firebase.
Per eseguire una simulazione senza inviare notifiche, impostare `DRY_RUN=1`.
`FORCE_SLOT` è facoltativa e accetta `pranzo`, `cena` o `spesa`. Il workflow
programmato di GitHub Actions utilizza il secret `FIREBASE_SERVICE_ACCOUNT`.
Una run manuale con `FORCE_SLOT` invia lo slot selezionato a tutti i dispositivi
registrati in Firestore, ignorando i filtri di eleggibilità dei gruppi. Senza
`FORCE_SLOT`, la run manuale segue la normale selezione basata sull'orario.

## Struttura

```text
src/          applicazione web
Notifier/     invio programmato delle notifiche push
scripts/      strumenti e dati iniziali del catalogo
test/         test unitari e delle regole Firestore
```
