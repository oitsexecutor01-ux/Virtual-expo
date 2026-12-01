import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {v2 as cloudinaryApi} from 'cloudinary';

export function localStorage(root){
 const directory=path.resolve(root);
 const localName=name=>{if(typeof name!=='string'||name!==path.basename(name)||name.includes(':'))throw new Error('Invalid local storage key.');return name;};
 return {
  async put(buffer,extension){await fs.mkdir(directory,{recursive:true,mode:0o700});const name=`${randomUUID()}.${extension}`;await fs.writeFile(path.join(directory,name),buffer,{flag:'wx',mode:0o600});return name;},
  async read(name){return fs.readFile(path.join(directory,localName(name)));},
  async remove(name){await fs.unlink(path.join(directory,localName(name))).catch(e=>{if(e.code!=='ENOENT')throw e;});},
  async ready(){try{await fs.mkdir(directory,{recursive:true,mode:0o700});const probe=path.join(directory,`.probe-${randomUUID()}`);await fs.writeFile(probe,'storage probe',{flag:'wx',mode:0o600});await fs.unlink(probe);return true;}catch{return false;}}
 };
}

// Raw authenticated assets preserve the original bytes, including PDFs. The API
// proxies reads after its existing ownership/approval checks; signed URLs stay server-side.
export function cloudinaryStorage(credentials,{client=cloudinaryApi,fetchFile=fetch,now=Date.now}={}){
 const options={...credentials,resource_type:'raw',type:'authenticated',timeout:15000};
 const publicId=name=>{if(!/^cloudinary:virtual-expo\/[a-f0-9-]{36}\.(jpg|png|webp|pdf)$/.test(name))throw new Error('Invalid Cloudinary storage key.');return name.slice('cloudinary:'.length);};
 let checkedAt=-Infinity,available=false,pending;
 return {
  async put(buffer,extension){
   if(!['jpg','png','webp','pdf'].includes(extension))throw new Error('Unsupported storage extension.');
   const id=`virtual-expo/${randomUUID()}.${extension}`;
   const result=await new Promise((resolve,reject)=>{const stream=client.uploader.upload_stream({...options,public_id:id,overwrite:false},(error,result)=>error?reject(new Error('Cloudinary upload failed.')):resolve(result));stream.on('error',()=>reject(new Error('Cloudinary upload failed.')));stream.end(buffer);});
   if(result?.public_id!==id||result?.type!=='authenticated'||result?.resource_type!=='raw')throw new Error('Unexpected Cloudinary upload response.');
   return `cloudinary:${id}`;
  },
  async read(name){
   const url=client.utils.private_download_url(publicId(name),'',{...options,secure:true,expires_at:Math.floor(now()/1000)+60});
   const response=await fetchFile(url,{signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw new Error('Cloudinary file unavailable.');
   return Buffer.from(await response.arrayBuffer());
  },
  async remove(name){const result=await client.uploader.destroy(publicId(name),{...options,invalidate:true});if(!['ok','not found'].includes(result?.result))throw new Error('Cloudinary deletion failed.');},
  async ready(){
   if(now()-checkedAt<60000)return available;
   if(!pending)pending=(async()=>{try{const result=await client.api.ping({...credentials,timeout:5000});available=result?.status==='ok';}catch{available=false;}finally{checkedAt=now();pending=undefined;}return available;})();
   return pending;
  }
 };
}

export function createStorage({storageProvider='local',storageRoot='uploads',cloudinary}={}){
 const local=localStorage(storageRoot);
 if(storageProvider==='local')return local;
 if(storageProvider!=='cloudinary')throw new Error('Unknown storage provider.');
 const remote=cloudinaryStorage(cloudinary);
 return {...remote,read:name=>name.startsWith('cloudinary:')?remote.read(name):local.read(name),remove:name=>name.startsWith('cloudinary:')?remote.remove(name):local.remove(name)};
}
