import { Link } from "react-router-dom";
import { Instagram, Phone } from "lucide-react";
import Logo from "@/components/brand/Logo";
import OfficeCard from "@/components/OfficeCard";

type FooterLink = { label: string; to?: string; href?: string };

const columns: { title: string; links: FooterLink[] }[][] = [
  [
    { title: "Company", links: [{ label: "Who we are", to: "/about" }] },
    {
      title: "Processes",
      links: [{ label: "How buying works", to: "/#how-it-works" }],
    },
  ],
  [
    {
      title: "Offerings",
      links: [
        { label: "Buy bike", to: "/buy" },
        { label: "Sell bike", to: "/sell" },
        { label: "Bike insurance", to: "/insurance" },
        { label: "Spare parts", to: "/parts" },
      ],
    },
  ],
  [
    {
      title: "Policies & terms",
      links: [
        { label: "Privacy policy", to: "/privacy" },
        { label: "Terms & conditions", to: "/terms" },
        { label: "Account deletion", to: "/account-deletion" },
      ],
    },
  ],
  [
    {
      title: "Contact us",
      links: [
        { label: "Trade with us", to: "/sell" },
        { label: "sales@2rueprice.com", href: "mailto:sales@2rueprice.com" },
        { label: "+91 9177877996", href: "tel:+919177877996" },
      ],
    },
  ],
];

const locations = [
  "2rueprice.com Hub (Old Alwal)",
  "SSV Multibrand Hub",
  "GearUp VOC Hub",
];

const focus =
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const linkCls = `text-white/85 underline-offset-4 hover:text-white hover:underline ${focus}`;
const btn = `inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-bold ${focus}`;

export default function Footer() {
  return (
    <footer className="bg-brand-ink text-white">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="space-y-6">
          <Link
            to="/"
            aria-label="2rueprice.com home"
            className={`inline-block rounded-md bg-white px-3 py-2 ${focus}`}
          >
            <Logo variant="horizontal" className="h-9 w-auto" />
          </Link>
          <div className="max-w-lg space-y-2 text-sm leading-relaxed text-white/85">
            <p>
              2rueprice.com is the most trusted way of buying and selling used
              bikes. Select online and book a test ride at your home or at a
              2rueprice.com Hub near you. Get a free one-year comprehensive
              service warranty with Assured Resale Value on every 2rueprice.com
              bike.
            </p>
            <p>
              (*)subject to certain{" "}
              <Link
                to="/terms"
                className="font-medium text-white underline underline-offset-4 hover:text-white/80"
              >
                terms and conditions
              </Link>
              .
            </p>
          </div>
          <a
            href="https://www.instagram.com/2rueprice.official/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="2rueprice.com on Instagram"
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/30 text-white hover:border-brand-red hover:bg-brand-red ${focus}`}
          >
            <Instagram className="h-5 w-5" aria-hidden="true" />
          </a>
          <div className="flex flex-wrap gap-3">
            <a
              href="tel:+919177877996"
              className={`${btn} bg-brand-red text-white hover:bg-brand-red-deep`}
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              +91 9177877996
            </a>
            <Link
              to="/sell"
              className={`${btn} border border-white/60 text-white hover:bg-white hover:text-brand-ink`}
            >
              Get Instant Quotes
            </Link>
            <Link
              to="/buy"
              className={`${btn} border border-white/60 text-white hover:bg-white hover:text-brand-ink`}
            >
              Browse Bikes
            </Link>
          </div>
          <div className="space-y-1 text-sm text-white/75">
            <p>&copy; 2024 BIKEZLO MOTORRAD INDIA LLP.</p>
            <p>All rights reserved.</p>
            <p>CIN: U74999HR2019PTC077781</p>
          </div>
        </div>

        <div className="space-y-10">
          <div className="grid gap-10 sm:grid-cols-2 xl:grid-cols-4">
            {columns.map((col) => (
              <div key={col[0].title} className="space-y-8">
                {col.map((g) => (
                  <nav key={g.title} aria-label={g.title}>
                    <h2 className="mb-3 border-b-2 border-brand-red pb-2 text-lg font-bold text-white">
                      {g.title}
                    </h2>
                    <ul className="space-y-2.5 text-sm">
                      {g.links.map((l) => (
                        <li key={l.label}>
                          {l.to ? (
                            <Link to={l.to} className={linkCls}>
                              {l.label}
                            </Link>
                          ) : (
                            <a href={l.href} className={linkCls}>
                              {l.label}
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </nav>
                ))}
              </div>
            ))}
          </div>
          <OfficeCard className="max-w-sm" />
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-sm sm:px-6 md:flex-row md:items-center md:gap-6">
          <h2 className="font-bold text-white">Our locations</h2>
          <ul className="flex flex-col gap-2 text-white/85 md:flex-row md:gap-0">
            {locations.map((l) => (
              <li
                key={l}
                className="md:border-l md:border-white/30 md:px-5 md:first:border-l-0 md:first:pl-0"
              >
                {l}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
