import { getMessaging, isSupported, register, onRegistered } from "firebase/messaging";
import {app} from "./firebase";

export default async function enableNotifications():Promise<string>{
	if(!(await isSupported())){
		throw new Error("Notifiche non supportate (su iphone, installa prima l'app dalla schermata home)");
	}
	const permission = await Notification.requestPermission();
	if (permission !== "granted"){
		throw new Error("Permesso non concesso: " + permission);
	}
	const registration = await navigator.serviceWorker.ready; 
	const messaging = getMessaging(app);

	//Callback registrato prima di chiamare register (che lo sttiva a fine registrazione)
	const installationId = new Promise<string>((resolve, reject) => {
		onRegistered(messaging, resolve);
		setTimeout(() => reject(new Error("Timeout: nessun FID ricevuto")), 15000);
	});
	await register(messaging, {
		vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
		serviceWorkerRegistration: registration,
	}); 
	return installationId;
}


