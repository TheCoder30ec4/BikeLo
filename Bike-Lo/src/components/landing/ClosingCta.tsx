import { Link } from "react-router-dom";
import Reveal from "./Reveal";

export default function ClosingCta() {
  return (
    <section className="px-4 pb-20 pt-8 sm:px-6 lg:px-8 lg:pb-28">
      <Reveal className="container mx-auto max-w-7xl">
        <div className="rounded-xl bg-brand-ink px-6 py-12 sm:px-12 lg:px-16 lg:py-16">
          <h2 className="max-w-2xl text-4xl text-white sm:text-5xl lg:text-6xl">
            Your next ride is already <span className="text-brand-red">listed.</span>
          </h2>
          <p className="mt-4 max-w-xl text-base text-white/80 sm:text-lg">
            Browse what is in stock, or send us the details of the bike you want to sell.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/bikes"
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-red px-7 py-3 text-base font-bold text-white transition-colors hover:bg-brand-red-deep"
            >
              Browse bikes
            </Link>
            <Link
              to="/sell"
              className="inline-flex min-h-11 items-center justify-center rounded-md border-2 border-white px-7 py-3 text-base font-bold text-white transition-colors hover:bg-white hover:text-brand-ink"
            >
              Sell your bike
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
