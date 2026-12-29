"use server";
import sharp from "sharp";
import {revalidatePath} from "next/cache";
import {requireIdentity} from "@/lib/supabase/session";

export async function updateAvatar(form:FormData){
 const {client,user}=await requireIdentity("/settings/profile");
 let avatar_url:string|null=null;
 if(form.get("operation")!=="remove"){
  const file=form.get("photo");
  if(!(file instanceof File)||!file.size||file.size>800000)return "Select a smaller photo.";
  try{
   const image=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:16000000});
   const meta=await image.metadata();
   if(!["jpeg","png","webp"].includes(meta.format))return "Choose a PNG, JPEG or WebP photo.";
   const data=await image.rotate().resize(192,192,{fit:"cover"}).webp({quality:82}).toBuffer();
   if(data.length>72000)return "Choose a simpler photo.";
   avatar_url="data:image/webp;base64,"+data.toString("base64");
  }catch{return "Could not read that image. Choose another photo."}
 }
 const {error,data}=await client.from("profiles").update({avatar_url}).eq("id",user.id).select("id").maybeSingle();
 if(error||!data)return "Could not update your avatar. Save your profile first.";
 revalidatePath("/", "layout");
 return "";
}
