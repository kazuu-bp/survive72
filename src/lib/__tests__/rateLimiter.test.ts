import { beforeEach, describe, expect, it } from "vitest";
import {
  MAX_GLOBAL_PER_DAY,
  MAX_GUEST_GLOBAL_PER_DAY,
  MAX_GUEST_PER_IP_PER_DAY,
  MAX_USER_PER_DAY,
  consumeAreaLookupQuota,
  resetMemoryRateLimitsForTest,
} from "../rateLimiter";

beforeEach(() => {
  delete process.env.AMPLIFY_BACKEND_URL;
  resetMemoryRateLimitsForTest();
});

describe("consumeAreaLookupQuota", () => {
  it("caps unauthenticated guests collectively at 30/day across different IPs", async () => {
    const rateDate = "2026-12-30";

    for (let i = 0; i < MAX_GUEST_GLOBAL_PER_DAY; i++) {
      const ip = `203.0.113.${Math.floor(i / MAX_GUEST_PER_IP_PER_DAY) + 1}`;
      const res = await consumeAreaLookupQuota(ip, { rateDate });
      expect(res.allowed).toBe(true);
      expect(res.authMode).toBe("guest");
    }

    const blocked = await consumeAreaLookupQuota("198.51.100.99", { rateDate });
    expect(blocked.allowed).toBe(false);
    expect(blocked.authMode).toBe("guest");
    expect(blocked.reason).toBe("guest_daily_limit");
    expect(blocked.remainingGuestGlobal).toBe(0);
  });

  it("caps a single guest IP at 10/day without burning guest:all for other IPs", async () => {
    const rateDate = "2026-12-30";

    for (let i = 0; i < MAX_GUEST_PER_IP_PER_DAY; i++) {
      const res = await consumeAreaLookupQuota("203.0.113.10", { rateDate });
      expect(res.allowed).toBe(true);
    }

    // 11th request from same IP should fail with guest_ip_limit
    const blockedSameIp = await consumeAreaLookupQuota("203.0.113.10", { rateDate });
    expect(blockedSameIp.allowed).toBe(false);
    expect(blockedSameIp.reason).toBe("guest_ip_limit");

    // Repeated blocked calls must NOT burn the remaining guest:all pool
    await consumeAreaLookupQuota("203.0.113.10", { rateDate });
    await consumeAreaLookupQuota("203.0.113.10", { rateDate });

    const otherIp = await consumeAreaLookupQuota("203.0.113.20", { rateDate });
    expect(otherIp.allowed).toBe(true);
    expect(otherIp.remainingGuestGlobal).toBe(
      MAX_GUEST_GLOBAL_PER_DAY - MAX_GUEST_PER_IP_PER_DAY - 1,
    );
  });

  it("allows authenticated users up to 30/day even after guest:all reaches 30/day", async () => {
    const rateDate = "2026-12-30";

    for (let i = 0; i < MAX_GUEST_GLOBAL_PER_DAY; i++) {
      const ip = `203.0.113.${Math.floor(i / 5) + 1}`;
      await consumeAreaLookupQuota(ip, { rateDate });
    }

    const blockedGuest = await consumeAreaLookupQuota("198.51.100.77", { rateDate });
    expect(blockedGuest.allowed).toBe(false);
    expect(blockedGuest.reason).toBe("guest_daily_limit");

    for (let i = 0; i < MAX_USER_PER_DAY; i++) {
      const res = await consumeAreaLookupQuota("198.51.100.77", {
        userId: "user-alice-123",
        rateDate,
      });
      expect(res.allowed).toBe(true);
      expect(res.authMode).toBe("authenticated");
    }

    const blockedUser = await consumeAreaLookupQuota("198.51.100.77", {
      userId: "user-alice-123",
      rateDate,
    });
    expect(blockedUser.allowed).toBe(false);
    expect(blockedUser.reason).toBe("user_daily_limit");
  });

  it("stops all requests after the 100/day global cap", async () => {
    const rateDate = "2026-12-30";

    for (let i = 0; i < MAX_GLOBAL_PER_DAY; i++) {
      const userId = `user-${Math.floor(i / MAX_USER_PER_DAY)}`;
      const res = await consumeAreaLookupQuota("192.0.2.1", { userId, rateDate });
      expect(res.allowed).toBe(true);
    }

    const blocked = await consumeAreaLookupQuota("192.0.2.2", {
      userId: "user-fresh",
      rateDate,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toBe("global_daily_limit");
    expect(blocked.remainingGlobal).toBe(0);
  });
});
