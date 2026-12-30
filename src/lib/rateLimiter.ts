import { createHash } from "node:crypto";
import { getServiceRoleClient } from "./backendAdmin";

export const MAX_GUEST_GLOBAL_PER_DAY = 30;
export const MAX_GUEST_PER_IP_PER_DAY = 10;
export const MAX_USER_PER_DAY = 30;
export const MAX_GLOBAL_PER_DAY = 100;

export type RateLimitReason =
  | "guest_daily_limit"
  | "guest_ip_limit"
  | "user_daily_limit"
  | "global_daily_limit";

export interface RateLimitResult {
  allowed: boolean;
  authMode: "authenticated" | "guest";
  reason?: RateLimitReason;
  remainingActor: number;
  remainingGuestGlobal?: number;
  remainingGlobal: number;
}

export interface RateLimitOptions {
  userId?: string | null;
  rateDate?: string;
}

// Fallback counter when running without a live Amplify Gen 3 backend (local tests / offline CI)
const memoryCounters = new Map<string, number>();

export function resetMemoryRateLimitsForTest(): void {
  memoryCounters.clear();
}

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function hashIdentifier(prefix: string, raw: string): string {
  const salt = process.env.RATE_LIMIT_SALT ?? "survive72-rate-limit-v1";
  const digest = createHash("sha256")
    .update(`${salt}:${prefix}:${raw.trim() || "unknown"}`)
    .digest("hex")
    .slice(0, 32);
  return `${prefix}:${digest}`;
}

export function hashClientIp(rawIp: string): string {
  const salt = process.env.RATE_LIMIT_SALT ?? "survive72-rate-limit-v1";
  return createHash("sha256")
    .update(`${salt}:${rawIp.trim() || "unknown"}`)
    .digest("hex")
    .slice(0, 32);
}

function readMemoryCounts(
  rateDate: string,
  bucketKeys: string[],
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const bucketKey of bucketKeys) {
    counts.set(bucketKey, memoryCounters.get(`${rateDate}:${bucketKey}`) ?? 0);
  }
  return counts;
}

function incrementMemoryCounts(
  rateDate: string,
  bucketKeys: string[],
): Map<string, number> {
  const updated = new Map<string, number>();
  for (const bucketKey of bucketKeys) {
    const key = `${rateDate}:${bucketKey}`;
    const next = (memoryCounters.get(key) ?? 0) + 1;
    memoryCounters.set(key, next);
    updated.set(bucketKey, next);
  }
  return updated;
}

async function readDbCounts(
  rateDate: string,
  bucketKeys: string[],
): Promise<Map<string, number> | null> {
  const admin = getServiceRoleClient();
  if (!admin) return null;

  try {
    const { data, error } = await admin
      .from("api_rate_limits")
      .select("bucket_key, request_count")
      .eq("rate_date", rateDate)
      .in("bucket_key", bucketKeys);
    if (error) return null;

    const counts = new Map<string, number>();
    for (const bucketKey of bucketKeys) {
      counts.set(bucketKey, 0);
    }
    for (const row of (data ?? []) as Array<{
      bucket_key?: unknown;
      request_count?: unknown;
    }>) {
      if (typeof row.bucket_key === "string") {
        counts.set(row.bucket_key, Number(row.request_count ?? 0));
      }
    }
    return counts;
  } catch {
    return null;
  }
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

function evaluateLimits(
  authMode: "authenticated" | "guest",
  actorBucket: string,
  counts: Map<string, number>,
): { allowed: boolean; reason?: RateLimitReason } {
  const actorCount = counts.get(actorBucket) ?? 0;
  const globalCount = counts.get("global:all") ?? 0;

  if (authMode === "guest") {
    const guestCount = counts.get("guest:all") ?? 0;
    if (guestCount >= MAX_GUEST_GLOBAL_PER_DAY) {
      return { allowed: false, reason: "guest_daily_limit" };
    }
    if (actorCount >= MAX_GUEST_PER_IP_PER_DAY) {
      return { allowed: false, reason: "guest_ip_limit" };
    }
    if (globalCount >= MAX_GLOBAL_PER_DAY) {
      return { allowed: false, reason: "global_daily_limit" };
    }
    return { allowed: true };
  }

  if (actorCount >= MAX_USER_PER_DAY) {
    return { allowed: false, reason: "user_daily_limit" };
  }
  if (globalCount >= MAX_GLOBAL_PER_DAY) {
    return { allowed: false, reason: "global_daily_limit" };
  }
  return { allowed: true };
}

function buildResult(
  authMode: "authenticated" | "guest",
  allowed: boolean,
  actorBucket: string,
  counts: Map<string, number>,
  reason?: RateLimitReason,
): RateLimitResult {
  const actorLimit =
    authMode === "guest" ? MAX_GUEST_PER_IP_PER_DAY : MAX_USER_PER_DAY;
  const actorCount = counts.get(actorBucket) ?? 0;
  const globalCount = counts.get("global:all") ?? 0;

  if (authMode === "guest") {
    const guestCount = counts.get("guest:all") ?? 0;
    return {
      allowed,
      authMode,
      ...(reason ? { reason } : {}),
      remainingActor: Math.max(0, actorLimit - actorCount),
      remainingGuestGlobal: Math.max(0, MAX_GUEST_GLOBAL_PER_DAY - guestCount),
      remainingGlobal: Math.max(0, MAX_GLOBAL_PER_DAY - globalCount),
    };
  }

  return {
    allowed,
    authMode,
    ...(reason ? { reason } : {}),
    remainingActor: Math.max(0, actorLimit - actorCount),
    remainingGlobal: Math.max(0, MAX_GLOBAL_PER_DAY - globalCount),
  };
}

export async function consumeAreaLookupQuota(
  rawIp: string,
  options?: RateLimitOptions,
): Promise<RateLimitResult> {
  const rateDate = options?.rateDate ?? getUtcDateKey();
  const userId = options?.userId?.trim() || null;
  const authMode: "authenticated" | "guest" = userId ? "authenticated" : "guest";
  const globalBucket = "global:all";
  const guestGlobalBucket = "guest:all";
  const actorBucket =
    authMode === "guest"
      ? `guest:ip:${hashClientIp(rawIp)}`
      : hashIdentifier("user", userId!);

  const bucketKeys =
    authMode === "guest"
      ? [actorBucket, guestGlobalBucket, globalBucket]
      : [actorBucket, globalBucket];

  const dbCounts = await readDbCounts(rateDate, bucketKeys);
  if (dbCounts !== null) {
    const check = evaluateLimits(authMode, actorBucket, dbCounts);
    if (!check.allowed) {
      return buildResult(authMode, false, actorBucket, dbCounts, check.reason);
    }

    const updated = new Map<string, number>(dbCounts);
    let dbWriteOk = true;
    for (const bucketKey of bucketKeys) {
      const nextCount = await incrementDbCounter(bucketKey, rateDate);
      if (nextCount === null) {
        dbWriteOk = false;
        break;
      }
      updated.set(bucketKey, nextCount);
    }

    if (dbWriteOk) {
      const postActorCount = updated.get(actorBucket) ?? 0;
      const postGlobalCount = updated.get(globalBucket) ?? 0;
      if (authMode === "guest") {
        const postGuestCount = updated.get(guestGlobalBucket) ?? 0;
        if (postGuestCount > MAX_GUEST_GLOBAL_PER_DAY) {
          return buildResult(authMode, false, actorBucket, updated, "guest_daily_limit");
        }
        if (postActorCount > MAX_GUEST_PER_IP_PER_DAY) {
          return buildResult(authMode, false, actorBucket, updated, "guest_ip_limit");
        }
      } else if (postActorCount > MAX_USER_PER_DAY) {
        return buildResult(authMode, false, actorBucket, updated, "user_daily_limit");
      }
      if (postGlobalCount > MAX_GLOBAL_PER_DAY) {
        return buildResult(authMode, false, actorBucket, updated, "global_daily_limit");
      }
      return buildResult(authMode, true, actorBucket, updated);
    }
  }

  const memCounts = readMemoryCounts(rateDate, bucketKeys);
  const memCheck = evaluateLimits(authMode, actorBucket, memCounts);
  if (!memCheck.allowed) {
    return buildResult(authMode, false, actorBucket, memCounts, memCheck.reason);
  }
  const updatedMem = incrementMemoryCounts(rateDate, bucketKeys);
  return buildResult(authMode, true, actorBucket, updatedMem);
}
