import { getMessaging, isSupported, onRegistered, onUnregistered, register, unregister } from "firebase/messaging";
import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { app, db } from "@/firebase";

export type NotificationStatus = "unsupported" | "default" | "granted" | "denied";

const FLAG = 'notifications:enabled'
export const isEnabledOnDevice = ()=> localStorage.getItem(FLAG) === 'true'

export async function getNotificationStatus(): Promise<NotificationStatus> {
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !(await isSupported())) {
    return "unsupported";
  }
  return Notification.permission;
}

let stopListening: (() => void) | null = null;

function listen(uid: string): void {
  const messaging = getMessaging(app);
  stopListening?.();
  const offRegistered = onRegistered(messaging, (fid) => {
    setDoc(doc(db, "users", uid, "devices", fid), { fid, updatedAt: serverTimestamp() }, { merge: true })
      .catch(console.error);
  });
  const offUnregistered = onUnregistered(messaging, (fid)=>{deleteDoc(doc(db, 'users', uid, 'devices', fid)).catch((e)=>console.log(e))})
  stopListening = () => {
    offRegistered();
	offUnregistered();
  };
}

async function registerDevice(uid: string): Promise<void> {
  listen(uid);
  await register(getMessaging(app), {
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: await navigator.serviceWorker.ready,
  });
}

// Dal click sul pulsante: requestPermission è il primo await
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

// All'avvio, con l'utente autenticato
export async function refreshRegistration(uid: string): Promise<void> {
  if ((await getNotificationStatus()) !== "granted" || !isEnabledOnDevice) return;
  await registerDevice(uid);

}

export async function disableNotifications(uid: string): Promise<void> {
  listen(uid);
  await unregister(getMessaging(app));
  localStorage.setItem(FLAG, 'false')
}