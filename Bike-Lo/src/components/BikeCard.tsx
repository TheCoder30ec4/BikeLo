import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Bike } from "@/types/bike";

interface BikeCardProps {
  bike: Bike;
  isWishlisted: boolean;
  onWishlistToggle: (bikeId: string) => void;
}

export default function BikeCard({ bike, isWishlisted, onWishlistToggle }: BikeCardProps) {
  const formatPrice = (price: number) => `₹ ${price.toFixed(2)} L`;

  const formatKms = (kms: number) =>
    kms >= 1000 ? `${(kms / 1000).toFixed(1)}k km` : `${kms} km`;

  return (
    <article className="group relative overflow-hidden rounded-xl border border-line bg-white transition-[border-color,box-shadow] duration-300 hover:border-brand-red/50 hover:shadow-lg focus-within:ring-2 focus-within:ring-brand-red motion-reduce:transition-none">
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-2">
        {bike.imageUrl ? (
          <img
            src={bike.imageUrl}
            alt={`${bike.brand} ${bike.model}`}
            width={640}
            height={480}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-surface-2">
            <span className="text-sm text-ink-muted">No photo yet</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1">
          {bike.tags?.map((tag) => (
            <Badge key={tag} className="border-0 bg-brand-red px-2 py-0.5 text-xs font-bold text-white">
              {tag}
            </Badge>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onWishlistToggle(bike.id)}
          aria-pressed={isWishlisted}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute right-3 top-3 z-10 flex size-11 items-center justify-center rounded-full bg-white/90 text-brand-ink shadow-sm transition-colors hover:bg-white hover:text-brand-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
        >
          <Heart
            aria-hidden="true"
            className={`size-5 ${isWishlisted ? "fill-brand-red text-brand-red" : "fill-none"}`}
          />
        </button>

        <div className="absolute bottom-3 right-3 rounded-lg bg-white/95 px-3 py-1.5 shadow-sm">
          <span className="text-lg font-bold text-brand-ink" style={{ fontFamily: "var(--font-display)" }}>
            {formatPrice(bike.price)}
          </span>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="space-y-0.5">
          <h3 className="text-2xl leading-tight text-brand-ink group-hover:text-brand-red">
            <Link
              to={`/buy/${encodeURIComponent(bike.id)}`}
              className="after:absolute after:inset-0 focus-visible:outline-none"
            >
              {bike.year} {bike.brand} {bike.model}
            </Link>
          </h3>
          <p className="text-sm text-ink-muted">{bike.variant}</p>
        </div>

        <dl className="grid grid-cols-3 gap-2">
          {[
            { label: "Driven", value: formatKms(bike.kmsDriven) },
            { label: "Fuel", value: bike.fuelType },
            { label: "Gearbox", value: bike.transmission },
          ].map((spec) => (
            <div key={spec.label} className="flex min-w-0 flex-col items-center rounded-lg bg-surface-2 px-2 py-1.5">
              <dt className="text-xs text-ink-muted">{spec.label}</dt>
              <dd className="w-full truncate text-center text-sm font-bold text-brand-ink">{spec.value}</dd>
            </div>
          ))}
        </dl>

        <div className="flex items-center justify-between border-t border-line pt-3">
          <span className="text-sm text-ink-muted">
            EMI <span className="font-semibold text-brand-red">₹{bike.emi.toLocaleString()}/mo</span>
          </span>
          <span className="rounded border border-line px-3 py-1.5 text-sm font-bold text-brand-ink transition-colors group-hover:border-brand-red group-hover:text-brand-red">
            View details
          </span>
        </div>
      </div>
    </article>
  );
}
