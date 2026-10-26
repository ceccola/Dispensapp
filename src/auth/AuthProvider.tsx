import { useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../firebase"; // adatta il percorso al tuo
import { AuthContext, type UserProfile } from "./AuthContext";

//Provider per il contesto di autenticazione

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null); //Profilo dell'utente
  const [authReady, setAuthReady] = useState(false); //
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
  }, []);

  const uid = user?.uid;

  useEffect(() => {
    setProfile(null);
    setError(false);
    if (!uid) return;
    return onSnapshot(
      doc(db, "users", uid),
      {includeMetadataChanges: true},
      (snap) => {
        if(snap.metadata.hasPendingWrites){return}
        setProfile(snap.exists() ? (snap.data() as UserProfile) : null)},
      (err) => { console.error(err); setError(true); }
    );
  }, [uid]);

  const loading = !authReady || (user !== null && profile === null);

  return (
    <AuthContext.Provider value={{ user, profile, loading, error }}>
      {children}
    </AuthContext.Provider>
  );
}