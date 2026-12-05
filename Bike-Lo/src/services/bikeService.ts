import { API_BASE, fetchWithAuth, parseJson } from "@/lib/api";
import type { BikeResponse, LeadCaptureRequest, UpdateBikeRequest } from "@/types/api";
import type { Bike } from "@/types/bike";

/** Build full image URL for API image paths. */
export function bikeImageUrl(url: string | undefined | null): string {
  if (!url) return "";
  return url.startsWith("http") ? url : `${API_BASE}${url}`;
}

/** Map backend BikeResponse to UI Bike type. */
export function mapBikeResponseToBike(b: BikeResponse): Bike {
  const img = b.images?.[0]?.url;
  return {
    id: String(b.id),
    year: b.year,
    brand: b.make,
    model: b.model_name,
    variant: "",
    price: Number(b.price) / 100_000,
    emi: Math.round(Number(b.price) / 60),
    kmsDriven: b.km_driven,
    fuelType: "Petrol",
    transmission: "Manual",
    location: "",
    tags: [],
    imageUrl: bikeImageUrl(img),
  };
}

/** List all bikes (public endpoint; includes ads, filter client-side). */
export async function getBikes(signal?: AbortSignal): Promise<BikeResponse[]> {
  const res = await fetch(`${API_BASE}/bikes/`, { signal });
  return parseJson<BikeResponse[]>(res);
}

/** Get one bike (public endpoint). */
export async function getBike(bikeId: string, signal?: AbortSignal): Promise<BikeResponse> {
  const res = await fetch(`${API_BASE}/bikes/${encodeURIComponent(String(bikeId))}`, { signal });
  return parseJson<BikeResponse>(res);
}

/** Create a bike with multipart form (admin). */
export async function createBike(formData: FormData): Promise<BikeResponse> {
  const res = await fetchWithAuth("/bikes/", { method: "POST", body: formData });
  return parseJson<BikeResponse>(res);
}

/** Update a bike by id (requires auth). */
export async function updateBike(bikeId: string, data: UpdateBikeRequest): Promise<BikeResponse> {
  const res = await fetchWithAuth(`/bikes/${encodeURIComponent(bikeId)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return parseJson<BikeResponse>(res);
}

/** Capture a lead (Book Now). The backend builds and sends the emails. */
export async function bookBikeLeadApi(payload: LeadCaptureRequest): Promise<{ message: string }> {
  const res = await fetchWithAuth("/leads/capture", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJson<{ message: string }>(res);
}

/** Delete a bike by id (admin). */
export async function deleteBike(bikeId: string): Promise<void> {
  const res = await fetchWithAuth(`/bikes/${encodeURIComponent(bikeId)}`, { method: "DELETE" });
  await parseJson(res);
}

/** Append images to a bike (admin). Multipart image_1..image_n. */
export async function addBikeImages(bikeId: string, files: File[]): Promise<BikeResponse> {
  const fd = new FormData();
  files.forEach((f, i) => fd.append(`image_${i + 1}`, f));
  const res = await fetchWithAuth(`/bikes/${encodeURIComponent(bikeId)}/images`, { method: "POST", body: fd });
  return parseJson<BikeResponse>(res);
}

/** Remove one image from a bike (admin). The backend refuses to remove the last one. */
export async function deleteBikeImage(bikeId: string, imageId: number): Promise<BikeResponse> {
  const res = await fetchWithAuth(`/bikes/${encodeURIComponent(bikeId)}/images/${imageId}`, { method: "DELETE" });
  return parseJson<BikeResponse>(res);
}
