import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface BackgroundComponentsProps {
  children?: ReactNode;
  className?: string;
}

// Fixed, static CSS backdrop: a faint red-tinted grid plus a soft red glow at the top.
// Pure CSS gradients, no per-tile DOM nodes. Purpose: gives white pages the brand's red tint.
export const BackgroundComponents = ({ children, className }: BackgroundComponentsProps) => (
  <div className={cn("min-h-screen w-full relative", className)}>
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
      style={{
        backgroundImage: `
          radial-gradient(ellipse 80% 50% at 50% 0%, rgb(225 6 0 / 0.10) 0%, transparent 70%),
          radial-gradient(ellipse 50% 40% at 100% 100%, rgb(225 6 0 / 0.05) 0%, transparent 70%),
          linear-gradient(to right, rgb(225 6 0 / 0.06) 1px, transparent 1px),
          linear-gradient(to bottom, rgb(225 6 0 / 0.06) 1px, transparent 1px)
        `,
        backgroundSize: "auto, auto, 56px 56px, 56px 56px",
      }}
    />
    <div className="relative z-10 min-h-screen">{children}</div>
  </div>
);
