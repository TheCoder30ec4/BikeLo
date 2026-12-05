type Props = { size?: "compact" | "large"; className?: string };

const MAPS_URL = "https://maps.app.goo.gl/7ewhhbWd1juBdFNN7";
// ponycave: short link did not resolve from the build host; set OFFICE_COORDS ("lat,lng") to enable the embed.
const OFFICE_COORDS: string | null = null;

const link =
  "rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red";

export default function OfficeCard({ size = "compact", className = "" }: Props) {
  const large = size === "large";
  return (
    <section
      aria-label="Our office"
      className={`overflow-hidden rounded-xl border border-line bg-white text-brand-ink ${className}`}
    >
      {OFFICE_COORDS && (
        <iframe
          title="2TruePrice office location"
          src={`https://www.google.com/maps?q=${OFFICE_COORDS}&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          width="600"
          height={large ? 360 : 180}
          className={`block w-full border-0 ${large ? "h-72 sm:h-90" : "h-40"}`}
        />
      )}
      <div className={`space-y-2 ${large ? "p-6 text-base" : "p-4 text-sm"}`}>
        <h2 className={`${large ? "text-2xl" : "text-lg"} text-brand-ink`}>Visit our office</h2>
        <p>
          <a className={`text-brand-ink ${link}`} href="mailto:sales@2rueprice.com">
            sales@2rueprice.com
          </a>
        </p>
        <p>
          <a className={`text-brand-ink ${link}`} href="tel:+919177877996">
            +91 9177877996
          </a>
        </p>
        <a
          href={MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded-md bg-brand-red px-4 font-bold text-white hover:bg-[#9E0000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
        >
          Open in Google Maps
        </a>
      </div>
    </section>
  );
}
