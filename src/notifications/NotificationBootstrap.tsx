import { useEffect } from "react";
import { refreshRegistration } from "./notifications";

export function NotificationsBootstrap({ uid }: { uid: string }) {
  useEffect(() => {
    refreshRegistration(uid).catch(console.error);
  }, [uid]);
  return null;
}