import { expect, test } from "@playwright/test";

test.describe("Survive72 E2E", () => {
  test("Guest flow: Intro -> Setup A/B/C (8 items) -> Failure & reveals -> Fix -> Rank S -> Plan & 0-byte card", async ({
    page,
  }) => {
    await page.goto("/");

    // Intro screen shown first, 3-step nav hidden, no duration estimate
    await expect(page.locator("#view-intro")).toBeVisible();
    await expect(page.locator("#step-nav")).toHaveCount(0);
    const introTextEn = await page.locator("#view-intro").textContent();
    expect(introTextEn).toContain("72 hours");
    expect(introTextEn).toContain("3+ days");
    expect(introTextEn).not.toMatch(/\b3 min|\b5 min|\b10 min/i);

    // EN/JA toggle on intro screen
    await page.click("#lang-toggle-btn");
    const introTextJa = await page.locator("#view-intro").textContent();
    expect(introTextJa).toContain("3日以上の待機");
    expect(introTextJa).toContain("南海トラフ");
    expect(introTextJa).toContain("カスケード");
    expect(introTextJa).not.toMatch(/所要時間|約\d+分/);
    await page.click("#lang-toggle-btn");

    // Start -> 3-step nav appears; clicking logo returns to Intro
    await page.click("#intro-start-btn");
    await expect(page.locator("#view-setup")).toBeVisible();
    await expect(page.locator("#step-nav")).toBeVisible();
    await page.click("#header-logo-link");
    await expect(page.locator("#view-intro")).toBeVisible();
    await expect(page.locator("#step-nav")).toHaveCount(0);
    await page.click("#intro-start-btn");
    await expect(page.locator("#view-setup")).toBeVisible();

    // Instant preset switching keeps #area-input synced & country-scoped scenarios
    await page.click("#preset-btn-98109");
    await expect(page.locator("#area-input")).toHaveValue("98109");
    await expect(page.locator("#area-summary")).toContainText("Queen Anne");
    await expect(page.locator("#scenario-btn-cascadia_csz")).toBeVisible();
    await expect(page.locator("#scenario-btn-nankai_trough")).toHaveCount(0);

    await page.click("#preset-btn-182-0026");
    await expect(page.locator("#area-input")).toHaveValue("182-0026");
    await expect(page.locator("#scenario-btn-nankai_trough")).toBeVisible();
    await expect(page.locator("#scenario-btn-cascadia_csz")).toHaveCount(0);

    // Zero-PII guard strips street numbers before lookup leaves browser
    await page.fill("#area-input", "182-0026 Chofu 1-2-3");
    await expect(page.locator("#pii-guard-notice")).toBeVisible();
    await page.click("#area-lookup-btn");
    await expect(page.locator("#area-summary")).toContainText("Chofu Daiichi");
    await expect(page.locator("#area-input")).toHaveValue("182-0026");

    // Step A water guess is independent from Step C water stock
    await page.click("#water-guess-3");
    await expect(page.locator("#stock-water-12")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.click("#stock-water-0");
    await expect(page.locator("#water-guess-3")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.click("#stock-water-12");
    await page.click("#water-guess-1");

    // Step B: reducing children to 0 disables infant toggle & diapers card
    await page.click("#btn-children-minus");
    await page.click("#btn-children-minus");
    await expect(page.locator("#val-children")).toHaveText("0");
    await expect(page.locator("#toggle-hasInfant")).toBeDisabled();
    await expect(page.locator("#stock-diapers-25")).toBeDisabled();
    await page.click("#btn-children-plus");
    await page.click("#btn-children-plus");
    await page.click("#toggle-hasInfant");

    // Step C: 8 cards, no wipes text on diapers, independent light checkbox
    await expect(page.locator("#deck-grid > div")).toHaveCount(8);
    await expect(page.locator("#stock-card-diapers")).not.toContainText(/wipes|おしりふき/i);
    await expect(page.locator("#chk-has-light")).not.toBeChecked();

    // Start Game with starter stock -> verify 4 gauges + remaining water/toilets
    await page.click("#start-challenge-btn");
    await expect(page).toHaveURL(/\/play/);
    await expect(page.locator('[data-testid^="gauge-"]')).toHaveCount(4);
    await expect(page.locator("#game-rem-water")).toContainText("12L");
    await expect(page.locator("#game-rem-toilet")).toContainText("0");

    // Dynamic choice preview updates shared gauge
    await page.click("#choice-B");
    const powerBefore = await page
      .locator('[data-testid="gauge-power"]')
      .getAttribute("data-preview-value");
    await page.click("#choice-C");
    const powerAfterC = await page
      .locator('[data-testid="gauge-power"]')
      .getAttribute("data-preview-value");
    expect(Number(powerAfterC)).toBeLessThan(Number(powerBefore));

    // Turn 1 -> Turn 2 (night lighting chip shown) -> Turn 3 failure
    await page.click("#choice-B");
    await page.click("#confirm-choice-btn");
    await expect(page.locator("#timeline-event-card")).toBeVisible();
    await page.click("#timeline-next-btn");
    await expect(page.locator("#timeline-event-card")).toContainText("+2h");
    await page.click("#timeline-skip-btn");

    await expect(page.locator("#light-status-chip")).toBeVisible();
    await page.click("#choice-B");
    await page.click("#confirm-choice-btn");
    await page.click("#timeline-skip-btn");

    await page.click("#choice-B");
    await page.click("#confirm-choice-btn");
    await page.click("#timeline-skip-btn");

    await expect(page.locator("#outcome-failure-card")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.locator("#outcome-water-reveal")).toContainText("36L");
    await expect(page.locator("#outcome-deficits-list")).toContainText("24L");
    await expect(page.locator("#outcome-co-safety-note")).toBeVisible();

    // Return to Step 1 -> select full target stock -> RANK S
    await page.click("#fix-and-retry-btn");
    await expect(page).toHaveURL(/\/\?fix=/);
    await page.click("#stock-water-36");
    await page.click("#stock-foodMeals-36");
    await page.click("#stock-toiletUses-50");
    await page.click("#stock-diapers-25");
    await page.click("#stock-batteryCap-2");
    await page.check("#chk-has-light");
    await page.click("#stock-gasCans-6");
    await page.click("#stock-warmthLevel-3");
    await page.click("#stock-neighborLevel-3");

    await page.click("#start-challenge-btn");
    await expect(page).toHaveURL(/\/play/);

    for (let i = 0; i < 6; i++) {
      await expect(page.locator("#choice-A")).toBeVisible({ timeout: 10_000 });
      await page.click("#choice-A");
      await page.click("#confirm-choice-btn");
      await page.click("#timeline-skip-btn");
    }
    await expect(page.locator("#outcome-victory-card")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.locator("#victory-rank-badge")).toContainText("RANK S");

    // Open Plan & Fridge Card
    await page.click("#open-plan-btn");
    await expect(page).toHaveURL(/\/plan/);
    await expect(page.locator("#plan-gap-count")).toContainText("All ready");
    await expect(page.locator("#supp-progress")).toContainText("0 / 5");
    await page.check("#supp-water_bag");
    await expect(page.locator("#supp-progress")).toContainText("1 / 5");
    await expect(page.locator("#car-tips-panel")).toContainText("half full");
    await expect(page.locator("#card-co-safety-note")).toBeVisible();

    // Switch to Japanese and confirm no forbidden legacy words appear
    await page.click("#lang-toggle-btn");
    const planTextJa = await page.locator("body").textContent();
    expect(planTextJa).not.toContain("近隣バディ");
    expect(planTextJa).not.toContain("買い出し");
    expect(planTextJa).not.toContain("買い足し");
    expect(planTextJa).toContain("プラスで準備するもの");
    await expect(page.locator("#printable-fridge-card")).not.toContainText(
      "~12 min",
    );
    await page.click("#lang-toggle-btn");

    // Guest Buddy Demo <dialog> hides private notes
    await page.fill("#private-notes-input", "SECRET_GUEST_NOTE");
    await page.click("#buddy-demo-btn");
    await expect(page.locator("#buddy-demo-dialog")).toBeVisible();
    const demoText = await page.locator("#buddy-demo-dialog").textContent();
    expect(demoText).toContain("Chofu Daiichi");
    expect(demoText).not.toContain("SECRET_GUEST_NOTE");
    await page.click("#buddy-demo-close-btn");

    // Verify typing local-only card fields triggers ZERO network requests
    const outgoing: string[] = [];
    const listener = (req: { url: () => string }) => {
      outgoing.push(req.url());
    };
    page.on("request", listener);
    await page.fill("#local-meeting-place-input", "Main gate of local park");
    await page.fill("#local-street-input", "Near corner red mailbox");
    await page.fill("#local-phone-input", "090-0000-1111");
    await page.fill("#local-allergies-input", "1yo egg allergy");
    await page.waitForTimeout(300);
    page.off("request", listener);

    expect(outgoing).toEqual([]);
    await expect(page.locator("#printable-fridge-card")).toContainText(
      "Main gate of local park",
    );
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

    await expect(page.locator("#sign-out-btn")).toBeVisible({ timeout: 15_000 });

    await page.fill("#buddy-role-input", "Water-station run & safety check-in");
    await page.fill("#private-notes-input", "DO_NOT_LEAK_NOTE");
    await page.click("#generate-share-btn");

    await expect(page.locator("#open-share-link")).toBeVisible({ timeout: 15_000 });
    const shareHref = await page.locator("#open-share-link").getAttribute("href");
    expect(shareHref).toMatch(/^\/share\/[0-9a-f-]{36}$/i);

    const anonCtx = await browser.newContext();
    const anonPage = await anonCtx.newPage();
    await anonPage.goto(new URL(shareHref!, page.url()).toString());

    await expect(anonPage.locator("#share-buddy-card")).toBeVisible({
      timeout: 15_000,
    });
    await expect(anonPage.locator("#share-buddy-card")).toContainText(
      "Water-station run & safety check-in",
    );
    const bodyText = await anonPage.textContent("body");
    expect(bodyText).not.toContain("DO_NOT_LEAK_NOTE");
    expect(bodyText).not.toContain(email);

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
