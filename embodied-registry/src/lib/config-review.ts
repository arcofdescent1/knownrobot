function object(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==="object"&&!Array.isArray(v)}
function read(v:unknown){
 if(!object(v))throw Error();
 const data="policy" in v?v.policy:v;
 if(!object(data))throw Error();
 return data;
}
function canonical(v:unknown):string{
 if(Array.isArray(v))return "["+v.map(canonical).join(",")+"]";
 if(object(v))return "{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonical(v[k])).join(",")+"}";
 return JSON.stringify(v);
}
const step=(n:unknown)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>0;
export function review(local:unknown,reference:unknown){
 const a=read(local),b=read(reference);
 const prefix=object(local)&&"policy" in local?"/policy/":"/";
 const fields=[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>canonical(a[k])!==canonical(b[k]));
 const keys=["n_action_steps","n_obs_steps"];
 const arch=a.type??a.model_type;
 const outer=(v:unknown)=>object(v)&&"policy" in v?canonical({...v,policy:null}):"";
 const safe=outer(local)===outer(reference)&&typeof arch==="string"&&!!arch&&arch===(b.type??b.model_type)&&
   step(b.chunk_size)&&step(b.n_action_steps)&&Number(b.n_action_steps)<=Number(b.chunk_size)&&
   fields.every(k=>keys.includes(k)&&step(a[k])&&step(b[k]));
 const patch=safe?fields.flatMap(k=>[{op:"test",path:prefix+k,value:a[k]},{op:"replace",path:prefix+k,value:b[k]}]):[];
 return {fields:fields.map(k=>keys.includes(k)&&step(a[k])&&step(b[k])?k+": "+a[k]+" → "+b[k]:k),patch};
}
