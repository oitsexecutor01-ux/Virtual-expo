import 'dotenv/config';
import mongoose from 'mongoose';
import fs from 'node:fs/promises';
import {constants} from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createApp} from './app.js';
import {runtimeConfig} from './runtime.js';
const config=runtimeConfig();mongoose.set('bufferCommands',false);let closing=false,storageReady=false,connecting=false;
try{await fs.mkdir(config.storageRoot,{recursive:true,mode:0o700});const probe=path.join(config.storageRoot,`.probe-${randomUUID()}`);await fs.writeFile(probe,'storage probe',{mode:0o600,flag:'wx'});await fs.unlink(probe);storageReady=true;}catch{console.error(JSON.stringify({event:'storage_unavailable'}));}
async function connect(){if(!config.uri||connecting||closing)return;connecting=true;try{await mongoose.connect(config.uri,{serverSelectionTimeoutMS:3000,socketTimeoutMS:5000,heartbeatFrequencyMS:5000,maxPoolSize:20});console.log(JSON.stringify({event:'database_connected'}));}catch{console.warn(JSON.stringify({event:'database_unavailable',retrySeconds:15}));}finally{connecting=false;}}
await connect();const retry=setInterval(()=>{if(mongoose.connection.readyState===0)void connect();},15000);retry.unref();
const app=createApp(config.origins,{...config,storageReady:async()=>{if(!storageReady)return false;try{await fs.access(config.storageRoot,constants.R_OK|constants.W_OK);return true;}catch{return false;}},isClosing:()=>closing});
const server=app.listen(config.port,config.host,()=>console.log(JSON.stringify({event:'listening',host:config.host,port:config.port,production:config.production})));
server.requestTimeout=60000;server.headersTimeout=15000;server.keepAliveTimeout=5000;server.maxHeadersCount=80;
async function close(){if(closing)return;closing=true;clearInterval(retry);const deadline=setTimeout(()=>{server.closeAllConnections();void mongoose.disconnect().finally(()=>process.exit(1));},10000);deadline.unref();server.closeIdleConnections();await new Promise(resolve=>server.close(resolve));await mongoose.disconnect();clearTimeout(deadline);process.exit(0);}process.on('SIGINT',close);process.on('SIGTERM',close);
