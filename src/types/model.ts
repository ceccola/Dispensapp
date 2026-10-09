import type {Timestamp} from "firebase/firestore"

export interface UserDoc { //Rappresenta un utente in firestore
	name:string;
	groupId:string | null;
	createdAt: Timestamp;
}
export interface GroupDoc{ //Rappresenta un gruppo in firestore
	name:string;
	joinCode:string; 
	createdAt: Timestamp;
	shoppingDay:"monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
}
export interface MemberDoc{
	role:"admin" | "member";
	joinedAt: Timestamp;
	joinCode?:string;
}
export interface JoinCodeDoc{ //Rappresenta un codice di invito in firestore
	groupId:string;
}