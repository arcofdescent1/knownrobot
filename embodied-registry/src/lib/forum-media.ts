import "server-only";
import {batchProblem,limit,objectKey,type Attachment} from "./dm-file";
import {prepareUpload} from "./dm-upload";
import type {SupabaseClient} from "@supabase/supabase-js";

export async function storeForumFiles(db:SupabaseClient,form:FormData){
 const files=form.getAll("media").filter((f):f is File=>f instanceof File&&!!f.name&&f.size>0);
 const problem=batchProblem(files);
 if(problem)throw Error(problem.replace("message","post"));
 const id=crypto.randomUUID();
 const prepared=[];
 for(const f of files)prepared.push(await prepareUpload(f));
 if(prepared.reduce((n,p)=>n+p.data.length,0)>limit)throw Error("Processed attachments exceed 3 MiB.");
 const bucket=db.storage.from("forum-media");
 const filesMeta:Attachment[]=[];
 const keys:string[]=[];
 const discard=async()=>{if(keys.length)await bucket.remove(keys)};
 for(const [i,file] of prepared.entries()){
  const key=objectKey(id,i);
  const stored=await bucket.upload(key,file.data,{contentType:"application/octet-stream"});
  if(stored.error){await discard();throw Error("Upload failed. Select your files and try again.")}
  keys.push(key);
  filesMeta.push({name:files[i].name,type:file.type,bytes:file.data.length});
 }
 return {id,files:filesMeta,discard};
}
