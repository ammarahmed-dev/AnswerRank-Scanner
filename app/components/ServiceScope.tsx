"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { SERVICE_ENGAGEMENTS, type ServiceEnquiry } from "@/lib/service-enquiry";

type Scope = ServiceEnquiry["engagement"];
const ScopeContext = createContext<[Scope, (value: Scope) => void] | null>(null);

export function ServiceScopeProvider({ children }: { children: ReactNode }) {
  const choice = useState<Scope>("unsure");
  return <ScopeContext.Provider value={choice}>{children}</ScopeContext.Provider>;
}

export function useServiceScope() {
  const shared = useContext(ScopeContext);
  const local = useState<Scope>("unsure");
  return shared ?? local;
}

export function DiscussScope({ scope }: { scope: Exclude<Scope, "unsure"> }) {
  const [, choose] = useServiceScope();
  const label = SERVICE_ENGAGEMENTS.find(option => option.value === scope)!.label;
  return (
    <a href="#enquiry" className="btn btn-secondary"
      onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        if (document.getElementById("service-engagement")?.matches(":disabled")) return;
        choose(scope);
      }}>
      Discuss {label}
    </a>
  );
}
