import {useState, type SubmitEvent } from "react";
import {createGroup, joinGroup} from "./groupService";
import messaggioErrore from "./groupError"
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function GroupSetup({uid}:{uid:string}){
	const [name, setName] = useState("");
	const [groupId, setGroupId] = useState("");
	const [mode, setMode] = useState<"creating" | "joining">("creating");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");


	async function handleSubmit(event: SubmitEvent){
		event.preventDefault();
		setError("");
		setLoading(true);
		try {
			if(mode == "creating"){
				await createGroup(uid, name);
			} else {
				await joinGroup(uid, groupId);
			}
		} catch (err) {
			setError(messaggioErrore(err));
		} finally {
			setLoading(false);
		}
	}
	
	return (
	<div className="min-h-screen flex items-center justify-center bg-white dark:bg-neutral-950 p-4">
		<div className="w-full max-w-sm rounded-2xl p-6 bg-gray-100 dark:bg-neutral-900">
			<form onSubmit={handleSubmit} className="space-y-4">
				{mode === "creating" ? (
					<div className="space-y-2">
						<Label htmlFor="groupName">Nome del gruppo</Label>
						<Input
							id="groupName" name="groupName" type="text"
							value={name} maxLength={10} required
							onChange={(e) => setName(e.target.value)}
						/>
					</div>
				) : (
					<div className="space-y-2">
						<Label htmlFor="groupId">ID del gruppo</Label>
						<Input
							id="groupId" name="groupId" type="text"
							value={groupId} required
							onChange={(e) => setGroupId(e.target.value)}
						/>
					</div>
				)}
				<div className="flex justify-end">
					<Button type="submit" disabled={loading}>
						{mode === "creating" ? "Crea" : "Entra"}
					</Button>
				</div>
			</form>
			{error && <p role="alert" className="text-sm text-red-500">{error}</p>}
			<p className="mt-6 text-center text-sm">
				{mode === "creating" ? "Hai un codice?" : "Non hai un gruppo?"}
				<Button
					type="button" variant="link" disabled={loading}
					onClick={() => { setMode(mode === "creating" ? "joining" : "creating"); setError("") }}
				>
					{mode === "creating" ? "Entra in un gruppo" : "Crea un gruppo"}
				</Button>
			</p>
		</div>
	</div>
)
}