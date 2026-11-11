import { BookOpen, CalendarDays, Package, Settings, ShoppingCart } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

const tabs = [
  { to: "/pantry", label: "Dispensa", icon: Package },
  { to: "/menu", label: "Menu", icon: CalendarDays },
  { to: "/shopping", label: "Spesa", icon: ShoppingCart },
  { to: "/recipes", label: "Ricette", icon: BookOpen },
  { to: "/settings", label: "Impostazioni", icon: Settings },
];

export function AppNav() {
  return (
    <nav
      aria-label="Navigazione principale"
      className="fixed inset-x-0 bottom-0 z-10 border-t bg-background pb-[env(safe-area-inset-bottom)]
                 md:sticky md:inset-x-auto md:bottom-auto md:top-0 md:h-dvh md:w-56 md:shrink-0 md:border-r md:border-t-0 md:p-3 md:pb-3"
    >
      <ul className="mx-auto flex max-w-md md:max-w-none md:flex-col md:gap-1">
        {tabs.map(({ to, label, icon: TabIcon }) => (
          <li key={to} className="flex-1 md:flex-none">
            <NavLink
              to={to}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center gap-1 py-2 text-xs transition-colors",
                  "md:flex-row md:gap-3 md:rounded-md md:px-3 md:text-sm",
                  isActive ? "text-primary md:bg-accent" : "text-muted-foreground",
                )
              }
            >
              <TabIcon className="h-5 w-5" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}