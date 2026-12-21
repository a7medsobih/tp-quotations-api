import Counter from "../models/quotation-counter.model.js";
export async function nextQuotationNumber(session, date=new Date()){const year=date.getUTCFullYear();const row=await Counter.findOneAndUpdate({_id:String(year)},{$inc:{value:1}},{upsert:true,new:true,session,setDefaultsOnInsert:true});return `TP-${year}-${String(row.value).padStart(3,"0")}`;}
