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

/** Admin: block (`inactive`) or restore (`active`) a user's access. Inactive users cannot log in and their sessions are revoked. */
export async function setUserStatusApi(userId: number, status: "active" | "inactive"): Promise<UserResponse> {
  const res = await fetchWithAuth(`/users/${userId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  return parseJson<UserResponse>(res);
}

/** Admin: permanently delete a user, including their sell submissions. */
export async function deleteUserApi(userId: number): Promise<MessageResponse> {
  const res = await fetchWithAuth(`/users/${userId}`, { method: "DELETE" });
  return parseJson<MessageResponse>(res);
}

/** Self-service: permanently delete the signed-in user's account. Rejects with the server detail (409 when last admin). */
export async function deleteMyAccountApi(): Promise<MessageResponse> {
  const res = await fetchWithAuth("/users/me", { method: "DELETE" });
  return parseJson<MessageResponse>(res);
}
