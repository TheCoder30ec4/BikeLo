import { API_BASE, fetchWithAuth, parseJson } from "@/lib/api";
import type { LeadCaptureRequest, SparePartResponse } from "@/types/api";

/** List all spare parts (public endpoint). */
export async function getParts(signal?: AbortSignal): Promise<SparePartResponse[]> {
  const res = await fetch(`${API_BASE}/spare-parts/`, { signal });
  return parseJson<SparePartResponse[]>(res);
}

/** Get one spare part (public endpoint). */
export async function getPart(partId: string, signal?: AbortSignal): Promise<SparePartResponse> {
  const res = await fetch(`${API_BASE}/spare-parts/${encodeURIComponent(partId)}`, { signal });
  return parseJson<SparePartResponse>(res);
}

/** Create a part with multipart form (admin). Fields plus image_1..image_5. */
export async function createPart(formData: FormData): Promise<SparePartResponse> {
  const res = await fetchWithAuth("/spare-parts/", { method: "POST", body: formData });
  return parseJson<SparePartResponse>(res);
}

/** Update a part (admin). Multipart, every field optional. Any image_n sent REPLACES all images. */
export async function updatePart(partId: string, formData: FormData): Promise<SparePartResponse> {
  const res = await fetchWithAuth(`/spare-parts/${encodeURIComponent(partId)}`, { method: "PUT", body: formData });
  return parseJson<SparePartResponse>(res);
}

/** Delete a part (admin). */
export async function deletePart(partId: string): Promise<void> {
  const res = await fetchWithAuth(`/spare-parts/${encodeURIComponent(partId)}`, { method: "DELETE" });
  await parseJson(res);
}

/** Enquire about a part. Same endpoint as bike leads, with part_id. */
export async function enquirePartLeadApi(payload: LeadCaptureRequest): Promise<{ message: string }> {
  const res = await fetchWithAuth("/leads/capture", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJson<{ message: string }>(res);
}
