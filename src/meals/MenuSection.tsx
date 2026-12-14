import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MealsScreen } from "./MealsScreen";
import { PendingMeals } from "./PendingMeals";

export default function MenuSection({
	groupId,
	uid,
}: {
	groupId: string;
	uid: string;
}) {
	return (
		<Tabs defaultValue="pianifica">
			<TabsList>
				<TabsTrigger value="pianifica">Pianifica</TabsTrigger>
				<TabsTrigger value="conferma">Conferma</TabsTrigger>
			</TabsList>

			<TabsContent value="pianifica">
				<MealsScreen groupId={groupId} />
			</TabsContent>
			<TabsContent value="conferma">
				<PendingMeals groupId={groupId} uid={uid} />
			</TabsContent>
		</Tabs>
	);
}
