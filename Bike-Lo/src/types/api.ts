/**
 * Types aligned with 2TruePrice API OpenAPI schemas.
 */

// ----- Auth -----
export interface SignupRequest {
  name: string;
  email: string;
  password: string;
  phone: string;
}

export interface SignupResponse {
  message: string;
  email: string;
}

export interface MessageResponse {
  message: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type?: string;
}

export interface UserResponse {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  is_verified?: boolean;
  created_at?: string;
}

export interface UpdateRoleRequest {
  role: "user" | "admin";
}

export interface ForgotPasswordRequest {
  email: string;
}

/** The OTP field is named "verify-otp" on the wire (contract alias). */
export interface ResetPasswordRequest {
  email: string;
  "verify-otp": string;
  new_password: string;
}

// ----- Bikes -----
export interface BikeImageResponse {
  id: number;
  url: string;
  created_at: string;
}

export interface BikeResponse {
  id: string;
  make: string;
  model_name: string;
  year: number;
  km_driven: number;
  ownership: number;
  price: number;
  insurance: boolean;
  is_new: boolean;
  description: string | null;
  is_ad: boolean;
  image_count: number;
  created_at: string;
  updated_at: string | null;
  images: BikeImageResponse[];
}

export interface UpdateBikeRequest {
  make?: string | null;
  model_name?: string | null;
  year?: number | null;
  km_driven?: number | null;
  ownership?: number | null;
  price?: number | null;
  insurance?: boolean | null;
  is_new?: boolean | null;
  description?: string | null;
  is_ad?: boolean | null;
}

// ----- Spare parts -----
export interface SparePartResponse {
  id: string;
  name: string;
  brand: string | null;
  compatible_models: string | null;
  /** Rupees. */
  price: number;
  condition: string | null;
  description: string | null;
  is_available: boolean;
  image_count: number;
  created_at: string;
  updated_at: string | null;
  images: BikeImageResponse[];
}

// ----- Sell Bikes -----
export interface SellBikeResponse {
  id: number;
  user_id: number;
  vehicle_type: string;
  registration_no: string | null;
  brand: string;
  model: string;
  year: number;
  ex_showroom: number | null;
  invoice_url: string | null;
  rc_card_url: string | null;
  created_at: string;
  updated_at: string | null;
}

// ----- Sell Listings (simple form) -----
export interface SellListingRequest {
  model: string;
  year: number;
  no_of_owners: number;
  insurance_available: boolean;
  finance_hypothecation: boolean;
  original_rc_available: boolean;
}

export interface SellListingResponse {
  id: number;
  user_id: number;
  model: string;
  year: number;
  no_of_owners: number;
  insurance_available: boolean;
  finance_hypothecation: boolean;
  original_rc_available: boolean;
  created_at: string;
}

// ----- Leads -----
export interface LeadCaptureRequest {
  /** Exactly one of bike_id or part_id is set. */
  bike_id?: string;
  part_id?: string;
  name: string;
  phone: string;
  message?: string | null;
}
