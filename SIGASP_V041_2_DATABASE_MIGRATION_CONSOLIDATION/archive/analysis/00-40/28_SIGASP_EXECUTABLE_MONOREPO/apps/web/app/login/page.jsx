"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {saveSession} from "../../lib/session";

export default function LoginPage(){
 const [username,setUsername]=useState("");const [password,setPassword]=useState("");
 const [message,setMessage]=useState("");const router=useRouter();
 async function login(e){
  e.preventDefault();setMessage("");
  try{
   const r=await fetch(`${process.env.NEXT_PUBLIC_API_URL||"http://localhost:8000"}/api/v1/auth/login`,{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password})
   });
   if(!r.ok) throw new Error("AUTH");
   const data=await r.json();saveSession(data.accessToken,data.refreshToken);router.push("/");
  }catch(_){setMessage("Authentification refusée");}
 }
 return <main><h1>Connexion SIGASP</h1><form onSubmit={login}>
  <input required value={username} onChange={e=>setUsername(e.target.value)} placeholder="Utilisateur"/>
  <input required type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mot de passe"/>
  <button>Se connecter</button></form><p>{message}</p></main>;
}
