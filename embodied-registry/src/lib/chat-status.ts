import { z } from "zod";

export const pulse = z.object({
  tab: z.uuid(),
  seq: z.number().int().positive().safe(),
  kind: z.enum(["hello","online","away","typing","stopped"]),
  thread: z.uuid().optional()
}).strict().refine(p => !["typing","stopped"].includes(p.kind) || !!p.thread);
export type Pulse = z.infer<typeof pulse>;
export type Signal = Pulse & {thread:string};
type Seen = {seq:number; until:number; typingUntil:number; purge:number};
export type StatusMap = Map<string, Seen>;

export function record(map:StatusMap, event:Signal, now:number) {
  const key=event.thread+":"+event.tab;
  const old=map.get(key);
  if(old && old.seq>=event.seq)return false;
  const away=event.kind==="away";
  const typingUntil=event.kind==="typing"?now+5000:away||event.kind==="stopped"?0:old?.typingUntil||0;
  map.set(key,{seq:event.seq,until:away?0:now+45000,typingUntil,purge:now+60000});
  return true;
}

export function status(map:StatusMap,thread:string,now:number) {
  let online=false;
  for(const [key,value] of map){
    if(!key.startsWith(thread+":")||value.until<=now)continue;
    if(value.typingUntil>now)return "Typing…";
    online=true;
  }
  return online?"Online":"";
}
