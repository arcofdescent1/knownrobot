type Check={key:string,status:string};
export function regressions(before:Check[],after:Check[]){
 const matched=new Set(before.filter(r=>r.status==="match").map(r=>r.key));
 return after.filter(r=>r.status==="mismatch"&&matched.has(r.key)).map(r=>r.key);
}
export function additions(previous:{context_key:string,pins:string[]}|null,key:string,pins:string[]){
 if(!previous||key!==previous.context_key)return [];
 return pins.filter(p=>!previous.pins.includes(p));
}
export function weekOf(date:Date){
 const day=new Date(date);
 day.setUTCDate(day.getUTCDate()-(day.getUTCDay()+6)%7);
 return day.toISOString().slice(0,10);
}
