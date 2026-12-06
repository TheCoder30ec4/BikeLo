type Props = { size?: "compact" | "large"; className?: string };

const MAPS_URL =
  "https://www.google.com/maps/place/2RUEPRICE.COM/@17.4859886,78.5573884,17z/data=!3m1!4b1!4m6!3m5!1s0x3bcb9baef42820af:0x9f37e7b3be06bf0f!8m2!3d17.4859886!4d78.5599633!16s%2Fg%2F11p1ypr1j1";
const OFFICE_COORDS = "17.4859886,78.5599633";
// ponycave: street line from the map pin (OpenStreetMap reverse lookup); swap for the Google listing's text if it differs.
const ADDRESS = ["2RUEPRICE.COM", "Yellareddyguda Road, Arun Nagar, Kapra", "Hyderabad, Telangana 500062"];

const link =
  "rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red";

export default function OfficeCard({ size = "compact", className = "" }: Props) {
  const large = size === "large";
  return (
    <section
      aria-label="Our office"
      className={`overflow-hidden rounded-xl border border-line bg-white text-brand-ink ${className}`}
    >
      <iframe
        title="2rueprice.com store location on Google Maps"
        src={`https://www.google.com/maps?q=${OFFICE_COORDS}&z=16&output=embed`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        width="600"
        height={large ? 360 : 180}
        className={`block w-full border-0 ${large ? "h-72 sm:h-90" : "h-40"}`}
        />
      <div className={`space-y-2 ${large ? "p-6 text-base" : "p-4 text-sm"}`}>
        <h2 className={`${large ? "text-2xl" : "text-lg"} text-brand-ink`}>Visit our store</h2>
        <address className="not-italic text-ink-muted">
          {ADDRESS.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </address>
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
