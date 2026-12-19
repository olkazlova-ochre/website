"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { captureAttribution, track } from "@/lib/analytics";

export function AnalyticsTracker() {
  const pathname = usePathname();
  useEffect(() => {
    captureAttribution();
  }, []);
  useEffect(() => {
    if (!pathname) return;
    const parts = pathname.split("/");
    const section = parts[2] || "home";
    track("page_view", { section });
    if (section === "services" && parts[3]) track("service_view", { service: parts[3] });
    if (section === "work" && parts[3]) track("portfolio_view", { project: parts[3] });
  }, [pathname]);
  return null;
}
