import {readDiagnostic} from "@/lib/diagnostic";
import {SiteHeader} from "@/components/site-header";
import {AccountNav} from "@/components/account-nav";
import {requireIdentity} from "@/lib/supabase/session";
import {readRobots} from "@/lib/robot-reader";
import {Workbench} from "./workbench";
export const metadata={title:"My Robot · KnownRobot",robots:{index:false}};
export default async function MyRobot({searchParams}:{searchParams:Promise<{source?:string;sourcePin?:string}>}){
 const {source,sourcePin}=await searchParams;
 let preset;
 if(typeof source==="string"&&typeof sourcePin==="string")try{
  const parsed=readDiagnostic("/validator?"+new URLSearchParams({mode:"policy",source,sourcePin}));
  preset={url:parsed.get("source")!,pin:parsed.get("sourcePin")!};
 }catch{/* Never submit invalid links. */}
 const {user,client}=await requireIdentity(preset?"/my-robot?"+new URLSearchParams({source:preset.url,sourcePin:preset.pin}):"/my-robot");
 const data=await readRobots(client,user.id);
 return <><SiteHeader/><main className="app-page"><AccountNav/>
 <header className="app-heading"><div><p className="eyebrow">Private workspace</p><h1>My Robot</h1>
 <p>Save a setup once. Compare it with pinned policies or a public checkpoint. Leave unknown fields blank.</p></div></header>
 {data?<Workbench preset={preset} initial={data.workspace} version={data.version} owner={user.id}/>:<p role="alert">Your setups could not be loaded. Reload before editing.</p>}</main></>;
}
