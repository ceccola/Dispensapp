export type ReceiptErrorCode = 
	| 'invalid-image'
	| 'no-image'
	| 'ai-error'
	| 'invalid-response'
	| 'invalid-json'
	| 'offline'
	| 'permission-denied'
	| 'unauthenticated'
	| 'unavailable'
	| 'deadline-exceeded'
	| 'network-request-failed'
	| 'resource-exhausted'
	| 'too-many-items'
	| 'bought-empty'
	| 'invalid-item'
	| 'confirmation-failed'

export class ReceiptError extends Error{
	code:ReceiptErrorCode
	cause?:unknown
	constructor(code:ReceiptErrorCode, cause?:unknown){
		super(code)
		this.code = code
		this.cause = cause
	}
}
export function receiptServiceErrorMessage(code:ReceiptErrorCode):string{
	const messages:Record<ReceiptErrorCode, string> = {
		'invalid-image': 'Immagine non valida, riprova', 
		'no-image':'Carica prima una foto dello scontrino', 
		'ai-error':'Non è stato possibile leggere lo scontrino. Controlla la connessione e riprova.',
		'invalid-response': "La risposta del servizio non è valida. Riprova con una foto più nitida.",
		'offline': 'Sei offline: connettiti a Internet e riprova.',
		'invalid-json':'Non è stato possibile interpretare la risposta. Riprova.',
		'permission-denied':'Non hai i permessi per registrare la spesa oppure la lista non è più aperta. Verifica di essere nel gruppo corretto.',
		'unauthenticated':'La sessione è scaduta. Accedi di nuovo e riprova.',
		'unavailable':'Connessione non disponibile: la spesa non è stata confermata. Verifica la rete e riprova.',
		'deadline-exceeded':'La richiesta ha impiegato troppo tempo e la spesa non è stata confermata. Verifica la connessione e riprova.',
		'network-request-failed':'Connessione non disponibile: la spesa non è stata confermata. Verifica la rete e riprova.',
		'resource-exhausted':'Lo scontrino contiene troppe modifiche da registrare in una volta. Rimuovi alcune righe e riprova.',
		'too-many-items':'Lo scontrino contiene troppe modifiche da registrare in una volta. Rimuovi alcune righe e riprova.',
		'bought-empty':'Non ci sono righe valide da registrare. Aggiungi almeno un articolo.',
		'invalid-item':'Una o più righe hanno quantità o ingredienti non validi. Controlla la revisione.',
		'confirmation-failed':'Non è stato possibile registrare la spesa. Controlla la connessione e i dati, poi riprova.',
	}
	return messages[code]
}
//Controlla che un codice di errore sia tra quelli previsti
function isReceiptConfirmationErrorCode(code:string):code is ReceiptErrorCode{
	return [
		'permission-denied',
		'unauthenticated',
		'unavailable',
		'deadline-exceeded',
		'network-request-failed',
		'resource-exhausted',
		'too-many-items',
		'bought-empty',
		'invalid-item',
	].includes(code)
}

//Restituisce il testo per l'utente in base al codice dell'errore 
export function receiptConfirmationErrorMessage(error:unknown):string{
	const rawCode =
		typeof error === 'object' &&
		error !== null &&
		'code' in error &&
		typeof error.code === 'string'
			? error.code
			: null
	const code = rawCode?.startsWith('firestore/') //Elimina l'eventuale prefisso 
		? rawCode.slice('firestore/'.length)
		: rawCode
	return code && isReceiptConfirmationErrorCode(code)
		? receiptServiceErrorMessage(code)
		: receiptServiceErrorMessage('confirmation-failed')
}


