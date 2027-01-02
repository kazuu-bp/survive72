import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getUserMock, deleteUserMock, createServerAuthMock, createServerAdminMock } =
  vi.hoisted(() => ({
    getUserMock: vi.fn(),
    deleteUserMock: vi.fn(),
    createServerAuthMock: vi.fn(),
    createServerAdminMock: vi.fn(),
  }));

vi.mock("@aws-amplifygen3/auth-js/server", () => ({
  createServerAuth: createServerAuthMock,
  createServerAdmin: createServerAdminMock,
}));

import { POST } from "./route";

const BACKEND_URL = "http://127.0.0.1:54321";
const PUBLISHABLE_KEY = "hpk_v1.test";

function makeRequest(
  body: unknown,
  options?: {
    origin?: string | null;
    secFetchSite?: string | null;
    cookie?: string;
    rawBody?: string;
  },
): NextRequest {
  const headers = new Headers({
    "content-type": "application/json",
    host: "localhost:3000",
  });
  if (options?.origin !== null) {
    headers.set("origin", options?.origin ?? "http://localhost:3000");
  }
  if (options?.secFetchSite !== null && options?.secFetchSite !== undefined) {
    headers.set("sec-fetch-site", options.secFetchSite);
  }
  if (options?.cookie !== undefined) {
    headers.set("cookie", options.cookie);
  }

  return new NextRequest("http://localhost:3000/api/account/delete", {
    method: "POST",
    headers,
    body: options?.rawBody ?? JSON.stringify(body),
  });
}

describe("POST /api/account/delete", () => {
  beforeEach(() => {
    vi.stubEnv("AMPLIFY_BACKEND_URL", BACKEND_URL);
    vi.stubEnv("AMPLIFY_BACKEND_PUBLISHABLE_KEY", PUBLISHABLE_KEY);

    getUserMock.mockReset();
    deleteUserMock.mockReset();
    createServerAuthMock.mockReset();
    createServerAdminMock.mockReset();

    createServerAuthMock.mockReturnValue({ getUser: getUserMock });
    createServerAdminMock.mockReturnValue({ deleteUser: deleteUserMock });
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-session-123", email: "family@example.com" } },
      error: null,
    });
    deleteUserMock.mockResolvedValue({
      data: { success: true },
      error: null,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("rejects cross-origin requests with 403", async () => {
    const resOrigin = await POST(
      makeRequest({ password: "secret" }, { origin: "https://evil.example" }),
    );
    expect(resOrigin.status).toBe(403);
    expect(await resOrigin.json()).toEqual({ code: "FORBIDDEN" });

    const resFetchSite = await POST(
      makeRequest({ password: "secret" }, { secFetchSite: "cross-site" }),
    );
    expect(resFetchSite.status).toBe(403);
    expect(await resFetchSite.json()).toEqual({ code: "FORBIDDEN" });
    expect(deleteUserMock).not.toHaveBeenCalled();
  });

  it("returns 400 when password is missing or invalid", async () => {
    const resEmpty = await POST(makeRequest({ password: "" }));
    expect(resEmpty.status).toBe(400);
    expect(await resEmpty.json()).toEqual({ code: "PASSWORD_REQUIRED" });

    const resTooLong = await POST(makeRequest({ password: "a".repeat(257) }));
    expect(resTooLong.status).toBe(400);
    expect(await resTooLong.json()).toEqual({ code: "PASSWORD_REQUIRED" });

    const resBadJson = await POST(
      makeRequest(null, { rawBody: "{invalid json" }),
    );
    expect(resBadJson.status).toBe(400);
    expect(await resBadJson.json()).toEqual({ code: "PASSWORD_REQUIRED" });
  });

  it("returns 503 when backend env vars are not configured", async () => {
    vi.stubEnv("AMPLIFY_BACKEND_URL", "");
    vi.stubEnv("AMPLIFY_BACKEND_PUBLISHABLE_KEY", "");

    const res = await POST(makeRequest({ password: "Password123!" }));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ code: "BACKEND_UNAVAILABLE" });
  });

  it("returns 401 when caller has no authenticated session", async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: null });

    const res = await POST(makeRequest({ password: "Password123!" }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ code: "UNAUTHORIZED" });
    expect(deleteUserMock).not.toHaveBeenCalled();
  });

  it("returns 401 and does not delete user when password verification fails", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ code: "INVALID_EMAIL_OR_PASSWORD" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      }),
    );

    const res = await POST(makeRequest({ password: "wrong-password" }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ code: "INVALID_PASSWORD" });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(deleteUserMock).not.toHaveBeenCalled();
  });

  it("returns 429 with retryAfter when password verification is rate-limited", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ code: "over_request_rate_limit" }), {
        status: 429,
        headers: {
          "content-type": "application/json",
          "retry-after": "45",
        },
      }),
    );

    const res = await POST(makeRequest({ password: "Password123!" }));
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({
      code: "RATE_LIMITED",
      retryAfter: 45,
    });
    expect(deleteUserMock).not.toHaveBeenCalled();
  });

  it("deletes exclusively the session user (ignoring spoofed body ids) and clears session cookies", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          "content-type": "application/json",
          "set-cookie": "amplifygen3.session_token=do-not-forward; Path=/",
        },
      }),
    );

    const res = await POST(
      makeRequest(
        {
          password: "CorrectPassword123!",
          userId: "victim-user-999",
          email: "victim@example.com",
        },
        {
          cookie:
            "amplifygen3.session_token=abc; __Host-127.0.0.1.session=xyz; keep_me=1",
        },
      ),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });

    expect(fetchSpy).toHaveBeenCalledWith(
      `${BACKEND_URL}/auth/sign-in/email`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          email: "family@example.com",
          password: "CorrectPassword123!",
        }),
      }),
    );
    expect(deleteUserMock).toHaveBeenCalledTimes(1);
    expect(deleteUserMock).toHaveBeenCalledWith({ userId: "user-session-123" });

    const setCookies = res.headers.getSetCookie();
    expect(setCookies.some((c) => c.startsWith("amplifygen3.session_token=;"))).toBe(true);
    expect(setCookies.some((c) => c.startsWith("__Host-127.0.0.1.session=;"))).toBe(true);
    expect(setCookies.some((c) => c.includes("do-not-forward"))).toBe(false);
    expect(setCookies.some((c) => c.startsWith("keep_me="))).toBe(false);
  });

  it("returns 500/503 when admin.deleteUser fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    deleteUserMock.mockResolvedValueOnce({
      data: { success: false },
      error: { code: "USER_HAS_DEPENDENT_ROWS", status: 409 },
    });
    const res500 = await POST(makeRequest({ password: "Password123!" }));
    expect(res500.status).toBe(500);
    expect(await res500.json()).toEqual({ code: "DELETE_FAILED" });

    deleteUserMock.mockResolvedValueOnce({
      data: { success: false },
      error: { code: "DATABASE_UNAVAILABLE", status: 503 },
    });
    const res503 = await POST(makeRequest({ password: "Password123!" }));
    expect(res503.status).toBe(503);
    expect(await res503.json()).toEqual({ code: "BACKEND_UNAVAILABLE" });
  });
});
