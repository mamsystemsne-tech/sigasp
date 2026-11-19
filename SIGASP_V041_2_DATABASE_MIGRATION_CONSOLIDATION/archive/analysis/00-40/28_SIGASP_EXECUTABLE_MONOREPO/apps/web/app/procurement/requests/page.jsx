"use client";
import {useState} from "react";
import {api} from "../../../lib/api";

export default function PurchaseRequestsPage(){
 const [requestNo,setRequestNo]=useState("");
 const [itemId,setItemId]=useState("");
 const [quantity,setQuantity]=useState("");
 const [message,setMessage]=useState("");
 async function create(e){
  e.preventDefault();
  try{
   await api("/api/v1/purchase-requests",{method:"POST",body:JSON.stringify({
    requestNo,lines:[{itemId,quantity:Number(quantity)}]
   })});
   setMessage("Demande créée");
  }catch(e){setMessage(e.message);}
 }
 return <main><h1>Demandes d'achat</h1><form onSubmit={create}>
  <input required value={requestNo} onChange={e=>setRequestNo(e.target.value)} placeholder="N° demande"/>
  <input required value={itemId} onChange={e=>setItemId(e.target.value)} placeholder="ID article"/>
  <input required type="number" min="0.0001" value={quantity} onChange={e=>setQuantity(e.target.value)} placeholder="Quantité"/>
  <button>Créer</button>
 </form><p>{message}</p></main>;
}
