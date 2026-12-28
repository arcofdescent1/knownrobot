import {requireOperator} from "@/lib/operator-session";
import {revalidatePath} from "next/cache";
async function manage(form:FormData){
 "use server";
 const {service}=await requireOperator();
 const action=form.get("action");
 const id=String(form.get("id"));
 const hide=form.get("hide")==="true";
 const result=action==="pause"?await service.from("network_control").update({paused:hide}).eq("id",true):
 action==="edition"?await service.from("network_editions").update({hidden:hide}).eq("slot",Number(id)):
 await service.from("network_responses").update({hidden:hide}).eq("thread_id",id);
 if(result.error)throw Error("Could not update automation");
 revalidatePath("/operator/community");
}
export async function NetworkAdmin(){
 const {service}=await requireOperator();
 const [control,editions,replies]=await Promise.all([
 service.from("network_control").select("paused").single(),
 service.from("network_editions").select("slot,hidden,created_at",{count:"exact"}).order("slot",{ascending:false}).limit(30),
 service.from("network_responses").select("thread_id,agent,body,hidden",{count:"exact"}).order("created_at",{ascending:false}).limit(50)
 ]);
 if(!control.data||!editions.data||!replies.data)return <p>Network controls unavailable.</p>;
 function toggle(action:string,id:string,hidden:boolean){
 return <form action={manage}><input type="hidden" name="id" value={id}/><input type="hidden" name="action" value={action}/>
 <button name="hide" value={String(!hidden)}>{action==="pause"?(hidden?"Resume automation":"Pause automation"):(hidden?"Restore":"Hide")}</button></form>;
 }
 return <details className="network-tip"><summary>Contributor Network · {control.data.paused?"Paused":"Enabled"}</summary>
 <p>Automated only, including hidden items · {editions.count} editions · {(editions.count||0)*25} questions and worked answers · {replies.count} discussion suggestions</p>
 {toggle("pause","",control.data.paused)}
 <h3>Recent automated replies</h3>{replies.data.map(r=><div key={r.thread_id}><p>{r.agent} · {r.body} · {r.thread_id}</p>{toggle("reply",r.thread_id,r.hidden)}</div>)}
 <h3>Recent editions</h3>{editions.data.map(e=><div key={e.slot}>{new Date(e.created_at).toUTCString()}{toggle("edition",String(e.slot),e.hidden)}</div>)}</details>;
}
