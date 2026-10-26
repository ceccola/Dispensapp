
import './App.css'
import { AuthGate } from './AuthGate.tsx';
import { Toaster } from './components/ui/sonner.tsx';

function App() {
  return (
    <div>
      <Toaster/>
      <AuthGate />
    </div>
  )
}
export default App;