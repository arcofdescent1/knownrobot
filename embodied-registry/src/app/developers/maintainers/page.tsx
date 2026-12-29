import Link from "next/link";
import {SiteHeader} from "@/components/site-header";
import {policies} from "@/lib/my-robot";
import {pageMetadata} from "@/lib/seo";
export const metadata=pageMetadata("/developers/maintainers","Policy CI and evidence badges","Check robotics policy metadata on GitHub pull requests and share pinned diagnostics.");
const workflow=`name: Policy metadata
on: [pull_request, workflow_dispatch]
permissions:
  contents: read
jobs:
  inspect:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: arcofdescent1/knownrobot@8189b5f3fa57d9800ff619fae92533a5f0cbfe06
        with:
          mode: check
          path: '.'`;
export default function Maintainers(){
 return <><SiteHeader/><main className="app-page" style={{overflowWrap:"anywhere"}}>
 <p className="eyebrow">Maintainers</p><h1>Catch metadata gaps before merge</h1>
 <section className="kr-panel"><h2>Check a GitHub pull request</h2><p>Save as .github/workflows/policy.yml. Point path at the policy directory. The action inspects files without loading weights and uploads diagnostics to the workflow run for 30 days. Review repository visibility before enabling.</p>
 <pre style={{overflowX:"auto"}}>{workflow}</pre><a href="https://github.com/arcofdescent1/knownrobot/blob/8189b5f3fa57d9800ff619fae92533a5f0cbfe06/action.yml">Inspect action source ↗</a></section>
 <section className="kr-panel"><h2>Give a bug report a reproducible starting point</h2><p>Run the <Link href="/validator">validator</Link>, choose “Copy report URL” and include the link with a redacted error and package versions. For revision changes, <Link href="/developers/diagnostics">compare the old and new pins</Link>.</p>
 <Link href="/help">Ask for independent review or volunteer →</Link></section>
 <section className="kr-panel"><h2>Embed a README badge</h2><p>Choose the exact pin. A catalog badge shows metadata coverage only. For reproduction status, use “Embed evidence badge” on a <Link href="/help#setups">published setup</Link>. Check its linked evidence for scope and later failures. Image proxies may cache old results.</p>
 {policies.map(p=><details key={p.pin}><summary>{p.title} · {p.pin.slice(0,12)}</summary>
 <code>{"[![KnownRobot metadata](https://knownrobot.com/api/badge?policy="+p.pin+")](https://knownrobot.com/reports?"+new URLSearchParams({source:p.url,sourcePin:p.pin,mode:"policy"})+")"}</code></details>)}</section></main></>
}
