import { fetchWithAuth, parseJson } from "@/lib/api";
import type { SellBikeResponse } from "@/types/api";

/** Submit an insurance quote request (multipart form; requires auth). */
export async function submitSellBike(formData: FormData): Promise<SellBikeResponse> {
  const res = await fetchWithAuth("/sell-bikes/", {
    method: "POST",
    body: formData,
  });
  if (res.status === 429) throw new Error("Too many requests. Please wait a minute and try again.");
  return parseJson<SellBikeResponse>(res);
}

/** Admin: one page of requests, newest first. Total comes from X-Total-Count. */
export async function listSellBikes(
  limit: number,
  offset: number,
  signal?: AbortSignal,
): Promise<{ items: SellBikeResponse[]; total: number }> {
  const res = await fetchWithAuth(`/sell-bikes/?limit=${limit}&offset=${offset}`, { signal });
  const items = await parseJson<SellBikeResponse[]>(res);
  const total = Number(res.headers.get("X-Total-Count"));
  return { items, total: Number.isFinite(total) && total > 0 ? total : offset + items.length };
}

/** Fetch an uploaded document through the auth header; returns the file blob. */
export async function fetchSellBikeDocument(id: number, kind: "invoice" | "rc_card"): Promise<Blob> {
  const res = await fetchWithAuth(`/sell-bikes/${id}/documents/${kind}`);
  if (!res.ok) await parseJson(res);
  return res.blob();
}
