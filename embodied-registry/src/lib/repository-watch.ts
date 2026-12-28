import { parseArtifactUrl } from "./artifact-contract";

export function headEndpoint(url: string) {
  const source = parseArtifactUrl(url);
  if (source.provider === "github")
    return "https://api.github.com/repos/" + source.repository + "/commits?per_page=1";
  const group = source.kind === "dataset" ? "datasets" : source.kind === "space" ? "spaces" : "models";
  return "https://huggingface.co/api/" + group + "/" + source.repository + "/revision/main";
}

export async function findHead(url: string) {
  const response = await fetch(headEndpoint(url), {
    cache:"no-store", signal:AbortSignal.timeout(8000), redirect:"error",
    headers:{"User-Agent":"KnownRobot-Revision-Watch/1.0",Accept:"application/json"}
  });
  if (!response.ok) throw new Error("Upstream unavailable");
  const data = await response.json();
  const head = Array.isArray(data) ? data[0]?.sha : data?.sha;
  if (typeof head !== "string" || !/^[a-f0-9]{40,64}$/.test(head)) throw new Error("Missing revision");
  return head;
}

export function watchLink(url:string, revision:string) {
  return "/notifications?"+new URLSearchParams({repository:url,pin:revision}).toString();
}
