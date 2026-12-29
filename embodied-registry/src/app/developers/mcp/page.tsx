import {migration} from "@/lib/revision-impact";
import {McpDemo} from "@/components/mcp-demo";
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
 ["compare_revisions","Compare two pinned public configurations and review the effect of changes.",migration],
 ["draft_compatibility_issue","Prepare a Markdown issue without posting to GitHub.",pair],
 ["troubleshoot_lerobot","Choose a symptom category. Keep raw logs local.",{symptom:"padding"}],
 ["search_evidence","Find Field Notes and published policy assessments with source links.",{query:"PushT",limit:5}]
] as const;
const wrap={whiteSpace:"pre-wrap",overflowWrap:"anywhere"} as const;
export default function Docs(){
 return <><SiteHeader/><main className="editorial-page evidence-page" style={{overflowWrap:"anywhere"}}>
 <header className="editorial-hero"><p className="eyebrow">Developer guide · v1</p>
 <h1>KnownRobot MCP server</h1><Link href="/developers/diagnostics">Local diagnostics and revision impact →</Link>
 <p>Give your assistant read-only access to the public robotics catalog, evidence and metadata inspectors. No account or API key required.</p>
 <code>https://knownrobot.com/mcp</code></header>
 <p><a href="https://registry.modelcontextprotocol.io/v0.1/servers/io.github.arcofdescent1%2Fknownrobot/versions/latest">Official MCP Registry entry</a> · <a href="#install">Installation</a> · <a href="#account">Private tools</a> · <a href="#workflows">Workflows</a></p>
 <McpDemo tools={tools}/>
 <h2 id="install">Connect a client</h2>
 <h3>Codex</h3><p>Run these commands in your terminal, then start a new session and check the available tools. <a href="https://developers.openai.com/codex/mcp/">Codex MCP guide</a></p>
 <pre style={wrap}>codex mcp add knownrobot --url https://knownrobot.com/mcp{"\n"}codex mcp list</pre>
 <h3>Claude Code</h3><p>In your project directory, add the HTTP server. Open Claude Code and use /mcp to check the connection. <a href="https://code.claude.com/docs/en/mcp">Claude Code MCP guide</a></p>
 <pre style={wrap}>claude mcp add --transport http knownrobot https://knownrobot.com/mcp</pre>
 <h3>VS Code</h3><p>Merge this entry into .vscode/mcp.json, keeping existing servers. Review the URL before trusting it, start the server and select its tools in chat. <a href="https://code.visualstudio.com/docs/agents/reference/mcp-configuration">Configuration reference</a></p>
 <pre style={wrap}>{JSON.stringify({servers:{knownrobot:{type:"http",url:"https://knownrobot.com/mcp"}}},null,2)}</pre>
 <p>Test any connection by asking for search_artifacts with query PushT. Expect links to public records. If only an HTML guide opens, configure a remote HTTP server in the client and use the endpoint ending in /mcp.</p>
 <h2 id="account">Connect your account</h2>
 <p>The public endpoint stays read-only. For private tools add a second Streamable HTTP server at <code>https://knownrobot.com/mcp/account</code>. The available tools follow your permissions.</p>
 <p>Hosted clients can register one approved HTTPS callback. ChatGPT and Claude can use their standard callbacks. Local clients can use a high-port HTTP loopback callback. Use the authorization code flow with S256 PKCE, state and the account endpoint as the resource. Review the callback and permissions in your signed-in browser. Reconnect existing clients to allow automatic renewal for up to 30 days. Each renewal replaces both tokens. Store the new pair immediately and serialize refresh requests. Reusing a spent refresh token revokes the connection. To save checks, manage watches and draft evidence in ChatGPT, select all five permissions and refresh the plugin tools. Publication requires a separate human review. Use public client authentication (none).</p><p>For daily revision alerts, complete your profile and enable repository revision emails in <a href='/notifications#email'>Notifications</a>. Only new changes after opt-in qualify. A client cannot opt you in.</p>
 <p>For clients supporting bearer headers, create a scoped 30-day token in <Link href="/settings/mcp">MCP access</Link>. Save it once in your client’s secret store and send it as an Authorization bearer header. Never put tokens in prompts or URLs. Revoke connections in the same settings.</p>
 <ol>
 <li>Run check_compatibility. Use save_check with the same two URLs and both full commit hashes. This repeats the metadata inspection at those commits. Use list_saved_checks and get_saved_check with the saved ID to revisit <Link href="/validator/checks">your checks</Link>.</li>
 <li>Call watch_repository with a public url and optionally a starting revision. The daily poll compares GitHub’s default branch or Hugging Face main with your baseline. Read <Link href="/notifications">in-app alerts</Link> with get_updates. Set unread_only to false to include unchanged subscriptions. Use acknowledge_revision with the watch id and current head, or unwatch_repository with the id to stop. No email is sent by these tools.</li>
 <li>Grant read checks and draft evidence. Call draft_evidence with check_id and an observation. Open the private review link, check the pinned report and contributor note, then discard it or approve publication under your public handle. Approval creates a labeled discussion. It does not certify performance. No MCP tool can approve publication.</li>
 </ol>
 <h2 id="workflows">Example workflows</h2>
 <h3>Trace a checkpoint</h3><blockquote>Search artifacts for SmolVLA, open a returned slug with get_artifact and cite the revision URL. Search evidence for the same repository. Explain whether the records describe the same commit.</blockquote>
 <h3>Investigate a missing view</h3><blockquote>Inspect my public policy and dataset URLs separately. Compare camera keys and dimensions. Identify which views need a decoded frame to confirm their meaning. Ask me for missing URLs or revisions before starting.</blockquote>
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
 <p>Use public identifiers only. Inspection requests contact the upstream host. Tool logs record name, outcome and duration. To opt in to repeat-use counts, set X-KnownRobot-Installation to a newly generated, random UUID v4 and reuse it only for this server. We count its hash on successful UTC dates within 28 days. Omit it for anonymous use. Avoid including credentials, private repository names or personal data.</p>
 <p><a href="https://modelcontextprotocol.io/specification/2025-11-25/basic/transports">MCP transport specification</a> · <Link href="/validator">Open the web validator</Link></p>
 </main></>
}
