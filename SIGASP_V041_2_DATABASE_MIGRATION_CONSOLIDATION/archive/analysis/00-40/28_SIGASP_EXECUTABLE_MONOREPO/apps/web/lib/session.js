const ACCESS="sigasp_access_token";
const REFRESH="sigasp_refresh_token";
export function saveSession(accessToken,refreshToken){
 if(typeof window!=="undefined"){
  sessionStorage.setItem(ACCESS,accessToken);
  sessionStorage.setItem(REFRESH,refreshToken);
 }
}
export function getToken(){return typeof window==="undefined"?null:sessionStorage.getItem(ACCESS);}
export function getRefreshToken(){return typeof window==="undefined"?null:sessionStorage.getItem(REFRESH);}
export function clearToken(){if(typeof window!=="undefined"){sessionStorage.removeItem(ACCESS);sessionStorage.removeItem(REFRESH);}}
