import {createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut} from "firebase/auth";
import{doc, setDoc, serverTimestamp} from "firebase/firestore";
import {auth, db} from "../firebase";
//Funzioni di login, logout e registrazione 
export async function register(name: string, email: string, password: string){
	const cred = await createUserWithEmailAndPassword(auth, email, password);
	try {
		await setDoc(doc(db, "users", cred.user.uid), {
		name,
		groupId:null,
		createdAt: serverTimestamp(),
	});
	} catch (error) {
		await cred.user.delete().catch(()=>{}); //Se non riesce a creare il documento, elimina l'utente appena creato
		throw error; 
	}

}

export async function login(email: string, password: string){
	return await signInWithEmailAndPassword(auth, email, password);
}

export async function logout(){
	await signOut(auth);
}


