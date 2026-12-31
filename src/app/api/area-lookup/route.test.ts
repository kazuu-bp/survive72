import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MAX_GUEST_PER_IP_PER_DAY,
  resetMemoryRateLimitsForTest,
} from "@/lib/rateLimiter";
import { POST } from "./route";

function makeRequest(query: string, ip = "203.0.113.10"): NextRequest {
  return new NextRequest("http://localhost:3000/api/area-lookup", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify({ query }),
  });
}

describe("POST /api/area-lookup", () => {
  beforeEach(() => {
    resetMemoryRateLimitsForTest();
    vi.stubEnv("AWS_ACCESS_KEY_ID", "");
    vi.stubEnv("AWS_SECRET_ACCESS_KEY", "");
    vi.stubEnv("AWS_SESSION_TOKEN", "");
    vi.stubEnv("AWS_PROFILE", "");
    vi.stubEnv("AMPLIFY_BACKEND_URL", "");
    vi.stubEnv("AMPLIFY_BACKEND_PUBLISHABLE_KEY", "");
    vi.spyOn(console, "info").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("returns curated presets normally and omits estimated areas with needsPresetSelection", async () => {
    const curatedResp = await POST(makeRequest("182-0026"));
    expect(curatedResp.status).toBe(200);
    const curatedJson = (await curatedResp.json()) as {
      rateLimited: boolean;
      needsPresetSelection: boolean;
      area?: { postalArea: string };
    };
    expect(curatedJson.rateLimited).toBe(false);
    expect(curatedJson.needsPresetSelection).toBe(false);
    expect(curatedJson.area?.postalArea).toBe("182-0026");

    const unknownResp = await POST(makeRequest("999-9999"));
    expect(unknownResp.status).toBe(200);
    const unknownJson = (await unknownResp.json()) as {
      rateLimited: boolean;
      needsPresetSelection: boolean;
      area?: unknown;
    };
    expect(unknownJson.rateLimited).toBe(false);
    expect(unknownJson.needsPresetSelection).toBe(true);
    expect(unknownJson.area).toBeUndefined();
  });

  it("returns guest_ip_limit with needsPresetSelection for unknown areas and curated area for presets", async () => {
    for (let i = 0; i < MAX_GUEST_PER_IP_PER_DAY; i++) {
      const resp = await POST(makeRequest("182-0026", "203.0.113.20"));
      expect(resp.status).toBe(200);
      const body = (await resp.json()) as { rateLimited: boolean };
      expect(body.rateLimited).toBe(false);
    }

    const unknownLimitedResp = await POST(makeRequest("Yokohama", "203.0.113.20"));
    expect(unknownLimitedResp.status).toBe(200);
    const unknownLimited = (await unknownLimitedResp.json()) as {
      rateLimited: boolean;
      rateLimitReason?: string;
      needsPresetSelection: boolean;
      area?: unknown;
    };
    expect(unknownLimited.rateLimited).toBe(true);
    expect(unknownLimited.rateLimitReason).toBe("guest_ip_limit");
    expect(unknownLimited.needsPresetSelection).toBe(true);
    expect(unknownLimited.area).toBeUndefined();

    const presetLimitedResp = await POST(makeRequest("98109", "203.0.113.20"));
    expect(presetLimitedResp.status).toBe(200);
    const presetLimited = (await presetLimitedResp.json()) as {
      rateLimited: boolean;
      rateLimitReason?: string;
      needsPresetSelection: boolean;
      area?: { postalArea: string };
    };
    expect(presetLimited.rateLimited).toBe(true);
    expect(presetLimited.rateLimitReason).toBe("guest_ip_limit");
    expect(presetLimited.needsPresetSelection).toBe(false);
    expect(presetLimited.area?.postalArea).toBe("98109");
  });
});
