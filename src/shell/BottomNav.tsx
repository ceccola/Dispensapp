import {BookOpen, CalendarDays, Package, Settings, ShoppingCart } from "lucide-react";
import { NavLink } from "react-router-dom";


const tabs = [
	{to:'/pantry', label:'Dispensa', icon:Package},
	{to:'/menu', label:'Menu', icon:CalendarDays},
	{to:'/shopping', label:'Spesa', icon:ShoppingCart}, 
	{to:'/recipes', label:'Ricette', icon:BookOpen},
	{to:'/settings', label:'Impostazioni', icon:Settings}, 
] 

export function BottomNav(){
	return (
		<nav className="fixed bottom-0 left-1/2 w-full max-w-md -translate-x-1/2 border-t bg-background pb-[env(safe-area-inset-bottom)]">
			<ul className="flex">
				{tabs.map(({to, label, icon:TabIcon})=>(
					<li key={to} className="flex-1">
						<NavLink 
						  to={to} 
						  className={({isActive})=> `flex flex-col items-center gap-1 py-2 text-xs ${isActive? 'text-primary' : 'text-muted-foreground'}`}
						>
							<TabIcon className="h-5 w-5"/>
							{label}
						</NavLink>
					</li>
				))}
			</ul>
		</nav>
	)
}