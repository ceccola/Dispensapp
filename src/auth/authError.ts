
//Funzioni per determinare il messaggio di errore da mostrare all'utente

function hasCode(err:unknown): err is {code:string}{
	return typeof err === "object" && err != null && typeof(err as {code?:unknown}).code === "string"
}
export default function messaggioErrore(err:unknown):string{
		if(hasCode(err)){
			switch(err.code){
			case "auth/email-already-in-use": return "Email già in uso";
			case "auth/invalid-email": return "Email non valida";
			case "auth/invalid-credential":
			case "auth/wrong-password": return "Email o password errata";
			case "auth/user-not-found": return "Email o password errata";
			case "auth/weak-password": return "Password troppo debole";
			case "auth/network-request-failed": return "Non sei connesso a internet";
			case "auth/too-many-requests": return "Troppi tentativi, riprova più tardi";
			case "permission-denied": return "Permesso negato";
			}
		}
		console.error(err)
		return "Errore imprevisto";
}