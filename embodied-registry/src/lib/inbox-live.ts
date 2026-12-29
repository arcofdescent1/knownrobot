import "server-only";
import { after } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export function inboxChannel(db: SupabaseClient, account: string) {
  return db.channel("inbox:" + account, { config: { private: true } });
}

// Refresh persisted data through the authenticated session. Never broadcast message bodies.
export function signalInboxes(db: SupabaseClient, ...accounts: string[]) {
  after(async () => {
    try {
      await db.realtime.setAuth();
      await Promise.all([...new Set(accounts)].map(async account => {
        const result = await inboxChannel(db, account).httpSend("changed", {}, { timeout: 3000 });
        if (!result.success) console.warn("Inbox broadcast unavailable", result.status);
      }));
    } catch {
      // A committed send remains successful. Clients also reconcile after missed signals.
      console.warn("Inbox broadcast unavailable");
    }
  });
}
