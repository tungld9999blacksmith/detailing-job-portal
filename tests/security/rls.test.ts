import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@supabase/supabase-js";

const TABLES = [
  "customers", "staff", "otp_codes", "quotes",
  "jobs", "invoices", "xero_tokens", "webhook_events", "sessions"
];

// IDs from supabase/seed.sql, so foreign keys point to existing rows
const SEED_CUSTOMER_ID = "11111111-1111-4111-8111-111111111111";
const SEED_QUOTE_ID = "22222222-2222-4222-8222-222222222222";
// Not seeded: the seed file has no jobs
const MISSING_ID = "00000000-0000-4000-8000-000000000000";

// One fake record per table, with every required column filled in
const SAMPLE_RECORDS: Record<string, Record<string, unknown>> = {
  customers: { name: "RLS Test", email: "rls-test@example.com" },
  staff: { name: "RLS Test", email: "rls-test@example.com" },
  otp_codes: {
    email: "rls-test@example.com",
    code_hash: "fake-hash",
    expires_at: "2030-01-01T00:00:00Z",
  },
  quotes: {
    customer_id: SEED_CUSTOMER_ID,
    description: "RLS test quote",
    amount_cents: 1000,
  },
  jobs: { quote_id: SEED_QUOTE_ID },
  invoices: { job_id: MISSING_ID, amount_cents: 1000 },
  xero_tokens: {
    tenant_id: MISSING_ID,
    access_token_encrypted: "fake-access-token",
    refresh_token_encrypted: "fake-refresh-token",
    expires_at: "2030-01-01T00:00:00Z",
  },
  webhook_events: {
    source: "xero",
    event_key: "rls-test-event",
    payload: { test: true },
  },
  sessions: {
    token_hash: "fake-token-hash",
    customer_id: SEED_CUSTOMER_ID,
    expires_at: "2030-01-01T00:00:00Z",
  },
};

const anon = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_PUBLISHABLE_KEY!,
  { auth: { persistSession: false } },
);

// Positive control: proves the tables work and only anon is blocked
const service = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { persistSession: false } },
);

for (const table of TABLES) {
  test(`anon cannot read ${table}`, async () => {
    const { data, error } = await anon.from(table).select("*").limit(1);
    
    assert.equal(data, null, `anon can read ${table}`);
    assert.equal(error?.code, "42501", `anon can read ${table}`);
  });

  test(`anon cannot insert into ${table}`, async () => {
    const {error} = await anon.from(table).insert(SAMPLE_RECORDS[table]);
    assert.equal(error?.code, "42501", `anon can insert into ${table}`);
  });

  test(`service role can read ${table}`, async () => {
    const { error } = await service.from(table).select("*").limit(1);
    assert.equal(error, null, `service role was blocked on ${table}`);
  });
}
