import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { weekDay } from "@/types/model";
import { useState } from "react";

const GIORNI = ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"];
const ordine = [1, 2, 3, 4, 5, 6, 0];
export function WeekDayPicker({
	onPick,
}: {
	onPick: (d: weekDay) => Promise<void>;
}) {
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [dayId, setDayId] = useState<weekDay | null>(null);
	
	async function handleSave() {
		setError(null);
		if (dayId === null) {
			setError("Scegli prima un giorno");
			return;
		}
		setSaving(true);
		try {
			await onPick(dayId);
		} catch {
			setError("Errore nella conferma, ritenta");
		} finally {
			setSaving(false);
		}
	}

	return (
		<div className="flex h-full flex-col items-center justify-center gap-4 p-4">
			<p>In che giorno fate la spesa?</p>
			<ToggleGroup
				value={dayId === null ? [] : [String(dayId)]}
				onValueChange={(values) => {
					if (values.length === 0) setDayId(null);
					const selected = values[0];
					if (selected) {
						setDayId(Number(selected) as weekDay);
					}
				}}
			>
				{ordine.map((d) => (
					<ToggleGroupItem key={d} value={String(d)}>
						{GIORNI[d]}
					</ToggleGroupItem>
				))}
			</ToggleGroup>
			<Button onClick={handleSave} disabled={dayId === null || saving}>
				Conferma
			</Button>
			{error && <p className="text-destructive">{error}</p>}
		</div>
	);
}
