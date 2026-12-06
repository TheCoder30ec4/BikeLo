import { useState } from "react";

interface GalleryProps {
  images: string[];
  alt: string;
  badge?: string;
  /** Rendered directly under the thumbnails. */
  children?: React.ReactNode;
}

/** Main image + thumbnails, with optional content (description) stacked beneath. */
export function Gallery({ images, alt, badge, children }: GalleryProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const main = picked && images.includes(picked) ? picked : (images[0] ?? null);

  return (
    <div data-testid="gallery" className="flex min-h-0 flex-col gap-3">
      <div className="relative min-h-0 w-full overflow-hidden rounded-2xl border border-line bg-surface-2 aspect-[4/3] lg:aspect-auto lg:h-[min(52dvh,34rem)]">
        {main ? (
          <img src={main} alt={alt} width={960} height={720} decoding="async" className="h-full w-full object-contain" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-ink-muted">No photo yet</div>
        )}
        {badge && (
          <span className="absolute left-4 top-4 rounded-md bg-brand-red px-3 py-1 text-sm font-semibold text-white">{badge}</span>
        )}
      </div>

      {images.length > 1 && (
        <ul className="grid grid-cols-6 gap-2">
          {images.map((src, idx) => (
            <li key={src} className="min-w-0">
              <button
                type="button"
                aria-label={`Show photo ${idx + 1}`}
                aria-pressed={main === src}
                onClick={() => setPicked(src)}
                className={`block aspect-[4/3] w-full overflow-hidden rounded-lg border-2 transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red ${
                  main === src ? "border-brand-red" : "border-line hover:border-brand-ink"
                }`}
              >
                <img src={src} alt="" width={240} height={180} loading="lazy" decoding="async" className="h-full w-full object-contain" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {children}
    </div>
  );
}
