import {getToken} from "./session";
const BASE=process.env.NEXT_PUBLIC_API_URL||"http://localhost:8000";
export async function api(path,options={}){
 const token=getToken();
 const headers={"Content-Type":"application/json",...(options.headers||{})};
 if(token) headers.Authorization=`Bearer ${token}`;
 const response=await fetch(`${BASE}${path}`,{...options,headers});
 if(!response.ok) throw new Error(`API ${response.status}`);
 return response.status===204?null:response.json();
}
