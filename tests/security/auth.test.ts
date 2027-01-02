import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { createClient } from "@supabase/supabase-js";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const options = { auth: { persistSession: false } };
const service = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, options);
const anon = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, options);

const email = `auth-test-${randomUUID()}@example.com`;
const inTenMinutes = () => new Date(Date.now() + 600_000).toISOString();
let staffId: string;

before(async () => {
  const { data, error } = await service
    .from("staff").insert({ name: "Auth Test", email }).select("id").single();
  assert.equal(error, null);
  staffId = data!.id;
});

after(async () => {
  await service.from("otp_codes").delete().eq("email", email);
  await service.from("staff").delete().eq("id", staffId); // cascades to sessions
});

async function addOtp(codeHash: string, expiresAt = inTenMinutes()) {
  const { error } = await service
    .from("otp_codes").insert({ email, code_hash: codeHash, expires_at: expiresAt });
  assert.equal(error, null);
}

async function consume(codeHash: string) {
  const { data, error } = await service
    .rpc("consume_otp", { p_email: email, p_code_hash: codeHash });
  assert.equal(error, null);
  return data === true;
}

test("a code works once", async () => {
  await addOtp("once");
  assert.equal(await consume("once"), true);
  assert.equal(await consume("once"), false);
});

test("an expired code is rejected", async () => {
  await addOtp("expired", new Date(Date.now() - 1000).toISOString());
  assert.equal(await consume("expired"), false);
});

test("a new code replaces the old one", async () => {
  await addOtp("old");
  await addOtp("new");
  assert.equal(await consume("old"), false);
  assert.equal(await consume("new"), true);
});

test("the right code is rejected after 5 wrong tries", async () => {
  await addOtp("locked");
  for (let i = 0; i < 5; i++) assert.equal(await consume("wrong"), false);
  assert.equal(await consume("locked"), false);
});

test("parallel requests cannot use a code twice", async () => {
  await addOtp("race");
  const results = await Promise.all(Array.from({ length: 5 }, () => consume("race")));
  assert.equal(results.filter(Boolean).length, 1);
});

test("anon cannot call consume_otp", async () => {
  const { error } = await anon.rpc("consume_otp", { p_email: email, p_code_hash: "x" });
  assert.equal(error?.code, "42501");
});

async function addSession(totpVerified: boolean) {
  const token = randomBytes(32).toString("base64url");
  const { error } = await service.from("sessions").insert({
    token_hash: createHash("sha256").update(token).digest("hex"),
    staff_id: staffId,
    totp_verified_at: totpVerified ? new Date().toISOString() : null,
    expires_at: inTenMinutes(),
  });
  assert.equal(error, null);
  return token;
}

function getStaffPage(token?: string) {
  return fetch(`${BASE_URL}/staff`, {
    redirect: "manual",
    headers: token ? { cookie: `session=${token}` } : {},
  });
}

test("staff page with a fake cookie redirects to login", async () => {
  const response = await getStaffPage("fake");
  assert.equal(response.status, 307);
  assert.equal(new URL(response.headers.get("location")!, BASE_URL).pathname, "/login");
});

test("staff page without TOTP redirects to the TOTP page", async () => {
    const response = await getStaffPage(await addSession(false));

    assert.equal(response.status, 307);
    assert.equal(new URL(response.headers.get("location")!, BASE_URL).pathname, "/staff/totp");
});


test("staff page with TOTP opens", async () => {
    const response = await getStaffPage(await addSession(true));
    assert.equal(response.status, 200);
});