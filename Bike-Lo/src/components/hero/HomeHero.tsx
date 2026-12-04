import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

export default function HomeHero({ visual }: { visual: ReactNode }) {
  return (
    <section className="relative">
      <div className="container mx-auto grid min-h-[min(640px,calc(100vh-4rem))] grid-cols-1 items-center gap-8 px-4 py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-12">
        <div className="min-w-0">
          <h1 className="font-display text-5xl font-bold leading-[0.95] text-brand-ink [overflow-wrap:break-word] sm:text-6xl lg:text-7xl">
            True Price. <span className="text-brand-red">Right Ride.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-brand-charcoal">
            Buy and sell inspected pre-owned two-wheelers at a fair price.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/buy"
              className="inline-flex min-h-11 items-center rounded-md bg-brand-red px-6 font-semibold text-white hover:bg-brand-red-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
            >
              Buy a bike
            </Link>
            <Link
              to="/sell"
              className="inline-flex min-h-11 items-center rounded-md border-2 border-brand-ink px-6 font-semibold text-brand-ink hover:bg-brand-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
            >
              Sell your bike
            </Link>
          </div>
        </div>
        <div className="w-full max-w-[640px] justify-self-center">{visual}</div>
      </div>
    </section>
  )
}
