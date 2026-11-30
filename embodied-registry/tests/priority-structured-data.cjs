const assert = require("node:assert/strict");

const origin = process.env.SEO_ORIGIN || "https://knownrobot.com";
const canonicalOrigin = "https://knownrobot.com";
const priorities = [
  ["/","WebSite"],
  ["/validator","WebApplication"],
  ["/lerobot-dataset-version-compatibility","TechArticle"],
  ["/collections/pusht-policy-and-dataset","CollectionPage"],
  ["/artifacts/huggingface-lerobot-pusht-image","Dataset"],
  ["/field-notes/before-you-load-an-act-checkpoint-on-an-so-101","Article"],
  ["/field-notes/so-101-act-camera-names-and-viewpoints","Article"],
  ["/field-notes/so-101-act-six-action-values","Article"],
  ["/field-notes/so-101-act-blocked-before-first-trial","Article"],
  ["/collections/base-policies-needing-evidence","CollectionPage"],
  ["/field-notes/what-the-validator-cannot-infer","Article"],
  ["/field-notes/pusht-act-policy-dataset-feature-map","Article"],
  ["/field-notes/diffusion-pusht-missing-policy-preprocessor","Article"],
];

function plain(html) {
  const entities = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };
  return html.replace(/<[^>]+>/g, "")
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (entity, key) => {
      if (key.startsWith("#x")) return String.fromCodePoint(parseInt(key.slice(2), 16));
      if (key.startsWith("#")) return String.fromCodePoint(Number(key.slice(1)));
      return entities[key] ?? entity;
    }).replace(/\s+/g, " ").trim();
}

async function check(path, type) {
  const url = new URL(path, canonicalOrigin).href;
  const response = await fetch(new URL(path, origin), {
    headers: { "User-Agent": "Googlebot" },
    redirect: "manual",
    signal: AbortSignal.timeout(30000),
  });
  assert.equal(response.status, 200, path);
  const html = await response.text();
  const head = html.split("</head>", 1)[0];
  assert.ok(head.match(/<title>([^<]+)<\/title>/)?.[1], "page title");
  assert.ok(head.match(/<meta name="description" content="([^"]+)"/)?.[1], "meta description");
  const nodes = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap(([, json]) => JSON.parse(json));
  const extras = type === "TechArticle" ? ["BreadcrumbList", "FAQPage"]
    : type === "Article" ? ["BreadcrumbList"] : [];
  const expected = ["WebSite", "Organization", ...extras];
  if (type !== "WebSite") expected.push(type);
  assert.deepEqual(nodes.map(node => node["@type"]).sort(), expected.sort());
  for (const node of nodes) assert.equal(node["@context"], "https://schema.org");
  const find = kind => nodes.find(node => node["@type"] === kind);
  for (const kind of ["WebSite", "Organization"]) {
    assert.equal(find(kind).name, "Known Robot");
    assert.equal(new URL(find(kind).url).href, canonicalOrigin + "/");
  }
  const rendered = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  const visible = plain(rendered);
  const heading = plain(rendered.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || "");
  assert.ok(heading, "rendered heading");
  const page = find(type);
  assert.equal(new URL(page.url).href, url);
  if (type === "Article" || type === "TechArticle") {
    assert.equal(page.headline, heading);
    assert.equal(page.mainEntityOfPage, url);
    assert.equal(page.author["@type"], "Organization");
    assert.ok(visible.includes(page.author.name));
    assert.match(page.datePublished, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(rendered.includes('dateTime="' + page.datePublished + '"') ||
      rendered.includes('datetime="' + page.datePublished + '"'));
    assert.ok(!page.image || !page.image.endsWith("/opengraph-image"));
    const crumbs = find("BreadcrumbList").itemListElement;
    assert.ok(crumbs.length >= 2);
    crumbs.forEach((crumb, i) => {
      assert.equal(crumb["@type"], "ListItem");
      assert.equal(crumb.position, i + 1);
      assert.ok(crumb.name && new URL(crumb.item).origin === canonicalOrigin);
    });
    assert.equal(crumbs.at(-1).item, url);
    assert.equal(crumbs.at(-1).name, heading);
  }
  if (type === "TechArticle") {
    assert.ok(page.keywords.every(keyword => typeof keyword === "string"));
    for (const question of find("FAQPage").mainEntity) {
      assert.equal(question["@type"], "Question");
      assert.equal(question.acceptedAnswer["@type"], "Answer");
      assert.ok(visible.includes(question.name));
      assert.ok(visible.includes(question.acceptedAnswer.text));
    }
  }
  if (type === "CollectionPage" || type === "Dataset") {
    assert.equal(page.name, heading);
    assert.ok(page.description?.trim() && visible.includes(page.description.trim()));
  }
  if (type === "Dataset") {
    assert.ok(page.description.length >= 50);
    assert.ok(visible.includes(page.identifier) && rendered.includes(page.sameAs));
  }
  if (type === "WebApplication") {
    assert.ok(visible.toLowerCase().includes(page.name.toLowerCase()));
    assert.equal(page.isAccessibleForFree, true);
    assert.equal(page.offers["@type"], "Offer");
    assert.equal(page.offers.price, "0");
    for (const property of ["codeRepository", "softwareVersion", "license"]) {
      assert.ok(!(property in page), property);
    }
  }
  console.log("PASS " + path + " " + expected.join(", "));
}

Promise.allSettled(priorities.map(async ([path, type]) => {
  try {
    await check(path, type);
  } catch (error) {
    throw new Error(path + ": " + error.message, { cause: error });
  }
})).then(results => {
  for (const result of results) {
    if (result.status === "rejected") {
      console.error(result.reason.message);
      process.exitCode = 1;
    }
  }
});
