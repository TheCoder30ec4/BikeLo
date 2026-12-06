import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getBike, bikeImageUrl, bookBikeLeadApi } from "@/services/bikeService";
import { useAuth } from "@/hooks/use-auth";
import type { BikeResponse } from "@/types/api";
import { BikeAdminControls } from "@/components/admin/BikeAdminControls";
import { BookingDialog } from "@/components/detail/BookingDialog";
import { Gallery } from "@/components/detail/Gallery";
import { SpecGrid } from "@/components/detail/SpecGrid";
import { ArrowLeft, Shield, Gauge, Calendar, CheckCircle2 } from "lucide-react";
import { formatRupees } from "@/lib/price";

const ordinal = (n: number) => (n === 1 ? "1st owner" : n === 2 ? "2nd owner" : n === 3 ? "3rd owner" : `${n}th owner`);

export default function BikeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [result, setResult] = useState<{ id: string; bike: BikeResponse | null; error: string | null } | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    const ctrl = new AbortController();
    getBike(id, ctrl.signal)
      .then((bike) => setResult({ id, bike, error: null }))
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        setResult({ id, bike: null, error: err instanceof Error ? err.message : "Could not load bike details." });
      });
    return () => ctrl.abort();
  }, [id]);

  const current = result?.id === id ? result : null;
  const loading = !current;
  const error = current?.error ?? null;
  const bike = current?.bike ?? null;

  useEffect(() => {
    if (bike) document.title = `${bike.year} ${bike.make} ${bike.model_name} | 2TruePrice`;
  }, [bike]);

  const refresh = useCallback((fresh: BikeResponse) => setResult({ id: fresh.id, bike: fresh, error: null }), []);

  const openBooking = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/buy/${id}` } });
      return;
    }
    setBookingOpen(true);
  };

  if (loading) {
    return (
      <div role="status" className="flex min-h-[70vh] items-center justify-center pt-20">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-brand-red/30 border-t-brand-red motion-reduce:animate-none" />
          <p className="text-sm font-semibold text-ink-muted">Loading bike details</p>
        </div>
      </div>
    );
  }

  if (error || !bike) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center pt-20">
        <div className="space-y-4 text-center">
          <p className="text-2xl font-bold text-brand-ink">{error ?? "Bike not found"}</p>
          <button
            type="button"
            onClick={() => navigate("/buy")}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-red px-6 py-3 font-bold text-white transition-colors hover:bg-brand-red-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to catalog
          </button>
        </div>
      </div>
    );
  }

  const images = (bike.images ?? []).map((i) => bikeImageUrl(i.url));
  const ownership = ordinal(bike.ownership);
  const km = bike.km_driven.toLocaleString("en-IN");
  const specs = [
    { label: "Year", value: String(bike.year) },
    { label: "KM driven", value: `${km} km` },
    { label: "Ownership", value: ownership },
    { label: "Insurance", value: bike.insurance ? "Available" : "Not available" },
  ];
  const features = [
    { icon: Calendar, label: `${bike.year} model` },
    { icon: Gauge, label: `${km} km driven` },
    { icon: Shield, label: bike.insurance ? "Insurance included" : "No insurance" },
    { icon: CheckCircle2, label: ownership },
  ];

  return (
    <div className="px-4 pb-10 pt-16 sm:px-6 lg:h-dvh lg:overflow-hidden lg:pb-4">
      <div className="mx-auto grid h-full max-w-7xl grid-cols-1 gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:grid-rows-1">
        {/* Left: photos, then the description directly beneath */}
        <section aria-label="Photos and description" className="min-h-0 pt-4 lg:overflow-y-auto lg:pr-1">
          <Gallery images={images} alt={`${bike.make} ${bike.model_name}`} badge={ownership}>
            {bike.description && (
              <div data-testid="description" className="rounded-xl border border-line bg-surface-2 p-5">
                <h2 className="mb-2 text-xl text-brand-ink" style={{ fontFamily: "var(--font-display)" }}>
                  About this bike
                </h2>
                <p className="whitespace-pre-line text-base leading-relaxed text-brand-charcoal">{bike.description}</p>
              </div>
            )}
          </Gallery>
        </section>

        {/* Right: the deal */}
        <section aria-label="Bike details" className="min-h-0 space-y-6 pt-4 lg:overflow-y-auto lg:pr-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigate("/buy")}
              className="group flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-ink-muted transition-colors hover:text-brand-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
            >
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
              Back to catalog
            </button>
            <BikeAdminControls bike={bike} onChange={refresh} />
          </div>

          <div>
            <h1 className="text-4xl leading-tight text-brand-ink sm:text-5xl" style={{ fontFamily: "var(--font-display)" }}>
              {bike.make} {bike.model_name}
            </h1>
            <p className="mt-1 text-sm font-semibold text-ink-muted">
              {bike.year}, {ownership}
            </p>
            <p className="mt-3 text-4xl font-bold text-brand-red" style={{ fontFamily: "var(--font-display)" }}>
              {formatRupees(Number(bike.price))}
              {bike.is_new && <span className="ml-2 text-sm font-medium text-ink-muted">(Ex-showroom)</span>}
            </p>
          </div>

          <SpecGrid specs={specs} />

          <div>
            <button
              type="button"
              onClick={openBooking}
              className="min-h-12 w-full rounded-xl bg-brand-red py-3 text-xl font-bold text-white transition-colors hover:bg-brand-red-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Book this bike
            </button>
            <p className="mt-2 text-sm text-ink-muted">Contact us for the best deal. EMI options available.</p>
          </div>

          <div>
            <h2 className="mb-3 text-2xl text-brand-ink" style={{ fontFamily: "var(--font-display)" }}>
              Key features
            </h2>
            <ul className="grid grid-cols-2 gap-3">
              {features.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3">
                  <Icon className="h-5 w-5 shrink-0 text-brand-red" aria-hidden="true" />
                  <span className="text-sm font-semibold leading-tight text-brand-ink">{label}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-sm text-ink-muted">
            Listed on {new Date(bike.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
          </p>
        </section>
      </div>

      <BookingDialog
        open={bookingOpen}
        onOpenChange={setBookingOpen}
        title="Book this bike"
        summary={`${bike.year} ${bike.make} ${bike.model_name}. Share your contact details and our team will call you.`}
        defaultName={user?.name}
        defaultPhone={user?.phone}
        submit={(lead) => bookBikeLeadApi({ bike_id: bike.id, ...lead })}
      />
    </div>
  );
}
