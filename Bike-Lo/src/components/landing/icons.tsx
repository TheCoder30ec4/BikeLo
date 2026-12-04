import type { ReactNode } from "react";

/** Black line icons with one red accent stroke each. Decorative: always aria-hidden. */
function Icon({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`h-10 w-10 shrink-0 stroke-brand-ink ${className ?? ""}`}
    >
      {children}
    </svg>
  );
}
const A = "stroke-brand-red";
type P = { className?: string };

export const BikeIcon = ({ className }: P) => (
  <Icon className={className}>
    <circle cx="12" cy="32" r="7" />
    <circle cx="36" cy="32" r="7" />
    <path d="M12 32l8-14h8l8 14M20 18l4 14H12" />
    <path className={A} d="M28 18l-3-6h6" />
  </Icon>
);
export const TagIcon = ({ className }: P) => (
  <Icon className={className}>
    <path d="M6 24V8a2 2 0 0 1 2-2h16l18 18-18 18z" />
    <circle className={A} cx="15" cy="15" r="3" />
  </Icon>
);
export const SwapIcon = ({ className }: P) => (
  <Icon className={className}>
    <path d="M8 18h30M32 10l8 8-8 8" />
    <path className={A} d="M40 32H10M16 24l-8 8 8 8" />
  </Icon>
);
export const CoinIcon = ({ className }: P) => (
  <Icon className={className}>
    <circle cx="24" cy="24" r="17" />
    <path className={A} d="M17 31L31 17" />
    <circle cx="18" cy="18" r="2.5" />
    <circle cx="30" cy="30" r="2.5" />
  </Icon>
);
export const ShieldIcon = ({ className }: P) => (
  <Icon className={className}>
    <path d="M24 5l15 6v11c0 10-6 17-15 21C15 39 9 32 9 22V11z" />
    <path className={A} d="M17 24l5 5 9-10" />
  </Icon>
);
export const MagnifierIcon = ({ className }: P) => (
  <Icon className={className}>
    <circle cx="21" cy="21" r="13" />
    <path className={A} d="M31 31l11 11" />
  </Icon>
);
export const WrenchIcon = ({ className }: P) => (
  <Icon className={className}>
    <path d="M30 6a10 10 0 0 0-9 14L6 35a4 4 0 0 0 7 7l15-15a10 10 0 0 0 14-9l-7 7-6-2-2-6z" />
    <circle className={A} cx="10" cy="38" r="1.5" />
  </Icon>
);
export const DocIcon = ({ className }: P) => (
  <Icon className={className}>
    <path d="M10 5h19l9 9v29H10z" />
    <path className={A} d="M17 28l5 5 9-10" />
  </Icon>
);
