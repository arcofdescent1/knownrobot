export const boards={
 general:["General robotics","Share research, ideas and questions across robotics."],
 lerobot:["LeRobot","Compare policies, training runs and dataset versions."],
 hardware:["Hardware","Discuss motors, cameras, calibration and robot builds."],
 troubleshooting:["Troubleshooting","Post an error, your setup and what you tried."],
 showcase:["Show & tell","Share a build, demo or reproducible result."]
} as const;
export type Board=keyof typeof boards;
export const boardKey=(v:unknown):Board|undefined=>typeof v==="string"&&Object.hasOwn(boards,v)?v as Board:undefined;
export type Score={score:number;mine:number};
export function rank(mode:string,score:number,replies:number,created:string,now:number){
 const time=Date.parse(created);
 if(mode==="top")return score;
 if(mode==="new")return time;
 const hours=Math.max(0,(now-time)/3600000);
 return (1+score+Math.log2(1+replies))/(2+hours)**1.35;
}
export function branches<T extends {id:string;parent_id:string|null}>(posts:T[]){
 const ids=new Set(posts.map(p=>p.id));
 const groups=new Map<string,T[]>();
 for(const post of posts){
  const key=post.parent_id&&ids.has(post.parent_id)?post.parent_id:"";
  const group=groups.get(key)||[];
  group.push(post);groups.set(key,group);
 }
 return groups;
}
