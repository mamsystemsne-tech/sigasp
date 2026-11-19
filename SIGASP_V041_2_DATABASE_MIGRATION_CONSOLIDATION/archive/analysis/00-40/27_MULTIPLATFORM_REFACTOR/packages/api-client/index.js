export function createApiClient(baseUrl, getToken=async()=>null){
 async function request(path,options={}){
  const token=await getToken();
  const headers={"Content-Type":"application/json",...(options.headers||{})};
  if(token) headers.Authorization=`Bearer ${token}`;
  const response=await fetch(`${baseUrl}${path}`,{...options,headers});
  if(!response.ok) throw new Error(`SIGASP API ${response.status}`);
  return response.status===204?null:response.json();
 }
 return {
  health:()=>request("/health"),
  items:()=>request("/items"),
  purchaseRequests:()=>request("/purchase-requests")
 };
}
