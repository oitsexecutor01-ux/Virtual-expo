import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import {Hall,Booth} from './models.js';
import {accountRouter} from './accounts.js';
import {publicBooth} from './public-profile.js';
import {securityHeaders} from './security.js';
import {transactionSupport} from './admin.js';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export function createApp(origins=[],accountOptions={}) {
 const app=express(); app.disable('x-powered-by');if(accountOptions.trustProxy)app.set('trust proxy',accountOptions.trustProxy);app.use(securityHeaders(accountOptions.production));
 app.get('/api/live',(_req,res)=>res.json({status:'alive'}));
 app.get('/api/ready',async(_req,res)=>{let database=false,transactions=false;const storage=await (accountOptions.storageReady?.()??true);const stopping=accountOptions.isClosing?.()??false;try{if(mongoose.connection.readyState===1){await Promise.race([mongoose.connection.db.command({ping:1}),new Promise((_,reject)=>{const timer=setTimeout(()=>reject(new Error('timeout')),1500);timer.unref();})]);database=true;transactions=await transactionSupport();}}catch{}const ready=database&&transactions&&storage&&!stopping;res.status(ready?200:503).json({status:ready?'ready':'not_ready',database,transactions,storage,stopping});});
 app.use(cors({credentials:true,origin(origin,done){done(null,!origin||origins.includes(origin));}}));
 app.get('/api/health',(_req,res)=>{const connected=mongoose.connection.readyState===1;res.status(connected?200:503).json({status:connected?'ok':'degraded',database:connected?'connected':'unavailable'});});
 app.use('/api',accountRouter({origins,...accountOptions}));
 app.use('/api',(_req,res,next)=>{if(mongoose.connection.readyState!==1)return res.status(503).json({error:'Database unavailable. Use the labelled demo campus.'});next();});
 app.get('/api/halls',async(_req,res,next)=>{try{res.json(await Hall.find().sort({order:1}).lean());}catch(e){next(e);}});
 app.get('/api/halls/:hallId/booths',async(req,res,next)=>{try{if(!/^H\d{2}$/.test(req.params.hallId))return res.status(400).json({error:'Invalid hall ID'});const hall=await Hall.findOne({hallId:req.params.hallId});if(!hall)return res.status(404).json({error:'Hall not found'});const booths=await Booth.find({hall:hall._id}).sort({slotNumber:1}).lean();res.json(booths.map(publicBooth));}catch(e){next(e);}});
 if(accountOptions.serveFrontend){const frontend=accountOptions.frontendRoot||path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../frontend/dist');app.use(express.static(frontend,{index:false,setHeaders(res,file){if(file.includes(path.sep+'assets'+path.sep))res.set('Cache-Control','public, max-age=31536000, immutable');else res.set('Cache-Control','no-cache');}}));app.use((req,res,next)=>{if(req.method==='GET'&&!req.path.startsWith('/api')&&!path.extname(req.path)&&req.accepts('html')){res.set('Cache-Control','no-store');return res.sendFile(path.join(frontend,'index.html'));}next();});}
 app.use((_req,res)=>res.status(404).json({error:'Not found'}));
 app.use((err,_req,res,_next)=>{if(res.headersSent){res.destroy();return;}if(err.code===11000)return res.status(409).json({error:'An account or application already exists with these details.'});if(err.name==='VersionError')return res.status(409).json({error:'This draft changed in another request. Reload before continuing.'});const status=err.status||500;if(status===500)console.error(JSON.stringify({event:'request_error',requestId:_req.requestId,name:err.name,code:err.code||'internal'}));res.status(status).json({error:status===500?'Unable to complete this request. Please try again.':err.message,fields:err.fields||{},...(err.code==='CSRF_EXPIRED'?{code:err.code}:{})});});return app;
}
