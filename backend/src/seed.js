import 'dotenv/config';import mongoose from 'mongoose';import {seed} from './seed-data.js';
try{if(!process.env.MONGODB_URI)throw new Error('Set MONGODB_URI in backend/.env first');await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:5000});console.log('Seed complete',await seed());}catch(e){console.error(e.message);process.exitCode=1;}finally{await mongoose.disconnect();}
