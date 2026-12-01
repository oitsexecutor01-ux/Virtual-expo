import 'dotenv/config';
import mongoose from 'mongoose';
import {Application,Upload} from './account-models.js';
import {assetReferences} from './validation.js';
import {createStorage} from './storage.js';
import {runtimeConfig} from './runtime.js';
try{if(!process.env.MONGODB_URI)throw new Error('Set MONGODB_URI first');await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:5000});const store=createStorage(runtimeConfig());const candidates=await Upload.find({createdAt:{$lt:new Date(Date.now()-86400000)}});let removed=0;for(const file of candidates){const application=await Application.findById(file.application);if(application&&assetReferences(application).includes(String(file._id)))continue;await store.remove(file.filename);await Upload.deleteOne({_id:file._id});removed++;}console.log(`Removed ${removed} unreferenced uploads older than 24 hours.`);}catch(e){console.error(e.message);process.exitCode=1;}finally{await mongoose.disconnect();}
