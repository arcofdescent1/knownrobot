"use client";
import {useState} from "react";
import Link from "next/link";
import {Cable} from "lucide-react";
import {checkPort} from "@/lib/port-check";
import {sendEvent} from "./analytics";

export function PortCheck(){
 const [result,set]=useState("");
 return <section><h2><Cable aria-hidden="true"/> Compare two Linux port names</h2>
 <p>Use the paths alone. This check runs in your browser. It never opens the port or sends the paths to KnownRobot.</p>
 <form className="identity-form" autoComplete="off" onInput={()=>set("")} onSubmit={e=>{
  e.preventDefault();
  const data=new FormData(e.currentTarget);
  set(checkPort(String(data.get("found")),String(data.get("configured")),String(data.get("error"))));
  sendEvent("port_checked");
 }}>
 <label>Detected path<input required name="found" pattern=".*\S.*" placeholder="/dev/ttyACM0" maxLength={180}/></label>
 <label>Path passed to setup<input required name="configured" pattern=".*\S.*" placeholder="/dev/tty/ACM0" maxLength={180}/></label>
 <label>First error<select name="error">
 <option value="">Unknown or other</option><option value="missing">No such file or directory</option>
 <option value="access">Permission denied</option><option value="busy">Device or resource busy</option>
 <option value="response">Port opened, motor did not respond</option></select></label>
 <button type="submit">Check paths and error</button>
 <p role="status">{result}</p>
 </form>
 {result&&<Link href="/discussions/new?board=hardware&note=so101-lerobot-serial-port" onClick={()=>sendEvent("port_question")}>Ask about this setup →</Link>}
 </section>
}
