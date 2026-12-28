import { webValidatorRequestSchema, buildWebValidation } from "@/lib/web-validator-contract";
import { inspectArtifactForValidation } from "@/lib/artifact-importer";
import { issueValidatorSnapshot } from "@/lib/validator-snapshot";

export const runtime = "nodejs";

const responseHeaders = { "Cache-Control": "no-store", "Content-Security-Policy": "default-src 'none'", "X-Content-Type-Options": "nosniff" };

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 4096) return Response.json({ error: "Request is too large." }, { status: 413, headers: responseHeaders });
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "Send a valid JSON request." }, { status: 400, headers: responseHeaders }); }
  const parsed = webValidatorRequestSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message || "Use a public GitHub or Hugging Face URL." }, { status: 400, headers: responseHeaders });
  try {
    const {source_url:source, revision, mode} = parsed.data;
    const datasetOnly = mode === "dataset" || (!mode && source.kind === "dataset");
    const invalid = (error:string) => Response.json({error},{status:400,headers:responseHeaders});
    if (datasetOnly && !["repository","dataset"].includes(source.kind))
      return invalid("Use a Hugging Face dataset or a GitHub dataset repository.");
    if (!datasetOnly && source.kind === "dataset") return invalid("Use the dataset inspector for this URL or enter a policy first.");
    const fields = body as Record<string,unknown>;
    const pair = webValidatorRequestSchema.safeParse({source_url:fields.dataset_url,revision:fields.dataset_revision});
    if (mode === "compare" && (!pair.success || !["dataset","repository"].includes(pair.data.source_url.kind)))
      return invalid("Enter a public Hugging Face or GitHub dataset URL and a valid revision.");
    const [inspection, dataset] = await Promise.all([
      inspectArtifactForValidation(source,revision || undefined),
      mode === "compare" && pair.success ? inspectArtifactForValidation(pair.data.source_url,pair.data.revision || undefined)
        .catch(error => { throw new Error("Dataset: " + error.message); }) : undefined
    ]);
    const report = buildWebValidation(inspection,dataset,datasetOnly);
    return Response.json({ ...report, snapshot: issueValidatorSnapshot(report) }, { headers: responseHeaders });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The source could not be inspected.";
    const status = /returned 404|not found/i.test(message) ? 404 : /returned 429/i.test(message) ? 429 : 422;
    return Response.json({ error: message }, { status, headers: responseHeaders });
  }
}
