function hasIngredientId(x:unknown): x is {ingredientId:string}{
	return typeof x === 'object' && x !== null && 'ingredientId' in x && typeof x.ingredientId === 'string'
}

export function describeInvalidRows(row:unknown, getName:(id:string)=>string){
	if(hasIngredientId(row)){
		return getName(row.ingredientId)
	}
	return 'Riga non leggibile'
}