import type { UnitMeasures } from "@/types/model";
import { ReceiptError, type ReceiptErrorCode } from "./receiptService";
import { buildReview, type ReviewRow } from "./review";
import { useEffect, useRef, useState } from "react";
import { readReceipt } from "./receiptAI";
import { loadAliases } from "./aliasService";

type ReceiptState = 
	| {status:'idle'}
	| {status:'reading'}
	| {status:'review', rows:ReviewRow[], discardedCount:number, malformed:number}
	| {status:'error', code:ReceiptErrorCode | 'unknown'}

export function useReceiptFlow(groupId:string, catalog:Map<string, {name:string, unit:UnitMeasures, typicalPack?:number}>){
	const [state, setState] = useState<ReceiptState>({status:'idle'})
	const requestId = useRef(0) //Id della lettura dello scontrino

	useEffect(()=>()=>{requestId.current++}, [])
	async function start(file:File){
		const id = ++requestId.current
		setState({status:'reading'})
		const catalogForPrompt = [...catalog].map(([id,i])=>({id, name:i.name, unit:i.unit, typicalPack:i.typicalPack}))
		try {
			const [reading, aliases] = await Promise.all([readReceipt(file, catalogForPrompt), loadAliases(groupId)])
			if(id !== requestId.current) return //La richiesta è stata annullata 
			const review = buildReview(reading.rows, catalog, aliases)
			setState({status:'review', rows:review.rows, discardedCount:review.discardedCount, malformed:reading.malformed})
		} catch (e){
			if(id !== requestId.current) return //La richiesta è stata annullata 
			setState({status:'error', code:(e instanceof ReceiptError ? e.code : 'unknown')})
		}
	}
	function cancel(){
		requestId.current++ //Invalida la richiesta in corso 
		setState({status:'idle'})
	}
	return {state, start, cancel} 
}