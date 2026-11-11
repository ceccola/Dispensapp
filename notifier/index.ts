import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { slotForNow } from "./slots";
import { mealIdFor, shouldNotify, type GroupInfo } from "./decide";
import type { Slot } from "./slots";
import { getMessaging } from "firebase-admin/messaging";
import type { DocumentReference } from "firebase-admin/firestore";

const APP_URL = 'https://dispensapp-5cfb9.web.app'
const MESSAGES:Record<Slot, {title:string, body:string}>={
	pranzo: {title:'Pranzo', body:'Conferma cosa avete mangiato'},
	cena: {title:'Cena', body:'Conferma cosa avete mangiato'},
	spesa: {title:'Spesa', body:'Entra in app per la lista'},
}
const STALE_CODES = new Set(["messaging/registration-token-not-registered"]);
type Device = {fid:string, ref: DocumentReference}

async function devicesOfGroup(groupId: string): Promise<Device[]> {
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

async function groupsToNotify(slot: Slot, now: Date): Promise<string[]> {
  const groups = await db.collection("groups").get();
  const result: string[] = [];
  for (const doc of groups.docs) {
    const docData = doc.data();
    let mealStatus: GroupInfo["mealStatus"] = null;
    if (slot !== "spesa") {
      const mealSnap = await doc.ref
        .collection("meals")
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

async function notifyGroup(groupId: string, slot: Slot): Promise<void> {
  const devices = await devicesOfGroup(groupId);
  if (devices.length === 0) {
    console.log(`${groupId}: nessun dispositivo`);
    return;
  }
  if (process.env.DRY_RUN) {
    console.log(`[dry-run] ${groupId}: ${devices.length} dispositivi`);
    return;
  }
  for (const part of chunk(devices, 500)) {
    const res = await getMessaging().sendEachForMulticast({
      fids: part.map((d) => d.fid),
      notification: MESSAGES[slot],
      webpush: { headers: { TTL: "7200" } }, // un promemoria vecchio di ore non serve
    });
    const stale: DocumentReference[] = [];
    res.responses.forEach((r, i) => {
      if (r.success) return;
      const code = r.error?.code ?? "unknown";
      console.error(`${groupId}: invio fallito (${code}) ${r.error?.message ?? ""}`);
      if (STALE_CODES.has(code)) stale.push(part[i].ref);
    });
    await Promise.all(stale.map((ref) => ref.delete()));
    console.log(`${groupId}: ${res.successCount} inviate, ${res.failureCount} fallite, ${stale.length} rimossi`);
  }
}

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) throw new Error("Service account mancante");

initializeApp({ credential: cert(JSON.parse(raw)) });
const db = getFirestore();

const SLOTS: Slot[] = ["pranzo", "cena", "spesa"];

async function main() {
  const now = new Date();
  const forced = process.env.FORCE_SLOT || undefined; // "" → undefined
  if (forced !== undefined && !SLOTS.includes(forced as Slot)) {
    throw new Error(`FORCE_SLOT non valido: ${forced}`);
  }
  const slot = (forced as Slot | undefined) ?? slotForNow(now);
  if (slot === null) {
    console.log("nessuno slot");
    return;
  }

  const ids = await groupsToNotify(slot, now);
  console.log(slot, ids);
  let failed = 0;
  for (const id of ids) {
    try {
      await notifyGroup(id, slot);
    } catch (e) {
      failed++;
      console.error(`${id}:`, e);
    }
  }
  if (failed > 0) process.exitCode = 1; // il workflow risulta rosso
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});