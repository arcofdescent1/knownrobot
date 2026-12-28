import "server-only";
import type {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {randomUUID} from "node:crypto";
import {z} from "zod";
import {base,db,type Grant} from "./mcp-auth";
import {diagnostic} from "./diagnostic";
import {parseArtifactUrl} from "./artifact-contract";
import {inspectArtifactForValidation} from "./artifact-importer";
import {buildWebValidation,webValidatorRequestSchema} from "./web-validator-contract";
import {findHead} from "./repository-watch";

type Run=(name:string,work:()=>Promise<Record<string,unknown>>)=>Promise<{content:{type:"text";text:string}[];isError?:boolean}>;
const pin=z.string().regex(/^[a-f0-9]{40}$/);
const url=z.string().url().max(500);
const id=z.uuid();
const read={readOnlyHint:true,destructiveHint:false,openWorldHint:false};
const write={readOnlyHint:false,destructiveHint:false,idempotentHint:false,openWorldHint:false};

export function accountTools(server:McpServer,g:Grant,run:Run,InputError:new(message:string)=>Error){
 const service=db(),account=g.account_id;
 const check=async(checkId:string)=>{
   const {data,error}=await service.from("saved_validator_checks").select("id,report,saved_at").eq("account_id",account).eq("id",checkId).maybeSingle();
   if(error||!data)throw new InputError("Saved check unavailable.");
   return data;
 };
 const watchFields="id,source_url,seen,head,unread,checked_at,changed_at";
 if(g.scopes.includes("checks:save")){
  server.registerTool("save_check",{description:"Reinspect two public repositories at exact commits and privately save the comparison. Requires both 40-character pins.",annotations:{...write,openWorldHint:true},inputSchema:{policy_url:url,policy_revision:pin,dataset_url:url,dataset_revision:pin}},
  a=>run("save_check",async()=>{
    function parse(source_url:string,revision:string,kind:string){
      const parsed=webValidatorRequestSchema.safeParse({source_url,revision});
      if(!parsed.success)throw new InputError("Invalid repository.");
      const src=parsed.data.source_url;
      if(![kind,"repository"].includes(src.kind)||(src.embeddedRevision&&src.embeddedRevision!==revision))throw new InputError("Check the repository type and revision.");
      return src;
    }
    const policy=parse(a.policy_url,a.policy_revision,"model"),dataset=parse(a.dataset_url,a.dataset_revision,"dataset");
    const [p,d]=await Promise.all([inspectArtifactForValidation(policy,a.policy_revision),inspectArtifactForValidation(dataset,a.dataset_revision)]);
    if(p.revision!==a.policy_revision||d.revision!==a.dataset_revision)throw new InputError("Revision mismatch.");
    const report=buildWebValidation(p,d,false);
    const key=randomUUID();
    const {error}=await service.rpc("save_validator_check",{p_account:account,p_id:key,p_report:report});
    if(error)throw new InputError("Save failed.");
    return {id:key,url:base+"/validator/checks?check="+key,summary:report.summary,boundary:report.boundary};
  }));
 }
 if(g.scopes.includes("checks:read")){
  server.registerTool("list_saved_checks",{description:"List your most recent private validator checks.",annotations:read,inputSchema:{limit:z.number().int().min(1).max(50).default(10)}},a=>run("list_saved_checks",async()=>{
   const {data,error}=await service.from("saved_validator_checks").select("id,saved_at,report->source,report->summary").eq("account_id",account).order("saved_at",{ascending:false}).limit(a.limit);
   if(error)throw new InputError("Cannot list checks.");
   return {checks:data};
  }));
  server.registerTool("get_saved_check",{description:"Read one of your private saved reports.",annotations:read,inputSchema:{id}},a=>run("get_saved_check",()=>check(a.id)));
 }
 if(g.scopes.includes("watches:write")){
  server.registerTool("watch_repository",{description:"Subscribe to daily in-app revision notifications for a public repository. Optional pin sets the initial comparison baseline.",annotations:{...write,idempotentHint:true,openWorldHint:true},inputSchema:{url,revision:pin.optional()}},a=>run("watch_repository",async()=>{
   const source=parseArtifactUrl(a.url);
   const head=await findHead(source.url);
   const seen=a.revision||head;
   const {error}=await service.from("repository_watches").upsert({account_id:account,source_url:source.url,seen,head,changed_at:seen!==head?new Date().toISOString():null},{onConflict:"account_id,source_url",ignoreDuplicates:true});
   if(error)throw new InputError("Could not start watch.");
   const result=await service.from("repository_watches").select("id,source_url").eq("account_id",account).eq("source_url",source.url).single();
   if(result.error)throw new InputError("Check subscriptions on the website.");
   return {watch:result.data,notifications:base+"/notifications"};
  }));
  server.registerTool("acknowledge_revision",{description:"Mark a revision seen only if it is still the latest observed head.",annotations:{...write,idempotentHint:true},inputSchema:{id,head:pin}},a=>run("acknowledge_revision",async()=>{
   const {data,error}=await service.from("repository_watches").update({seen:a.head}).eq("account_id",account).eq("id",a.id).eq("head",a.head).select("id").maybeSingle();
   if(error||!data)throw new InputError("Watch or head changed. Refresh before acknowledging.");
   return {acknowledged:data.id};
  }));
  server.registerTool("unwatch_repository",{description:"Remove one repository subscription by ID.",annotations:{...write,destructiveHint:true},inputSchema:{id}},a=>run("unwatch_repository",async()=>{
   const {data,error}=await service.from("repository_watches").delete().eq("account_id",account).eq("id",a.id).select("id").maybeSingle();
   if(error||!data)throw new InputError("Watch unavailable.");
   return {removed:data.id};
  }));
 }
 if(g.scopes.includes("watches:read")){
  server.registerTool("get_updates",{description:"Read revision notifications without marking them seen. Set unread_only to false to list all watches.",annotations:read,inputSchema:{unread_only:z.boolean().default(true)}},a=>run("get_updates",async()=>{
    let q=service.from("repository_watches").select(watchFields).eq("account_id",account).order("changed_at",{ascending:false,nullsFirst:false}).limit(100);
    if(a.unread_only)q=q.eq("unread",true);
    const {data,error}=await q;
    if(error)throw new InputError("Revision feed unavailable.");
    return {watches:data,notifications:base+"/notifications"};
  }));
 }
 if(g.scopes.includes("evidence:draft")&&g.scopes.includes("checks:read")){
  server.registerTool("draft_evidence",{description:"Create a private draft from a saved comparison. Only the account holder can approve a public discussion on the website.",annotations:write,inputSchema:{check_id:id,observation:z.string().trim().min(10).max(1500)}},a=>run("draft_evidence",async()=>{
   const {report}=await check(a.check_id);
   if(!report.comparison||!report.dataset)throw new InputError("Choose a saved policy and dataset comparison.");
   const {body}=diagnostic(report);
   const pending=await service.from("mcp_drafts").select("id",{head:true,count:"exact"}).eq("account_id",account);
   if(pending.error||(pending.count||0)>=20)throw new InputError("Review your pending drafts first.");
   const {data,error}=await service.from("mcp_drafts").insert({account_id:account,title:("Metadata comparison · "+report.source.repository+" and "+report.dataset.repository).slice(0,180),
    body:"MCP-assisted contribution · metadata only. No execution or performance verified.\n\n"+body+"\n\nContributor note (unverified)\n"+a.observation}).select("id").single();
   if(error)throw new InputError("Draft could not be prepared.");
   return {status:"private_review_required",review_url:base+"/settings/mcp?draft="+data.id};
  }));
 }
}
