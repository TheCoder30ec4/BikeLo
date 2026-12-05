import { useEffect, useRef } from "react";
import { animate, svg } from "animejs";
import { motion, useReducedMotion } from "motion/react";
import Reveal from "./Reveal";

const steps = [
  { title: "Find a bike", body: "Filter listings by price, brand and year, or search by model." },
  { title: "Talk to us", body: "Ask about condition, papers and finance by call or in the app." },
  { title: "Inspected and covered", body: "Each bike is inspected before listing and carries an engine warranty." },
  { title: "Ride out", body: "We handle the RC transfer as part of the sale." },
];

export default function HowItWorks() {
  const box = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const reduce = useReducedMotion();

  // Draw the connector once when the steps scroll into view. Reduced motion: stays fully drawn.
  useEffect(() => {
    const el = box.current;
    const p = path.current;
    if (!el || !p || reduce || typeof IntersectionObserver === "undefined") return;
    const anim = animate(svg.createDrawable(p), {
      draw: ["0 0", "0 1"],
      duration: 1800,
      ease: "inOutQuad",
      autoplay: false,
    });
    anim.seek(0);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          anim.play();
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      anim.revert();
    };
  }, [reduce]);

  return (
    <section id="how-it-works" className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="container mx-auto max-w-7xl">
        <Reveal>
          <h2 className="max-w-xl text-4xl text-brand-ink sm:text-5xl lg:text-6xl">From listing to your garage</h2>
        </Reveal>

        <div ref={box} className="relative mt-12 lg:mt-16">
          {/* Connector, desktop only. Circles sit on the path at 12.5%, 37.5%, 62.5%, 87.5%. */}
          <svg
            viewBox="0 0 1000 56"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
            className="pointer-events-none absolute inset-x-0 top-0 hidden h-14 w-full lg:block"
          >
            <path
              ref={path}
              d="M125 28C200 -6 300 62 375 28S550 62 625 28S800 62 875 28"
              fill="none"
              className="stroke-brand-red"
              strokeWidth={3}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <ol className="relative grid gap-10 lg:grid-cols-4 lg:gap-0">
            {steps.map((s, i) => (
              <motion.li
                key={s.title}
                className="flex gap-5 lg:flex-col lg:items-center lg:px-6 lg:text-center"
                initial={reduce ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: i * 0.12, ease: "easeOut" }}
              >
                <span
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-brand-ink bg-surface text-2xl text-brand-ink"
                  style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontWeight: 800 }}
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-2xl text-brand-ink">{s.title}</h3>
                  <p className="mt-2 max-w-xs text-base text-(--ink-muted)">{s.body}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
