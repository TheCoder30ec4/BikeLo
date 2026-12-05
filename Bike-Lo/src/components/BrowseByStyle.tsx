import { Link } from "react-router-dom";
import Reveal from "@/components/landing/Reveal";

const categories = [
  { name: "Scooter", slug: "scooter", image: "https://imgd.aeplcdn.com/664x374/n/cw/ec/44686/activa-6g-right-front-three-quarter.jpeg?isig=0&q=80" },
  { name: "Commuter", slug: "commuter", image: "https://imgd.aeplcdn.com/664x374/n/cw/ec/107749/splendor-plus-right-front-three-quarter.jpeg?isig=0&q=80" },
  { name: "Sports", slug: "sports", image: "https://imgd.aeplcdn.com/664x374/n/cw/ec/124663/390-duke-right-front-three-quarter.jpeg?isig=0&q=80" },
  { name: "Tourer", slug: "tourer", image: "https://imgd.aeplcdn.com/664x374/n/cw/ec/106029/dominar-400-right-front-three-quarter-3.jpeg?isig=0&q=80" },
];

export default function BrowseByStyle() {
  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="container mx-auto max-w-7xl">
        <Reveal>
          <h2 className="text-4xl text-brand-ink sm:text-5xl lg:text-6xl">Start with how you ride</h2>
        </Reveal>

        <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {categories.map((c, i) => (
            <li key={c.slug}>
              <Reveal delay={i * 0.07}>
                <Link
                  to={`/bikes?style=${c.slug}`}
                  className="group block overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-brand-red"
                >
                  <div className="flex aspect-[16/10] items-center justify-center bg-surface-2 p-3">
                    <img
                      src={c.image}
                      alt=""
                      width={332}
                      height={187}
                      loading="lazy"
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <p className="border-t-2 border-transparent px-4 py-3 font-display text-2xl font-extrabold italic text-brand-ink transition-colors group-hover:border-brand-red">
                    {c.name}
                  </p>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
