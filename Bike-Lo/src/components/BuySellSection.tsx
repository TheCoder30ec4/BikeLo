import { Link } from "react-router-dom";
import Reveal from "@/components/landing/Reveal";
import { DocIcon, MagnifierIcon, ShieldIcon, WrenchIcon } from "@/components/landing/icons";

const benefits = [
  { Icon: MagnifierIcon, title: "Inspected before listing", body: "A mechanic goes through every bike before it appears here." },
  { Icon: ShieldIcon, title: "Engine warranty", body: "Engine cover comes with the bikes we sell." },
  { Icon: WrenchIcon, title: "Free servicing", body: "Complimentary service visits after you buy." },
  { Icon: DocIcon, title: "RC transfer assured", body: "We take care of the ownership paperwork." },
];

export default function BuySellSection() {
  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="container mx-auto grid max-w-7xl gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-8">
        <Reveal className="rounded-xl border border-line bg-surface p-6 sm:p-10">
          <h2 className="text-4xl text-brand-ink sm:text-5xl">Buy a bike that has been checked</h2>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2">
            {benefits.map(({ Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <Icon />
                <div>
                  <h3 className="text-xl text-brand-ink">{title}</h3>
                  <p className="mt-1 text-base text-(--ink-muted)">{body}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link
            to="/bikes"
            className="mt-8 inline-flex min-h-11 items-center rounded-md bg-brand-red px-7 py-3 text-base font-bold text-white transition-colors hover:bg-brand-red-deep"
          >
            Browse bikes
          </Link>
        </Reveal>

        <Reveal delay={0.1} className="flex flex-col justify-between rounded-xl bg-brand-ink p-6 text-white sm:p-10">
          <div>
            <h2 className="text-4xl text-white sm:text-5xl">Selling yours?</h2>
            <p className="mt-4 text-base text-white/80 sm:text-lg">
              Send the make, model, year and kilometres on the sell page. We reply with an offer or a question.
            </p>
          </div>
          <Link
            to="/sell"
            className="mt-8 inline-flex min-h-11 w-fit items-center rounded-md border-2 border-white px-7 py-3 text-base font-bold text-white transition-colors hover:bg-white hover:text-brand-ink"
          >
            Sell your bike
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
