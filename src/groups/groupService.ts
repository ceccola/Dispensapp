import { writeBatch, doc, collection, FirestoreError, serverTimestamp, updateDoc} from "firebase/firestore";
import {db} from "../firebase"
class GroupError extends Error {
	constructor(
		message: "empty-gName" | "not-authenticated" | "name-too-long" | "invalid-gId" | "firestore-update-failed" | "update-failed", 
		cause?:unknown
	){
		super(message);
		this.cause = cause;
	}
}

function throwError(err: unknown){
	if(err instanceof FirestoreError){
			throw new GroupError("firestore-update-failed", {cause:err});
		} else {
			throw new GroupError("update-failed", {cause:err});
		}
}
//Funzioni joinGroup e createGroup

export async function createGroup(uid:string, name:string){
	if (!uid) {
		throw new GroupError("not-authenticated");
	}
	const gName = name.trim();
	//Controlla che l'utente non abbian inserito un nome vuoto o troppo lungo
	if(!gName) throw new GroupError("empty-gName");
	if(gName.length > 20) throw new GroupError("name-too-long");
	const batch = writeBatch(db);
	const groupRef = doc(collection(db, "groups"));
	batch.set(groupRef, {
		name: gName, 
		createdBy: uid, 
		createdAt: serverTimestamp()
	}); 
	batch.update(doc(db, "users", uid),{
		groupId: groupRef.id
	});
	try {
		await batch.commit();
	} catch (err:unknown) {
		throwError(err);
	}
	
}

export async function joinGroup(uid:string, groupId:string){
	if (!uid) {
		throw new GroupError("not-authenticated");
	}
	const firestoreIdRegex = /^[A-Za-z0-9]{20}$/;
	const gId = groupId.trim();
	//Controlla che l'utente abbia inserito un codice ben formato 
	if(!firestoreIdRegex.test(gId)) throw new GroupError("invalid-gId");  
	try {
		await updateDoc(doc(db, "users", uid), {groupId: gId});
	} catch(err){
		console.error(throwError(err));
		throwError(err);
	}
}
// pppppppppppppppppppp