import { fetchWithAuth, parseJson } from "@/lib/api";
import type { SellBikeResponse } from "@/types/api";

/** Submit a bike for sale (multipart form; requires auth). */
export async function submitSellBike(formData: FormData): Promise<SellBikeResponse> {
  const res = await fetchWithAuth("/sell-bikes/", {
    method: "POST",
    body: formData,
  });
  return parseJson<SellBikeResponse>(res);
}
