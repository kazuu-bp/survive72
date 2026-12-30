import { createServerAuth, getSessionCookie } from "@aws-amplifygen3/auth-js/server";
import { NextRequest, NextResponse } from "next/server";
import { lookupAreaWithAgent } from "@/lib/areaLookupAgent";
import { resolvePresetArea } from "@/lib/areaPresets";
import { sanitizeAreaInput } from "@/lib/piiGuard";
import { consumeAreaLookupQuota } from "@/lib/rateLimiter";

function extractClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() ?? "unknown";
  }
  return req.headers.get("x-real-ip")?.trim() ?? "unknown";
}

async function resolveAuthenticatedUserId(req: NextRequest): Promise<string | null> {
  const backendUrl = process.env.AMPLIFY_BACKEND_URL;
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!backendUrl || !publishableKey) {
    return null;
  }
  const authBaseUrl = `${backendUrl}/auth`;
  if (!getSessionCookie(req.cookies, { baseUrl: authBaseUrl })) {
    return null;
  }
  try {
    const auth = createServerAuth({
      baseUrl: authBaseUrl,
      publishableKey,
      cookies: req.cookies,
    });
    const { data, error } = await auth.getUser();
    if (error || !data?.user?.id) {
      return null;
    }
    return data.user.id;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  let rawQuery = "";
  try {
    const body = (await req.json()) as { query?: unknown };
    rawQuery = typeof body?.query === "string" ? body.query : "";
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 },
    );
  }

  // Server-side defense-in-depth Zero-PII sanitization (never log rawQuery)
  const check = sanitizeAreaInput(rawQuery);
  if (!check.sanitized) {
    return NextResponse.json(
      {
        error: "Please enter a postal code or municipality name only.",
        piiDetected: check.piiDetected,
      },
      { status: 400 },
    );
  }

  const userId = await resolveAuthenticatedUserId(req);
  const quota = await consumeAreaLookupQuota(extractClientIp(req), { userId });
  if (!quota.allowed) {
    const preset = resolvePresetArea(check.sanitized);
    return NextResponse.json({
      sanitizedQuery: check.sanitized,
      piiDetected: check.piiDetected,
      piiReason: check.reason,
      rateLimited: true,
      rateLimitReason: quota.reason,
      authMode: quota.authMode,
      sourceMode: "preset" as const,
      area: preset,
    });
  }

  const area = await lookupAreaWithAgent(check.sanitized, check.countryHint);
  const postalNotFound =
    check.isPostalCode &&
    area.sourceMode === "preset" &&
    (area.areaLabel.en.includes("offline estimate") ||
      area.areaLabel.ja.includes("オフライン推定"));

  return NextResponse.json({
    sanitizedQuery: check.sanitized,
    piiDetected: check.piiDetected,
    piiReason: check.reason,
    rateLimited: false,
    postalNotFound,
    authMode: quota.authMode,
    sourceMode: area.sourceMode,
    area,
  });
}
