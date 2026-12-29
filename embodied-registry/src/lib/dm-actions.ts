import { z } from "zod";

export const reactions = { like:"👍", love:"❤️", laugh:"😂", celebrate:"🎉", thinking:"🤔", thanks:"🙏" };
export type Reaction = keyof typeof reactions;
const id = z.uuid();
export const messageChange = z.discriminatedUnion("action",[
  z.object({id, action:z.literal("react"), value:z.enum(Object.keys(reactions) as Reaction[]).nullable()}),
  z.object({id, action:z.literal("edit"), body:z.string().trim().min(2).max(2000)}),
  z.object({id, action:z.literal("delete")})
]);
export function patch(input:z.infer<typeof messageChange>, own:boolean, now:string) {
  if(input.action==="react") return own ? {sender_reaction:input.value} : {recipient_reaction:input.value};
  if(!own) return null;
  if(input.action==="edit") return {body:input.body, edited_at:now};
  return {body:"Message deleted",deleted_at:now,edited_at:null,sender_reaction:null,
    recipient_reaction:null,attachment_name:null,attachment_type:null,attachment_bytes:null,extra_files:[]};
}
