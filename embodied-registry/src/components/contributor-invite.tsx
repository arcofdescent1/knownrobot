import Link from "next/link";

const checks = [
  ["pusht-act-policy-dataset-feature-map","huggingface-aadarshram-act-pusht","1","PushT · Check timing","Can you find a control rate in a pinned training or rollout config? Cite the file and revision. Dataset FPS alone cannot answer this."],
  ["before-you-load-an-act-checkpoint-on-an-so-101","huggingface-abdul004-so101-act-policy-v5","2","SO-101 · Compare cameras","Compare the checkpoint’s expected camera keys with your setup. Report one missing view or an exact match. No robot motion needed."],
  ["smolvla-metaworld-camera1","huggingface-lerobot-smolvla-base","3","SmolVLA · Trace a camera key","Pick a fine-tuned checkpoint. Which input is a real view and which is padding? Include a pinned config and the dataset field you compared."]
];
export function ContributorInvite({note}:{note?:string}){
 const items=checks.filter(([slug])=>!note||slug===note);
 if(!items.length)return null;
 return <section className="boundary-note" id="open-checks">
 <p className="eyebrow">Known Robot Editorial · Call for contributors</p>
 <h2>Help verify one detail</h2>
 <p>Start with public files. A mismatch or a missing setting is useful evidence. Please share only what you checked.</p>
 {items.map(([guide,artifact,n,title,question])=><article key={guide}>
 <h3>{title}</h3><p>{question}</p>
 <Link href={"/artifacts/"+artifact+"/discussions/a1000000-0000-4000-8000-00000000000"+n+"#reply-to-discussion"}>Draft a finding →</Link>
 {!note&&<> · <Link href={"/field-notes/"+guide}>Read the investigation</Link></>}
 </article>)}
 </section>
}
