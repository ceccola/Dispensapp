import { getMessaging, isSupported, onRegistered, onUnregistered, register, unregister } from "firebase/messaging";
import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { app, db } from "@/firebase";

export type NotificationStatus = "unsupported" | "default" | "granted" | "denied";

const FLAG = 'notifications:enabled'
export const isEnabledOnDevice = ()=> localStorage.getItem(FLAG) === 'true'

export async function getNotificationStatus(): Promise<NotificationStatus> {
  //Controlla l'esistenza di notification, del service worker e verifica il supporto a firebase messaging
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !(await isSupported())) {
    return "unsupported";
  }
  return Notification.permission;
}

let stopListening: (() => void) | null = null;

function listen(uid: string): void {
  const messaging = getMessaging(app);
  stopListening?.();
  //Ascolta la creazione del FID e lo salva su firestore 
  const offRegistered = onRegistered(messaging, (fid) => {
    setDoc(doc(db, "users", uid, "devices", fid), { fid, updatedAt: serverTimestamp() }, { merge: true })
      .catch(console.error);
  });
  //Alla cancellazione del FID cancella il corrispondente documento su firestore
  const offUnregistered = onUnregistered(messaging, (fid)=>{deleteDoc(doc(db, 'users', uid, 'devices', fid)).catch((e)=>console.log(e))})
  stopListening = () => {
    offRegistered();
	offUnregistered();
  };
}

async function registerDevice(uid: string): Promise<void> {
  listen(uid); //Avvia gli ascoltatori

  await register(getMessaging(app), {//Registra il dispositivo sul servizio di messaging
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: await navigator.serviceWorker.ready,
  });
}

//Eseguito al click del pulsante 
export async function enableNotifications(uid: string): Promise<void> {
  if (!("Notification" in window) || !("serviceWorker" in navigator)) {
    throw new Error("Notifiche non supportate su questo dispositivo");
  }
  if (Notification.permission !== "granted") {
    const result = await Notification.requestPermission();
    if (result !== "granted") throw new Error("Permesso notifiche negato");
  }
  await registerDevice(uid);
  localStorage.setItem(FLAG, 'true')
}

// Eseguito all'avvio, con l'utente autenticato
export async function refreshRegistration(uid: string): Promise<void> {
  if ((await getNotificationStatus()) !== "granted" || !isEnabledOnDevice()) return;
  await registerDevice(uid);

}

export async function disableNotifications(uid: string): Promise<void> {
  listen(uid); //Avvia gli ascoltatori
  await unregister(getMessaging(app)); //Deregistra il device dal servizio di messaging
  localStorage.setItem(FLAG, 'false') //Imposta la flag locale
}