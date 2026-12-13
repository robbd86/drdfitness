type SafeUser = {
  id: string;
  email: string;
  createdAt: string | Date;
};

type AuthResponse = {
  user: SafeUser;
};

type MeResponse = {
  user: SafeUser | null;
};

type ForgotPasswordResponse = {
  message: string;
};

type ResetPasswordResponse = {
  message: string;
};

async function parseBody(res: Response): Promise<unknown> {
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return res.json().catch(() => undefined);
  }
  return res.text().catch(() => undefined);
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });

  const body = await parseBody(res);

  if (!res.ok) {
    const serverMessage =
      typeof body === "object" && body && "message" in body && typeof (body as any).message === "string"
        ? (body as any).message
        : undefined;
    const message = serverMessage ? `${serverMessage} (${res.status})` : `Request failed (${res.status})`;
    throw new Error(message);
  }

  return body as T;
}

export async function register(email: string, password: string): Promise<SafeUser> {
  const data = await request<AuthResponse | {confirmation:true}>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if ("confirmation" in data) throw new Error("Check your email to confirm your account, then sign in.");
  return data.user;
}

export async function login(email: string, password: string): Promise<SafeUser> {
  const data = await request<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return data.user;
}

export async function logout(): Promise<void> {
  await request<void>("/api/auth/logout", { method: "POST" });
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  const res = await fetch("/api/auth/me", {
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  if (res.status === 401) return null;

  const body = await parseBody(res);

  if (!res.ok) {
    const serverMessage =
      typeof body === "object" && body && "message" in body && typeof (body as any).message === "string"
        ? (body as any).message
        : undefined;
    const message = serverMessage ? `${serverMessage} (${res.status})` : `Request failed (${res.status})`;
    throw new Error(message);
  }

  if (!body || typeof body !== "object" || !("user" in body)) {
    throw new Error("Account service unavailable");
  }
  const data = body as MeResponse;
  return data.user;
}

// Backwards-compatible alias for older code.
export async function getMe(): Promise<SafeUser | null> {
  return getCurrentUser();
}

export async function requestPasswordReset(email: string): Promise<string> {
  const data = await request<ForgotPasswordResponse>("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  return data.message;
}

export async function resetPassword(token: string, newPassword: string): Promise<string> {
  const data = await request<ResetPasswordResponse>("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, newPassword }),
  });
  return data.message;
}
