import { createHash } from "node:crypto";
import { getServiceRoleClient } from "./backendAdmin";

const MAX_PER_IP_PER_DAY = 10;
const MAX_GLOBAL_PER_DAY = 100;

export interface RateLimitResult {
  allowed: boolean;
  remainingIp: number;
  remainingGlobal: number;
}

// Fallback counter when running without a live Amplify Gen 3 backend (local tests / offline CI)
const memoryCounters = new Map<string, number>();

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function hashClientIp(rawIp: string): string {
  const salt = process.env.RATE_LIMIT_SALT ?? "survive72-rate-limit-v1";
  return createHash("sha256")
    .update(`${salt}:${rawIp.trim() || "unknown"}`)
    .digest("hex")
    .slice(0, 32);
}

function consumeMemory(bucketKey: string, rateDate: string, max: number): { allowed: boolean; count: number } {
  const key = `${rateDate}:${bucketKey}`;
  const current = memoryCounters.get(key) ?? 0;
  if (current >= max) {
    return { allowed: false, count: current };
  }
  const next = current + 1;
  memoryCounters.set(key, next);
  return { allowed: true, count: next };
}

async function incrementDbCounter(
  bucketKey: string,
  rateDate: string,
): Promise<number | null> {
  const admin = getServiceRoleClient();
  if (!admin) return null;

  try {
    const { data: existing, error: selectErr } = await admin
      .from("api_rate_limits")
      .select("id, request_count")
      .eq("bucket_key", bucketKey)
      .eq("rate_date", rateDate)
      .maybeSingle();

    if (selectErr) return null;

    if (!existing) {
      const { data: inserted, error: insertErr } = await admin
        .from("api_rate_limits")
        .insert({
          bucket_key: bucketKey,
          rate_date: rateDate,
          request_count: 1,
        })
        .select("request_count")
        .single();
      if (insertErr) {
        // Concurrent insert race — re-read once
        const { data: retryRow } = await admin
          .from("api_rate_limits")
          .select("id, request_count")
          .eq("bucket_key", bucketKey)
          .eq("rate_date", rateDate)
          .maybeSingle();
        if (!retryRow) return null;
        const nextCount = Number(retryRow.request_count) + 1;
        await admin
          .from("api_rate_limits")
          .update({ request_count: nextCount, updated_at: new Date().toISOString() })
          .eq("id", retryRow.id);
        return nextCount;
      }
      return Number(inserted?.request_count ?? 1);
    }

    const nextCount = Number(existing.request_count) + 1;
    const { error: updateErr } = await admin
      .from("api_rate_limits")
      .update({ request_count: nextCount, updated_at: new Date().toISOString() })
      .eq("id", existing.id);
    if (updateErr) return null;
    return nextCount;
  } catch {
    return null;
  }
}

export async function consumeAreaLookupQuota(rawIp: string): Promise<RateLimitResult> {
  const rateDate = getUtcDateKey();
  const ipHash = hashClientIp(rawIp);
  const ipBucket = `ip:${ipHash}`;
  const globalBucket = "global:all";

  const ipDbCount = await incrementDbCounter(ipBucket, rateDate);
  if (ipDbCount !== null) {
    const globalDbCount = (await incrementDbCounter(globalBucket, rateDate)) ?? 1;
    const allowed =
      ipDbCount <= MAX_PER_IP_PER_DAY && globalDbCount <= MAX_GLOBAL_PER_DAY;
    return {
      allowed,
      remainingIp: Math.max(0, MAX_PER_IP_PER_DAY - ipDbCount),
      remainingGlobal: Math.max(0, MAX_GLOBAL_PER_DAY - globalDbCount),
    };
  }

  const globalMem = consumeMemory(globalBucket, rateDate, MAX_GLOBAL_PER_DAY);
  if (!globalMem.allowed) {
    return {
      allowed: false,
      remainingIp: 0,
      remainingGlobal: 0,
    };
  }
  const ipMem = consumeMemory(ipBucket, rateDate, MAX_PER_IP_PER_DAY);
  return {
    allowed: ipMem.allowed,
    remainingIp: Math.max(0, MAX_PER_IP_PER_DAY - ipMem.count),
    remainingGlobal: Math.max(0, MAX_GLOBAL_PER_DAY - globalMem.count),
  };
}
