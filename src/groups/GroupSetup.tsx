import {useState, type SubmitEvent } from "react";
import {createGroup, joinGroup} from "./groupService";
import messaggioErrore from "./groupError"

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
	
	return(
		<form onSubmit={handleSubmit}>
			{mode == "creating"? 
						<label> Inserisci il nome del gruppo:
							<input 
							type="text" 
							name="groupName" 
							value={name}  
							maxLength={10}
							onChange={(event)=>{setName(event.currentTarget.value)}} 
							required
							/> 
						</label>
				: 
						<label> Inserisci l'ID del gruppo in cui entrare
							<input 
							type="text" 
							name="groupId" 
							value={groupId}  
							onChange={(event)=>{setGroupId(event.currentTarget.value)}} 
							required
							/> 
						</label>
			}
			<button type="submit" disabled={loading}> {mode === "creating"? "Crea" : "Entra"} </button>
			{error && <p style={{color:"red"}} role="alert">{error}</p>}
			<p>
				{mode === "creating" ? "Hai un codice?" : "Non hai un gruppo?"}
				<button type="button" disabled={loading} onClick={()=> {setMode(mode === "creating"?"joining":"creating"); setError("")}}>
					{mode === "creating"? "Entra in un gruppo" : "Crea un gruppo"}
				</button>
			</p>
		</form>
	)
}