export type ReceiptErrorCode = 
	| 'invalid-image'
	| 'no-image'
	| 'ai-error'
	| 'invalid-response'
	| 'invalid-json'
	| 'offline'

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
		'ai-error':'Errore nella risposta AI, ritenta', 
		'invalid-response': "Errore nell'estrazione dei dati, ritenta", 
		'offline': 'Connettiti alla rete e riprova', 
		'invalid-json':'Errore nella risposta, ritenta',
	}
	return messages[code]
}