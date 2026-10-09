import {type SubmitEvent, useState} from "react";
import {login, register} from "../auth/authService";
import messaggioErrore from "../auth/authError";
function AuthPage(){
	const [mode, setMode] = useState<"login" | "register">("login");
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);


	async function handleSubmit(e:SubmitEvent<HTMLFormElement>){
		e.preventDefault(); //Evita il ricaricamento della pagina
		setError(""); //Resetta l'errore
		setLoading(true); //Imposta lo stato di caricamento a true
		try{
			if(mode === "login"){
				await login(email.trim(), password);
			}else{
				await register(name.trim(), email.trim(), password);
			}
		}catch(err){
			setError(messaggioErrore(err));
		}
		finally {setLoading(false);} //Imposta lo stato di caricamento a false}
	}

	return (
		<form onSubmit={handleSubmit}>
			<h1> {mode === "login" ? "Accedi" : "Registrati"} </h1>
			{mode === "register" && (
				<input 
					name = "name"
					placeholder = "Nome"
					type = "text"
					value = {name}
					autoComplete = "name"
					required
					onChange = {(e)=> setName(e.target.value)}
				/>
			)}
			<input
				name = "email"
				placeholder = "Email"
				type = "email"
				value = {email}
				autoComplete = "email"
				required
				onChange = {(e)=> setEmail(e.target.value)}
			/>
			<input 
				name = "password"
				placeholder = "Password"
				type="password"
				value = {password}
				autoComplete = {mode === "login" ? "current-password": "new-password"}
				required
				
				onChange = {(e)=> setPassword(e.target.value)}
			/>
			<button type="submit" disabled = {loading}> 
				{mode === "login" ? "Accedi" : "Registrati"}
			</button>
			{error && <p style={{color:"red"}} role="alert">{error}</p>}
			<p>
				{mode === "login" ? "Non hai un account?" : " Hai già un account?"}
				<button type="button" disabled={loading} onClick={()=> {setMode(mode === "login" ? "register" : "login"); setError("")}}>
					{mode === "login" ? "Registrati" : "Accedi"}
				</button>
			</p>
		</form>
	)

}
	
export default AuthPage;