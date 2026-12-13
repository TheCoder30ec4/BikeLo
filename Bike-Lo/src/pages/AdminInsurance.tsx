import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { fetchSellBikeDocument, listSellBikes } from "@/services/sellBikeService";
import type { SellBikeResponse } from "@/types/api";
import { Button } from "@/components/ui/button";

const PAGE = 20;

export default function AdminInsurance() {
  const [offset, setOffset] = useState(0);
  const [rows, setRows] = useState<SellBikeResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    listSellBikes(PAGE, offset, ctrl.signal)
      .then((r) => { setRows(r.items); setTotal(r.total); })
      .catch((err) => { if (!ctrl.signal.aborted) setError(err instanceof Error ? err.message : "Could not load requests."); })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    return () => ctrl.abort();
  }, [offset]);

  const goTo = (next: number) => {
    setLoading(true);
    setError(null);
    setOffset(next);
  };

  const openDoc = async (r: SellBikeResponse) => {
    const kind = r.invoice_url ? "invoice" : "rc_card";
    setBusyId(r.id);
    try {
      const blob = await fetchSellBikeDocument(r.id, kind);
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not open the document.");
    } finally {
      setBusyId(null);
    }
  };

  const hasDoc = (r: SellBikeResponse) => !!(r.invoice_url || r.rc_card_url);

  return (
    <div className="min-h-screen px-4 py-12 pt-24">
      <div className="container mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <Button asChild variant="outline"><Link to="/admin">Back to Admin</Link></Button>
          <h1 className="text-4xl text-brand-ink">Insurance requests</h1>
        </div>

        {loading ? (
          <p role="status" className="text-ink-muted">Loading requests...</p>
        ) : error ? (
          <p role="alert" className="text-destructive">{error}</p>
        ) : rows.length === 0 ? (
          <p className="text-ink-muted">No insurance requests yet. They appear here when a signed-in user submits the form on /insurance.</p>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border border-line bg-white">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Insurance quote requests, newest first</caption>
                <thead className="bg-surface-2 text-ink-muted">
                  <tr>
                    <th scope="col" className="p-3 font-medium">Date</th>
                    <th scope="col" className="p-3 font-medium">User</th>
                    <th scope="col" className="p-3 font-medium">Vehicle</th>
                    <th scope="col" className="p-3 font-medium">Type</th>
                    <th scope="col" className="p-3 font-medium">Reg no / ex-showroom</th>
                    <th scope="col" className="p-3 font-medium">Document</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} data-testid="ins-row" className="border-t border-line">
                      <td className="p-3">{new Date(r.created_at).toLocaleDateString()}</td>
                      <td className="p-3">#{r.user_id}</td>
                      <td className="p-3">{r.brand} {r.model} ({r.year})</td>
                      <td className="p-3">{r.vehicle_type === "new" ? "New" : "Used"}</td>
                      <td className="p-3">
                        {r.vehicle_type === "new" ? (r.ex_showroom != null ? `₹${r.ex_showroom.toLocaleString("en-IN")}` : "-") : (r.registration_no ?? "-")}
                      </td>
                      <td className="p-3">
                        {hasDoc(r) ? (
                          <Button size="sm" variant="outline" disabled={busyId === r.id} onClick={() => openDoc(r)}
                            aria-label={`Open ${r.invoice_url ? "invoice" : "RC card"} for request ${r.id}`}>
                            {r.invoice_url ? "Invoice" : "RC card"}
                          </Button>
                        ) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <nav aria-label="Pagination" className="mt-4 flex items-center justify-between">
              <Button variant="outline" disabled={offset === 0} onClick={() => goTo(Math.max(0, offset - PAGE))}>Previous</Button>
              <span className="text-sm text-ink-muted">{offset + 1}-{offset + rows.length} of {total}</span>
              <Button variant="outline" disabled={offset + PAGE >= total} onClick={() => goTo(offset + PAGE)}>Next</Button>
            </nav>
          </>
        )}
      </div>
    </div>
  );
}
