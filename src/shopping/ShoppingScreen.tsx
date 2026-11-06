import { useGroup } from "@/groups/useGroup";
import { ShoppingSkeleton } from "./ShoppingSkeleton";
import { WeekDayPicker } from "./WeekDayPicker";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/firebase";
import { ShoppingContent } from "./ShoppingContent";

export function ShoppingScreen({
  groupId,
  uid,
}: {
  groupId: string;
  uid: string;
}) {
  const group = useGroup(groupId);

  if (group.status === "loading") return <ShoppingSkeleton />;
  if (group.status === "error")
    return (
      <p role="alert" className="text-destructive">
        Errore nel recupero dei dati del gruppo
      </p>
    );
  if (group.status === "none")
    return <p role="alert">Crea o entra prima in un gruppo</p>;

  const { shoppingDay } = group.group;
  if (shoppingDay === undefined) {
    return (
      <WeekDayPicker
        onPick={(d) =>
          updateDoc(doc(db, "groups", groupId), { shoppingDay: d })
        }
      />
    );
  }
  return <ShoppingContent groupId={groupId} uid={uid} shoppingDay={shoppingDay}/>
}
