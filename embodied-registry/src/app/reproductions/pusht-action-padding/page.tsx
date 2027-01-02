import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { pageMetadata } from "@/lib/seo";
import first from "../../../../public/pusht-0.6.0.json";
import second from "../../../../public/pusht-0.7.1.json";

const note = "/field-notes/lerobot-action-is-pad";
const thread = "https://huggingface.co/datasets/lerobot/pusht/discussions/9";
const fixture = "https://github.com/liesliy/rda/blob/d9c59b6ff9f80128963404c3c55b325c0ab0bbda/docs/examples/audit/reports/pusht_0.12.7_report.json";
export const metadata = pageMetadata("/reproductions/pusht-action-padding",
  "PushT action padding across two LeRobot releases — Known Robot",
  "Reproduction record for six windows in LeRobot 0.6.0 and 0.7.1. Download action windows, masks and the offline test.");

export default function Reproduction() {
  return <><SiteHeader/><main className="article-page" style={{overflowWrap:"anywhere"}}>
    <header><Link className="back-link" href={note}>← Field Note 29</Link>
      <p className="kicker">REPRODUCTION RECORD · JANUARY 2, 2027</p>
      <h1>PushT action padding</h1>
      <p className="editorial-deck">All six windows matched in both releases. At row 159, the reader returns 164 twice. Only the second copy is padding.</p>
      <p>External comparison by <strong>Luo Xi, Niu Su Tech (Hangzhou)</strong>. Independent rerun by Known Robot Editorial.</p>
    </header>
    <div className="article-layout"><div className="article-body">
      <section><h2>What matched</h2>
        <p>Both releases returned action_is_pad. We compared the first action coordinate and every mask entry at the last three anchors of episode 0. Each step advances 0.1 seconds. The final observed index is 160.</p>
        <table style={{width:"100%",fontVariantNumeric:"tabular-nums",textAlign:"left"}}>
          <caption>Number of padded positions in each action window</caption>
          <thead><tr><th>Steps</th><th>Anchor</th><th>0.6.0</th><th>0.7.1</th></tr></thead>
          <tbody>{first.cases.map((c,i)=><tr key={i}><td>{c.width}</td><td>{c.anchor}</td><td>{c.action_is_pad.filter(Boolean).length}</td><td>{second.cases[i].action_is_pad.filter(Boolean).length}</td></tr>)}</tbody>
        </table>
        <p>At anchor 160, a 16-step window contains one observed 164 and fifteen padded copies. The action values alone cannot identify that boundary.</p>
      </section>
      <section><h2>Repeat the release check</h2>
        <p>Use Python 3.12 and a fresh virtual environment per release. Download the script from this record. Run the commands below for 0.6.0, then substitute 0.7.1 in the second environment. The script checks the five input files against their SHA-256 digests before reading samples.</p>
        <pre className="whitespace-pre-wrap wrap-anywhere"><code>{`python -m pip install "lerobot[dataset]==0.6.0" datasets==4.8.5 pyarrow==27.0.0 pandas==3.1.2 torch==2.11.0 torchvision==0.26.0 numpy==2.2.6
hf download lerobot/pusht --repo-type dataset --revision ${first.revision} --include "meta/*" "data/*" --local-dir pusht
python pusht-boundary.py pusht`}</code></pre>
        <p>Our Windows run used Python 3.12.13 and separate offline processes with shared dependencies and isolated LeRobot and draccus imports. Each run removed observation.image from a temporary copy of meta/info.json. TorchCodec was unavailable for decoding. These checks read no video and make no claims about training or hardware.</p>
      </section>
      <section><h2>Dataset-wide cross-check</h2>
        <p>Luo Xi reported 206 episodes and 25,650 samples. We checked the lengths in the pinned episode metadata. The shortest episode has 49 rows, so each episode contributes two padded windows at width 3 and fifteen at width 16.</p>
        <p>That gives 412 / 25,650 (1.61%) and 3,090 / 25,650 (12.05%). At width 16 each episode contributes 1 + ... + 15 padded positions, giving 24,720 / 410,400 (6.02%). These are calculated rates. We executed the readers only at the six windows above.</p>
      </section>
      <section><h2>Where RDA fits</h2>
        <p>Luo Xi reported 206 of 206 episodes passing robot-data-audit (RDA). Its stored timestamp check cannot detect padding introduced when a reader extends a window. We did not rerun that audit.</p>
        <p>The <a href={fixture}>RDA 0.12.7 example</a> uses report schema 1.5 and covers three episodes. It does not identify a dataset commit. A linked audit needs a separate dataset pin, coverage and any skipped checks before readers can compare it with this result.</p>
      </section>
    </div>
    <aside className="source-rail"><p className="eyebrow">RUN FILES</p>
      <a href="/pusht-boundary.py" download>Python comparison script ↓</a>
      {[first,second].map(r=><a key={r.packages.lerobot} href={"/pusht-"+r.packages.lerobot+".json"} download>LeRobot {r.packages.lerobot} results · JSON ↓</a>)}
      <p className="eyebrow">PRIMARY SOURCES</p>
      <a href={thread+"#6b38970fd52974d787a06877"}>Luo Xi&apos;s release comparison ↗</a>
      <a href={thread+"#6b35c4ca6a166d4c5911c7cd"}>Dataset-wide measurements ↗</a>
      <a href={"https://huggingface.co/datasets/lerobot/pusht/tree/"+first.revision}>PushT · {first.revision.slice(0,8)} ↗</a>
      <a href="https://github.com/liesliy/rda">RDA repository ↗</a>
    </aside></div>
  </main></>;
}
