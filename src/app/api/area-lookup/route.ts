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

  const quota = await consumeAreaLookupQuota(extractClientIp(req));
  if (!quota.allowed) {
    const preset = resolvePresetArea(check.sanitized);
    return NextResponse.json({
      sanitizedQuery: check.sanitized,
      piiDetected: check.piiDetected,
      piiReason: check.reason,
      rateLimited: true,
      sourceMode: "preset" as const,
      area: preset,
    });
  }

  const area = await lookupAreaWithAgent(check.sanitized, check.countryHint);
  return NextResponse.json({
    sanitizedQuery: check.sanitized,
    piiDetected: check.piiDetected,
    piiReason: check.reason,
    rateLimited: false,
    sourceMode: area.sourceMode,
    area,
  });
}
