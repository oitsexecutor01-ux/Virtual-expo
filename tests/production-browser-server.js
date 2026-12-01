// Production build/header smoke only; no claim of real TLS or durable storage.
import mongoose from 'mongoose';import {createApp} from '../backend/src/app.js';
if(!process.env.QA_MONGODB_URI?.startsWith('mongodb://127.0.0.1:')||!process.env.QA_UPLOAD_DIR?.includes('nexpo-browser-'))throw Error('Requires isolated QA resources.');
await mongoose.connect(process.env.QA_MONGODB_URI);const server=createApp(['http://127.0.0.1:4012'],{production:true,serveFrontend:true,storageRoot:process.env.QA_UPLOAD_DIR}).listen(4012,'127.0.0.1',()=>console.log('Production build/header QA: http://127.0.0.1:4012 (loopback HTTP only)'));async function close(){await new Promise(resolve=>server.close(resolve));await mongoose.disconnect();process.exit();}process.on('SIGINT',close);process.on('SIGTERM',close);
