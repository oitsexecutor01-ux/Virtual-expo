import {halls,boothsFor} from '../../shared/data.js';
import {Hall,Booth} from './models.js';
export async function seed(){await Hall.init();await Booth.init();for(const h of halls){const hall=await Hall.findOneAndUpdate({hallId:h.hallId},{$setOnInsert:h},{upsert:true,new:true});await Booth.bulkWrite(boothsFor(h.hallId).map(({hallId,...b})=>({updateOne:{filter:{boothId:b.boothId},update:{$setOnInsert:{...b,hall:hall._id}},upsert:true}})));}return {halls:await Hall.countDocuments(),booths:await Booth.countDocuments()};}
