import mongoose from 'mongoose';
const hallSchema=new mongoose.Schema({hallId:{type:String,required:true,unique:true,match:/^H\d{2}$/},name:{type:String,required:true},category:{type:String,required:true},order:{type:Number,required:true,min:1}});
const boothSchema=new mongoose.Schema({boothId:{type:String,required:true,unique:true,match:/^H\d{2}-B\d{3}$/},hall:{type:mongoose.Schema.Types.ObjectId,ref:'Hall',required:true},zone:{type:Number,required:true,min:1,max:5},slotNumber:{type:Number,required:true,min:1,max:50},status:{type:String,enum:['available','assigned'],default:'available'},exhibitor:{type:mongoose.Schema.Types.ObjectId,ref:'ExhibitorApplication',default:null},publicProfile:{type:mongoose.Schema.Types.Mixed,default:null}});
boothSchema.index({hall:1,slotNumber:1},{unique:true});

boothSchema.index({status:1,boothId:1});
export const Hall=mongoose.model('Hall',hallSchema);
export const Booth=mongoose.model('Booth',boothSchema);
