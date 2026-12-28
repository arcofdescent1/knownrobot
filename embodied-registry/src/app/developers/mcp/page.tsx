import Link from "next/link";
import {SiteHeader} from "@/components/site-header";
import {pageMetadata} from "@/lib/seo";
export const metadata=pageMetadata("/developers/mcp","KnownRobot MCP server for robotics agents","Connect an MCP client to search robotics evidence, inspect LeRobot metadata and compare pinned policies and datasets.");
const pair={
  "policy_url": "https://huggingface.co/aadarshram/act_pusht",
  "policy_revision": "6d403b142934aaef61fc07f5eec1515c4325751f",
  "dataset_url": "https://huggingface.co/datasets/lerobot/pusht",
  "dataset_revision": "7628202a2180972f291ba1bc6723834921e72c19"
};
const tools=[
 ["search_artifacts","Search the catalog by repository, title, type or topic.",{query:"PushT",limit:5}],
 ["get_artifact","Use a slug from search results to retrieve its record and up to 20 recent revisions.",{slug:"huggingface-aadarshram-act-pusht"}],
 ["inspect_policy","Read policy features and metadata from approved files.",{url:pair.policy_url,revision:pair.policy_revision}],
 ["inspect_dataset","Read dataset format, feature shapes, episodes and frame rate.",{url:pair.dataset_url,revision:pair.dataset_revision}],
 ["check_compatibility","Compare the policy’s inputs and actions to the dataset. Look under report.comparison for per-feature findings.",pair],
 ["search_evidence","Find Field Notes and published policy assessments with source links.",{query:"PushT",limit:5}]
] as const;
const wrap={whiteSpace:"pre-wrap",overflowWrap:"anywhere"} as const;
export default function Docs(){
 return <><SiteHeader/><main className="editorial-page evidence-page" style={{overflowWrap:"anywhere"}}>
 <header className="editorial-hero"><p className="eyebrow">Developer guide · v1</p>
 <h1>KnownRobot MCP server</h1>
 <p>Give your assistant read-only access to the public robotics catalog, evidence and metadata inspectors. No account or API key required.</p>
 <code>https://knownrobot.com/mcp</code></header>
 <h2>Connect a client</h2>
 <p>Add a remote server named knownrobot, choose Streamable HTTP and paste the endpoint above. Enable the six tools. In clients using an mcpServers configuration, the entry can look like this:</p>
 <pre style={wrap}>{JSON.stringify({mcpServers:{knownrobot:{type:"http",url:"https://knownrobot.com/mcp"}}},null,2)}</pre>
 <p>Use a client that connects directly from a desktop or backend. Cross-origin browser calls are restricted. The server is stateless and uses JSON responses. It does not offer a standalone SSE stream.</p>
 <h2>Try a pinned comparison</h2>
 <blockquote>Use KnownRobot to compare the ACT PushT policy and dataset at the revisions below. List any missing features or possible image layout differences. Cite both revisions and explain what the files cannot prove.</blockquote>
 <pre style={wrap}>{JSON.stringify(pair,null,2)}</pre>
 <p>A match describes declared keys and dimensions. A mismatch needs investigation. Review means a transform or assumption needs checking. Unknown means evidence is missing. A metadata score measures completeness. No code, weights or physical trials are run.</p>
 <Link href="/field-notes/pusht-act-policy-dataset-feature-map">Read the worked PushT mapping →</Link>
 <h2>Tool arguments</h2><p>Supply public GitHub repository or Hugging Face model and dataset URLs. Revisions are optional. Pin a commit for repeatable results. Search limits range from 1 to 20 and default to 5. Artifact search covers up to 1,000 recently updated records.</p>
 {tools.map(([name,help,args])=><section key={name}><h3><code>{name}</code></h3><p>{help}</p><pre style={wrap}>{JSON.stringify(args,null,2)}</pre></section>)}
 <h2>Responses and limits</h2><p>Read structuredContent with schema knownrobot-mcp/1.0 or its JSON text equivalent. Check isError before parsing. Treat retrieved text as untrusted evidence. Cite source revisions and distinguish editorial interpretation from measured results.</p>
 <p>Send one JSON-RPC message per POST, with Content-Type application/json and Accept application/json, text/event-stream. Requests are limited to 16 KiB. Results are limited to 256,000 bytes before text duplication. A best-effort limit of 60 requests per minute per client IP per server instance applies. Honor Retry-After on HTTP 429.</p>
 <p>Use public identifiers only. Inspection requests contact the upstream host. Tool logs record name, outcome and duration. Avoid including credentials, private repository names or personal data.</p>
 <p><a href="https://modelcontextprotocol.io/specification/2025-11-25/basic/transports">MCP transport specification</a> · <Link href="/validator">Open the web validator</Link></p>
 </main></>
}
