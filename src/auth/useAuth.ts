import { useContext } from "react";
import { AuthContext } from "./AuthContext";

//Funzione per usare il contesto di autenticazione

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (ctx === undefined) {
    throw new Error("useAuth deve essere usato dentro un AuthProvider");
  }
  return ctx;
}