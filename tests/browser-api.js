// Optional hot-reload API against an already running isolated browser QA database.
import mongoose from 'mongoose';
import {createApp} from '../backend/src/app.js';
const uri=process.env.QA_MONGODB_URI,storageRoot=process.env.QA_UPLOAD_DIR;
if(!uri?.startsWith('mongodb://127.0.0.1:')||!storageRoot?.includes('nexpo-browser-'))throw new Error('Requires the isolated QA URI and temporary upload directory.');
await mongoose.connect(uri);
const server=createApp(['http://127.0.0.1:5176'],{storageRoot}).listen(4011,'127.0.0.1',()=>console.log('QA reloadable API: http://127.0.0.1:4011'));
async function close(){await new Promise(resolve=>server.close(resolve));await mongoose.disconnect();process.exit();}process.on('SIGINT',close);process.on('SIGTERM',close);
