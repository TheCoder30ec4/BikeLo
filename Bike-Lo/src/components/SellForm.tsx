import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { submitSellBike } from "@/services/sellBikeService";

interface SellFormProps {
  onSuccess?: () => void;
}

const currentYear = new Date().getFullYear();

export default function SellForm({ onSuccess }: SellFormProps) {
  const [vehicleType, setVehicleType] = useState<"new" | "existing">("existing");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    brand: "",
    year: "",
    model: "",
    exShowroom: "",
    registrationNumber: "",
  });
  const [rcFile, setRcFile] = useState<File | null>(null);
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);

  const bikeBrands = [
    "Honda",
    "Yamaha",
    "Suzuki",
    "TVS",
    "Bajaj",
    "Royal Enfield",
    "Hero",
    "KTM",
    "Kawasaki",
    "Harley-Davidson",
  ];

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleRcFileChange = (file: File | null) => {
    setRcFile(file);
  };

  const handleInvoiceFileChange = (file: File | null) => {
    setInvoiceFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const yearNum = parseInt(formData.year, 10);
      if (Number.isNaN(yearNum) || yearNum < 1900 || yearNum > currentYear) {
        setError(`Enter a valid year between 1900 and ${currentYear}.`);
        return;
      }
      const fd = new FormData();
      fd.append("vehicle_type", vehicleType);
      fd.append("registration_no", vehicleType === "existing" ? formData.registrationNumber : "");
      fd.append("brand", formData.brand);
      fd.append("model", formData.model);
      fd.append("year", String(yearNum));
      if (vehicleType === "new") {
        const exShowroom = parseFloat(formData.exShowroom);
        if (Number.isNaN(exShowroom) || exShowroom < 0) {
          setError("Ex-showroom price is required for new vehicles.");
          return;
        }
        if (!invoiceFile) {
          setError("Upload the invoice (PDF, JPG or PNG).");
          return;
        }
        fd.append("ex_showroom", formData.exShowroom);
        fd.append("invoice", invoiceFile);
      } else {
        if (vehicleType === "existing" && !formData.registrationNumber.trim()) {
          setError("Registration number is required for used vehicles.");
          return;
        }
        if (!rcFile) {
          setError("Upload the RC card (PDF, JPG or PNG).");
          return;
        }
        fd.append("rc_card", rcFile);
      }

      await submitSellBike(fd);
      setFormData({ brand: "", year: "", model: "", exShowroom: "", registrationNumber: "" });
      setRcFile(null);
      setInvoiceFile(null);
      setVehicleType("existing");
      setError(null);
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full !bg-white border border-line shadow-none">
      <CardHeader>
        <CardTitle className="text-2xl flex items-center gap-2 text-brand-ink" style={{ fontFamily: "var(--font-display)" }}>
          <svg aria-hidden="true" className="w-6 h-6 text-brand-red" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Bike Details
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div role="alert" className="text-sm text-brand-red-deep bg-surface-2 p-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Vehicle Type Selection */}
          <div>
            <Label className="block text-sm font-medium text-ink-muted mb-3" style={{ fontFamily: "var(--font-display)" }}>
              Bike Type
            </Label>
            <div className="grid grid-cols-2 gap-3">
              <label className="cursor-pointer block">
                <input
                  type="radio"
                  name="vehicleType"
                  value="new"
                  checked={vehicleType === "new"}
                  onChange={() => setVehicleType("new")}
                  className="peer sr-only"
                />
                <div className="bg-white border-2 border-line peer-checked:bg-brand-red peer-checked:border-brand-red peer-checked:[&_span]:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-red hover:border-brand-red hover:bg-surface-2 transition-colors rounded-xl p-4 text-center">
                  <span className="font-semibold text-brand-ink block">New Vehicle</span>
                </div>
              </label>
              <label className="cursor-pointer block">
                <input
                  type="radio"
                  name="vehicleType"
                  value="existing"
                  checked={vehicleType === "existing"}
                  onChange={() => setVehicleType("existing")}
                  className="peer sr-only"
                />
                <div className="bg-white border-2 border-line peer-checked:bg-brand-red peer-checked:border-brand-red peer-checked:[&_span]:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-red hover:border-brand-red hover:bg-surface-2 transition-colors rounded-xl p-4 text-center">
                  <span className="font-semibold text-brand-ink block">Used / Existing</span>
                </div>
              </label>
            </div>
          </div>

          <div className="space-y-5">
            
            {/* Common Fields */}
            <div className="grid grid-cols-2 gap-5">
              <div className="col-span-2 md:col-span-1">
                <Label htmlFor="brand" className="text-sm text-ink-muted">Brand</Label>
                <Select
                  id="brand"
                  value={formData.brand}
                  onChange={(e) => handleInputChange("brand", e.target.value)}
                  className="mt-1 !bg-white border-line !text-brand-ink"
                  required
                >
                  <option value="" className="bg-white">Select Brand</option>
                  {bikeBrands.map((brand) => (
                    <option key={brand} value={brand.toLowerCase()} className="bg-white">
                      {brand}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="col-span-2 md:col-span-1">
                <Label htmlFor="year" className="text-sm text-ink-muted">Year</Label>
                <Input
                  id="year"
                  type="number"
                  min="1990"
                  max={currentYear}
                  placeholder="YYYY"
                  value={formData.year}
                  onChange={(e) => handleInputChange("year", e.target.value)}
                  className="mt-1 !bg-white border-line !text-brand-ink"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="model" className="text-sm text-ink-muted">Model</Label>
              <Input
                id="model"
                type="text"
                placeholder="e.g. Activa, MT-15, Classic 350"
                value={formData.model}
                onChange={(e) => handleInputChange("model", e.target.value)}
                className="mt-1 !bg-white border-line !text-brand-ink"
                required
              />
            </div>

            {/* New vehicle: ex-showroom + invoice */}
            {vehicleType === "new" && (
              <div className="space-y-5">
                <div>
                  <Label htmlFor="exShowroom" className="text-sm text-ink-muted">Ex-showroom price (₹)</Label>
                  <Input
                    id="exShowroom"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 95000"
                    value={formData.exShowroom}
                    onChange={(e) => handleInputChange("exShowroom", e.target.value)}
                    className="mt-1 !bg-white border-line !text-brand-ink"
                    required
                  />
                </div>
                <div>
                  <Label className="text-sm text-ink-muted mb-2 block">Upload Invoice</Label>
                  <label className="relative flex flex-col items-center justify-center w-full h-32 focus-within:ring-2 focus-within:ring-brand-red border-2 border-line border-dashed rounded-lg cursor-pointer hover:border-brand-red hover:bg-surface-2 transition-colors">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <p className="mb-2 text-sm text-ink-muted">
                        <span className="font-semibold">Click to upload</span> PDF, JPG or PNG (MAX. 10MB)
                      </p>
                      {invoiceFile && <p className="text-sm text-brand-red font-medium">{invoiceFile.name}</p>}
                    </div>
                    <input
                      type="file"
                      className="sr-only"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => handleInvoiceFileChange(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Existing Bike: registration + RC */}
            {vehicleType === "existing" && (
              <div className="space-y-5">
                <div>
                  <Label htmlFor="registrationNumber" className="text-sm text-ink-muted">Registration Number</Label>
                  <Input
                    id="registrationNumber"
                    type="text"
                    placeholder="e.g. KA-01-HQ-9999"
                    value={formData.registrationNumber}
                    onChange={(e) => handleInputChange("registrationNumber", e.target.value.toUpperCase())}
                    className="mt-1 !bg-white border-line !text-brand-ink "
                    required
                  />
                </div>
                <div>
                  <Label className="text-sm text-ink-muted mb-2 block">Upload RC Card (Smart Card)</Label>
                  <label className="relative flex flex-col items-center justify-center w-full h-32 focus-within:ring-2 focus-within:ring-brand-red border-2 border-line border-dashed rounded-lg cursor-pointer hover:border-brand-red hover:bg-surface-2 transition-colors">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <p className="mb-2 text-sm text-ink-muted">
                        <span className="font-semibold">Click to upload</span> PDF, JPG or PNG (MAX. 10MB)
                      </p>
                      {rcFile && <p className="text-sm text-brand-red font-medium">{rcFile.name}</p>}
                    </div>
                    <input
                      type="file"
                      className="sr-only"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => handleRcFileChange(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              </div>
            )}

          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 text-xl rounded-xl bg-brand-red hover:bg-brand-red-deep text-white"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {isSubmitting ? (
              <>
                <svg aria-hidden="true" className="animate-spin motion-reduce:animate-none -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
              </>
            ) : (
              "Send for review"
            )}
          </Button>

        </form>
      </CardContent>
    </Card>
  );
}
