import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "@/components/landing/Reveal";
import { getBikes, mapBikeResponseToBike } from "@/services/bikeService";
import type { Bike } from "@/types/bike";
import { formatLakhs } from "@/lib/price";

const SHOWN = 3;

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; bikes: Bike[] };

export default function PopularBikes() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    getBikes(ctrl.signal)
      .then((rows) => setState({ status: "ready", bikes: rows.slice(0, SHOWN).map(mapBikeResponseToBike) }))
      .catch((e) => {
        if (!ctrl.signal.aborted) {
          console.error("PopularBikes: failed to load /bikes/", e);
          setState({ status: "error" });
        }
      });
    return () => ctrl.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="container mx-auto max-w-7xl">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl text-brand-ink sm:text-5xl lg:text-6xl">Fresh on the lot</h2>
          <Link
            to="/bikes"
            className="text-base font-bold text-brand-ink underline decoration-brand-red decoration-2 underline-offset-4 hover:text-brand-red-deep"
          >
            See every listing
          </Link>
        </Reveal>

        <div className="mt-10" aria-live="polite" aria-busy={state.status === "loading"}>
          {state.status === "loading" && (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading bikes">
              {Array.from({ length: SHOWN }, (_, i) => (
                <li key={i} className="animate-pulse overflow-hidden rounded-xl border border-line bg-surface">
                  <div className="aspect-[4/3] bg-surface-2" />
                  <div className="space-y-3 p-5">
                    <div className="h-5 w-3/4 rounded bg-surface-2" />
                    <div className="h-5 w-1/3 rounded bg-surface-2" />
                  </div>
                </li>
              ))}
            </ul>
          )}

          {state.status === "error" && (
            <div role="alert" className="rounded-xl border border-line bg-surface p-8">
              <p className="text-lg text-brand-ink">We could not load the bikes just now.</p>
              <button
                type="button"
                onClick={retry}
                className="mt-4 min-h-11 cursor-pointer rounded-md bg-brand-red px-6 py-2 text-base font-bold text-white transition-colors hover:bg-brand-red-deep"
              >
                Try again
              </button>
            </div>
          )}

          {state.status === "ready" && state.bikes.length === 0 && (
            <div className="rounded-xl border border-line bg-surface p-8">
              <p className="text-lg text-brand-ink">No bikes are listed right now.</p>
              <p className="mt-1 text-base text-(--ink-muted)">New stock appears here as soon as it is inspected.</p>
              <Link
                to="/sell"
                className="mt-4 inline-block text-base font-bold text-brand-ink underline decoration-brand-red decoration-2 underline-offset-4"
              >
                Sell your bike
              </Link>
            </div>
          )}

          {state.status === "ready" && state.bikes.length > 0 && (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {state.bikes.map((bike, i) => (
                <li key={bike.id}>
                  <Reveal delay={i * 0.08}>
                    <Link
                      to={`/buy/${bike.id}`}
                      className="group block overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-brand-red"
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-surface-2">
                        {bike.imageUrl ? (
                          <img
                            src={bike.imageUrl}
                            alt={`${bike.year} ${bike.brand} ${bike.model}`}
                            width={640}
                            height={480}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-base text-(--ink-muted)">
                            No photo yet
                          </div>
                        )}
                      </div>
                      <div className="p-5">
                        <h3 className="text-2xl text-brand-ink">
                          {bike.brand} {bike.model}
                        </h3>
                        <p className="mt-1 text-base text-(--ink-muted)">
                          {bike.year}, {bike.kmsDriven.toLocaleString("en-IN")} km
                        </p>
                        <p className="mt-3 font-display text-3xl font-extrabold italic text-brand-ink">
                          {formatLakhs(bike.price)}
                        </p>
                      </div>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
