"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

const FEATURES = [
  { href: "/scan",    label: "Scan",    desc: "Check your AI visibility score",    emoji: "⚡" },
  { href: "/compare", label: "Compare", desc: "Side-by-side URL comparison",        emoji: "⚖️" },
  { href: "/audit",   label: "Audit",   desc: "Multi-page site audit",              emoji: "📋" },
  { href: "/monitor", label: "Monitor", desc: "Track score changes over time",      emoji: "📡" },
  { href: "/tools",   label: "Free tools", desc: "llms.txt, AI crawler and schema tools", emoji: "🧰" },
] as const;

export { FEATURES };

export default function FeaturesDropdown() {
  const [mode, setMode] = useState<"closed" | "hover" | "expanded">("closed");
  const open = mode !== "closed";
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) setMode("closed");
    }
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (ref.current?.contains(document.activeElement)) trigger.current?.focus();
      setMode("closed");
    }
    const mobile = window.matchMedia("(max-width: 1200px)");
    function close() { setMode("closed"); }
    mobile.addEventListener("change", close);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", dismiss);
    return () => {
      mobile.removeEventListener("change", close);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", dismiss);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="nav-features"
      onMouseEnter={() => setMode(current => current === "closed" ? "hover" : current)}
      onMouseLeave={() => {
        if (mode === "hover" && !ref.current?.contains(document.activeElement)) setMode("closed");
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setMode("closed");
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={`nav-features-trigger${open ? " is-open" : ""}`}
        onClick={() => setMode(current => current === "expanded" ? "closed" : "expanded")}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
      >
        Features
        <ChevronDown className="nav-features-chevron" aria-hidden="true" />
      </button>

      {open && (
        <div id={panelId} className="nav-features-dropdown">
          {FEATURES.map(({ href, label, desc, emoji }) => (
            <a
              key={href}
              href={href}
              className="nav-features-item"
              onClick={() => setMode("closed")}
            >
              <div className="nav-features-icon">
                <span aria-hidden="true">{emoji}</span>
              </div>
              <div>
                <div className="nav-features-title">{label}</div>
                <div className="nav-features-desc">{desc}</div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
