import {readFileSync} from "node:fs"
import {initializeApp, cert} from "firebase-admin/app"
import {getMessaging} from "firebase-admin/messaging"

const raw = process.env.FIREBASE_SERVICE_ACCOUNT ?? 
	readFileSync(process.env.SERVICE_ACCOUNT_FILE, "utf8");
initializeApp({credential: cert(JSON.parse(raw))});

const fid = process.env.FID;
if(!fid) throw new Error("Manca la variabile FID");
const id = await getMessaging().send({
	fid, 
	data: {title: "Dispensa", body: "Notifica di prova dello script"},
});
console.log("Inviato")