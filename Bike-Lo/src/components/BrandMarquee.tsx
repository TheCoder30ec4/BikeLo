// Single-colour grey SVGs traced from the brands' logos.
import TvsLogo from "@/assets/brands/tvs.svg";
import HondaLogo from "@/assets/brands/honda.svg";
import SuzukiLogo from "@/assets/brands/suzuki.svg";
import YamahaLogo from "@/assets/brands/yamaha.svg";

const partners = [
  { id: "tvs", src: TvsLogo, alt: "TVS" },
  { id: "honda", src: HondaLogo, alt: "Honda" },
  { id: "suzuki", src: SuzukiLogo, alt: "Suzuki" },
  { id: "yamaha", src: YamahaLogo, alt: "Yamaha" },
];

export default function BrandMarquee() {
  return (
    <section id="ourclients" aria-labelledby="brands-title" className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <h2 id="brands-title" className="mb-4 text-2xl text-brand-ink sm:text-3xl">
          Brands we deal in
        </h2>
        <div className="overflow-hidden border-y border-line py-4">
          <ul className="brand-track flex w-fit">
            {[0, 1].map((copy) =>
              partners.map((p) => (
                <li
                  key={`${copy}-${p.id}`}
                  className="mx-2 flex h-14 w-36 shrink-0 items-center justify-center rounded-md border border-line bg-surface px-4 transition-colors hover:border-brand-red sm:h-16 sm:w-40"
                  aria-hidden={copy === 1 ? true : undefined}
                >
                  <img
                    src={p.src}
                    alt={copy === 1 ? "" : p.alt}
                    width={120}
                    height={28}
                    className="h-6 w-full object-contain sm:h-7"
                  />
                </li>
              )),
            )}
          </ul>
        </div>
      </div>

      <style>{`
        .brand-track { animation: brand-scroll 24s linear infinite; }
        .brand-track:hover { animation-play-state: paused; }
        @keyframes brand-scroll { to { transform: translateX(-50%); } }
        @media (prefers-reduced-motion: reduce) { .brand-track { animation: none; } }
      `}</style>
    </section>
  );
}
