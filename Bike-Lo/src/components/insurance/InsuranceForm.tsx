import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { submitSellBike } from "@/services/sellBikeService";

export type VehicleType = "new" | "existing";
export interface InsuranceValues {
  brand: string;
  model: string;
  year: string;
  exShowroom: string;
  registrationNo: string;
}

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MIN_YEAR = 1990;
export const maxYear = () => new Date().getFullYear() + 1;
const empty: InsuranceValues = { brand: "", model: "", year: "", exShowroom: "", registrationNo: "" };

/** Validate and build the multipart body for POST /sell-bikes/. Throws Error(message) on bad input. */
export function buildInsuranceFormData(type: VehicleType, v: InsuranceValues, file: File | null): FormData {
  const year = Number(v.year);
  if (!Number.isInteger(year) || year < MIN_YEAR || year > maxYear()) {
    throw new Error(`Enter a year between ${MIN_YEAR} and ${maxYear()}.`);
  }
  if (!v.brand.trim() || !v.model.trim()) throw new Error("Brand and model are required.");
  if (!file) throw new Error(type === "new" ? "Upload the invoice (PDF, JPG or PNG)." : "Upload the RC card (PDF, JPG or PNG).");
  if (file.size > MAX_FILE_BYTES) throw new Error("File is larger than 10 MB.");
  const fd = new FormData();
  fd.append("vehicle_type", type);
  fd.append("brand", v.brand.trim());
  fd.append("model", v.model.trim());
  fd.append("year", String(year));
  if (type === "new") {
    const price = Number(v.exShowroom);
    if (!v.exShowroom.trim() || !Number.isFinite(price) || price <= 0) throw new Error("Enter the ex-showroom price.");
    fd.append("ex_showroom", String(price));
    fd.append("invoice", file);
  } else {
    if (!v.registrationNo.trim()) throw new Error("Registration number is required for used bikes.");
    fd.append("registration_no", v.registrationNo.trim());
    fd.append("rc_card", file);
  }
  return fd;
}

const field = "mt-1 !bg-white border-line !text-brand-ink";
const seg = (on: boolean) =>
  `min-h-11 rounded-md border-2 px-4 text-base font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red ${
    on ? "border-brand-red bg-brand-red text-white" : "border-line bg-white text-brand-ink hover:border-brand-red"
  }`;

export default function InsuranceForm() {
  const [type, setType] = useState<VehicleType>("existing");
  const [v, setV] = useState<InsuranceValues>(empty);
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof InsuranceValues) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setV((p) => ({ ...p, [k]: k === "registrationNo" ? e.target.value.toUpperCase() : e.target.value }));
  const isNew = type === "new";

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    let fd: FormData;
    try {
      fd = buildInsuranceFormData(type, v, file);
    } catch (err) {
      setError((err as Error).message);
      return;
    }
    setBusy(true);
    try {
      await submitSellBike(fd);
      toast.success("Insurance request sent — we'll email you a quote");
      setV(empty);
      setFile(null);
      setFileKey((k) => k + 1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send the request.";
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6 rounded-lg border border-line bg-white p-6 sm:p-8" aria-label="Insurance quote request">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink-muted">Bike type</legend>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" aria-pressed={isNew} onClick={() => setType("new")} className={seg(isNew)}>New bike</button>
          <button type="button" aria-pressed={!isNew} onClick={() => setType("existing")} className={seg(!isNew)}>Used bike</button>
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="ins-brand" className="text-sm text-ink-muted">Brand</Label>
          <Input id="ins-brand" className={field} value={v.brand} onChange={set("brand")} placeholder="e.g. Royal Enfield" required />
        </div>
        <div>
          <Label htmlFor="ins-model" className="text-sm text-ink-muted">Model</Label>
          <Input id="ins-model" className={field} value={v.model} onChange={set("model")} placeholder="e.g. Classic 350" required />
        </div>
        <div>
          <Label htmlFor="ins-year" className="text-sm text-ink-muted">Year</Label>
          <Input id="ins-year" type="number" inputMode="numeric" min={MIN_YEAR} max={maxYear()} className={field} value={v.year} onChange={set("year")} placeholder="YYYY" required />
        </div>
        {isNew ? (
          <div>
            <Label htmlFor="ins-price" className="text-sm text-ink-muted">Ex-showroom price (₹)</Label>
            <Input id="ins-price" type="number" inputMode="decimal" min="1" step="0.01" className={field} value={v.exShowroom} onChange={set("exShowroom")} placeholder="e.g. 195000" required />
          </div>
        ) : (
          <div>
            <Label htmlFor="ins-reg" className="text-sm text-ink-muted">Registration number</Label>
            <Input id="ins-reg" className={field} value={v.registrationNo} onChange={set("registrationNo")} placeholder="e.g. KA-01-HQ-9999" required />
          </div>
        )}
      </div>

      <div>
        <Label htmlFor="ins-file" className="text-sm text-ink-muted">{isNew ? "Invoice" : "RC card"}</Label>
        <Input
          key={fileKey}
          id="ins-file"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          className="mt-1 !bg-white border-line !text-brand-ink h-auto py-2"
          aria-describedby="ins-file-hint"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          required
        />
        <p id="ins-file-hint" className="mt-1 text-sm text-ink-muted">PDF, JPG or PNG, up to 10 MB.</p>
      </div>

      {error && <div role="alert" className="rounded-md bg-surface-2 p-3 text-sm text-brand-red-deep">{error}</div>}

      <Button type="submit" disabled={busy} className="h-12 w-full rounded-md bg-brand-red text-lg text-white hover:bg-brand-red-deep">
        {busy ? "Sending..." : "Get my quote"}
      </Button>
      <p className="text-sm text-ink-muted">Premiums may vary by insurance provider policy.</p>
    </form>
  );
}
