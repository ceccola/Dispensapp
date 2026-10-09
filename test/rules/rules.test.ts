import { beforeAll, afterAll, test, expect } from "vitest";
import { initializeApp, deleteApp } from "firebase/app";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  setDoc,
  getDoc,
} from "firebase/firestore";

const app = initializeApp({ projectId: "test" }, "test");
const db = getFirestore(app);

beforeAll;
