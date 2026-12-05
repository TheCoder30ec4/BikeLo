import OfficeCard from "@/components/OfficeCard";

export default function About() {
  return (
    <div className="pt-16 min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 max-w-3xl">
        <h1 className="text-5xl sm:text-6xl text-brand-ink mb-2">About 2TruePrice</h1>
        <p className="text-lg text-ink-muted mb-10">
          True Price. Right Ride. Pre owned 2 wheelers, bought and sold in the open.
        </p>

        <div className="space-y-6 text-brand-charcoal leading-relaxed">
          <p>
            2TruePrice is a platform built to change the way India buys, sells, and maintains
            two-wheelers.
          </p>

          <p>
            We set out to make an honest, transparent, and stress-free way to move on two wheels.
            That means no hidden costs, no unclear paperwork, and no unreliable vehicles: verified
            bikes, fair pricing, and support from first search to final handover.
          </p>

          <p>
            We put customers first, check every vehicle, and keep quality consistent. Bikes,
            service, and spare parts sit in one place, so riders deal with one team.
          </p>

          <p>
            Driven by trust, powered by technology, and guided by strong values, we are building a
            reliable two-wheeler marketplace for working families and everyday riders.
          </p>

          <p className="text-3xl text-brand-ink pt-4" style={{ fontFamily: "var(--font-display)" }}>
            True Price. Right Ride.
          </p>
        </div>

        <OfficeCard size="large" className="mt-12" />
      </div>
    </div>
  );
}
