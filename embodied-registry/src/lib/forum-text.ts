// Only notify handles in prose, never code samples or Markdown links.
export function forumText(input:string){
 const handles=new Set<string>();
 const text=input.replace(/`{3,}[\s\S]*?(?:`{3,}|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]*`|!?\[[^\]\n]*\]\([^\n)]*\)|(?:^|\s)@([a-z0-9][a-z0-9-]{2,38})(?=[\s.,!?;:]|$)/gi,(part,handle:string|undefined)=>{
  if(!handle)return part;
  const name=handle.toLowerCase();
  if(handles.size<5)handles.add(name);
  return part.replace("@"+handle,"[@"+handle+"](/people/"+name+")");
 });
 return {text,handles:[...handles]};
}

// Persist a path only. Rebuild the reply fragment from the deduplication key.
export function noticeLink(path:string,key:string|null){
 const match=/^(?:mention|reply):([a-f0-9-]{36})$/.exec(key||"");
 return match&&path.includes("/discussions/")&&!path.endsWith("/"+match[1])?path+"#post-"+match[1]:path;
}
