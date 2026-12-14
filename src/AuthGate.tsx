import { useAuth } from './auth/useAuth.ts'
import { logout } from './auth/authService.ts'
import  AuthPage  from './pages/AuthPage.tsx'
import { GroupSetup } from './groups/GroupSetup.tsx'
import { GroupProviders } from './shell/GroupProviders.tsx'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppShell } from './shell/AppShell.tsx'
import { NotificationsBootstrap } from './notifications/NotificationBootstrap.tsx'
import { LoaderCircle } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'

const PantryScreen = lazy(()=>import('./pantry/PantryScreen'))
const MenuSection = lazy(()=>import('./meals/MenuSection'))
const ShoppingScreen = lazy(()=> import('./shopping/ShoppingScreen.tsx'))
const RecipeScreen = lazy(()=>import('./recipes/RecipeScreen'))
const SettingsScreen = lazy(()=>import('./settings/SettingsScreen'))

export function AuthGate(){
	const {user, profile, profileStatus, loading, error} = useAuth();
    const [holdLoader, setHoldLoader] = useState(true)
    useEffect(()=>{
        const timer = setTimeout(() => {
            setHoldLoader(false)
        }, 500);
        return ()=> clearTimeout(timer)
    }, [])
    if(error) return <p> Errore di caricamento. <button onClick={()=>logout()}>Esci</button></p>;
    if(loading || holdLoader) return (
        <main className="flex min-h-dvh items-center justify-center bg-background p-6">
            <div
                className="flex w-full max-w-xs flex-col items-center gap-4 rounded-2xl border bg-card px-8 py-10 text-center shadow-sm"
                role="status"
                aria-live="polite"
                aria-busy="true"
            >
                <img
                    src="/pwa-192x192.png"
                    alt=""
                    className="size-20 rounded-2xl"
                />
                <div className="space-y-2">
                    <p className="text-lg font-semibold">Dispensa Familiare</p>
                    <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                        <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />
                        <span>Caricamento…</span>
                    </div>
                </div>
            </div>
        </main>
    );
    if(!user) return <AuthPage />;
    if(profileStatus === "missing") return (
        <div className='rounded.md border p-2'>
            <p>Il profilo associato a questo account non esiste. 
                <button onClick={()=>logout()}>Esci</button>
            </p>
        </div>
    )
    if(!profile?.groupId) return <> <GroupSetup uid={user.uid} /> <button onClick={()=>logout()}>Esci</button></>;
    return (
        <GroupProviders groupId={profile.groupId}>
            <NotificationsBootstrap uid={user.uid}/>
             <BrowserRouter>
             <Suspense fallback={<LoaderCircle className='size-4 motion-safe:animate-spin' aria-hidden='true'/>}>
                <Routes>
                    <Route element={<AppShell/>}>
                        <Route index element={<Navigate to='/pantry' replace/>}/>
                        <Route path='/pantry' element={<PantryScreen groupId={profile.groupId}/>}/>
                        <Route path='/menu' element={<MenuSection groupId={profile.groupId} uid={user.uid}/>}/>
                        <Route path='/shopping' element={<ShoppingScreen groupId={profile.groupId} uid={user.uid}/>} />
                        <Route path='/recipes' element={<RecipeScreen groupId={profile.groupId}/>} />
                        <Route path='/settings' element={<SettingsScreen groupId={profile.groupId} user={user} logout={logout} />}/>
                        <Route path='*' element={<Navigate to='/pantry' replace/>}/>
                    </Route>
                </Routes>
             </Suspense>
                 
            </BrowserRouter>
        </GroupProviders>

    )
}