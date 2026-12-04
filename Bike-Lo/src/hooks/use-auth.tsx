import { createContext, useContext, useState, useEffect, useCallback, useMemo, type ReactNode } from "react";
import { loginApi, signupApi, logoutApi, meApi } from "@/services/authService";
import { setTokens, clearTokens, getAccessToken } from "@/lib/api";
import type { SignupResponse, UserResponse } from "@/types/api";

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  role: string;
  status?: string;
}

function userFromResponse(u: UserResponse): User {
  return {
    id: String(u.id),
    email: u.email,
    name: u.name,
    phone: u.phone,
    role: u.role,
    status: u.status,
  };
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  /** Creates an unverified account. The caller sends the user to /verify-otp. */
  signup: (name: string, email: string, password: string, phone?: string) => Promise<SignupResponse>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!getAccessToken()) {
      Promise.resolve().then(() => {
        if (!cancelled) setIsLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }
    // fetchWithAuth already tries one refresh on 401.
    meApi()
      .then((u) => {
        if (!cancelled) setUser(userFromResponse(u));
      })
      .catch(() => {
        if (cancelled) return;
        setUser(null);
        clearTokens();
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await loginApi(email, password);
    setTokens(tokens.access_token, tokens.refresh_token);
    try {
      setUser(userFromResponse(await meApi()));
    } catch (err) {
      clearTokens();
      throw err;
    }
  }, []);

  const signup = useCallback(
    (name: string, email: string, password: string, phone?: string) =>
      signupApi({ name, email, password, phone: phone ?? "" }),
    []
  );

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } catch {
      // Server-side revoke failed (offline / token already expired); still sign out locally.
    }
    clearTokens();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({ user, isAuthenticated: !!user, isLoading, login, signup, logout }),
    [user, isLoading, login, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
