import "server-only";
import { Secret, TOTP } from "otpauth";
import { decrypt, encrypt } from "@/lib/crypto";
import { createServerSupabase } from "@/lib/supabase/server";

const PERIOD = 30;

async function getStaff(staffId: string) {
  const { data, error } = await createServerSupabase()
    .from("staff")
    .select("email, totp_secret_encrypted, totp_enabled_at")
    .eq("id", staffId)
    .single();
  if (error) throw error;
  return data;
}

// Returns the secret only until the first successful code, never afterwards
export async function getSetupSecret(staffId: string) {
  const staff = await getStaff(staffId);
  if (staff.totp_enabled_at) return null;
  if (staff.totp_secret_encrypted) return decrypt(staff.totp_secret_encrypted);

  const secret = new Secret({ size: 20 }).base32;
  const { data, error } = await createServerSupabase()
    .from("staff")
    .update({ totp_secret_encrypted: encrypt(secret) })
    .eq("id", staffId)
    .is("totp_secret_encrypted", null)
    .select("id");
  if (error) throw error;
  // Do not re-read here: Next.js memoizes identical GET fetches during a render
  if (data.length === 0) throw new Error("TOTP setup already started, reload the page");
  return secret;
}

export async function verifyTotp(sessionId: string, staffId: string, code: string) {
  const db = createServerSupabase();
  const claim = await db.rpc("claim_totp_attempt", { p_session_id: sessionId });
  if (claim.error) throw claim.error;
  if (claim.data !== true) return false;

  const staff = await getStaff(staffId);
  if (!staff.totp_secret_encrypted) return false;

  const now = Date.now();
  const totp = new TOTP({
    secret: Secret.fromBase32(decrypt(staff.totp_secret_encrypted)),
    period: PERIOD,
  });
  // window 1 accepts the previous and next code, to allow for clock drift
  const delta = totp.validate({ token: code, timestamp: now, window: 1 });
  if (delta === null) return false;

  // Store the time step so the same code cannot be used twice
  const step = Math.floor(now / 1000 / PERIOD) + delta;
  const used = await db
    .from("staff")
    .update({
      totp_last_step: step,
      totp_enabled_at: staff.totp_enabled_at ?? new Date(now).toISOString(),
    })
    .eq("id", staffId)
    .or(`totp_last_step.is.null,totp_last_step.lt.${step}`)
    .select("id");
  if (used.error) throw used.error;
  if (used.data.length === 0) return false;

  const verified = await db
    .from("sessions")
    .update({ totp_verified_at: new Date(now).toISOString() })
    .eq("id", sessionId);
  if (verified.error) throw verified.error;
  return true;
}