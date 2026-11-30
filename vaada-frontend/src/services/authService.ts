
const API_BASE = import.meta.env.VITE_API_URL ?? "";
const TOKEN_KEY = "vaada_token";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  language: string;
}

export interface AuthResult {
  user: AuthUser;
  token: string;
}

// ── Token storage ──────────────────────────────────────────────

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

function storeToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("vaada_onboarding");
}

// ── API calls ──────────────────────────────────────────────────

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    // Surface the real error: detail may be a string or a pydantic array
    const detail = Array.isArray(err?.detail)
      ? err.detail.map((d: { msg: string }) => d.msg).join(", ")
      : err?.detail;
    throw new Error(detail ?? `Server error (${res.status}). Please try again.`);
  }
  return res.json();
}

export async function signUp(
  name: string,
  email: string,
  password: string,
  language: string
): Promise<AuthResult> {
  const result = await post<AuthResult>("/auth/signup", {
    name,
    email,
    password,
    language,
  });
  storeToken(result.token);
  // Keep vaada_onboarding in sync so the existing flow keeps working
  localStorage.setItem(
    "vaada_onboarding",
    JSON.stringify({ displayName: result.user.name, language: result.user.language })
  );
  return result;
}

export async function signIn(
  email: string,
  password: string
): Promise<AuthResult> {
  const result = await post<AuthResult>("/auth/signin", { email, password });
  storeToken(result.token);
  localStorage.setItem(
    "vaada_onboarding",
    JSON.stringify({ displayName: result.user.name, language: result.user.language })
  );
  return result;
}

export async function fetchMe(): Promise<AuthUser | null> {
  const token = getStoredToken();
  if (!token) return null;
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export function signOut() {
  clearToken();
}
