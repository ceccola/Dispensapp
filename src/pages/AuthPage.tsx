import { type SubmitEvent, useState } from "react";
import { login, register } from "../auth/authService";
import messaggioErrore from "../auth/authError";
import { Label } from "../components/ui/label";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/firebase";

function AuthPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState("");

  async function handleReset() {
    setError("");
    setInfo("");
    if (email.trim() === "") {
      setError("Inserisci prima la tua email");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (e) {
      const code = (e as { code?: string }).code;
      // user-not-found non va rivelato: la risposta è la stessa se l'account esiste o no
      if (code !== "auth/user-not-found") {
        setError(
          code === "auth/invalid-email"
            ? "Indirizzo email non valido"
            : code === "auth/too-many-requests"
              ? "Troppi tentativi, riprova tra qualche minuto"
              : code === "auth/network-request-failed"
                ? "Connettiti alla rete e riprova"
                : "Impossibile inviare l'email, riprova",
        );
        return;
      }
    }
    setInfo(
      "Se l'indirizzo è registrato, riceverai un'email con il link per reimpostare la password. Controlla anche lo spam.",
    );
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault(); //Evita il ricaricamento della pagina
    setError(""); //Resetta l'errore
    setLoading(true); //Imposta lo stato di caricamento a true
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password);
      }
    } catch (err) {
      setError(messaggioErrore(err));
    } finally {
      setLoading(false);
    } //Imposta lo stato di caricamento a false}
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-neutral-950 p-4">
      <div className="w-full max-w-sm rounded-2xl p-6 bg-gray-100 dark:bg-neutral-900">
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode == "signup" && (
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input
                id="name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                }}
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
              }}
            />
            {mode === "login" && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="link"
                  className="h-auto p-0 text-sm"
                  disabled={loading}
                  onClick={handleReset}
                >
                  Password dimenticata?
                </Button>
              </div>
            )}
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={loading}>
              {mode === "signup" ? "registrati" : "Accedi"}
            </Button>
          </div>
        </form>
        {error && <p className="text-sm text-red-500">{error}</p>}
		{info && <p role="status" className="mt-4 text-sm text-muted-foreground">{info}</p>}
        <p className="mt-6 text-center text-sm">
          {mode === "signup" ? "Hai già un account?" : "Non hai un account?"}
          <Button
            variant="link"
            onClick={() => {
			  setInfo('')
              setMode(mode === "signup" ? "login" : "signup");
              setError("");
            }}
          >
            {mode === "signup" ? "Accedi" : "Creane uno"}
          </Button>
        </p>
      </div>
    </div>
  );
}

export default AuthPage;
