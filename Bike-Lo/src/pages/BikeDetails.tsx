import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from 'motion/react';
import { getBike, bikeImageUrl, bookBikeLeadApi } from "@/services/bikeService";
import { useAuth } from "@/hooks/use-auth";
import type { BikeResponse } from "@/types/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Shield, Gauge, Calendar, CheckCircle2 } from "lucide-react";

export default function BikeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [bike, setBike] = useState<BikeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mainImage, setMainImage] = useState<string | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadMessage, setLeadMessage] = useState("");
  const [leadError, setLeadError] = useState<string | null>(null);
  const [bookingMsg, setBookingMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    getBike(id, ctrl.signal)
      .then((found) => {
        setBike(found);
        const first = found.images?.[0]?.url;
        setMainImage(first ? bikeImageUrl(first) : null);
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Could not load bike details.");
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [id]);

  useEffect(() => {
    if (bike) document.title = `${bike.year} ${bike.make} ${bike.model_name} | 2TruePrice`;
  }, [bike]);

  const openBooking = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/buy/${id}` } });
      return;
    }
    setLeadName((n) => n || user?.name || "");
    setLeadPhone((p) => p || user?.phone || "");
    setLeadError(null);
    setBookingOpen(true);
  };

  const handleBookNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bike) return;
    const name = leadName.trim();
    const phone = leadPhone.trim();
    if (!name || name.length > 100) {
      setLeadError("Enter your name (up to 100 characters).");
      return;
    }
    if (phone.length < 7 || phone.length > 20) {
      setLeadError("Enter a phone number with 7 to 20 characters.");
      return;
    }
    setLeadError(null);
    setBookingLoading(true);
    try {
      const result = await bookBikeLeadApi({
        bike_id: bike.id,
        name,
        phone,
        message: leadMessage.trim() || null,
      });
      setBookingOpen(false);
      setBookingMsg({ type: "success", text: result.message || "Thanks, our team will contact you shortly." });
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : "Could not send your request. Try again.");
    } finally {
      setBookingLoading(false);
    }
  };

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-20">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-brand-red/30 border-t-brand-red rounded-full animate-spin" />
          <p className="text-ink-muted text-sm font-semibold">Loading...</p>
        </div>
      </div>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────────────
  if (error || !bike) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-20">
        <div className="text-center space-y-4">
          <p className="text-2xl font-bold text-brand-ink">{error ?? "Bike not found"}</p>
          <button
            type="button"
            onClick={() => navigate("/buy")}
            className="inline-flex items-center gap-2 px-6 py-3 bg-brand-red text-white font-bold rounded-lg hover:bg-brand-red-deep transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Catalog
          </button>
        </div>
      </div>
    );
  }

  const imageUrls = (bike.images ?? []).map((img) => bikeImageUrl(img.url));
  const formatPrice = (p: number) => `₹ ${(p).toLocaleString("en-IN")}`;
  const ownership = bike.ownership === 1 ? "1st Owner" : bike.ownership === 2 ? "2nd Owner" : `${bike.ownership}th Owner`;

  // Specs to display in the grid
  const specs = [
    { label: "Year", value: String(bike.year) },
    { label: "KM Driven", value: bike.km_driven.toLocaleString("en-IN") + " km" },
    { label: "Ownership", value: ownership },
    { label: "Insurance", value: bike.insurance ? "Available" : "Not Available" },
  ];

  // Key features derived from data
  const keyFeatures = [
    { icon: <Calendar className="w-5 h-5" />, label: `${bike.year} Model` },
    { icon: <Gauge className="w-5 h-5" />, label: `${bike.km_driven.toLocaleString()} km driven` },
    { icon: <Shield className="w-5 h-5" />, label: bike.insurance ? "Insurance Included" : "No Insurance" },
    { icon: <CheckCircle2 className="w-5 h-5" />, label: ownership },
  ];

  return (
    <div className="min-h-screen pt-20 px-4 sm:px-6 lg:px-12 pb-16">
      {/* Back button */}
      <motion.button
        type="button"
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
        onClick={() => navigate("/buy")}
        className="flex min-h-11 items-center gap-2 rounded-sm text-sm text-ink-muted hover:text-brand-red transition-colors mb-4 mt-4 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        <span className=" font-bold text-sm">Back to Catalog</span>
      </motion.button>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">

        {/* ── LEFT: Image Gallery ─────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-3"
        >
          {/* Main Image */}
          <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-surface-2 border border-line">
            {mainImage ? (
              <img
                src={mainImage}
                alt={`${bike.make} ${bike.model_name}`}
                width={960}
                height={720}
                decoding="async"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-ink-muted">
                No Image Available
              </div>
            )}
            {/* Ownership badge */}
            <div className="absolute top-4 left-4">
              <Badge className="bg-brand-red text-white text-sm px-3 py-1 font-bold border-0">
                {ownership}
              </Badge>
            </div>
          </div>

          {/* Thumbnails */}
          {imageUrls.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {imageUrls.map((src, idx) => (
                <button
                  type="button"
                  key={idx}
                  aria-label={`Show photo ${idx + 1}`}
                  aria-pressed={mainImage === src}
                  onClick={() => setMainImage(src)}
                  className={`aspect-[4/3] rounded-xl overflow-hidden border-2 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red ${
                    mainImage === src
                      ? "border-brand-red"
                      : "border-line hover:border-brand-red/50"
                  }`}
                >
                  <img src={src} alt="" width={240} height={180} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </motion.div>

        {/* ── RIGHT: Details ──────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="space-y-7"
        >
          {/* Title & Price */}
          <div>
            <h1
              className="text-4xl sm:text-5xl text-brand-ink leading-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {bike.make} {bike.model_name}
            </h1>
            <p className="text-sm font-semibold text-ink-muted mt-1">
              {bike.year}, {ownership}
            </p>
            <p
              className="text-4xl font-bold text-brand-red mt-3"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {formatPrice(bike.price)}
              {bike.is_new && <span className="text-sm font-medium text-ink-muted ml-2">(Ex-showroom)</span>}
            </p>
          </div>

          {/* Specs Grid */}
          <div className="grid grid-cols-2 gap-3">
            {specs.map((spec) => (
              <div
                key={spec.label}
                className="bg-surface-2 border border-line rounded-xl px-4 py-3"
              >
                <p className="text-sm text-ink-muted font-semibold mb-0.5">
                  {spec.label}
                </p>
                <p className="text-sm font-bold text-brand-ink">
                  {spec.value}
                </p>
              </div>
            ))}
          </div>

          {/* Divider */}
          <div className="border-t border-line" />

          {/* Booking status message */}
          {bookingMsg && (
            <div
              role={bookingMsg.type === "error" ? "alert" : "status"}
              className={`rounded-xl px-4 py-3 text-sm font-semibold ${
                bookingMsg.type === "success"
                  ? "bg-surface-2 text-brand-ink border border-line"
                  : "bg-surface-2 text-brand-red-deep border border-brand-red"
              }`}
            >
              {bookingMsg.text}
            </div>
          )}

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={openBooking}
              className="flex-1 min-h-12 py-3 bg-brand-red text-white font-bold text-xl rounded-xl hover:bg-brand-red-deep transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Book this bike
            </button>
          </div>

          <p className="text-sm text-ink-muted text-center sm:text-left">
            Contact us for the best deal. EMI options available.
          </p>

          {bike.description && (
            <p className="text-sm leading-relaxed whitespace-pre-line">{bike.description}</p>
          )}

          {/* Divider */}
          <div className="border-t border-line" />

          {/* Key Features */}
          <div>
            <h2
              className="text-3xl text-brand-ink mb-4"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Key Features
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {keyFeatures.map((feat, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 bg-surface-2 border border-line rounded-xl px-4 py-3 group hover:border-brand-red/40 transition-colors"
                >
                  <span className="text-brand-red flex-shrink-0">{feat.icon}</span>
                  <span className="text-sm font-semibold text-brand-ink leading-tight">
                    {feat.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Posted date */}
          <p className="text-sm text-ink-muted">
            Listed on {new Date(bike.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
          </p>
        </motion.div>
      </div>

      <Dialog open={bookingOpen} onOpenChange={setBookingOpen} title="Book this bike">
        <form onSubmit={handleBookNow} className="space-y-4">
          <p className="text-sm text-ink-muted">
            {bike.year} {bike.make} {bike.model_name}. Share your contact details and our team will call you.
          </p>
          {leadError && (
            <div role="alert" className="text-sm text-destructive">
              {leadError}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="lead-name">Name</Label>
            <Input id="lead-name" value={leadName} onChange={(e) => setLeadName(e.target.value)} maxLength={100} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lead-phone">Phone</Label>
            <Input id="lead-phone" type="tel" value={leadPhone} onChange={(e) => setLeadPhone(e.target.value)} maxLength={20} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lead-message">Message (optional)</Label>
            <textarea
              id="lead-message"
              value={leadMessage}
              onChange={(e) => setLeadMessage(e.target.value)}
              maxLength={1000}
              rows={3}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
            />
          </div>
          <Button type="submit" className="w-full" disabled={bookingLoading}>
            {bookingLoading ? "Sending..." : "Send request"}
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
