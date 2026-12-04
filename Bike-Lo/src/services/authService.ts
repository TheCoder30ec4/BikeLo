import { API_BASE, fetchWithAuth, getRefreshToken, parseJson } from "@/lib/api";
import type {
  SignupRequest,
  SignupResponse,
  MessageResponse,
  TokenResponse,
  UserResponse,
  UpdateRoleRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
} from "@/types/api";

export type { SignupRequest, TokenResponse, UserResponse };

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return parseJson<T>(res);
}

/** Creates an unverified account; the user then verifies the emailed OTP. */
export function signupApi(payload: SignupRequest): Promise<SignupResponse> {
  return postJson("/auth/signup", {
    name: payload.name,
    email: payload.email,
    password: payload.password,
    phone: payload.phone ?? "",
  });
}

export function loginApi(email: string, password: string): Promise<TokenResponse> {
  return postJson("/auth/login", { email, password });
}

/** Revokes the refresh token server-side (204). Callers clear local tokens afterwards. */
export async function logoutApi(): Promise<void> {
  const refresh = getRefreshToken();
  if (!refresh) return;
  await postJson("/auth/logout", { refresh_token: refresh });
}

export async function meApi(): Promise<UserResponse> {
  const res = await fetchWithAuth("/auth/me", {}, { redirect: false });
  return parseJson<UserResponse>(res);
}

/** The OTP field is named "verify-otp" on the wire (contract alias). */
export function verifyOtpApi(email: string, otp: string): Promise<MessageResponse> {
  return postJson("/auth/verify-otp", { email, "verify-otp": otp });
}

export function resendOtpApi(email: string): Promise<MessageResponse> {
  return postJson("/auth/resend-otp", { email });
}

export function forgotPasswordApi(payload: ForgotPasswordRequest): Promise<MessageResponse> {
  return postJson("/auth/forgot-password", payload);
}

export function resetPasswordApi(payload: ResetPasswordRequest): Promise<MessageResponse> {
  return postJson("/auth/reset-password", payload);
}

export async function listUsersApi(signal?: AbortSignal): Promise<UserResponse[]> {
  const res = await fetchWithAuth("/auth/admin/users", { signal });
  return parseJson<UserResponse[]>(res);
}

export async function updateUserRoleApi(userId: number, payload: UpdateRoleRequest): Promise<UserResponse> {
  const res = await fetchWithAuth(`/auth/admin/users/${userId}/role`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJson<UserResponse>(res);
}
