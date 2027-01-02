import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { NextRequest, NextResponse } from "next/server";
import { getServerAuthAdmin } from "@/lib/backendAdmin";

function normalizeBackendUrl(rawUrl: string | undefined): string | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;
  return trimmed.replace(/\/+$/, "") || null;
}

function getExpectedOrigins(req: NextRequest): Set<string> {
  const origins = new Set<string>();
  if (req.nextUrl?.origin && req.nextUrl.origin !== "null") {
    origins.add(req.nextUrl.origin);
  }
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || req.headers.get("host")?.trim();
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto = forwardedProto || req.nextUrl?.protocol?.replace(/:$/, "");
  if (host && proto) {
    try {
      origins.add(new URL(`${proto}://${host}`).origin);
    } catch {
      // ignore malformed proxy headers
    }
  }
  return origins;
}

function isSameOriginRequest(req: NextRequest): boolean {
  const secFetchSite = req.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  const originHeader = req.headers.get("origin")?.trim();
  if (originHeader) {
    let parsedOrigin: string;
    try {
      parsedOrigin = new URL(originHeader).origin;
    } catch {
      return false;
    }
    const allowedOrigins = getExpectedOrigins(req);
    if (!allowedOrigins.has(parsedOrigin)) {
      return false;
    }
  }

  return true;
}

function parseRetryAfterSeconds(res: Response, bodyRetryAfter: unknown): number {
  if (
    typeof bodyRetryAfter === "number" &&
    Number.isFinite(bodyRetryAfter) &&
    bodyRetryAfter > 0
  ) {
    return Math.ceil(bodyRetryAfter);
  }
  const header = res.headers.get("retry-after")?.trim();
  if (header) {
    const parsed = Number(header);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.ceil(parsed);
    }
  }
  return 60;
}

function clearSessionCookies(req: NextRequest, res: NextResponse): void {
  for (const cookie of req.cookies.getAll()) {
    if (
      cookie.name.endsWith("amplifygen3.session_token") ||
      /\.session(\.\d+)?$/.test(cookie.name)
    ) {
      res.cookies.set(cookie.name, "", {
        path: "/",
        maxAge: 0,
        sameSite: "lax",
        secure: cookie.name.startsWith("__"),
      });
    }
  }
}

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ code: "FORBIDDEN" }, { status: 403 });
  }

  let password = "";
  try {
    const body = (await req.json()) as { password?: unknown };
    password = typeof body?.password === "string" ? body.password : "";
  } catch {
    return NextResponse.json({ code: "PASSWORD_REQUIRED" }, { status: 400 });
  }

  if (password.length === 0 || password.length > 256) {
    return NextResponse.json({ code: "PASSWORD_REQUIRED" }, { status: 400 });
  }

  const backendUrl = normalizeBackendUrl(process.env.AMPLIFY_BACKEND_URL);
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY?.trim();
  if (!backendUrl || !publishableKey) {
    return NextResponse.json({ code: "BACKEND_UNAVAILABLE" }, { status: 503 });
  }

  let backendOrigin: string;
  try {
    backendOrigin = new URL(backendUrl).origin;
  } catch {
    return NextResponse.json({ code: "BACKEND_UNAVAILABLE" }, { status: 503 });
  }

  const authBaseUrl = `${backendUrl}/auth`;
  let userId = "";
  let userEmail = "";
  try {
    const serverAuth = createServerAuth({
      baseUrl: authBaseUrl,
      publishableKey,
      cookies: req.cookies,
    });
    const { data, error } = await serverAuth.getUser();
    if (
      error ||
      typeof data?.user?.id !== "string" ||
      !data.user.id.trim() ||
      typeof data.user.email !== "string" ||
      !data.user.email.trim()
    ) {
      return NextResponse.json({ code: "UNAUTHORIZED" }, { status: 401 });
    }
    userId = data.user.id;
    userEmail = data.user.email;
  } catch {
    return NextResponse.json({ code: "BACKEND_UNAVAILABLE" }, { status: 503 });
  }

  // Re-authenticate password strictly against the verified session's email.
  // Never forward any Set-Cookie headers from this verification call.
  let verifyRes: Response;
  try {
    verifyRes = await fetch(`${backendUrl}/auth/sign-in/email`, {
      method: "POST",
      headers: {
        apikey: publishableKey,
        "content-type": "application/json",
        origin: backendOrigin,
      },
      body: JSON.stringify({ email: userEmail, password }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ code: "BACKEND_UNAVAILABLE" }, { status: 503 });
  }

  if (!verifyRes.ok) {
    const errBody = (await verifyRes.json().catch(() => ({}))) as {
      code?: unknown;
      retryAfter?: unknown;
    };
    const errCode = typeof errBody.code === "string" ? errBody.code : "";

    if (verifyRes.status === 429 || errCode === "over_request_rate_limit") {
      return NextResponse.json(
        {
          code: "RATE_LIMITED",
          retryAfter: parseRetryAfterSeconds(verifyRes, errBody.retryAfter),
        },
        { status: 429 },
      );
    }
    if (verifyRes.status === 503 || errCode === "DATABASE_UNAVAILABLE") {
      return NextResponse.json(
        { code: "BACKEND_UNAVAILABLE" },
        { status: 503 },
      );
    }
    if (
      verifyRes.status === 401 ||
      verifyRes.status === 403 ||
      errCode === "INVALID_EMAIL_OR_PASSWORD"
    ) {
      return NextResponse.json({ code: "INVALID_PASSWORD" }, { status: 401 });
    }
    if (verifyRes.status >= 500) {
      return NextResponse.json({ code: "DELETE_FAILED" }, { status: 502 });
    }
    return NextResponse.json({ code: "INVALID_PASSWORD" }, { status: 401 });
  }

  const admin = getServerAuthAdmin();
  if (!admin) {
    return NextResponse.json({ code: "BACKEND_UNAVAILABLE" }, { status: 503 });
  }

  const deleteRes = await admin.deleteUser({ userId });
  if (deleteRes.error) {
    const delCode = deleteRes.error.code;
    const delStatus = deleteRes.error.status;
    if (delStatus === 503 || delCode === "DATABASE_UNAVAILABLE") {
      return NextResponse.json(
        { code: "BACKEND_UNAVAILABLE" },
        { status: 503 },
      );
    }
    return NextResponse.json({ code: "DELETE_FAILED" }, { status: 500 });
  }

  const res = NextResponse.json({ ok: true });
  clearSessionCookies(req, res);
  return res;
}
