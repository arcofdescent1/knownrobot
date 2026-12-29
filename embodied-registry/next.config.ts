import type { NextConfig } from "next";
import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/html-bots";

const nextConfig: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: { root: process.cwd() },
  // Include Googlebot so indexable dynamic routes declare canonicals in the initial HTML head.
  htmlLimitedBots: new RegExp(`${HTML_LIMITED_BOT_UA_RE.source}|Googlebot`, HTML_LIMITED_BOT_UA_RE.flags),
  headers() {
    const privatePages = ["/oauth/:path*", "/settings/mcp"].map(source=>({source,headers:[{key:"X-Frame-Options",value:"DENY"},{key:"Content-Security-Policy",value:"frame-ancestors 'none'"},{key:"Referrer-Policy",value:"no-referrer"}]}));
    const exports = ["record.json", "manifest.json", "citation.json", "credits.json", "badge.svg"].map(name => `/evaluations/:id/${name}`);
    const sources = [...exports, "/sprints/status.json", "/adapters/record.json", "/reproduction-sprints.ics", "/schema/robot-skill/:version.json"];
    if (process.env.VERCEL_ENV === "preview" || process.env.VERCEL_ENV === "development") sources.push("/:path*");
    return [...privatePages,...sources.map(source => ({ source, headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }] }))];
  },
};

export default nextConfig;
