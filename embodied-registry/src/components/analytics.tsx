"use client";

import { recordTraffic } from "@/lib/traffic";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

const measurementId = "G-VX8E3S5LCB";
const consentKey = "knownrobot.analytics-consent.v1";
const consentEvent = "knownrobot:analytics-consent";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    "ga-disable-G-VX8E3S5LCB"?: boolean;
  }
}

type Consent = "accepted" | "declined" | null;

function subscribeToConsent(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(consentEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(consentEvent, callback);
  };
}

function consentSnapshot(): Consent {
  const saved = window.localStorage.getItem(consentKey);
  return saved === "accepted" || saved === "declined" ? saved : null;
}

function eventNameForLink(href: string) {
  if(href==="/discussions#open-checks")return "open_checks_view";
  if(href.startsWith("/artifacts/")&&href.endsWith("#reply-to-discussion"))return "finding_invitation_open";
  if (href.includes("public-evaluation-artifact.yml")) return "artifact_submission_start";
  if (href.includes("problem-conversation.yml")) return "practitioner_conversation_start";
  if (href.includes("design-partner.yml")) return "design_partner_application_start";
  if (href.includes("sprint-application.yml")) return "sprint_application_start";
  if (href === "/submit" || href.startsWith("/submit?")) return "evaluation_submission_start";
  if (href.includes("docs/validator.md")) return "validator_guide_open";
  if (href === "/schema/robot-skill/1.0.json") return "validator_schema_download";
  return null;
}

function routeEvent(pathname: string) {
  if (pathname === "/artifacts/import") return "artifact_import_view";
  if (/^\/artifacts\/[^/]+$/.test(pathname)) return "artifact_detail_view";
  if (/^\/artifacts\/[^/]+\/collaborate$/.test(pathname)) return "artifact_collaboration_view";
  if (/^\/assessments\/[^/]+$/.test(pathname)) return "assessment_detail_view";
  if (pathname === "/assessments") return "assessment_index_view";
  if (pathname === "/validator") return "validator_view";
  if (pathname === "/participate") return "participation_view";
  if (pathname === "/sprints") return "sprint_view";
  return null;
}

function analyticsUrl(value: string) {
  if (!value) return "";
  const url = new URL(value);
  url.hash = "";
  url.searchParams.delete("verified_signup");
  url.searchParams.delete("q");
  for(const field of ["source","sourcePin","paired","pairedPin","check","person","conversation"]) url.searchParams.delete(field);
  if(url.pathname.startsWith("/messages/"))url.pathname="/messages";
  if (url.origin === window.location.origin &&
    /^\/(?:notifications|validator\/checks|signup|login|auth\/callback|artifacts\/import)(?:\/|$)/.test(url.pathname)) {
    url.search = "";
  }
  return url.href;
}

export function sendEvent(name: string, parameters: Record<string, string> = {}) {
  if (consentSnapshot() !== "accepted") return;
  const visit = recordTraffic(name);
  window.gtag?.("event", name, {
    send_to: measurementId,
    ...(visit && { entry_path: visit.landing }),
    ...(visit?.channel === "qa" && { traffic_type: "knownrobot_qa" }),
    page_location: analyticsUrl(window.location.href),
    page_referrer: analyticsUrl(document.referrer),
    ...parameters,
  });
}

function choose(value: Exclude<Consent, null>) {
  if (value === "declined") {
    sessionStorage.removeItem("knownrobot.visit.v1");
    localStorage.removeItem("knownrobot.signup-visit.v1");
  }
  window.localStorage.setItem(consentKey, value);
  window.dispatchEvent(new Event(consentEvent));
}

export function AnalyticsSettings() {
  const consent = useSyncExternalStore(subscribeToConsent, consentSnapshot, () => null);
  return <div>
    <p role="status">Analytics preference: {consent ?? "undecided"}</p>
    <button className="primary-link" type="button" onClick={() => choose(consent === "accepted" ? "declined" : "accepted")}>
      {consent === "accepted" ? "Turn off analytics" : "Allow optional analytics"}
    </button>
  </div>;
}

export function Analytics() {
  const pathname = usePathname();
  const consent = useSyncExternalStore(subscribeToConsent, consentSnapshot, () => null);

  useEffect(() => {
    window[`ga-disable-${measurementId}`] = consent !== "accepted";
    if (consent !== "accepted") return;
    if (!window.gtag) {
      const queue = window.dataLayer ??= [];
      window.gtag = function () {
        // The Google tag queue expects the arguments object used by gtag.js.
        // eslint-disable-next-line prefer-rest-params
        queue.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("consent", "default", {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      window.gtag("config", measurementId, {
        send_page_view: false,
        allow_google_signals: false,
      });
    }
    sendEvent("page_view", {
      page_path: pathname,
      page_title: document.title,
    });
    const name = routeEvent(pathname);
    if (name) sendEvent(name, { page_path: pathname });
    const url = new URL(window.location.href);
    if (url.searchParams.get("verified_signup") === "1") {
      sendEvent("signup_verified", { page_path: pathname });
      url.searchParams.delete("verified_signup");
      window.history.replaceState(window.history.state, "", url);
    }
  }, [consent, pathname]);

  useEffect(() => {
    if (consent !== "accepted") return;
    const click = (event: MouseEvent) => {
      const anchor = (event.target as Element | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      const name = eventNameForLink(href);
      if (name) sendEvent(name, { link_url: anchor.href, page_path: window.location.pathname });
    };
    const submit = (event: SubmitEvent) => {
      const form = event.target as HTMLFormElement;
      const workflowEvent = form.dataset.analyticsEvent;
      if (workflowEvent) {
        sendEvent(workflowEvent, { page_path: window.location.pathname });
      }
      if (window.location.pathname === "/submit") {
        const mode = new FormData(form).get("mode");
        sendEvent("evaluation_submit_attempt", {
          submission_mode: mode === "publish" ? "publish" : "draft",
        });
      }
    };
    document.addEventListener("click", click);
    document.addEventListener("submit", submit);
    return () => {
      document.removeEventListener("click", click);
      document.removeEventListener("submit", submit);
    };
  }, [consent]);



  return <>
    {consent === "accepted" && <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive" />}
    {consent === null && <aside className="analytics-consent" aria-label="Analytics preference">
      <div><strong>Help improve KnownRobot.</strong><p>Optional KnownRobot counters and Google Analytics measure which public evidence and workflows are useful. We do not send account form contents, policy files, email addresses, or private drafts.</p><a href="/privacy">Privacy details</a></div>
      <div><button type="button" onClick={() => choose("accepted")}>Allow analytics</button><button type="button" className="secondary" onClick={() => choose("declined")}>No thanks</button></div>
    </aside>}
  </>;
}
