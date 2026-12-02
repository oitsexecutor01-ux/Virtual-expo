import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';

const source=(await readFile(new URL('../frontend/src/accounts-api.ts',import.meta.url),'utf8')).replaceAll('import.meta.env','({})');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
let moduleId=0;
const client=()=>import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}#${moduleId++}`);
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});

test('frontend security token recovery',async t=>{
 const originalFetch=globalThis.fetch,originalXhr=globalThis.XMLHttpRequest;
 try{
  await t.test('concurrent writes share a single token request',async()=>{
   let csrfCalls=0,writes=0;
   globalThis.fetch=async(url,options)=>{if(url.endsWith('/csrf')){csrfCalls++;await new Promise(resolve=>setTimeout(resolve,10));return json({csrfToken:'shared'});}assert.equal(options.headers['X-CSRF-Token'],'shared');writes++;return json({saved:true});};
   const {api}=await client();await Promise.all([api('/favourites','POST',{}),api('/enquiries','POST',{})]);assert.equal(csrfCalls,1);assert.equal(writes,2);
  });
  await t.test('expired token retries once with unchanged mutation payload',async()=>{
   let tokens=0,writes=0;const bodies=[];
   globalThis.fetch=async(url,options)=>{if(url.endsWith('/csrf'))return json({csrfToken:`token-${++tokens}`});bodies.push(options.body);writes++;return writes===1?json({code:'CSRF_EXPIRED'},403):json({saved:true});};
   const {api}=await client();assert.deepEqual(await api('/application','PUT',{version:3,company:{name:'Kept'}}),{saved:true});assert.equal(tokens,2);assert.equal(writes,2);assert.equal(bodies[0],bodies[1]);
  });
  await t.test('authorization failures and network failures are never replayed',async()=>{
   let writes=0;
   globalThis.fetch=async url=>url.endsWith('/csrf')?json({csrfToken:'token'}):(writes++,json({error:'Administrator access required'},403));
   const {api}=await client();await assert.rejects(api('/admin/test','POST',{}),e=>e.status===403);assert.equal(writes,1);
   globalThis.fetch=async()=>{writes++;throw new Error('Connection lost');};await assert.rejects(api('/application','PUT',{}),/Connection lost/);assert.equal(writes,2);
  });
  await t.test('token rejection retry is bounded',async()=>{
   let writes=0;globalThis.fetch=async url=>url.endsWith('/csrf')?json({csrfToken:'token'}):(writes++,json({code:'CSRF_EXPIRED'},403));
   const {api}=await client();await assert.rejects(api('/application','PUT',{}),e=>e.code==='CSRF_EXPIRED');assert.equal(writes,2);
  });
  await t.test('uploads recover from expired cookies and preserve the selected file',async()=>{
   let tokens=0;const uploads=[],progress=[];
   globalThis.fetch=async()=>json({csrfToken:`token-${++tokens}`});
   globalThis.XMLHttpRequest=class{
    upload={};headers={};open(){}setRequestHeader(key,value){this.headers[key]=value;}
    send(form){uploads.push({header:this.headers['X-CSRF-Token'],file:form.get('file')});this.status=uploads.length===1?403:201;this.responseText=JSON.stringify(this.status===403?{code:'CSRF_EXPIRED'}:{upload:{id:'new-upload'}});queueMicrotask(()=>this.onload());}
   };
   const {uploadFile}=await client();const file=new File(['image-bytes'],'logo.png',{type:'image/png'});
   assert.equal(await uploadFile('logo',file,n=>progress.push(n)),'new-upload');assert.equal(tokens,2);assert.equal(uploads.length,2);assert.deepEqual(uploads.map(u=>u.header),['token-1','token-2']);assert.equal(await uploads[1].file.text(),'image-bytes');assert.equal(uploads[1].file.name,'logo.png');assert.deepEqual(progress,[0]);
  });
  await t.test('upload permission errors are not retried',async()=>{
   let uploads=0;globalThis.fetch=async()=>json({csrfToken:'token'});
   globalThis.XMLHttpRequest=class{upload={};open(){}setRequestHeader(){}send(){uploads++;this.status=403;this.responseText=JSON.stringify({error:'Access denied'});queueMicrotask(()=>this.onload());}};
   const {uploadFile}=await client();await assert.rejects(uploadFile('logo',new File(['x'],'logo.png'),()=>{}),e=>e.status===403);assert.equal(uploads,1);
  });
 }finally{globalThis.fetch=originalFetch;if(originalXhr===undefined)delete globalThis.XMLHttpRequest;else globalThis.XMLHttpRequest=originalXhr;}
});
