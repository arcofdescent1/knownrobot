export function MemberAvatar({src,name,size=38}:{src?:string|null,name:string,size?:number}){
 const valid=src&&src.length<1100000&&/^data:image\/webp;base64,[a-zA-Z0-9+/]+=*$/.test(src);
 return <span aria-hidden="true" className="member-photo" style={{width:size,height:size,fontSize:size*.36}}>
 {/* Inline WebP thumbnail, already resized on upload. */}
 {/* eslint-disable-next-line @next/next/no-img-element */}
 {valid ? <img src={src} width={size} height={size} alt=""/> : name.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join("").toUpperCase()||"K"}
 </span>
}
