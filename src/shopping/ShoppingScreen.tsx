import { useGroup } from "@/groups/useGroup";
import { ShoppingSkeleton } from "./ShoppingSkeleton";
import { WeekDayPicker } from "./WeekDayPicker";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/firebase";
import { ShoppingContent } from "./ShoppingContent";

export default function ShoppingScreen({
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
      <div className="rounded-md border p-2">
        <p role="alert" className="text-destructive">
          Errore nel recupero dei dati del gruppo
        </p>
      </div>
      
    );
  if (group.status === "none")
    return (
      <div className="rounded-md border p-2">
        <p role="alert" className="text-destructive">
          Crea o entra prima in un gruppo
        </p>
      </div>
    );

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
