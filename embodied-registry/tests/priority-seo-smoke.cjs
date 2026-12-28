const assert = require("node:assert/strict");

const origin = "https://knownrobot.com";
const datasetGuide = "/lerobot-dataset-version-compatibility";
const pushT = "/collections/pusht-policy-and-dataset";
const pushTArtifact = "/artifacts/huggingface-lerobot-pusht-image";
const actWalkthrough = "/field-notes/before-you-load-an-act-checkpoint-on-an-so-101";
const companions = [
  "/field-notes/so-101-act-camera-names-and-viewpoints",
  "/field-notes/so-101-act-six-action-values",
  "/field-notes/so-101-act-blocked-before-first-trial",
];
const priorities = new Map([
  ["/", { content: /Do your policy and dataset line up/, from: "/validator" }],
  ["/field-notes/lerobot-action-is-pad", { content: /pad\.time\.action/, from: "/field-notes" }],
  ["/field-notes/fetchreach-feedback-control", { content: /144\.47 mm/, from: "/field-notes" }],
  ["/validator", { content: /Read the example result/, from: datasetGuide }],
  [datasetGuide, { content: /Worked mismatch/, from: pushT }],
  [pushT, { content: /Compare the pinned ACT policy/, from: datasetGuide }],
  [pushTArtifact, { content: /Use this dataset in a compatibility check/, from: pushT }],
  [actWalkthrough, { content: /Continue the compatibility check/, from: companions[0] }],
  ...companions.map(path => [path, { content: /Hypothetical example/, from: actWalkthrough }]),
  ["/collections/base-policies-needing-evidence", { content: /Check a base policy for missing reproducibility metadata/, from: "/collections" }],
  ["/field-notes/what-the-validator-cannot-infer", { content: /Try the web validator/, from: "/validator" }],
]);

function tags(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map(([tag]) =>
    Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value])),
  );
}

async function get(path) {
  const response = await fetch(new URL(path, origin), {
    headers: { "User-Agent": "Googlebot" },
    redirect: "manual",
    signal: AbortSignal.timeout(30000),
  });
  assert.equal(response.status, 200, `HTTP status for ${path}`);
  assert.doesNotMatch(response.headers.get("x-robots-tag") ?? "", /noindex/i, path);
  return response.text();
}

async function main() {
  const paths = new Set([...priorities.keys(), ...Array.from(priorities.values(), page => page.from), "/sitemap.xml"]);
  const pages = new Map(await Promise.all(Array.from(paths, async path => [path, await get(path)])));
  const sitemap = new Set(Array.from(pages.get("/sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => new URL(url).href));
  const titles = new Set();
  const descriptions = new Set();
  for (const [path, { content, from }] of priorities) {
    const html = pages.get(path);
    const head = html.slice(0, html.indexOf("</head>"));
    const canonical = new URL(path, origin).href;
    assert.deepEqual(tags(head, "link").filter(tag => tag.rel === "canonical").map(tag => new URL(tag.href).href), [canonical], path);
    assert.equal(tags(html, "link").filter(tag => tag.rel === "canonical").length, 1, path);
    const meta = tags(head, "meta");
    assert.ok(meta.some(tag => tag.name === "robots" && /\bindex\b/.test(tag.content)), path);
    assert.ok(!meta.some(tag => ["robots", "googlebot"].includes(tag.name) && /\bnoindex\b/.test(tag.content)), path);
    const title = head.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = meta.find(tag => tag.name === "description")?.content;
    assert.ok(title && !titles.has(title), `unique title for ${path}`);
    assert.ok(description && !descriptions.has(description), `unique description for ${path}`);
    titles.add(title);
    descriptions.add(description);
    assert.ok(sitemap.has(canonical), `sitemap entry for ${path}`);
    const renderedHtml = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    const mainContent = Array.from(renderedHtml.matchAll(/<main\b[^>]*>([\s\S]*?)<\/main>/gi), ([, main]) => main)
      .find(main => /<h1\b/i.test(main));
    assert.ok(mainContent, `rendered main heading for ${path}`);
    assert.match(mainContent, content, `server-rendered content at ${path}`);
    assert.ok(tags(pages.get(from), "a").some(tag => tag.href?.split("#")[0] === path), `${from} links to ${path}`);
    console.log(`PASS ${path} (linked from ${from})`);
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
