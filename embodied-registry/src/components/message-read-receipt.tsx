"use client";
import { useEffect, useState } from "react";
import { markConversationRead } from "@/app/community-actions";

export function MessageReadReceipt({ conversationId, through }: { conversationId: string; through: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    markConversationRead(conversationId, through)
      .then(() => { if (active) setFailed(false); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [conversationId, through]);
  return failed ? <p role="status">Couldn’t sync read status. <button onClick={() => location.reload()}>Retry</button></p> : null;
}
