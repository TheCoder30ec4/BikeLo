import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { BookingDialog } from "@/components/detail/BookingDialog";
import { Gallery } from "@/components/detail/Gallery";
import { SpecGrid } from "@/components/detail/SpecGrid";
import { useAuth } from "@/hooks/use-auth";
import { bikeImageUrl } from "@/services/bikeService";
import { deletePart, enquirePartLeadApi, getPart, updatePart } from "@/services/partService";
import type { SparePartResponse } from "@/types/api";

const MAX_IMAGES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const rupees = (n: number) => `₹ ${Number(n).toLocaleString("en-IN")}`;

function PartEditSheet({
  part,
  open,
  onOpenChange,
  onChange,
}: {
  part: SparePartResponse;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onChange: (p: SparePartResponse) => void;
}) {
  const [f, setF] = useState(() => ({
    name: part.name,
    brand: part.brand ?? "",
    compatible_models: part.compatible_models ?? "",
    price: String(part.price),
    condition: part.condition ?? "",
    description: part.description ?? "",
    is_available: part.is_available,
  }));
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const pick = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    if (picked.length > MAX_IMAGES) toast.error(`Only ${MAX_IMAGES} images are allowed.`);
    const ok = picked.slice(0, MAX_IMAGES).filter((x) => {
      if (!x.type.startsWith("image/")) return void toast.error(`${x.name} is not an image.`);
      if (x.size > MAX_BYTES) return void toast.error(`${x.name} is larger than 5 MB.`);
      return true;
    });
    setFiles(ok);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(f.price);
    if (!f.name.trim()) return void toast.error("Name is required.");
    if (f.price === "" || !(price >= 0)) return void toast.error("Enter a valid price.");
    const fd = new FormData();
    fd.append("name", f.name.trim());
    fd.append("brand", f.brand.trim());
    fd.append("compatible_models", f.compatible_models.trim());
    fd.append("price", String(price));
    fd.append("condition", f.condition.trim());
    fd.append("description", f.description.trim());
    fd.append("is_available", f.is_available ? "true" : "false");
    files.forEach((x, i) => fd.append(`image_${i + 1}`, x));
    setSaving(true);
    try {
      onChange(await updatePart(part.id, fd));
      toast.success("Part updated.");
      setFiles([]);
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  };

  const field = (id: string, label: string, k: keyof typeof f, extra: React.ComponentProps<typeof Input> = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={f[k] as string} onChange={set(k)} {...extra} />
    </div>
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="text-xl">Edit part</SheetTitle>
          <SheetDescription>Changes go live as soon as you save.</SheetDescription>
        </SheetHeader>
        <form onSubmit={save} className="space-y-4 px-4 pb-6">
          {field("part-name", "Name", "name", { required: true, maxLength: 200 })}
          <div className="grid grid-cols-2 gap-3">
            {field("part-brand", "Brand", "brand")}
            {field("part-condition", "Condition", "condition", { placeholder: "New, Used" })}
            {field("part-price", "Price (INR)", "price", { type: "number", min: 0, required: true })}
          </div>
          {field("part-models", "Compatible models", "compatible_models")}
          <div className="space-y-1.5">
            <Label htmlFor="part-desc">Description</Label>
            <textarea
              id="part-desc"
              rows={5}
              value={f.description}
              onChange={set("description")}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={f.is_available} onChange={(e) => setF((p) => ({ ...p, is_available: e.target.checked }))} />
            In stock
          </label>

          <fieldset className="space-y-2 rounded-lg border border-line p-4">
            <legend className="px-1 text-sm font-semibold text-brand-ink">Replace images</legend>
            <p className="text-sm text-ink-muted">
              Picking new images replaces all {part.image_count} current ones. Leave this empty to keep them. Choose 1 to {MAX_IMAGES} images, 5 MB each.
            </p>
            <input
              ref={fileRef}
              id="part-images"
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              aria-label="Replacement images"
              onChange={(e) => {
                pick(e.target.files);
                e.currentTarget.value = "";
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                Choose images
              </Button>
              {files.length > 0 && (
                <>
                  <span className="text-sm text-ink-muted">{files.length} selected, all current images will be replaced</span>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setFiles([])}>
                    Keep current images
                  </Button>
                </>
              )}
            </div>
          </fieldset>

          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function PartAdminControls({ part, onChange }: { part: SparePartResponse; onChange: (p: SparePartResponse) => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (user?.role !== "admin") return null;

  const remove = async () => {
    setDeleting(true);
    try {
      await deletePart(part.id);
      toast.success("Part deleted.");
      navigate("/parts");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete the part.");
      setDeleting(false);
      setConfirming(false);
    }
  };

  return (
    <>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
          Edit
        </Button>
        <Button type="button" variant="outline" size="sm" className="text-brand-red-deep" onClick={() => setConfirming(true)}>
          Delete
        </Button>
      </div>
      {/* key remounts the form with fresh values after each save */}
      <PartEditSheet key={part.updated_at ?? part.created_at} part={part} open={editing} onOpenChange={setEditing} onChange={onChange} />
      <Dialog open={confirming} onOpenChange={setConfirming} title="Delete this part?">
        <p className="mb-4 text-sm text-ink-muted">{part.name} and all its photos will be removed. This cannot be undone.</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
            Keep part
          </Button>
          <Button type="button" variant="destructive" disabled={deleting} onClick={() => void remove()}>
            {deleting ? "Deleting..." : "Delete part"}
          </Button>
        </div>
      </Dialog>
    </>
  );
}

export default function PartDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [result, setResult] = useState<{ id: string; part: SparePartResponse | null; error: string | null } | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    const ctrl = new AbortController();
    getPart(id, ctrl.signal)
      .then((part) => setResult({ id, part, error: null }))
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        setResult({ id, part: null, error: err instanceof Error ? err.message : "Could not load part details." });
      });
    return () => ctrl.abort();
  }, [id]);

  const current = result?.id === id ? result : null;
  const part = current?.part ?? null;

  useEffect(() => {
    if (part) document.title = `${part.name} | 2TruePrice`;
  }, [part]);

  const refresh = useCallback((fresh: SparePartResponse) => setResult({ id: fresh.id, part: fresh, error: null }), []);

  if (!current) {
    return (
      <div role="status" className="flex min-h-[70vh] items-center justify-center pt-20">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-brand-red/30 border-t-brand-red motion-reduce:animate-none" />
          <p className="text-sm font-semibold text-ink-muted">Loading part details</p>
        </div>
      </div>
    );
  }

  if (current.error || !part) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center pt-20">
        <div className="space-y-4 text-center">
          <p className="text-2xl font-bold text-brand-ink">{current.error ?? "Part not found"}</p>
          <Button type="button" onClick={() => navigate("/parts")}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to parts
          </Button>
        </div>
      </div>
    );
  }

  const images = (part.images ?? []).map((i) => bikeImageUrl(i.url));
  const specs = [
    { label: "Brand", value: part.brand || "Not specified" },
    { label: "Condition", value: part.condition || "Not specified" },
    { label: "Availability", value: part.is_available ? "In stock" : "Out of stock" },
    { label: "Fits", value: part.compatible_models || "Ask us" },
  ];

  const enquire = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/parts/${id}` } });
      return;
    }
    setOpen(true);
  };

  return (
    <div className="px-4 pb-10 pt-16 sm:px-6 lg:h-dvh lg:overflow-hidden lg:pb-4">
      <div className="mx-auto grid h-full max-w-7xl grid-cols-1 gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:grid-rows-1">
        <section aria-label="Photos and description" className="min-h-0 pt-4 lg:overflow-y-auto lg:pr-1">
          <Gallery images={images} alt={part.name} badge={part.is_available ? undefined : "Out of stock"}>
            {part.description && (
              <div data-testid="description" className="rounded-xl border border-line bg-surface-2 p-5">
                <h2 className="mb-2 text-xl text-brand-ink" style={{ fontFamily: "var(--font-display)" }}>
                  About this part
                </h2>
                <p className="whitespace-pre-line text-base leading-relaxed text-brand-charcoal">{part.description}</p>
              </div>
            )}
          </Gallery>
        </section>

        <section aria-label="Part details" className="min-h-0 space-y-6 pt-4 lg:overflow-y-auto lg:pr-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigate("/parts")}
              className="group flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-ink-muted transition-colors hover:text-brand-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
            >
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
              Back to parts
            </button>
            <PartAdminControls part={part} onChange={refresh} />
          </div>

          <div>
            <h1 className="text-4xl leading-tight text-brand-ink sm:text-5xl" style={{ fontFamily: "var(--font-display)" }}>
              {part.name}
            </h1>
            <p className="mt-3 text-4xl font-bold text-brand-red" style={{ fontFamily: "var(--font-display)" }}>
              {rupees(part.price)}
            </p>
          </div>

          <SpecGrid specs={specs} />

          <div>
            <button
              type="button"
              onClick={enquire}
              className="min-h-12 w-full rounded-xl bg-brand-red py-3 text-xl font-bold text-white transition-colors hover:bg-brand-red-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Enquire
            </button>
            <p className="mt-2 text-sm text-ink-muted">Share your number and our team will call you about this part.</p>
          </div>

          <p className="text-sm text-ink-muted">
            Listed on {new Date(part.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
          </p>
        </section>
      </div>

      <BookingDialog
        open={open}
        onOpenChange={setOpen}
        title="Enquire about this part"
        summary={`${part.name}. Share your contact details and our team will call you.`}
        defaultName={user?.name}
        defaultPhone={user?.phone}
        submit={(lead) => enquirePartLeadApi({ part_id: part.id, ...lead })}
      />
    </div>
  );
}
