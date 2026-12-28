import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import {
  accountActivitySummarySchema,
  privacySafeAccountSummary,
  reportingTokenAccepted,
} from "@/lib/operator-report";

export const dynamic = "force-dynamic";

const responseHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "Content-Type": "application/json; charset=utf-8",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

const count = z.number().int().nonnegative();
const validatorFunnel = z.object({
  accounts_created: count,
  accounts_verified: count,
  first_checks_saved: count,
  created_cohort_verified: count,
  created_cohort_first_saved: count,
});

export async function GET(request: Request) {
  if (
    !reportingTokenAccepted(
      request.headers.get("authorization"),
      process.env.KNOWNROBOT_REPORTING_TOKEN,
    )
  )
    return Response.json(
      { error: "Not authorized." },
      { status: 401, headers: { ...responseHeaders, "WWW-Authenticate": "Bearer" } },
    );

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    return Response.json(
      { error: "Reporting service is unavailable." },
      { status: 503, headers: responseHeaders },
    );

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        }),
    },
  });
  const to = new Date();
  to.setUTCHours(0, 0, 0, 0);
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - 28);
  const [activity, funnel, traffic] = await Promise.all([
    client.rpc("operator_account_activity_summary", { p_as_of: new Date().toISOString() }),
    client.rpc("operator_validator_funnel", { p_from: from.toISOString(), p_to: to.toISOString() }),
    client.from("traffic_counts").select("day,landing,channel,event,hits",{count:"exact"}).gte("day",from.toISOString().slice(0,10)).order("day",{ascending:false}),
  ]);
  const { data, error } = activity;
  const parsed = accountActivitySummarySchema.safeParse(data);
  if (error || !parsed.success)
    return Response.json(
      { error: "Reporting service is unavailable." },
      { status: 503, headers: responseHeaders },
    );
  const counts = validatorFunnel.safeParse(funnel.data);
  return Response.json({
    ...privacySafeAccountSummary(parsed.data),
    consented_traffic: traffic.error ? null : { includes_today:true, rows:traffic.data, total_rows:traffic.count },
    validator_funnel: {
      from_inclusive: from.toISOString(),
      to_exclusive: to.toISOString(),
      counts: !funnel.error && counts.success ? counts.data : null,
    },
  }, {
    headers: responseHeaders,
  });
}
