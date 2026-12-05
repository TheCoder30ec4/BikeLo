import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { updateBike } from "@/services/bikeService";
import type { BikeResponse } from "@/types/api";
import { BikeImageManager } from "./BikeImageManager";

interface Props {
  bike: BikeResponse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the fresh bike after any save or image change. */
  onChange: (bike: BikeResponse) => void;
}

function Field({ id, label, ...rest }: { id: string; label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...rest} />
    </div>
  );
}

export function BikeEditSheet({ bike, open, onOpenChange, onChange }: Props) {
  const [f, setF] = useState(() => ({
    make: bike.make,
    model_name: bike.model_name,
    year: String(bike.year),
    km_driven: String(bike.km_driven),
    ownership: String(bike.ownership),
    price: String(bike.price),
    description: bike.description ?? "",
    insurance: bike.insurance,
    is_new: bike.is_new,
    is_ad: bike.is_ad,
  }));
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));
  const flag = (k: "insurance" | "is_new" | "is_ad") => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.checked }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const year = Number(f.year);
    const km = Number(f.km_driven);
    const owners = Number(f.ownership);
    const price = Number(f.price);
    if (!f.make.trim() || !f.model_name.trim()) return void toast.error("Make and model are required.");
    if (!Number.isInteger(year) || year < 1900 || year > 2100) return void toast.error("Enter a year between 1900 and 2100.");
    if (!Number.isInteger(km) || km < 0) return void toast.error("Enter valid km driven.");
    if (!Number.isInteger(owners) || owners < 1) return void toast.error("Ownership must be 1 or more.");
    if (!(price >= 0) || f.price === "") return void toast.error("Enter a valid price.");
    setSaving(true);
    try {
      const updated = await updateBike(bike.id, {
        make: f.make.trim(),
        model_name: f.model_name.trim(),
        year,
        km_driven: km,
        ownership: owners,
        price,
        insurance: f.insurance,
        is_new: f.is_new,
        is_ad: f.is_ad,
        description: f.description.trim() || null,
      });
      onChange(updated);
      toast.success("Bike updated.");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="text-xl">Edit bike</SheetTitle>
          <SheetDescription>Changes go live as soon as you save. Photos update immediately.</SheetDescription>
        </SheetHeader>
        <div className="space-y-6 px-4 pb-6">
          <BikeImageManager bike={bike} onChange={onChange} />
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field id="edit-make" label="Make" value={f.make} onChange={set("make")} required />
              <Field id="edit-model" label="Model" value={f.model_name} onChange={set("model_name")} required />
              <Field id="edit-year" label="Year" type="number" value={f.year} onChange={set("year")} required />
              <Field id="edit-km" label="KM driven" type="number" value={f.km_driven} onChange={set("km_driven")} required />
              <Field id="edit-owners" label="Ownership" type="number" min={1} value={f.ownership} onChange={set("ownership")} required />
              <Field id="edit-price" label="Price (INR)" type="number" min={0} value={f.price} onChange={set("price")} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-desc">Description</Label>
              <textarea
                id="edit-desc"
                rows={5}
                value={f.description}
                onChange={set("description")}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
              />
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {([["insurance", "Insurance"], ["is_new", "New bike"], ["is_ad", "Advertisement"]] as const).map(([k, label]) => (
                <label key={k} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={f[k]} onChange={flag(k)} />
                  {label}
                </label>
              ))}
            </div>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
