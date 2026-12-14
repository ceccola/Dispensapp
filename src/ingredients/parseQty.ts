export function parseQty (s:string):number | null {
	const trimmed = s.trim(); 
	if(trimmed === '') return null; 
	trimmed.replace(',', '.'); 
	const number = Number(trimmed); 
	if(!Number.isFinite(number) || number <= 0) return null; 
	return number;
}