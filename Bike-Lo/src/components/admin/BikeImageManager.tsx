import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addBikeImages, bikeImageUrl, deleteBikeImage } from "@/services/bikeService";
import type { BikeResponse } from "@/types/api";

export const MAX_IMAGES = 6;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Returns an error message for the first rejected file, or null. */
export function validateNewImages(existing: number, files: File[]): string | null {
  if (existing + files.length > MAX_IMAGES) return `A bike can have at most ${MAX_IMAGES} photos.`;
  for (const f of files) {
    if (!TYPES.includes(f.type)) return `${f.name} is not a JPG, PNG or WebP image.`;
    if (f.size > MAX_IMAGE_BYTES) return `${f.name} is over 5 MB.`;
  }
  return null;
}

export function BikeImageManager({ bike, onChange }: { bike: BikeResponse; onChange: (b: BikeResponse) => void }) {
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const images = bike.images ?? [];
  const last = images.length <= 1;
  const full = images.length >= MAX_IMAGES;

  const run = async (job: () => Promise<BikeResponse>, ok: string) => {
    setBusy(true);
    try {
      onChange(await job());
      toast.success(ok);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update photos.");
    } finally {
      setBusy(false);
    }
  };

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;
    const problem = validateNewImages(images.length, files);
    if (problem) return void toast.error(problem);
    void run(() => addBikeImages(bike.id, files), "Photos added.");
  };

  return (
    <fieldset className="space-y-3" disabled={busy}>
      <legend className="text-sm font-semibold text-brand-ink">Photos ({images.length}/{MAX_IMAGES})</legend>
      <ul className="grid grid-cols-3 gap-2">
        {images.map((img, i) => (
          <li key={img.id} className="relative overflow-hidden rounded-lg border border-line">
            <img src={bikeImageUrl(img.url)} alt={`Photo ${i + 1}`} width={160} height={120} className="aspect-[4/3] w-full bg-surface-2 object-contain" />
            {i === 0 && <span className="absolute left-1 top-1 rounded bg-brand-ink px-1.5 py-0.5 text-xs font-semibold text-white">Cover</span>}
            <button
              type="button"
              aria-label={`Delete photo ${i + 1}`}
              disabled={last}
              title={last ? "A bike needs at least one photo" : undefined}
              onClick={() => void run(() => deleteBikeImage(bike.id, img.id), "Photo deleted.")}
              className="absolute bottom-1 right-1 rounded bg-white px-2 py-1 text-xs font-semibold text-brand-red-deep shadow-sm cursor-pointer hover:bg-brand-red hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-red"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
      <input ref={input} type="file" accept={TYPES.join(",")} multiple hidden onChange={onPick} aria-label="Add photos" />
      <Button type="button" variant="outline" size="sm" disabled={full} onClick={() => input.current?.click()}>
        {full ? "Photo limit reached" : "Add photos"}
      </Button>
      <p className="text-sm text-ink-muted">JPG, PNG or WebP, up to 5 MB each. The first photo is the cover.</p>
    </fieldset>
  );
}
