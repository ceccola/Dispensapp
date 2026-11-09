import { useAuth } from './auth/useAuth.ts'
import { logout } from './auth/authService.ts'
import  AuthPage  from './pages/AuthPage.tsx'
import { GroupSetup } from './groups/GroupSetup.tsx'
import { GroupProviders } from './shell/GroupProviders.tsx'
import { PantryScreen } from './pantry/PantryScreen.tsx'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppShell } from './shell/AppShell.tsx'
import { SettingsScreen } from './settings/SettingsScreen.tsx'
import { RecipeScreen } from './recipes/RecipeScreen.tsx'
import { MenuSection } from './meals/MenuSection.tsx'
import { ShoppingScreen } from './shopping/ShoppingScreen.tsx'
export function AuthGate(){
	const {user, profile, loading, error} = useAuth();
    if(error) return <p> Errore di caricamento. <button onClick={()=>logout()}>Esci</button></p>;
    if(loading) return <p>Caricamento<button onClick={()=>logout()}>Esci</button></p>;
    if(!user) return <AuthPage />;
    if(!profile?.groupId) return <> <GroupSetup uid={user.uid} /> <button onClick={()=>logout()}>Esci</button></>;
    return (
        <GroupProviders groupId={profile.groupId}>
             <BrowserRouter>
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
            </BrowserRouter>
        </GroupProviders>

    )
}