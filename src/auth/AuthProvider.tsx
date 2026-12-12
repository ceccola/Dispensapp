import { useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../firebase"; // adatta il percorso al tuo
import {
  AuthContext,
  type ProfileStatus,
  type UserProfile,
} from "./AuthContext";

//Provider per il contesto di autenticazione

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null); //Profilo dell'utente
  const [authReady, setAuthReady] = useState(false); 
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileStatus, setProfileStatus] =
    useState<ProfileStatus>("loading");

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
  }, []);

  const uid = user?.uid;

  useEffect(() => {
    // Evita di mostrare i dati del profilo precedente al cambio di utente.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfile(null);
    setProfileStatus("loading");
    if (!uid) return;
    return onSnapshot(
      doc(db, "users", uid),
      {includeMetadataChanges: true},
      (snap) => {
        if(snap.metadata.hasPendingWrites){return}
        if (!snap.exists()) {
          setProfile(null);
          setProfileStatus("missing");
          return;
        }
        setProfile(snap.data() as UserProfile);
        setProfileStatus("ready");
      },
      (err) => {
        console.error(err);
        setProfileStatus("error");
      }
    );
  }, [uid]);

  const loading =
    !authReady || (user !== null && profileStatus === "loading");
  const error = profileStatus === "error";

  return (
    <AuthContext.Provider
      value={{ user, profile, profileStatus, loading, error }}
    >
      {children}
    </AuthContext.Provider>
  );
}
