import { z } from "zod";
import { channels, events, pages } from "@/lib/traffic";
import { fieldNotes } from "@/lib/field-notes";
import { getServiceSupabaseClient } from "@/lib/supabase/server";

const input = z.object({
  event:z.enum(events), channel:z.enum(channels),
  landing:z.enum([...pages,...fieldNotes.map(n => "/field-notes/" + n.slug)])
}).strict();

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin ||
      !request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length") ?? 9999) > 512) return new Response(null,{status:403});
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null,{status:400});
  const client = getServiceSupabaseClient();
  if (!client) return new Response(null,{status:503});
  const {event,channel,landing} = parsed.data;
  const {error} = await client.rpc("count_traffic",{p_event:event,p_channel:channel,p_landing:landing});
  return new Response(null,{status:error ? 503 : 204});
}
