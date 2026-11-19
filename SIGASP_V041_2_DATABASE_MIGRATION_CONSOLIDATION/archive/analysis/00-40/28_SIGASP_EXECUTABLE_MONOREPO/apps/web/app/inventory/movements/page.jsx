"use client";
import {useState} from "react";
import {api} from "../../../lib/api";
export default function Movements(){
 const [movementNo,setMovementNo]=useState("");const [itemId,setItemId]=useState("");
 const [quantity,setQuantity]=useState("");const [type,setType]=useState("OUT");const [message,setMessage]=useState("");
 async function submit(e){e.preventDefault();try{
  await api("/api/v1/inventory/movements",{method:"POST",body:JSON.stringify({movementNo,itemId,quantity:Number(quantity),type,method:"FIFO"})});
  setMessage("Mouvement enregistré");
 }catch(e){setMessage(e.message);}}
 return <main><h1>Mouvements de stock</h1><form onSubmit={submit}>
  <select value={type} onChange={e=>setType(e.target.value)}><option>IN</option><option>OUT</option><option>TRANSFER</option><option>ADJUSTMENT</option></select>
  <input value={movementNo} onChange={e=>setMovementNo(e.target.value)} placeholder="N° mouvement"/>
  <input value={itemId} onChange={e=>setItemId(e.target.value)} placeholder="ID article"/>
  <input type="number" value={quantity} onChange={e=>setQuantity(e.target.value)} placeholder="Quantité"/>
  <button>Enregistrer</button></form><p>{message}</p></main>;
}
