import { Outlet } from "react-router-dom";
import { AppNav } from "./AppNav";

export function AppShell() {
  return (
    <div className="min-h-dvh md:flex">
      <AppNav />
      <main className="min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
        <div className="mx-auto w-full max-w-md md:max-w-2xl lg:max-w-4xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}