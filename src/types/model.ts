import type {Timestamp} from "firebase/firestore"
import type {User} from "firebase/auth"

export type category = 
  		| 'Ortofrutta'
		| 'Carne'
		| 'Pesce'
		| 'Salumi e formaggi'
		| 'Latticini e uova'
		| 'Panetteria'
		| 'Pasta, riso e cereali'
		| 'Conserve e legumi'
		| 'Condimenti e spezie'
		| 'Dolci e colazione'
		| 'Bevande'
		| 'Surgelati'
//Giorno della settimana (0 = domenica)	
export type weekDay = 0 | 1 | 2 | 3 | 4 | 5 | 6
//Unità di misura ammesse
export type UnitMeasures = 'g' | 'ml' | 'pz' 

export interface UserDoc { //Rappresenta un utente in firestore
	name:string;
	groupId:string | null;
	createdAt: Timestamp;
}
export interface GroupDoc{ //Rappresenta un gruppo in firestore
	name:string; 
	createdBy: User;
	createdAt: Timestamp;
	shoppingDay?:weekDay
}
export interface Group extends GroupDoc{
	id:string
}
export interface ItemDoc{ //Rappresenta un item del catalogo globale
	name:string, 
	unit:UnitMeasures
	category: category
	confezioneTipica:number
}
//------------------------------------RICETTE DEL GRUPPO
export interface RecipeIngredient{ //Rappresenta l'ingrediente della ricetta
	ingredientId:string
	qty:number
}
export interface RecipeDoc{ // Ricetta di un gruppo
	name:string
	ingredients:RecipeIngredient[]
	archived:boolean
}
export interface Recipe extends RecipeDoc {
	id:string
	invalidRows?:unknown[]
}
//---------------------------------
export interface GroupIngredientDoc { //Item personalizzato del gruppo
	name:string 
	unit: UnitMeasures
	category: category
	typicalPack?:number
	archived:boolean
}
export type IngredientInfo = { //Tipo degli ingredienti per rappresentazione nel server
	name:string 
	unit: UnitMeasures
	category: category
	typicalPack?:number
	archived?:boolean
	unknown?:boolean //Flag per indicare un elemento non trovato
}

export interface PantryDoc {
	qty:number
	minThreshold?:number
}
export interface PantryItem extends PantryDoc {
	ingredientId:string
}
//---------------------------------PASTI
//Stato di un pasto
export type MealStatus = 'planned' | 'confirmed'
//Documento che rappresenta un pasto in firebase
export interface MealDoc {
	recipeId:string
	status:MealStatus 
	consumed?:RecipeIngredient[]
	confirmedBy?:string
	confirmedAt?:Timestamp
}
export interface Meal extends MealDoc {id:string, invalidConsumed?:unknown[]}
//---------------------------------LISTA SPESA
export type ShoppingListStatus = 'open' | 'confirmed'

export interface ShoppingListDoc { 
	status:ShoppingListStatus
	createdBy:string 
	createdAt:Timestamp 
	confirmedBy?:string
	confirmedAt?:Timestamp
}
export interface ShoppingList extends ShoppingListDoc{
	id:string
}
export interface ShoppingItemDoc {
	qty:number 
	checked:boolean
}
export interface ShoppingItem extends ShoppingItemDoc{
	id:string
}