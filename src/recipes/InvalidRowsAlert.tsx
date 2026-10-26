import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { describeInvalidRows } from "./describeInvalidRows"

export function InvalidRowsAlert ({rows, getName, showSaveWarning = false}:
	{rows:unknown[], getName:(id:string)=>string, showSaveWarning?:boolean}){
	
	if(rows.length === 0) return null
	return(
		<Alert variant='destructive'>
			<AlertTitle>Righe non valide</AlertTitle>
			<AlertDescription>
				<ul className="list-disc pl-4">
					{rows.map((row)=>(<li>{describeInvalidRows(row, getName)}</li>))}
				</ul>
				{showSaveWarning && <p className="text-destructive">Salvando, queste righe verranno rimosse</p>}
			</AlertDescription>

		</Alert>
	)
}