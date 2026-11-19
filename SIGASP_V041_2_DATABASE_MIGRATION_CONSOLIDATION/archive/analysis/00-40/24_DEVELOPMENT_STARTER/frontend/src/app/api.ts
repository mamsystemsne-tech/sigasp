const API_BASE_URL=import.meta.env.VITE_API_BASE_URL||"http://localhost:8000/api/v1";
export async function apiGet(path:string){
 const r=await fetch(`${API_BASE_URL}${path}`);
 if(!r.ok) throw new Error(`API error ${r.status}`);
 return r.json();
}
