import { getSessionClient } from "@/lib/supabase/session";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import { pulse } from "@/lib/chat-status";
import { inboxChannel } from "@/lib/inbox-live";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(request: Request) {
  const session = await getSessionClient();
  const user = (await session?.auth.getUser())?.data.user;
  if (!user?.email_confirmed_at) return new Response(null, { status: 401 });
  const db = getServiceSupabaseClient();
  if (!db) return new Response(null, { status: 503 });
  const channel = inboxChannel(db, user.id);
  const encoder = new TextEncoder();
  let stop = () => {};
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      let ended = false;
      const emit = (text: string) => {
        if (!ended) controller.enqueue(encoder.encode(text + "\n\n"));
      };
      const heartbeat = setInterval(() => emit(": keepalive"), 15000);
      // Recheck the HTTP-only session regularly, including after sign-out in another tab.
      const expires = setTimeout(() => stop(), 105000);
      stop = () => {
        if (ended) return;
        ended = true;
        clearTimeout(expires);
        clearInterval(heartbeat);
        request.signal.removeEventListener("abort", stop);
        void db.removeChannel(channel).catch(() => {});
        try { controller.close(); } catch { /* client already disconnected */ }
      };
      if (request.signal.aborted) return stop();
      request.signal.addEventListener("abort", stop, { once: true });
      emit("retry: 2500");
      channel.on("broadcast", { event: "changed" }, () => emit("data: changed"))
        .on("broadcast", { event: "activity" }, ({payload}) => {
          const signal = pulse.safeParse(payload);
          if (signal.success && signal.data.thread)
            emit("event: activity\ndata: " + JSON.stringify(signal.data));
        })
        .subscribe(status => {
          if (status === "SUBSCRIBED") emit("data: ready");
          else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") stop();
        });
    },
    cancel() { stop(); },
  });
  return new Response(body, { headers: {
    "Content-Type": "text/event-stream",
    "Cache-Control": "private, no-store, no-transform",
    "X-Accel-Buffering": "no",
  } });
}
