import { useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../firebase";
import {
	AuthContext,
	type UserProfile,
	type UserProfileValue,
} from "./AuthContext";

//Provider per il contesto di autenticazione

export function AuthProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<User | null>(null); //Profilo dell'utente
	const [authReady, setAuthReady] = useState(false); //
	const [profileState, setProfileState] = useState<UserProfileValue | null>(
		null,
	);

	useEffect(() => {
		//Ascolta cambi nello stato di autenticazione
		return onAuthStateChanged(auth, (u) => {
			setUser(u);
			setAuthReady(true);
		});
	}, []);

	const uid = user?.uid;

	useEffect(() => {
		if (!uid) return;
		return onSnapshot(
			doc(db, "users", uid),
			{ includeMetadataChanges: true },
			(snap) => {
				if (snap.metadata.hasPendingWrites) {
					return;
				}
        //Se il documento dell'utente non esiste
				if (!snap.exists()) {
					setProfileState({ status: "missing", uid });
					return;
				}
        //Altrimenti imposta ProfileState con i dati dell'utente
				setProfileState({
					status: "ready",
					uid,
					profile: snap.data() as UserProfile,
				});
			},
			(err) => {
				console.error(err);
				setProfileState({ status: "error", uid, error: err });
			},
		);
	}, [uid]);

	const currentProfileState = //Controlla che uid dell'autenticazione e uid dallo snap corrispondano
		profileState?.uid === uid ? profileState : null;
	const loading =
		!authReady || (user !== null && currentProfileState === null);
	const profile =
		currentProfileState?.status === "ready"
			? currentProfileState.profile
			: null;
	const error =
		currentProfileState?.status === "error" ||
		currentProfileState?.status === "missing";

	return (
		<AuthContext.Provider
			value={{
				user,
				profile,
				loading,
				error,
			}}
		>
			{children}
		</AuthContext.Provider>
	);
}
