// Explicit QA harness: isolated real MongoDB process; all records and files are temporary.
import {MongoMemoryReplSet} from 'mongodb-memory-server';
import mongoose from 'mongoose';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createApp} from '../backend/src/app.js';
import {seed} from '../backend/src/seed-data.js';
const mongo=await MongoMemoryReplSet.create({replSet:{count:1,storageEngine:'wiredTiger'}});
const storageRoot=await mkdtemp(path.join(os.tmpdir(),'nexpo-browser-'));
await mongoose.connect(mongo.getUri());await seed();
const server=createApp(['http://127.0.0.1:5176','http://localhost:5176'],{storageRoot}).listen(4010,'127.0.0.1',()=>console.log('QA API: http://127.0.0.1:4010 — temporary replica set; all accounts/files discarded on exit. MongoDB URI:',mongo.getUri()));
async function stop(){await new Promise(resolve=>server.close(resolve));await mongoose.disconnect();await mongo.stop();await rm(storageRoot,{recursive:true,force:true});process.exit();}process.on('SIGINT',stop);process.on('SIGTERM',stop);
