import { Link } from "react-router-dom";
import Reveal from "@/components/landing/Reveal";
import { BikeIcon, CoinIcon, ShieldIcon, SwapIcon, TagIcon, WrenchIcon } from "@/components/landing/icons";

// Exchange and finance have no pages yet; they route to /sell and /about until they do.
const services = [
  { Icon: BikeIcon, title: "Buy", body: "Inspected bikes with an engine warranty.", cta: "Browse bikes", to: "/bikes" },
  { Icon: TagIcon, title: "Sell", body: "Send your bike's details and get an offer.", cta: "Sell my bike", to: "/sell" },
  { Icon: WrenchIcon, title: "Spare parts", body: "Parts, lubricants and accessories for your bike.", cta: "Shop parts", to: "/parts" },
  { Icon: SwapIcon, title: "Exchange", body: "Trade in your current bike against the one you want.", cta: "Start an exchange", to: "/sell" },
  { Icon: CoinIcon, title: "Refinance", body: "Finance a purchase, or refinance a bike you already own.", cta: "Ask about finance", to: "/about" },
  { Icon: ShieldIcon, title: "Insurance", body: "Cover for two-wheelers and four-wheelers.", cta: "Get insured", to: "/insurance" },
];

export default function PremiumServices() {
  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="container mx-auto grid max-w-7xl gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <Reveal>
          <h2 className="text-4xl text-brand-ink sm:text-5xl lg:text-6xl">One place for the whole deal</h2>
          <p className="mt-4 max-w-sm text-base text-(--ink-muted) sm:text-lg">
            Buying, selling, spare parts, trading in, financing and insuring a two-wheeler, handled by the same team.
          </p>
        </Reveal>

        <ul className="divide-y divide-line border-y border-line">
          {services.map(({ Icon, title, body, cta, to }, i) => (
            <li key={title}>
              <Reveal delay={i * 0.06}>
                <Link
                  to={to}
                  className="group flex items-center gap-5 py-5 transition-colors hover:bg-surface-2 sm:px-3"
                >
                  <Icon />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-2xl font-extrabold italic text-brand-ink">{title}</span>
                    <span className="block text-base text-(--ink-muted)">{body}</span>
                  </span>
                  <span className="hidden text-base font-bold text-brand-ink underline decoration-brand-red decoration-2 underline-offset-4 group-hover:text-brand-red-deep sm:block">
                    {cta}
                  </span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
