"use client";

import {Compass,Box,Layers,MessageSquare,HeartHandshake,ClipboardCheck,ListChecks,Stethoscope,ScrollText,LayoutDashboard,Bot,Mail,Bell,GitPullRequest,Building2,Plug,UserRound,Settings,ShieldCheck,type LucideIcon} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavigationItem = {
  href: string;
  label: string; icon:LucideIcon;
  sections?: string[];
};

const primaryItems: NavigationItem[] = [
  { icon:Compass, href: "/discover", label: "Discover" },
  { icon:Box, href: "/artifacts", label: "Artifacts", sections: ["/artifacts", "/evaluations", "/hardware"] },
  { icon:Layers, href: "/collections", label: "Collections" },
  { icon:MessageSquare, href: "/discussions", label: "Discussions" },
  { icon:HeartHandshake, href: "/opportunities", label: "Contribute" },
  { icon:ClipboardCheck, href: "/validator", label: "Validator" },
  { icon:ListChecks, href: "/assessments", label: "Assessments" },
  { icon:Stethoscope, href: "/robot-doctor", label: "Robot Doctor" },
  { icon:ScrollText, href: "/terms", label: "Terms", sections: ["/terms", "/privacy"] },
];

const accountItems: NavigationItem[] = [
  { icon:LayoutDashboard, href: "/dashboard", label: "Overview" },
  { icon:Bot, href: "/my-robot", label: "My Robot" },
  { icon:Mail, href: "/messages", label: "Messages" },
  { icon:Bell, href: "/notifications", label: "Notifications" },
  { icon:GitPullRequest, href: "/contributions", label: "Contributions" },
  { icon:Building2, href: "/organizations", label: "Organizations" },
  { icon:Plug, href: "/settings/mcp", label: "MCP access" },
  { icon:UserRound, href: "/settings/profile", label: "Profile" },
  { icon:Settings, href: "/settings/account", label: "Account" },
  { icon:ShieldCheck, href: "/settings/security", label: "Security" },
];

function isCurrent(pathname: string, item: NavigationItem) {
  const sections = item.sections || [item.href];
  return sections.some(section => pathname === section || pathname.startsWith(`${section}/`));
}

function NavigationLinks({ items }: { items: NavigationItem[] }) {
  const pathname = usePathname();
  return items.map(item => {
    const current = isCurrent(pathname, item);
    return <Link key={item.href} href={item.href} aria-current={current ? "page" : undefined} className={current ? "nav-active" : undefined}><item.icon aria-hidden="true" size={16}/>{item.label}</Link>;
  });
}

export function PrimaryNavigation() {
  return <nav aria-label="Primary navigation"><NavigationLinks items={primaryItems} /></nav>;
}

export function MobilePrimaryNavigation() {
  const pathname = usePathname();
  const activeLabel = primaryItems.find(item => isCurrent(pathname, item))?.label;
  return <details className="mobile-nav"><summary aria-label={activeLabel ? `Open navigation, current section: ${activeLabel}` : "Open navigation"}><span>Menu</span>{activeLabel ? <strong>{activeLabel}</strong> : null}</summary><nav aria-label="Mobile navigation"><NavigationLinks items={primaryItems} /></nav></details>;
}

export function AccountNavigation() {
  return <nav className="account-nav" aria-label="Account navigation"><NavigationLinks items={accountItems} /></nav>;
}
