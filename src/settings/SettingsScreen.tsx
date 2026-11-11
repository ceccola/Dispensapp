import type { User } from "firebase/auth";
import { CalendarDays, LogOut, UsersRound, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useGroup } from "@/groups/useGroup";
import type { weekDay } from "@/types/model";
import { NotificationsSettings } from "./NotificationsSettings";

const weekDayNames: Record<weekDay, string> = {
  0: "Domenica",
  1: "Lunedì",
  2: "Martedì",
  3: "Mercoledì",
  4: "Giovedì",
  5: "Venerdì",
  6: "Sabato",
};

export function SettingsScreen({
  groupId,
  user,
  logout,
}: {
  groupId: string;
  user: User;
  logout: () => void;
}) {
  const group = useGroup(groupId);
  const displayName =
    user.displayName || user.email?.split("@")[0] || "Utente";

  return (
    <div className="space-y-4 p-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Impostazioni</h1>
        <p className="text-sm text-muted-foreground">
          Gestisci il tuo account e le informazioni del gruppo.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserRound className="size-4 text-primary" />
            Il tuo account
          </CardTitle>
          <CardDescription>I dati del profilo attualmente connesso.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            <div className="space-y-1">
                <p className="text-sm text-muted-foreground font-bold">Nome</p>
                <p className="select-all break-all rounded-md bg-muted px-3 py-2 font-mono text-sm ">
                  {displayName}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground font-bold">E-mail</p>
                <p className="select-all break-all rounded-md bg-muted px-3 py-2 font-mono text-sm">
                  {user.email ?? "Email non disponibile"}
                </p>
              </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UsersRound className="size-4 text-primary" />
            Il tuo gruppo
          </CardTitle>
        </CardHeader>
        <CardContent>
          {group.status === "loading" && (
            <p className="text-sm text-muted-foreground">Caricamento gruppo...</p>
          )}
          {group.status === "error" && (
            <p role="alert" className="text-sm text-destructive">
              Impossibile caricare le informazioni del gruppo.
            </p>
          )}
          {group.status === "none" && (
            <p className="text-sm text-muted-foreground">
              Nessun gruppo disponibile.
            </p>
          )}
          {group.status === "ready" && (
            <div className="space-y-3">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground font-bold">Nome del gruppo</p>
                <p className="select-all break-all rounded-md bg-muted px-3 py-2 font-mono text-sm">
                  {group.group.name}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground font-bold">ID del gruppo</p>
                <p className="select-all break-all rounded-md bg-muted px-3 py-2 font-mono text-sm">
                  {groupId}
                </p>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CalendarDays className="size-4" />
                <span>
                  Giorno della spesa:{" "}
                  {group.group.shoppingDay === undefined
                    ? "non impostato"
                    : weekDayNames[group.group.shoppingDay]}
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <NotificationsSettings uid={user.uid} />

      <Button
        variant="destructive"
        className="w-full"
        onClick={logout}
      >
        <LogOut className="size-4" />
        Esci dall&apos;account
      </Button>
    </div>
  );
}
