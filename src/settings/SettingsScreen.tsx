import { Button } from "@/components/ui/button";

export function SettingsScreen({logout}: {logout:()=>void}){
	return (
		<Button variant='destructive' onClick={logout}>Esci</Button>
	)
}