import {redirect,notFound} from "next/navigation";
import {z} from "zod";
export default async function Conversation({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!z.uuid().safeParse(id).success)notFound();
 redirect("/messages?conversation="+id);
}
