import { useState } from 'react'
import { useAuth } from './auth/useAuth.ts'
import { logout } from './auth/authService.ts'
import  AuthPage  from './pages/AuthPage.tsx'
import './App.css'
import enableNotifications from './notifications.ts'


function App() {
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  
  async function handleClick() {
    setError("");
    try {
      setToken(await enableNotifications());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }
  function renderUserInfo(){
    const {user, profile, loading, error} = useAuth();
    if(error) return <p> Errore di caricamento. <button onClick={()=>logout()}>Esci</button></p>;
    if(loading) return <p>Caricamento</p>;
    if(!user) return <AuthPage />;
    if(!profile?.groupId) return <p>Qui andrà la schermata crea/entra nel gruppo <button onClick={()=>logout()}>Esci</button></p>;
    return <p>Qui andrà l'app</p>; 
  }

  return (
    <div>
      {renderUserInfo()}
      <button onClick={handleClick}>Abilita notifiche</button>
      {token && <p>Token: {token}</p>}
      <p>{error}</p>
    </div>
  )
    
}

export default App;