import type {ReactNode} from "react";
import Link from "next/link";
import {submitHelp} from "./actions";
import {topics,type Entry} from "@/lib/help-contract";

export function Who({entry}:{entry:Entry}){
 return <Link href={"/people/"+entry.profiles?.handle}>@{entry.profiles?.handle}</Link>
}
export function Form({kind,thread,parent,post,label,children}:{kind:string;thread?:string;parent?:string;post?:string;label:string;children?:ReactNode}){
 return <form action={submitHelp}>
 <input type="hidden" name="kind" value={kind}/>
 {thread&&<input type="hidden" name="thread" value={thread}/>}
 {parent&&<input type="hidden" name="parent" value={parent}/>}
 {post&&<input type="hidden" name="post" value={post}/>}
 {children}<button>{label}</button></form>
}
function Evidence(){return <label>Public evidence URL · GitHub, Hugging Face, Zenodo, DOI or KnownRobot. Omit query strings.<input name="evidence" type="url" required maxLength={600}/></label>}
function Note({name="result",label}:{name?:string;label:string}){
 return <label>{label}<textarea required name={name} rows={3} minLength={15} maxLength={1200} placeholder="At least 15 characters"/></label>
}
function Field({name,label}:{name:string;label:string}){
 return <label>{label}<input required name={name} minLength={2} maxLength={150}/></label>
}
export function Volunteer(){
 return <details><summary>Volunteer as an expert reviewer</summary>
 <p>Operators check relevant public work before approving reviewers. Approval is scoped to the listed specialty.</p>
 <Form kind="expert" label="Request reviewer approval"><label>Specialty<select name="topic">{topics.map(t=><option key={t}>{t}</option>)}</select></label>
 <Note name="experience" label="What can you review?"/><Evidence/></Form></details>
}
export function SetupForm({id,solution}:{id:string;solution?:string}){
 return <details><summary>Document a working configuration</summary>
 <p>Use an observed result. Do not include private My Robot fields or credentials. A second reviewer must reproduce this setup before verification.</p>
 <Form kind="setup" thread={id} label="Submit configuration for review">
 {solution&&<label><input type="checkbox" name="solution" value={solution}/> This configuration demonstrates my accepted solution.</label>}
 <Field name="name" label="Task and setup name"/>
 <label>Policy tree URL ending in /tree/ and a 40-character commit<input required type="url" name="policy" maxLength={600} pattern="https://.+/tree/[a-fA-F0-9]{40}"/></label>
 <label>Context<select name="context"><option>Simulation</option><option>Physical</option></select></label>
 <Field name="hardware" label="Robot or simulator, sensors and calibration"/>
 <Field name="runtime" label="Runtime, package versions and dataset pin"/>
 <Note name="protocol" label="Protocol, success criterion and reset conditions"/>
 <Note label="Observed result, trial count and failures"/><Evidence/>
 </Form></details>
}
export function Attempt({setup}:{setup:Entry}){
 return <details><summary>Record an independent attempt</summary>
 <Form kind="attempt" parent={setup.id} thread={setup.thread!} label="Send attempt for review">
 <label>Outcome<select name="outcome">{["Blocked","Failed","Partial","Reproduced"].map(k=><option key={k}>{k}</option>)}</select></label>
 <Note name="method" label="What you repeated and any deviations from this pin and protocol"/>
 <Note label="Outcome, counts and limitations"/><Evidence/>
 <label><input type="checkbox" required name="independent" value="yes"/> I conducted this attempt independently of the original team and supplied separate evidence. Reproduced means the same setup and success criterion.</label>
 </Form></details>
}
export function Confirmation({id,post}:{id:string;post:string}){
 return <details><summary>Confirm the accepted reply solved your problem</summary><Form thread={id} post={post} kind="confirm" label="Confirm it worked"><Note label="What did you try, and how did you check that it worked?"/></Form></details>
}
export function Offer({id}:{id:string}){
 return <details><summary>Offer a one-hour troubleshooting session</summary>
 <Form kind="session" thread={id} label="Submit session for review">
 <Field name="topic" label="Session title"/>
 <label>Start in UTC · within 90 days<input type="datetime-local" required name="utc"/></label>
 <Note name="plan" label="What you will review in the public thread and how participants should prepare"/>
 </Form></details>
}
export function Recap({event}:{event:Entry}){
 return <Form kind="recap" thread={event.thread!} parent={event.id} label="Submit session recap"><Note label="What participants checked, what worked and what remains open"/></Form>
}
