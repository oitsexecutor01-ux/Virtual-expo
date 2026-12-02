export const API=import.meta.env.VITE_API_URL||'';
export type Account={id:string;email:string;fullName:string;visitorType:string;mobile:string;organization:string;city:string;interests:string[];promotionalConsent:boolean;passId:string;createdAt:string;accountTypes:string[];emailVerified:boolean;isAdmin:boolean};
export class ApiError extends Error{status:number;fields:Record<string,string>;code?:string;constructor(message:string,status:number,fields:Record<string,string>={},code?:string){super(message);this.status=status;this.fields=fields;this.code=code;}}
let token='';
let tokenRequest:Promise<string>|undefined;
async function parseJson(response:Response){const text=await response.text();if(!text)return {};try{return JSON.parse(text);}catch{return {};}}
export async function csrf():Promise<string>{
 if(token)return token;
 if(!tokenRequest)tokenRequest=(async()=>{
  const response=await fetch(`${API}/api/auth/csrf`,{credentials:'include',signal:AbortSignal.timeout(15000)});
  const data=await parseJson(response);
  if(!response.ok||typeof data.csrfToken!=='string'||!data.csrfToken)throw new ApiError(data.error||'Unable to reach the server. Please make sure the backend API is running.',response.status);
  token=data.csrfToken;return token;
 })().finally(()=>{tokenRequest=undefined;});
 return tokenRequest;
}
function expired(status:number,data:{code?:string}){return status===403&&data.code==='CSRF_EXPIRED';}
export async function api<T=any>(path:string,method='GET',body?:unknown):Promise<T>{
 for(let attempt=0;attempt<2;attempt++){
  const security=method==='GET'?'':await csrf();
  const response=await fetch(`${API}/api${path}`,{method,credentials:'include',headers:{...(body?{'Content-Type':'application/json'}:{}),...(security?{'X-CSRF-Token':security}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
  if(response.status===204)return undefined as T;
  const data=await parseJson(response);
  if(!response.ok){
   if(expired(response.status,data)){if(token===security)token='';if(attempt===0&&method!=='GET')continue;}
   throw new ApiError(data.error||(response.status>=500?'Server error. Please make sure the backend API is running.':'Request failed. Please try again.'),response.status,data.fields,data.code);
  }
  return data;
 }
 throw new Error('Security token could not be refreshed. Please try again.');
}
export const assetUrl=(id:string)=>`${API}/api/uploads/${id}`;
export async function uploadFile(kind:string,file:File,onProgress:(n:number)=>void):Promise<string>{
 for(let attempt=0;attempt<2;attempt++){
  const security=await csrf();
  try{return await new Promise<string>((resolve,reject)=>{
   const xhr=new XMLHttpRequest();xhr.open('POST',`${API}/api/uploads/${kind}`);xhr.withCredentials=true;xhr.timeout=60000;xhr.setRequestHeader('X-CSRF-Token',security);
   xhr.upload.onprogress=e=>{if(e.lengthComputable)onProgress(Math.round(e.loaded/e.total*100));};
   xhr.onerror=()=>reject(new Error('Upload connection failed. Your draft is preserved.'));
   xhr.ontimeout=()=>reject(new Error('Upload timed out. Please try again.'));
   xhr.onload=()=>{let data;try{data=JSON.parse(xhr.responseText);}catch{return reject(new Error('Upload response could not be read.'));}if(xhr.status>=200&&xhr.status<300)resolve(data.upload.id);else reject(new ApiError(data.error||'Upload failed.',xhr.status,data.fields,data.code));};
   const form=new FormData();form.append('file',file);xhr.send(form);
  });}catch(e){
   if(e instanceof ApiError&&expired(e.status,e)){if(token===security)token='';if(attempt===0){onProgress(0);continue;}}
   throw e;
  }
 }
 throw new Error('Security token could not be refreshed. Please try again.');
}
