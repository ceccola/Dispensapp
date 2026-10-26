//Funzioni per determinare il messaggio di errore da mostrare all'utente
export default function messaggioErrore(err:unknown):string{
	if(err instanceof Error){
		switch(err.message){
			case "empty-gName": return "Il nome deve avere almeno 1 carattere";
			case "not-authenticated": return "Devi essere autenticato per accedere ai gruppi";
			case "firestore-update-failed": return "Gruppo non esistente o accesso negato";
			case "name-too-long": return "Nome troppo lungo"
			case "invalid-gId": return "Codice gruppo malformato";
			case "update-failed": return "Richiesta rifiutata";
		}		
	}
		return "Errore imprevisto";
}