import assert from "node:assert/strict";
import { createClient, createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";

const backendUrl = process.env.AMPLIFY_BACKEND_URL;
const password = process.env.CHECK_LOGIN_PASSWORD;

if (!backendUrl || !process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY) {
  console.error("Set AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY.");
  process.exit(1);
}
if (!password || password.length < 8) {
  console.error("Set CHECK_LOGIN_PASSWORD (>= 8 chars, throwaway value).");
  process.exit(1);
}

const ts = Date.now();
const testEmails = [];
const cleanupRows = {
  planId: null,
  authRunId: null,
  guestRunId: null,
  rateLimitBucket: `rls_test_${ts}`,
};

async function createAuthedUser(tag) {
  const client = createClientFromEnv();
  const email = `rls-${tag}-${ts}@example.com`;
  testEmails.push(email);
  console.log(`test user: ${email}`);

  const up = await client.auth.signUp.email({ email, password, name: `RLS ${tag}` });
  if (up.error) throw new Error(`signUp(${tag}) failed: ${up.error.code} ${up.error.message}`);

  if (!up.data?.session) {
    const inn = await client.auth.signIn.email({ email, password });
    if (inn.error) throw new Error(`signIn(${tag}) failed: ${inn.error.code} ${inn.error.message}`);
  }
  const sess = await client.auth.getSession();
  const userId = sess.data?.session?.user?.id;
  assert.ok(userId, `Missing user id for ${tag}`);
  return { client, userId, email };
}

const anon = createClientFromEnv();
const admin = createClient(backendUrl, {
  awsCredentialsProvider: fromNodeProviderChain(),
});

try {
  const userA = await createAuthedUser("a");
  const userB = await createAuthedUser("b");

  // 1. User A inserts & reads own household_plans row with private note
  const insPlan = await userA.client
    .from("household_plans")
    .insert({
      area_label: "Chofu, Tokyo (182-0026)",
      postal_area: "182-0026",
      meeting_shelter: "Chofu Daiichi Elem. School",
      shelter_source_url: "https://www.city.chofu.lg.jp/",
      shelter_source_title: "Chofu City",
      water_station: "Chofu City Hall Water Point",
      winter_low_c: 1,
      walk_minutes: 12,
      starter_deck_ids: ["water_12l", "diapers_starter", "powerbank_10k"],
      winning_deck_ids: ["water_12l", "portable_toilets", "thermal_kit"],
      shared_checklist: ["Portable toilets (40 pack)"],
      best_rank: "S",
      private_notes: "PRIVATE_NOTE_TEST_ONLY",
      buddy_role: "Water-station run",
      is_share_enabled: true,
    })
    .select()
    .single();
  assert.equal(insPlan.error, null, `User A insert plan failed: ${insPlan.error?.message}`);
  const planA = insPlan.data;
  cleanupRows.planId = planA.id;
  assert.equal(planA.private_notes, "PRIVATE_NOTE_TEST_ONLY");
  console.log("PASS 1: User A created & read own household_plans row");

  // 2. User B cannot read, update, delete A's plan, or spoof A's owner_id
  const bRead = await userB.client.from("household_plans").select("*").eq("id", planA.id);
  assert.equal(bRead.error, null);
  assert.equal(bRead.data?.length ?? 0, 0, "User B must see 0 rows of User A's plan");

  const bUpdate = await userB.client
    .from("household_plans")
    .update({ buddy_role: "HACKED" })
    .eq("id", planA.id)
    .select();
  assert.equal(bUpdate.data?.length ?? 0, 0, "User B must update 0 rows");

  const bDelete = await userB.client
    .from("household_plans")
    .delete()
    .eq("id", planA.id)
    .select();
  assert.equal(bDelete.data?.length ?? 0, 0, "User B must delete 0 rows");

  const bSpoof = await userB.client.from("household_plans").insert({
    owner_id: userA.userId,
    area_label: "Spoof",
    meeting_shelter: "Spoof",
  });
  assert.ok(bSpoof.error, "User B inserting with User A owner_id must fail");
  assert.equal(bSpoof.error.code, "WRITE_CONFLICT", `Expected WRITE_CONFLICT, got ${bSpoof.error.code}`);
  console.log("PASS 2: User B isolated from User A household_plans + spoof blocked");

  // 3. anon has NO grant on household_plans (42501)
  const anonPlan = await anon.from("household_plans").select("*");
  assert.ok(anonPlan.error, "anon SELECT household_plans must error");
  assert.equal(anonPlan.error.code, "42501", `Expected 42501, got ${anonPlan.error.code}`);
  console.log("PASS 3: anon denied on public.household_plans (42501)");

  // 4. anon calls get_buddy_plan RPC while enabled -> public columns only, NO private_notes or owner_id
  const rpcEnabled = await anon.rpc("get_buddy_plan", { p_token: planA.share_token });
  assert.equal(rpcEnabled.error, null, `RPC enabled failed: ${rpcEnabled.error?.message}`);
  assert.equal(rpcEnabled.data?.length, 1, "RPC must return 1 row while enabled");
  const publicRow = rpcEnabled.data[0];
  assert.equal(publicRow.area_label, "Chofu, Tokyo (182-0026)");
  assert.equal(publicRow.meeting_shelter, "Chofu Daiichi Elem. School");
  assert.equal(publicRow.buddy_role, "Water-station run");
  assert.equal("private_notes" in publicRow, false, "RPC must NOT expose private_notes");
  assert.equal("owner_id" in publicRow, false, "RPC must NOT expose owner_id");
  assert.equal("id" in publicRow, false, "RPC must NOT expose id");
  assert.equal("share_token" in publicRow, false, "RPC must NOT expose share_token");
  console.log("PASS 4: anon get_buddy_plan exposes ONLY safe public columns");

  // 5. Revoke sharing -> RPC returns 0 rows immediately
  const revoke = await userA.client
    .from("household_plans")
    .update({ is_share_enabled: false })
    .eq("id", planA.id)
    .select()
    .single();
  assert.equal(revoke.error, null);
  const rpcRevoked = await anon.rpc("get_buddy_plan", { p_token: planA.share_token });
  assert.equal(rpcRevoked.error, null);
  assert.equal(rpcRevoked.data?.length ?? 0, 0, "Revoked link must return 0 rows");
  console.log("PASS 5: Revoked share link returns 0 rows via RPC");

  // 6. api_rate_limits denies anon & authenticated (42501); service_role succeeds
  const anonRate = await anon.from("api_rate_limits").select("*");
  assert.equal(anonRate.error?.code, "42501", `Expected anon 42501, got ${anonRate.error?.code}`);
  const authRate = await userA.client.from("api_rate_limits").select("*");
  assert.equal(authRate.error?.code, "42501", `Expected auth 42501, got ${authRate.error?.code}`);

  const adminInsRate = await admin
    .from("api_rate_limits")
    .insert({ bucket_key: cleanupRows.rateLimitBucket, request_count: 1 })
    .select()
    .single();
  assert.equal(adminInsRate.error, null, `service_role rate limit insert failed: ${adminInsRate.error?.message}`);
  console.log("PASS 6: api_rate_limits blocks anon/authenticated (42501), allows service_role");

  // 7. simulation_runs: anon inserts guest row, blocked from non-guest, isolated from auth row
  const authRun = await userA.client
    .from("simulation_runs")
    .insert({
      is_guest: false,
      area_label: "Chofu",
      deck_ids: ["water_12l"],
      survived: false,
      failed_hour: 36,
      failed_gauge: "sanitation",
      final_gauges: { warmth: 60, water: 70, sanitation: 0, power: 70, calm: 40 },
    })
    .select()
    .single();
  assert.equal(authRun.error, null, `auth simulation_runs insert failed: ${authRun.error?.message}`);
  cleanupRows.authRunId = authRun.data.id;

  const anonGuestRun = await anon
    .from("simulation_runs")
    .insert({
      is_guest: true,
      owner_id: null,
      guest_session_id: `guest_verify_${ts}`,
      area_label: "Chofu",
      deck_ids: ["water_12l"],
      survived: false,
      failed_hour: 36,
      failed_gauge: "sanitation",
      final_gauges: { warmth: 60, water: 70, sanitation: 0, power: 70, calm: 40 },
    })
    .select()
    .single();
  assert.equal(anonGuestRun.error, null, `anon guest insert failed: ${anonGuestRun.error?.message}`);
  cleanupRows.guestRunId = anonGuestRun.data.id;

  const anonNonGuest = await anon.from("simulation_runs").insert({
    is_guest: false,
    owner_id: null,
    guest_session_id: `guest_verify_${ts}`,
    area_label: "Chofu",
    deck_ids: [],
    survived: false,
  });
  assert.equal(
    anonNonGuest.error?.code,
    "WRITE_CONFLICT",
    `Expected WRITE_CONFLICT on anon is_guest=false, got ${anonNonGuest.error?.code}`,
  );

  const anonReadAuthRun = await anon
    .from("simulation_runs")
    .select("*")
    .eq("id", cleanupRows.authRunId);
  assert.equal(anonReadAuthRun.data?.length ?? 0, 0, "anon must not read authenticated run");
  console.log("PASS 7: simulation_runs enforces guest/owner isolation");

  // 8. Verify owner can delete own plan
  const delPlan = await userA.client
    .from("household_plans")
    .delete()
    .eq("id", cleanupRows.planId)
    .select();
  assert.equal(delPlan.data?.length, 1, "User A should delete own plan");
  cleanupRows.planId = null;
  console.log("PASS 8: User A deleted own household_plans row cleanly");

  console.log("\nALL RLS CHECKS PASSED");
} finally {
  if (cleanupRows.planId !== null) {
    await admin.from("household_plans").delete().eq("id", cleanupRows.planId);
  }
  if (cleanupRows.authRunId !== null) {
    await admin.from("simulation_runs").delete().eq("id", cleanupRows.authRunId);
  }
  if (cleanupRows.guestRunId !== null) {
    await admin.from("simulation_runs").delete().eq("id", cleanupRows.guestRunId);
  }
  await admin
    .from("api_rate_limits")
    .delete()
    .eq("bucket_key", cleanupRows.rateLimitBucket);

  if (testEmails.length > 0) {
    let isLocal = false;
    try {
      const host = new URL(backendUrl).hostname;
      isLocal = host === "localhost" || host === "127.0.0.1" || host === "::1";
    } catch {
      isLocal = false;
    }
    const envName = process.env.AMPLIFY_ENV || "preview";
    console.log("Cleanup test users with:");
    for (const email of testEmails) {
      const cmd = isLocal
        ? `aws amplifygen3 local backend user delete --email "${email}" --yes`
        : `aws amplifygen3 backend user delete --env ${envName} --email "${email}" --yes`;
      console.log(`  ${cmd}`);
    }
  }
}
