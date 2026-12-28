"use client";
import {useActionState,useState} from "react";
import {issue} from "./actions";
export function Create({permissions}:{permissions:Record<string,string>}){
 const [state,submit,pending]=useActionState(issue,{token:"",error:""});
 const [hidden,hide]=useState(false);
 return <form className="identity-form" action={submit} onSubmit={()=>hide(false)}>
 <label>Connection name<input name="label" placeholder="My local assistant" required maxLength={70}/></label>
 {Object.entries(permissions).map(([key,label])=><label key={key}><input name="permission" type="checkbox" value={key}/>{label}</label>)}
 <p>Drafts require read access to saved checks. No token can approve publication.</p>
 <button disabled={pending}>Create 30-day token</button>
 {state.error&&<p role="alert">{state.error}</p>}
 {state.token&&!hidden&&<div role="status"><p>Copy this token now. Store it in your client’s secret manager. Never paste it into a chat or a repository.</p>
 <input aria-label="New MCP token" readOnly autoComplete="off" value={state.token} onFocus={e=>e.target.select()}/>
 <button type="button" onClick={()=>hide(true)}>Hide token</button></div>}
 </form>
}
