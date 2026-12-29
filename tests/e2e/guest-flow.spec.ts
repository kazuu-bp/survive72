import { expect, test } from "@playwright/test";

test.describe("Survive72 E2E", () => {
  test("Guest flow: PII strip -> Starter failure -> Fix -> Rank S -> 0-byte local card", async ({
    page,
  }) => {
    await page.goto("/");

    // Default EN UI + 1-click EN/JA toggle
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "72 winter hours",
    );
    await page.click("#lang-toggle-btn");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("72時間");
    await page.click("#lang-toggle-btn");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "72 winter hours",
    );

    // Zero-PII guard strips street numbers before lookup leaves browser
    await page.fill("#area-input", "182-0026 Chofu 1-2-3");
    await expect(page.locator("#pii-guard-notice")).toBeVisible();
    await page.click("#area-lookup-btn");
    await expect(page.locator("#area-summary")).toContainText("Chofu Daiichi");
    await expect(page.locator("#area-input")).toHaveValue("182-0026");

    // Quick Start Starter Deck -> fails at Hour 36 on Sanitation
    await page.click("#quick-start-btn");
    await expect(page).toHaveURL(/\/play/);
    await page.click("#choice-B"); // Turn 1 (12h)
    await page.click("#choice-B"); // Turn 2 (24h)
    await page.click("#choice-B"); // Turn 3 (36h) -> Failure!

    await expect(page.locator("#outcome-failure-card")).toBeVisible();
    await expect(page.locator("#outcome-failure-card")).toContainText("36");

    // Fix missing items & retry
    await page.click("#fix-and-retry-btn");
    await expect(page).toHaveURL(/\/\?fix=/);
    await page.click("#apply-recommended-btn");
    await page.click("#start-challenge-btn");
    await expect(page).toHaveURL(/\/play/);

    // Complete 6 turns with upgraded deck -> RANK S
    for (let i = 0; i < 6; i++) {
      await page.click("#choice-A");
    }
    await expect(page.locator("#outcome-victory-card")).toBeVisible();
    await expect(page.locator("#victory-rank-badge")).toContainText("RANK S");

    // Open Real Plan & Printable Card
    await page.click("#open-plan-btn");
    await expect(page).toHaveURL(/\/plan/);
    await expect(page.locator("#zero-server-badge")).toBeVisible();

    // Verify typing local-only card fields triggers ZERO network requests
    const outgoing: string[] = [];
    const listener = (req: { url: () => string }) => {
      outgoing.push(req.url());
    };
    page.on("request", listener);
    await page.fill("#local-street-input", "Near corner red mailbox");
    await page.fill("#local-phone-input", "090-0000-1111");
    await page.fill("#local-allergies-input", "1yo egg allergy");
    await page.waitForTimeout(300);
    page.off("request", listener);

    expect(outgoing).toEqual([]);
    await expect(page.locator("#printable-fridge-card")).toContainText(
      "090-0000-1111",
    );
    await expect(page.locator("#printable-fridge-card")).toContainText(
      "1yo egg allergy",
    );
  });

  test("Auth + RLS Buddy Share: private notes never leak & revoke hides view", async ({
    page,
    browser,
  }) => {
    const email = `e2e-${Date.now()}@example.com`;
    const password = `TestPass!${Date.now()}`;
    console.log(`E2E_TEST_USER:${email}`);

    await page.goto("/plan");
    await page.click("#open-auth-btn");
    await page.click("#auth-tab-signup");
    await page.fill("#auth-name", "E2E Family");
    await page.fill("#auth-email", email);
    await page.fill("#auth-password", password);
    await page.click("#auth-submit-btn");

    // Wait for modal close & signed-in button
    await expect(page.locator("#sign-out-btn")).toBeVisible({ timeout: 15_000 });

    await page.fill("#buddy-role-input", "Water-station run & spare diapers");
    await page.fill("#private-notes-input", "DO_NOT_LEAK_NOTE");
    await page.click("#generate-share-btn");

    await expect(page.locator("#open-share-link")).toBeVisible({ timeout: 15_000 });
    const shareHref = await page.locator("#open-share-link").getAttribute("href");
    expect(shareHref).toMatch(/^\/share\/[0-9a-f-]{36}$/i);

    // Open share URL in a completely fresh unauthenticated browser context
    const anonCtx = await browser.newContext();
    const anonPage = await anonCtx.newPage();
    await anonPage.goto(new URL(shareHref!, page.url()).toString());

    await expect(anonPage.locator("#share-buddy-card")).toBeVisible({
      timeout: 15_000,
    });
    await expect(anonPage.locator("#share-buddy-card")).toContainText(
      "Water-station run & spare diapers",
    );
    const bodyText = await anonPage.textContent("body");
    expect(bodyText).not.toContain("DO_NOT_LEAK_NOTE");
    expect(bodyText).not.toContain(email);

    // Revoke share link and verify anon view becomes unavailable
    await page.click("#revoke-share-btn");
    await expect(page.locator("#share-status-badge")).toContainText(/Off|無効/, {
      timeout: 15_000,
    });

    await anonPage.reload();
    await expect(anonPage.locator("#share-not-found")).toBeVisible({
      timeout: 15_000,
    });

    await anonCtx.close();
  });
});
