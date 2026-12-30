import {readDiagnostic} from "./diagnostic";
import type {Robot} from "./my-robot";
import {checks,diagnose,type Issue} from "./doctor";
import {validConfirmation,verified,type Entry,type Question} from "./help-contract";

export function publicRobot(r:Robot){
 return [r.family,r.context,r.state&&"State "+r.state,r.action&&"Action "+r.action,r.hz&&r.hz+" Hz",
  r.cameras.length+" cameras",...r.cameras.map(c=>c.width&&c.height?c.width+"×"+c.height:"")].filter(Boolean).join(" · ");
}
export function reportParams(value:string){
 const u=new URL(value.trim(),"https://knownrobot.com");
 if(u.origin!=="https://knownrobot.com"||!["/validator","/reports"].includes(u.pathname)||u.username||u.password)throw Error("Invalid report");
 return readDiagnostic("/validator?"+u.searchParams);
}
export function embeddedReport(body:string){
 for(const [url] of body.matchAll(/https:\/\/knownrobot\.com\/(?:reports|validator)\?[^\s)<>]+/g)){
  try{return reportParams(url).toString()}catch{/* skip unpinned links */}
 }
}
export function issueFor(text:string):Issue{
 const issue=text.match(/https:\/\/knownrobot\.com\/robot-doctor\?issue=([a-z]+)/)?.[1];
 return issue&&Object.hasOwn(checks,issue)?issue as Issue:diagnose(text);
}
export function solutionVerified(t:Question,answerAuthor:string,setup:Entry,records:Entry[],excluded:Set<string>){
 return !!t.author_id&&!excluded.has(t.author_id)&&setup.thread===t.id&&setup.member===answerAuthor&&
  setup.post===t.accepted_post_id&&records.some(r=>validConfirmation(t,r))&&verified(setup,records,excluded);
}
