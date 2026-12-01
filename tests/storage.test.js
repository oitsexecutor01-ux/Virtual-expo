import test from 'node:test';
import assert from 'node:assert/strict';
import {Writable} from 'node:stream';
import {createHash} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {v2 as sdk} from 'cloudinary';
import {cloudinaryStorage,localStorage} from '../backend/src/storage.js';
const credentials={cloud_name:'test-cloud',api_key:'test-key',api_secret:'test-secret'};

test('authenticated Cloudinary lifecycle keeps bytes and signed delivery behind the backend',async()=>{
 const files=new Map();let uploads=0,deletes=0,reads=0;
 const client={utils:sdk.utils,uploader:{
  upload_stream(options,callback){uploads++;assert.equal(options.type,'authenticated');assert.equal(options.resource_type,'raw');assert.equal(options.overwrite,false);return new Writable({write(chunk,_encoding,done){files.set(options.public_id,chunk);done();},final(done){callback(null,{public_id:options.public_id,type:options.type,resource_type:options.resource_type});done();}});},
  async destroy(id,options){deletes++;assert.equal(options.type,'authenticated');assert.equal(options.invalidate,true);return {result:files.delete(id)?'ok':'not found'};}
 }};
 const fetchFile=async(url,options)=>{reads++;const parsed=new URL(url);assert.equal(parsed.origin,'https://api.cloudinary.com');assert.equal(parsed.pathname,'/v1_1/test-cloud/raw/download');assert.equal(parsed.searchParams.get('type'),'authenticated');assert.equal(parsed.searchParams.get('api_key'),'test-key');assert.ok(options.signal);const params=Object.fromEntries(parsed.searchParams);const serialized=Object.keys(params).filter(key=>!['api_key','signature'].includes(key)&&params[key]).sort().map(key=>`${key}=${params[key]}`).join('&');assert.equal(params.signature,createHash('sha1').update(serialized+credentials.api_secret).digest('hex'));assert.ok(Number(params.expires_at)<=Math.floor(Date.now()/1000)+60);const bytes=files.get(params.public_id);return new Response(bytes||null,{status:bytes?200:404});};
 const store=cloudinaryStorage(credentials,{client,fetchFile});
 for(const extension of ['png','pdf']){const bytes=Buffer.from(`test ${extension}`);const key=await store.put(bytes,extension);assert.ok(key.startsWith('cloudinary:virtual-expo/'));assert.equal(path.extname(key),`.${extension}`);assert.deepEqual(await store.read(key),bytes);await store.remove(key);await assert.rejects(store.read(key),/unavailable/);await store.remove(key);}
 await assert.rejects(store.read('https://evil.example/file.pdf'),/storage key/);
 await assert.rejects(store.remove('cloudinary:virtual-expo/../other.pdf'),/storage key/);
 await assert.rejects(store.put(Buffer.from('x'),'svg'),/extension/);
 assert.equal(uploads,2);assert.equal(deletes,4);assert.equal(reads,4);
});

test('Cloudinary readiness caches provider checks and recovers after failure',async()=>{
 let now=0,calls=0;const client={api:{async ping(){calls++;if(calls===1)throw Error('unavailable');return {status:'ok'};}}};
 const store=cloudinaryStorage(credentials,{client,now:()=>now});
 assert.deepEqual(await Promise.all([store.ready(),store.ready()]),[false,false]);assert.equal(calls,1);
 now=60001;assert.equal(await store.ready(),true);assert.equal(await store.ready(),true);assert.equal(calls,2);
});

test('provider failures do not report successful upload or deletion',async()=>{
 const client={uploader:{upload_stream(_options,callback){return new Writable({write(_chunk,_encoding,done){done();},final(done){callback(Error('provider details'));done();}});},async destroy(){return {result:'error'};}}};
 const store=cloudinaryStorage(credentials,{client});
 await assert.rejects(store.put(Buffer.from('x'),'pdf'),/Cloudinary upload failed/);
 await assert.rejects(store.remove('cloudinary:virtual-expo/12345678-1234-1234-1234-123456789abc.pdf'),/deletion failed/);
});

test('local adapter still reads, removes and probes files; rejects remote keys',async()=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'expo-storage-'));
 try{const store=localStorage(directory);assert.equal(await store.ready(),true);const key=await store.put(Buffer.from('private'),'png');assert.equal((await store.read(key)).toString(),'private');await store.remove(key);await store.remove(key);await assert.rejects(store.read('../outside'),/storage key/);await assert.rejects(store.remove('cloudinary:virtual-expo/file.pdf'),/storage key/);}finally{await rm(directory,{recursive:true,force:true});}
});
