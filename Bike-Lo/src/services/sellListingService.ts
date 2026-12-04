import { fetchWithAuth, parseJson } from "@/lib/api";
import type { SellListingRequest, SellListingResponse } from "@/types/api";

/** Submit a simple sell listing (model, year, owners, insurance, finance, original RC). Requires auth. */
export async function createSellListing(data: SellListingRequest): Promise<SellListingResponse> {
  const res = await fetchWithAuth("/sell-listings/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return parseJson<SellListingResponse>(res);
}
