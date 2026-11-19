export function createApiClient(baseUrl,getToken=async()=>null){
 async function request(path,options={}){
  const token=await getToken();
  const headers={"Content-Type":"application/json",...(options.headers||{})};
  if(token) headers.Authorization=`Bearer ${token}`;
  const r=await fetch(`${baseUrl}${path}`,{...options,headers});
  if(!r.ok) throw new Error(`SIGASP API ${r.status}`);
  return r.status===204?null:r.json();
 }
 return {health:()=>request("/health")};
}
