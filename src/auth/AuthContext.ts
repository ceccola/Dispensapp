import { createContext } from "react";
import type { User } from "firebase/auth";

//Esportazione interfacce e context creato

export interface UserProfile {
  name: string;
  groupId: string | null;
}

export type ProfileStatus = "loading" | "ready" | "missing" | "error";

export interface AuthValue {
  user: User | null;
  profile: UserProfile | null;
  profileStatus: ProfileStatus;
  loading: boolean;
  error: boolean;
}

export const AuthContext = createContext<AuthValue | undefined>(undefined);