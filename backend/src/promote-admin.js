import 'dotenv/config';
import mongoose from 'mongoose';
import {User} from './account-models.js';
import {validEmail,email} from './validation.js';
try{const value=email(process.argv[2]);if(!validEmail(value))throw new Error('Usage: npm run admin:promote -w backend -- existing-account@example.com');if(!process.env.MONGODB_URI)throw new Error('Set MONGODB_URI in backend/.env');await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:5000});const user=await User.findOneAndUpdate({email:value},{$set:{isAdmin:true}},{new:true});if(!user)throw new Error('Account not found. Register the account through the application first.');console.log(`Promoted existing account ${user.email} to admin. No password was changed.`);}catch(e){console.error(e.message);process.exitCode=1;}finally{await mongoose.disconnect();}
