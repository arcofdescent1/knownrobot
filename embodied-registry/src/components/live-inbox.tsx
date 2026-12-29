"use client";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { ViewerShell } from "@/lib/viewer-shell";

function version(viewer: ViewerShell) {
  return [viewer.inboxVersion,viewer.unreadMessages,viewer.unreadNotifications].join("|");
}

export function LiveInbox({viewer,update}:{viewer:ViewerShell;update:(next:ViewerShell)=>void}) {
  const router = useRouter();
  const path = usePathname();
  const last = useRef(version(viewer));
  useEffect(() => { last.current = version(viewer); }, [viewer]);
  useEffect(() => {
    let active = true, connected = false, dirty = false;
    let timer: number | undefined;
    let pending: AbortController | undefined;
    const stream = new EventSource("/api/account-shell/events");
    async function reconcile() {
      pending?.abort();
      const current = new AbortController();
      pending = current;
      try {
        const response = await fetch("/api/account-shell", {cache:"no-store",signal:current.signal});
        if (!response.ok) return;
        const next: ViewerShell | null = (await response.json()).viewer;
        if (!active || current.signal.aborted) return;
        if (next?.id !== viewer.id) {
          stream.close();
          router.refresh();
          return;
        }
        // Never apply another account's inbox to this page.
        update(next);
        if (version(next) !== last.current) dirty = true;
        last.current = version(next);
        if (dirty && !document.hidden) {
          dirty = false;
          if (["/messages","/notifications","/dashboard"].includes(path)) router.refresh();
        }
      } catch { /* periodic reconciliation retries transient network failures */ }
    }
    function schedule() {
      window.clearTimeout(timer);
      timer = window.setTimeout(reconcile, 100);
    }
    stream.addEventListener("activity", event => {
      if (path === "/messages")
        window.dispatchEvent(new CustomEvent("kr:activity", {detail:JSON.parse(event.data)}));
    });
    stream.onmessage = event => {
      if (event.data === "ready" && path === "/messages")
        window.dispatchEvent(new Event("kr:ready"));
      connected = true;
      if (event.data === "changed") dirty = true;
      schedule();
    };
    stream.onerror = () => { connected = false; };
    const poll = window.setInterval(() => {
      if (!connected && !document.hidden) schedule();
    }, 5000);
    const repair = window.setInterval(schedule, 30000);
    window.addEventListener("online", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      active = false;
      pending?.abort();
      stream.close();
      window.clearTimeout(timer);
      window.clearInterval(poll);
      window.clearInterval(repair);
      window.removeEventListener("online", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [path,router,viewer.id,update]);
  return null;
}
