import { createContext } from "react";
import type { User } from "firebase/auth";

//Esportazione interfacce e context creato

export interface UserProfile {
  name: string;
  groupId: string | null;
}
export type UserProfileValue =
  | {status:'error', uid:string, error:Error}
  | {status:'missing', uid:string}
  | {status:'ready', uid:string, profile:UserProfile}

export interface AuthValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  error: boolean;
}

export const AuthContext = createContext<AuthValue | undefined>(undefined);