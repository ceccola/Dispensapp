import { useState } from 'react'
//import heroImg from './assets/hero.png'
//import reactLogo from './assets/react.svg'
//import viteLogo from './assets/vite.svg'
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

  return (
    <div style={{ padding: 16 }}>
      <button onClick={handleClick}>Attiva notifiche</button>
      {error && <p style={{ color: "red" }}>{error}</p>}
      {token && (
        <textarea readOnly value={token} rows={8} style={{ width: "100%" }} />
      )}
    </div>
  );
}

export default App;