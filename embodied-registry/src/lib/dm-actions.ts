import { z } from "zod";

export const reactions = { like:"👍", love:"❤️", laugh:"😂", celebrate:"🎉", thinking:"🤔", thanks:"🙏" };
export type Reaction = keyof typeof reactions;
const id = z.uuid();
export const messageChange = z.discriminatedUnion("action",[
  z.object({id, action:z.literal("pin"), value:z.boolean()}),
  z.object({id, action:z.literal("react"), value:z.enum(Object.keys(reactions) as Reaction[]).nullable()}),
  z.object({id, action:z.literal("edit"), body:z.string().trim().min(2).max(2000)}),
  z.object({id, action:z.literal("delete")})
]);
export function patch(input:z.infer<typeof messageChange>, own:boolean, now:string) {
  if(input.action==="react") return own ? {sender_reaction:input.value} : {recipient_reaction:input.value};
  if(input.action==="pin") return {pinned_at:input.value?now:null};
  if(!own) return null;
  if(input.action==="edit") return {body:input.body, edited_at:now};
  return {body:"Message deleted",deleted_at:now,pinned_at:null,edited_at:null,sender_reaction:null,
    recipient_reaction:null,attachment_name:null,attachment_type:null,attachment_bytes:null,extra_files:[]};
}

export const preference=z.object({id,field:z.enum(["muted","archived","pinned","reminder"]),value:z.boolean()});
export function preferenceKey(requester:boolean,field:"muted"|"archived"|"pinned"|"reminder"){
 return (requester?"requester_":"recipient_")+field;
}

export function draftKey(viewer:string,id:string){
 return "kr:draft:"+viewer+":"+id;
}
export const savedDraft=z.object({body:z.string().max(2000),reply:z.union([z.uuid(),z.literal("")])});
