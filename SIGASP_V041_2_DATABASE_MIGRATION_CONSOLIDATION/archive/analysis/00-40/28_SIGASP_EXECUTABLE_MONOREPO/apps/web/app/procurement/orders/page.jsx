"use client";
import {useState} from "react";
import {api} from "../../../lib/api";
export default function Orders(){
 const [requestId,setRequestId]=useState(""); const [supplierId,setSupplierId]=useState("");
 const [orderNo,setOrderNo]=useState(""); const [message,setMessage]=useState("");
 async function submit(e){e.preventDefault();try{
  await api("/api/v1/purchase-orders/from-request",{method:"POST",body:JSON.stringify({requestId,supplierId,orderNo})});
  setMessage("Commande créée");
 }catch(e){setMessage(e.message);}}
 return <main><h1>Commandes</h1><form onSubmit={submit}>
  <input value={requestId} onChange={e=>setRequestId(e.target.value)} placeholder="ID demande"/>
  <input value={supplierId} onChange={e=>setSupplierId(e.target.value)} placeholder="ID fournisseur"/>
  <input value={orderNo} onChange={e=>setOrderNo(e.target.value)} placeholder="N° commande"/>
  <button>Créer</button></form><p>{message}</p></main>;
}
