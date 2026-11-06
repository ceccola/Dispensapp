import { db } from "@/firebase";
import type { Group, GroupDoc} from "@/types/model";
import { doc, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";

type GroupValue = 
	| {status:'loading'}
	| {status:'error', error:Error}
	| {status:'none'}
	| {status:'ready', group:Group}

export function useGroup(groupId:string):GroupValue{
	const [group, setGroup] = useState<Group | null | undefined>(undefined)
	const [error, setError] = useState<Error | null>(null)

	useEffect(()=>{
		setGroup(undefined)
		setError(null)

		const unsub = onSnapshot(
			doc(db, 'groups', groupId), 
			(snap)=>{
				if(snap.exists()){
					setGroup({...snap.data() as GroupDoc, id:snap.id})
				} else {
					setGroup(null)
				}
			},
			(err)=>setError(err)
		)
		return unsub
	}, [groupId])

	if(error) return {status:'error', error}
	if(group === undefined) return {status:'none'}
	if(group === null) return {status:'loading'}
	return {status:'ready', group}

}