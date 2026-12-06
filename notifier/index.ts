import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { romeParts, slotForNow } from "./slots";
import { mealIdFor, shouldNotify, type GroupInfo } from "./decide";
import type { Slot } from "./slots";
import { getMessaging } from "firebase-admin/messaging";
import type { DocumentReference } from "firebase-admin/firestore";

const MESSAGES:Record<Slot, {title:string, body:string}>={
	pranzo: {title:'Pranzo', body:'Conferma cosa avete mangiato'},
	cena: {title:'Cena', body:'Conferma cosa avete mangiato'},
	spesa: {title:'Spesa', body:'Entra in app per la lista'},
}

// Rimuove solo registrazioni che Firebase conferma non essere più valide.
const STALE_CODES = new Set(["messaging/registration-token-not-registered"]);


type Device = {fid:string, ref: DocumentReference} 
type GroupResult = {
  devices: number;
  acceptedByFcm: number;
  rejectedByFcm: number;
  staleRemoved: number;
  withoutDevices: boolean;
}

async function devicesOfGroup(groupId: string): Promise<Device[]> {
  // Ogni membro può avere più dispositivi registrati: invia a tutti quelli del gruppo.
  const users = await db.collection("users").where("groupId", "==", groupId).get();
  const devices: Device[] = [];
  for (const u of users.docs) {
    const snap = await u.ref.collection("devices").get();
    for (const d of snap.docs) {
      const fid = d.data().fid;
      if (typeof fid === "string" && fid !== "") devices.push({ fid, ref: d.ref });
    }
  }
  return devices;
}

async function allDevices(): Promise<Device[]> {
  // La run manuale usa la raccolta globale dei token, senza applicare i filtri dei singoli gruppi.
  const users = await db.collection("users").get();
  const devicesByFid = new Map<string, Device>();
  for (const u of users.docs) {
    const snap = await u.ref.collection("devices").get();
    for (const d of snap.docs) {
      const fid = d.data().fid;
      if (typeof fid === "string" && fid !== "" && !devicesByFid.has(fid)) {
        devicesByFid.set(fid, { fid, ref: d.ref });
      }
    }
  }
  return [...devicesByFid.values()];
}

async function groupsToNotify(slot: Slot, now: Date): Promise<string[]> {
  const groups = await db.collection("groups").get();
  const result: string[] = [];
  for (const doc of groups.docs) {
    const docData = doc.data();
    let mealStatus: GroupInfo["mealStatus"] = null;
    if (slot !== "spesa") {
      const mealSnap = await doc.ref
        .collection("meals")
        // Gli ID dei pasti usano la data locale di Roma, non la data UTC del runner.
        .doc(mealIdFor(now, slot))
        .get();
      if (mealSnap.exists) {
        const data = mealSnap.data();
        if (
          data &&
          "status" in data &&
          (data.status === "planned" || data.status === "confirmed")
        ) {
          mealStatus = data.status;
        }
      }
    }
    const sd = docData.shoppingDay;
    const info: GroupInfo = {
      id: doc.id,
      shoppingDay: Number.isInteger(sd) && sd <= 6 && sd >= 0 ? sd : null,
      mealStatus,
    };
    if (shouldNotify(slot, now, info)) result.push(doc.id);
  }
  return result;
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function notifyGroup(groupId: string, slot: Slot): Promise<GroupResult> {
  const devices = await devicesOfGroup(groupId);
  return notifyDevices(devices, slot, groupId);
}

async function notifyDevices(devices: Device[], slot: Slot, targetLabel: string): Promise<GroupResult> {
  if (devices.length === 0) {
    console.log(`${targetLabel}: nessun dispositivo registrato`);
    return { devices: 0, acceptedByFcm: 0, rejectedByFcm: 0, staleRemoved: 0, withoutDevices: true };
  }
  if (process.env.DRY_RUN) {
    console.log(`[dry-run] ${targetLabel}: ${devices.length} dispositivi`);
    return { devices: devices.length, acceptedByFcm: 0, rejectedByFcm: 0, staleRemoved: 0, withoutDevices: false };
  }
  const result: GroupResult = {
    devices: devices.length,
    acceptedByFcm: 0,
    rejectedByFcm: 0,
    staleRemoved: 0,
    withoutDevices: false,
  };
  // L'API multicast accetta al massimo 500 registrazioni per richiesta.
  for (const part of chunk(devices, 500)) {
    const res = await getMessaging().sendEachForMulticast({
      fids: part.map((d) => d.fid),
      notification: MESSAGES[slot],
      webpush: { headers: { TTL: "7200" } }, // un promemoria vecchio di ore non serve
    });
    // L'accettazione da parte di FCM non garantisce che la push sia mostrata sul dispositivo.
    result.acceptedByFcm += res.successCount;
    result.rejectedByFcm += res.failureCount;
    const stale: DocumentReference[] = [];
    res.responses.forEach((r, i) => {
      if (r.success) return;
      const code = r.error?.code ?? "unknown";
      console.error(`${targetLabel}: invio fallito (${code}) ${r.error?.message ?? ""}`);
      if (STALE_CODES.has(code)) stale.push(part[i].ref);
    });
    await Promise.all(stale.map((ref) => ref.delete()));
    result.staleRemoved += stale.length;
    console.log(`${targetLabel}: Firebase ha accettato ${res.successCount}, rifiutato ${res.failureCount}; ${stale.length} token obsoleti rimossi`);
  }
  return result;
}

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) throw new Error("Service account mancante");

initializeApp({ credential: cert(JSON.parse(raw)) });
const db = getFirestore();

const SLOTS: Slot[] = ["pranzo", "cena", "spesa"];

async function main() {
  const now = new Date();

  // FORCE_SLOT consente i test manuali a qualsiasi ora; in automatico si usa la finestra schedulata.
  const forced = process.env.FORCE_SLOT || undefined; // "" → undefined
  if (forced !== undefined && !SLOTS.includes(forced as Slot)) {
    throw new Error(`FORCE_SLOT non valido: ${forced}`);
  }
  const slot = (forced as Slot | undefined) ?? slotForNow(now);
  if (slot === null) {
    const { date, hour, minute } = romeParts(now);
    console.log(`[skip] Nessuno slot automatico nella finestra di tolleranza; ora Europe/Rome ${date} ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}; nessun invio tentato.`);
    return;
  }

  const manual = forced !== undefined;
  const ids = manual ? [] : await groupsToNotify(slot, now);
  const devices = manual ? await allDevices() : null;
  const summary = {
    source: forced === undefined ? "automatic" : "forced",
    slot,
    groupsSelected: manual ? null : ids.length,
    devicesMode: manual ? "all_saved_devices" : "eligible_groups",
    devicesFound: 0,
    acceptedByFcm: 0,
    rejectedByFcm: 0,
    groupsWithoutDevices: 0,
    staleTokensRemoved: 0,
    groupsWithErrors: 0,
    dryRun: Boolean(process.env.DRY_RUN),
  };
  console.log("[start]", JSON.stringify(summary));
  if (manual) {
    try {
      const result = await notifyDevices(devices!, slot, "manual");
      summary.devicesFound = result.devices;
      summary.acceptedByFcm = result.acceptedByFcm;
      summary.rejectedByFcm = result.rejectedByFcm;
      summary.staleTokensRemoved = result.staleRemoved;
      if (result.withoutDevices) summary.groupsWithoutDevices++;
    } catch (e) {
      summary.groupsWithErrors++;
      console.error("manual:", e);
    }
  } else {
    for (const id of ids) {
      try {
        const result = await notifyGroup(id, slot);
        summary.devicesFound += result.devices;
        summary.acceptedByFcm += result.acceptedByFcm;
        summary.rejectedByFcm += result.rejectedByFcm;
        summary.staleTokensRemoved += result.staleRemoved;
        if (result.withoutDevices) summary.groupsWithoutDevices++;
      } catch (e) {
        summary.groupsWithErrors++;
        console.error(`${id}:`, e);
      }
    }
  }
  console.log("[summary]", JSON.stringify(summary));
  if (summary.groupsWithErrors > 0) process.exitCode = 1; // il workflow risulta rosso
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});