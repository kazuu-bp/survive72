import fs from "node:fs";
import { expect, test } from "@playwright/test";

function resolveMailpitUrl(): string {
  if (process.env.MAILPIT_URL) {
    return process.env.MAILPIT_URL.replace(/\/$/, "");
  }
  const cfg = JSON.parse(fs.readFileSync("amplify.local.json", "utf8")) as {
    local?: { mail_url?: string };
  };
  const mailUrl = cfg.local?.mail_url;
  if (!mailUrl) {
    throw new Error("Missing MAILPIT_URL and local.mail_url in amplify.local.json");
  }
  return mailUrl.replace(/\/$/, "");
}

function decodeHtmlEntities(input: string): string {
  return input
    .replaceAll("&amp;", "&")
    .replaceAll("&#x3D;", "=")
    .replaceAll("&#61;", "=")
    .replaceAll("&quot;", '"');
}

async function waitForMailpitUrl(
  mailpitUrl: string,
  recipientEmail: string,
  pattern: RegExp,
  timeoutMs = 15_000,
): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const listRes = await fetch(`${mailpitUrl}/api/v1/messages`);
    if (listRes.ok) {
      const json = (await listRes.json()) as {
        messages?: Array<{
          ID?: string;
          To?: Array<{ Address?: string }>;
        }>;
      };
      const matches = (json.messages ?? []).filter((msg) =>
        (msg.To ?? []).some(
          (addr) =>
            String(addr.Address ?? "").toLowerCase() ===
            recipientEmail.toLowerCase(),
        ),
      );
      for (const msg of matches) {
        if (!msg.ID) continue;
        const detailRes = await fetch(
          `${mailpitUrl}/api/v1/message/${encodeURIComponent(msg.ID)}`,
        );
        if (!detailRes.ok) continue;
        const detail = (await detailRes.json()) as {
          Text?: string;
          HTML?: string;
        };
        const combined = decodeHtmlEntities(
          `${detail.Text ?? ""}\n${detail.HTML ?? ""}`,
        );
        const found = combined.match(pattern);
        if (found?.[0]) return found[0];
      }
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(
    `Timed out waiting for Mailpit link matching ${pattern} for ${recipientEmail}`,
  );
}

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
    await expect(page.locator("#intro-start-btn")).toHaveText("スタート");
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

    // Instant preset switching keeps #area-input synced, shows gray-out overlay on refresh, & scopes scenarios
    await page.route("**/api/area-lookup", async (route) => {
      await new Promise((r) => setTimeout(r, 450));
      await route.continue();
    });
    await page.click("#preset-btn-98109");
    await expect(page.locator("#area-input")).toHaveValue("98109");
    await expect(page.locator("#area-summary")).toContainText("Queen Anne");
    await expect(page.locator("#area-loading-overlay")).toBeVisible();
    await expect(page.locator("#area-summary")).toHaveClass(/grayscale/);
    await expect(page.locator("#scenario-selector-box")).toHaveClass(/grayscale/);
    const presetSpinnerBox = await page
      .locator("#area-loading-overlay progress.loading-spinner")
      .boundingBox();
    expect(presetSpinnerBox).not.toBeNull();
    expect(presetSpinnerBox!.width).toBeGreaterThanOrEqual(28);
    expect(presetSpinnerBox!.height).toBeGreaterThanOrEqual(28);
    await expect(page.locator("#area-loading-overlay")).toBeHidden({
      timeout: 10_000,
    });
    await page.unroute("**/api/area-lookup");
    await expect(page.locator("#scenario-btn-cascadia_csz")).toBeVisible();
    await expect(page.locator("#scenario-btn-nankai_trough")).toHaveCount(0);

    await page.click("#preset-btn-182-0026");
    await expect(page.locator("#area-input")).toHaveValue("182-0026");
    await expect(page.locator("#scenario-btn-nankai_trough")).toHaveText(
      "Nankai Trough",
    );
    await page.click("#lang-toggle-btn");
    await expect(page.locator("#scenario-btn-nankai_trough")).toHaveText(
      "南海トラフ",
    );
    await page.click("#lang-toggle-btn");
    await expect(page.locator("#scenario-btn-cascadia_csz")).toHaveCount(0);

    // Zero-PII guard strips street numbers before lookup leaves browser
    await page.route("**/api/area-lookup", async (route) => {
      await new Promise((r) => setTimeout(r, 450));
      await route.continue();
    });
    await page.fill("#area-input", "182-0026 Chofu 1-2-3");
    await expect(page.locator("#pii-guard-notice")).toBeVisible();
    await page.click("#area-lookup-btn");
    await expect(page.locator("#area-lookup-btn")).toContainText("Searching…");
    await expect(page.locator("#area-loading-overlay")).toBeVisible();
    await expect(page.locator("#area-summary")).toHaveClass(/grayscale/);
    await expect(page.locator("#scenario-selector-box")).toHaveClass(/grayscale/);
    const spinnerBox = await page
      .locator("#area-loading-overlay progress.loading-spinner")
      .boundingBox();
    expect(spinnerBox).not.toBeNull();
    expect(spinnerBox!.width).toBeGreaterThanOrEqual(28);
    expect(spinnerBox!.height).toBeGreaterThanOrEqual(28);
    await expect(page.locator("#area-loading-overlay")).toBeHidden({
      timeout: 10_000,
    });
    await page.unroute("**/api/area-lookup");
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
    await expect(page.locator("#stock-card-diapers")).not.toContainText(
      /wipes|おしりふき/i,
    );
    await expect(page.locator("#chk-has-light")).not.toBeChecked();

    // Start Game with starter stock -> verify 4 gauges + remaining water/toilets
    await page.click("#start-challenge-btn");
    await expect(page).toHaveURL(/\/play/);
    await expect(page.locator('[data-testid^="gauge-"]')).toHaveCount(4);
    await expect(page.locator("#game-rem-water")).toContainText("12L");
    await expect(page.locator("#game-rem-toilet")).toContainText("0");

    // No pre-choice preview spoilers on Turn 1
    const powerBefore = await page
      .locator('[data-testid="gauge-power"]')
      .getAttribute("data-value");
    await page.click("#choice-B");
    await expect(page.locator("#gauge-preview-badge")).toHaveCount(0);
    await page.click("#choice-C");
    await expect(page.locator("#gauge-preview-badge")).toHaveCount(0);
    const powerAfterSelectC = await page
      .locator('[data-testid="gauge-power"]')
      .getAttribute("data-value");
    expect(powerAfterSelectC).toBe(powerBefore);
    await expect(page.locator("#survival-gauges-panel")).not.toContainText(
      /Depleted|枯渇/,
    );
    await expect(page.locator("#choice-C")).not.toContainText(/Depletes|枯渇/);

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

    // Turn 3: verify Choice B has no pre-choice depletion spoilers & beats drain monotonically
    await page.click("#choice-B");
    const sanitationStart = Number(
      await page
        .locator('[data-testid="gauge-sanitation"]')
        .getAttribute("data-value"),
    );
    expect(sanitationStart).toBeGreaterThan(0);
    await expect(page.locator("#choice-B")).not.toContainText(/Depletes|枯渇/);
    await expect(page.locator("#confirm-choice-btn")).not.toContainText(
      /depletes|枯渇/i,
    );
    await expect(page.locator("#survival-gauges-panel")).not.toContainText(
      /Depleted|枯渇/,
    );

    await page.click("#confirm-choice-btn");
    await expect(page.locator("#timeline-event-card")).toBeVisible();
    const beatValues: number[] = [];
    for (let step = 0; step < 6; step++) {
      const val = Number(
        await page
          .locator('[data-testid="gauge-sanitation"]')
          .getAttribute("data-value"),
      );
      beatValues.push(val);
      if (step < 5) {
        expect(val).toBeGreaterThan(0);
      } else {
        expect(val).toBe(0);
      }
      if (step > 0) {
        expect(val).toBeLessThanOrEqual(beatValues[step - 1]);
      }
      await expect(page.locator("#survival-gauges-panel")).not.toContainText(
        /Depleted|枯渇/,
      );
      if (val < 25) {
        await expect(
          page.locator('[data-testid="gauge-sanitation"] svg.lucide-triangle-alert'),
        ).toBeVisible();
      }
      await page.click("#timeline-next-btn");
    }

    await expect(page.locator("#outcome-failure-card")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.locator("#outcome-water-reveal")).toContainText("36L");
    await expect(page.locator("#outcome-deficits-list")).toContainText("24L");
    await expect(page.locator("#outcome-co-safety-note")).toBeVisible();

    // Verify Section 1 deficits use non-disappearing checkboxes without badges or progress counters
    await page.click("#open-plan-btn");
    await expect(page).toHaveURL(/\/plan/);
    await expect(page.locator("#plan-gap-count")).toHaveCount(0);
    await expect(page.locator("#supp-progress")).toHaveCount(0);
    await expect(page.locator("#prep-gap-list")).not.toContainText("Add stock");
    await expect(page.locator("#prep-gap-list")).not.toContainText("Pre-agree");
    await page.click("#lang-toggle-btn");
    await expect(page.locator("#prep-gap-list")).not.toContainText("備えを追加");
    await expect(page.locator("#prep-gap-list")).not.toContainText("事前の約束");
    await page.click("#lang-toggle-btn");
    await page.check("#gap-water");
    await expect(page.locator('[data-deficit-id="water"]')).toBeVisible();
    await expect(page.locator("#gap-water")).toBeChecked();
    await expect(
      page.locator("#printable-fridge-card li", { hasText: "Drinking water" }),
    ).toContainText("☑");
    await page.uncheck("#gap-water");
    await expect(
      page.locator("#printable-fridge-card li", { hasText: "Drinking water" }),
    ).toContainText("☐");

    // Return to Step 1 -> select full target stock -> RANK S
    await page.goto("/?step=setup");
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
    await expect(page.locator("#plan-gap-count")).toHaveCount(0);
    await expect(page.locator("#supp-progress")).toHaveCount(0);
    await expect(page.locator("#private-notes-input")).toHaveCount(0);
    await page.check("#supp-water_bag");
    await expect(page.locator("#supp-water_bag")).toBeChecked();
    await expect(page.locator("#car-tips-panel")).toContainText("half full");
    await expect(page.locator("#card-co-safety-note")).toBeVisible();

    // Confirm zero RLS / DB jargon in EN UI and demo modal
    const planTextEn = (await page.locator("body").textContent()) ?? "";
    expect(planTextEn).not.toMatch(
      /\b(RLS|PostgreSQL|get_buddy_plan|household_plans|anon)\b/,
    );

    // Guest Buddy Demo <dialog> displays preset role and uses plain wording
    await page.selectOption("#buddy-role-select", "info_relay");
    await page.click("#buddy-demo-btn");
    await expect(page.locator("#buddy-demo-dialog")).toBeVisible();
    const demoTextEn =
      (await page.locator("#buddy-demo-dialog").textContent()) ?? "";
    expect(demoTextEn).toContain("Chofu Daiichi");
    expect(demoTextEn).toContain("Share official municipal & relief updates");
    expect(demoTextEn).not.toMatch(
      /\b(RLS|PostgreSQL|get_buddy_plan|household_plans|anon)\b/,
    );
    await page.click("#buddy-demo-close-btn");

    // Switch to Japanese and confirm no forbidden legacy words or RLS jargon appear
    await page.click("#lang-toggle-btn");
    const planTextJa = (await page.locator("body").textContent()) ?? "";
    expect(planTextJa).not.toContain("近隣バディ");
    expect(planTextJa).not.toContain("買い出し");
    expect(planTextJa).not.toContain("買い足し");
    expect(planTextJa).not.toContain("備えを追加");
    expect(planTextJa).toContain("プラスで準備するもの");
    expect(planTextJa).not.toMatch(
      /\b(RLS|PostgreSQL|get_buddy_plan|household_plans|anon)\b/,
    );
    await expect(page.locator("#printable-fridge-card")).not.toContainText(
      "~12 min",
    );
    await page.click("#buddy-demo-btn");
    await expect(page.locator("#buddy-demo-dialog")).toBeVisible();
    const demoTextJa =
      (await page.locator("#buddy-demo-dialog").textContent()) ?? "";
    expect(demoTextJa).not.toMatch(
      /\b(RLS|PostgreSQL|get_buddy_plan|household_plans|anon)\b/,
    );
    await page.click("#buddy-demo-close-btn");
    await page.click("#lang-toggle-btn");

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

  test("Email Verification + Auto-Sync & Restore + Share/Revoke + Password Reset", async ({
    page,
    browser,
  }) => {
    const mailpitUrl = resolveMailpitUrl();
    const email = `e2e-${Date.now()}@example.com`;
    const initialPassword = `TestPass!${Date.now()}`;
    const newPassword = `NewPass!${Date.now()}A`;
    console.log(`E2E_TEST_USER:${email}`);

    await page.goto("/plan");
    await page.click("#open-auth-btn");
    await expect(page.locator("#auth-modal-dialog")).toBeVisible();
    await page.click("#auth-tab-signup");
    await page.fill("#auth-name", "E2E Family");
    await page.fill("#auth-email", email);
    await page.fill("#auth-password", initialPassword);
    await page.click("#auth-submit-btn");

    // Verification pending screen shown (not signed in yet)
    await expect(page.locator("#auth-verify-pending")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator("#sign-out-btn")).toHaveCount(0);

    // Unverified sign-in is refused and guides back to verify_pending
    await page.click("#auth-back-signin-btn");
    await page.fill("#auth-email", email);
    await page.fill("#auth-password", initialPassword);
    await page.click("#auth-submit-btn");
    await expect(page.locator("#auth-verify-pending")).toBeVisible({
      timeout: 15_000,
    });

    // Fetch verification email specifically targeting auth%2Fverified (ignoring the 2nd email from unverified sign-in)
    const verifyLink = await waitForMailpitUrl(
      mailpitUrl,
      email,
      /https?:\/\/[^\s"'<>]*verify-email[^\s"'<>]*auth%2Fverified[^\s"'<>]*/i,
    );
    await page.goto(verifyLink);
    await expect(page.locator("#auth-verified-card")).toBeVisible({
      timeout: 15_000,
    });

    // Ensure signed in (redirected verification may already establish session; otherwise sign in)
    const signOutVisible = await page
      .locator("#sign-out-btn")
      .isVisible()
      .catch(() => false);
    if (!signOutVisible) {
      await page.click("#verified-signin-btn");
      await page.fill("#auth-email", email);
      await page.fill("#auth-password", initialPassword);
      await page.click("#auth-submit-btn");
      await expect(page.locator("#sign-out-btn")).toBeVisible({
        timeout: 15_000,
      });
    }

    // Navigate via SPA links so Survive72Provider stays mounted; wait for initial cloud row on /plan first
    await page.click("#verified-go-home-link");
    await expect(page.locator("#view-setup")).toBeVisible();
    await page.locator('#step-nav a[href="/plan"]').click();
    await expect(page).toHaveURL(/\/plan/);
    await expect(page.locator("#plan-sync-status-badge")).toContainText(
      /Auto-saved|自動保存済/,
      { timeout: 15_000 },
    );
    await expect(page.locator("#save-plan-btn")).toBeDisabled();

    // Changing a syncable control enables Save immediately before the 800ms debounce fires
    await page.check("#supp-radio");
    await expect(page.locator("#save-plan-btn")).toBeEnabled();
    await page.click("#save-plan-btn");
    await expect(page.locator("#plan-sync-status-badge")).toContainText(
      /Auto-saved|自動保存済/,
      { timeout: 15_000 },
    );
    await expect(page.locator("#save-plan-btn")).toBeDisabled();

    // Customize structured state on Setup via SPA navigation: Seattle 98109 / Cascadia, water guess 3, adults 3, stock water 36
    await page.locator('#step-nav a[href="/"]').click();
    await expect(page.locator("#view-setup")).toBeVisible();
    await page.click("#preset-btn-98109");
    await expect(page.locator("#area-input")).toHaveValue("98109");
    await expect(page.locator("#scenario-btn-cascadia_csz")).toBeVisible();
    await page.click("#water-guess-3");
    await page.click("#btn-adults-plus");
    await expect(page.locator("#val-adults")).toHaveText("3");
    await page.click("#stock-water-36");

    // Navigate to /plan via SPA link, set buddy role preset and supplemental checkbox, and wait for the debounced PATCH to commit
    const syncSavePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/rest/household_plans") &&
        (res.request().method() === "PATCH" ||
          res.request().method() === "POST") &&
        res.request().postData()?.includes("supply_sharing") === true &&
        res.request().postData()?.includes("98109") === true,
      { timeout: 15_000 },
    );
    await page.locator('#step-nav a[href="/plan"]').click();
    await expect(page).toHaveURL(/\/plan/);
    await expect(page.locator("#private-notes-input")).toHaveCount(0);
    await page.selectOption("#buddy-role-select", "supply_sharing");
    await page.check("#supp-cash");
    await syncSavePromise;
    await expect(page.locator("#plan-sync-status-badge")).toContainText(
      /Auto-saved|自動保存済/,
      { timeout: 15_000 },
    );
    // Allow any trailing debounce to settle cleanly before checking 0-byte card edits
    await page.waitForTimeout(1_000);

    // Verify local-only fridge card memos still send ZERO network requests while signed in
    const signedInOutgoing: string[] = [];
    const reqListener = (req: { url: () => string }) => {
      signedInOutgoing.push(req.url());
    };
    page.on("request", reqListener);
    await page.fill("#local-meeting-place-input", "PRIVATE_MEETING_SPOT");
    await page.fill("#local-street-input", "PRIVATE_HOME_MEMO");
    await page.fill("#local-phone-input", "206-555-0199");
    await page.fill("#local-allergies-input", "PRIVATE_ALLERGY_MEMO");
    await page.waitForTimeout(1_100);
    page.off("request", reqListener);
    expect(signedInOutgoing).toEqual([]);
    await expect(page.locator("#save-plan-btn")).toBeDisabled();

    // Fresh browser context -> sign in -> confirm automatic restoration of all structured fields
    const restoreCtx = await browser.newContext();
    const restorePage = await restoreCtx.newPage();
    await restorePage.goto("/plan");
    await restorePage.click("#open-auth-btn");
    await restorePage.fill("#auth-email", email);
    await restorePage.fill("#auth-password", initialPassword);
    await restorePage.click("#auth-submit-btn");
    await expect(restorePage.locator("#sign-out-btn")).toBeVisible({
      timeout: 15_000,
    });
    await expect(restorePage.locator("#plan-sync-status-badge")).toContainText(
      /Auto-saved|自動保存済/,
      { timeout: 15_000 },
    );
    await expect(restorePage.locator("#buddy-role-select")).toHaveValue(
      "supply_sharing",
    );
    await expect(restorePage.locator("#supp-cash")).toBeChecked();
    await expect(restorePage.locator("#plan-scenario-badge")).toContainText(
      "Cascadia",
    );

    await restorePage.goto("/?step=setup");
    const restoreMain = restorePage.locator("main");
    await expect(restoreMain.locator("#view-setup")).toBeVisible();
    await expect(restoreMain.locator("#area-input")).toHaveValue("98109");
    await expect(restoreMain.locator("#water-guess-3")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(restoreMain.locator("#val-adults")).toHaveText("3");
    await expect(restoreMain.locator("#stock-water-36")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await restoreCtx.close();

    // Generate share link & verify anonymous share page leaks zero private data
    await page.click("#generate-share-btn");
    await expect(page.locator("#open-share-link")).toBeVisible({
      timeout: 15_000,
    });
    const shareHref = await page.locator("#open-share-link").getAttribute("href");
    expect(shareHref).toMatch(/^\/share\/[0-9a-f-]{36}$/i);

    const anonCtx = await browser.newContext();
    const anonPage = await anonCtx.newPage();
    await anonPage.goto(new URL(shareHref!, page.url()).toString());
    await expect(anonPage.locator("#share-buddy-card")).toBeVisible({
      timeout: 15_000,
    });
    await expect(anonPage.locator("#share-buddy-card")).toContainText(
      "Queen Anne",
    );
    await expect(anonPage.locator("#share-buddy-card")).toContainText(
      "Share spare water, batteries & warmth gear",
    );
    const bodyText = await anonPage.textContent("body");
    expect(bodyText).not.toContain(email);
    expect(bodyText).not.toContain("PRIVATE_MEETING_SPOT");
    expect(bodyText).not.toContain("PRIVATE_HOME_MEMO");
    expect(bodyText).not.toContain("206-555-0199");
    expect(bodyText).not.toContain("PRIVATE_ALLERGY_MEMO");

    // Revoke share link -> anonymous view immediately unavailable
    await page.click("#revoke-share-btn");
    await expect(page.locator("#share-status-badge")).toContainText(/Off|無効/, {
      timeout: 15_000,
    });
    await anonPage.reload();
    await expect(anonPage.locator("#share-not-found")).toBeVisible({
      timeout: 15_000,
    });
    await anonCtx.close();

    // Sign out -> Password Reset via Mailpit -> Sign in with new password
    await page.click("#sign-out-btn");
    await expect(page.locator("#open-auth-btn")).toBeVisible({ timeout: 10_000 });
    await page.click("#open-auth-btn");
    await page.click("#auth-forgot-link");
    await page.fill("#auth-email", email);
    await page.click("#auth-submit-btn");
    await expect(page.locator("#auth-modal-dialog")).toContainText(
      /reset link has been sent|再設定メールを送信しました/,
      { timeout: 15_000 },
    );

    const resetLink = await waitForMailpitUrl(
      mailpitUrl,
      email,
      /https?:\/\/[^\s"'<>]*reset-password[^\s"'<>]*/i,
    );
    await page.goto(resetLink);
    await expect(page.locator("#reset-password-form")).toBeVisible({
      timeout: 15_000,
    });
    await page.fill("#reset-new-password", newPassword);
    await page.click("#reset-submit-btn");
    await expect(page.locator("#reset-success-card")).toBeVisible({
      timeout: 15_000,
    });

    await page.click("#reset-open-signin-btn");
    await page.fill("#auth-email", email);
    await page.fill("#auth-password", newPassword);
    await page.click("#auth-submit-btn");
    await expect(page.locator("#sign-out-btn")).toBeVisible({ timeout: 15_000 });

    // Re-enable share link, then verify Account Deletion (wrong password rejected -> valid password cascades)
    await page.goto("/plan");
    await expect(page.locator("#plan-sync-status-badge")).toContainText(
      /Auto-saved|自動保存済/,
      { timeout: 15_000 },
    );
    await page.click("#generate-share-btn");
    await expect(page.locator("#open-share-link")).toBeVisible({
      timeout: 15_000,
    });
    const finalShareHref = await page
      .locator("#open-share-link")
      .getAttribute("href");
    expect(finalShareHref).toMatch(/^\/share\/[0-9a-f-]{36}$/i);

    await page.click("#open-account-btn");
    await expect(page.locator("#account-modal-dialog")).toBeVisible();
    await page.click("#account-delete-start-btn");
    await expect(page.locator("#delete-account-cancel-btn")).toBeFocused();

    // Wrong password shows error and keeps user signed in
    await page.fill("#delete-account-password", "WrongPass!999");
    await page.click("#delete-account-confirm-btn");
    await expect(page.locator("#delete-account-error")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator("#sign-out-btn")).toBeVisible();

    // Valid password permanently deletes account and clears session
    await page.fill("#delete-account-password", newPassword);
    await page.click("#delete-account-confirm-btn");
    await expect(page.locator("#account-modal-dialog")).toBeHidden({
      timeout: 15_000,
    });
    await expect(page.locator("#account-deleted-banner")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator("#open-auth-btn")).toBeVisible();
    await expect(page.locator("#sign-out-btn")).toHaveCount(0);

    // Reload stays signed out
    await page.reload();
    await expect(page.locator("#open-auth-btn")).toBeVisible();
    await expect(page.locator("#sign-out-btn")).toHaveCount(0);

    // Deleted credentials can no longer sign in
    await page.click("#open-auth-btn");
    await page.fill("#auth-email", email);
    await page.fill("#auth-password", newPassword);
    await page.click("#auth-submit-btn");
    await expect(page.locator('#auth-modal-dialog [role="alert"]')).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator("#sign-out-btn")).toHaveCount(0);
    await page.click("#auth-close-btn");

    // Share link is immediately gone (ON DELETE CASCADE removed household_plans row)
    const deletedShareCtx = await browser.newContext();
    const deletedSharePage = await deletedShareCtx.newPage();
    await deletedSharePage.goto(
      new URL(finalShareHref!, page.url()).toString(),
    );
    await expect(deletedSharePage.locator("#share-not-found")).toBeVisible({
      timeout: 15_000,
    });
    await deletedShareCtx.close();
  });
});
