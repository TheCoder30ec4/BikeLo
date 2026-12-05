import { Link } from "react-router-dom";
import Logo from "@/components/brand/Logo";
import OfficeCard from "@/components/OfficeCard";

const groups = [
  {
    title: "Ride",
    links: [
      { label: "Browse bikes", to: "/bikes" },
      { label: "Buy a bike", to: "/buy" },
      { label: "Sell your bike", to: "/sell" },
    ],
  },
  {
    title: "Care",
    links: [
      { label: "Spare parts", to: "/parts" },
      { label: "Bike service", to: "/service" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", to: "/about" },
      { label: "Sign in", to: "/login" },
      { label: "Create account", to: "/signup" },
    ],
  },
];

const focus =
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-surface-2/90">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
        <div className="space-y-3">
          <Link to="/" aria-label="2TruePrice home" className={`inline-block ${focus}`}>
            <Logo variant="horizontal" className="h-10 w-auto" />
          </Link>
          <p className="max-w-xs text-sm text-ink-muted">
            True Price. Right Ride. Pre owned 2 wheelers, bought and sold at a price you can check.
          </p>
          <OfficeCard className="max-w-xs" />
        </div>
        {groups.map((g) => (
          <nav key={g.title} aria-label={g.title}>
            <h2 className="mb-3 text-xl text-brand-ink">{g.title}</h2>
            <ul className="space-y-2 text-sm">
              {g.links.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className={`text-brand-charcoal hover:text-brand-red ${focus}`}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-4 text-sm text-ink-muted sm:px-6">
          &copy; {new Date().getFullYear()} 2TruePrice. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
