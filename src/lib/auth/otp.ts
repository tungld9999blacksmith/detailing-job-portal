import "server-only";
import { randomInt } from "node:crypto";
import { Resend } from "resend";
import { hashOtp } from "@/lib/crypto";
import { createServerSupabase } from "@/lib/supabase/server";

const MINUTE = 60_000;

export async function findAccount(email: string) {
  const db = createServerSupabase();
  const staff = await db.from("staff").select("id").eq("email", email).maybeSingle();
  if (staff.error) throw staff.error;
  if (staff.data) return { staff_id: staff.data.id as string };

  const customer = await db.from("customers").select("id").eq("email", email).maybeSingle();
  if (customer.error) throw customer.error;
  return customer.data ? { customer_id: customer.data.id as string } : null;
}

export async function issueOtp(email: string) {
  if (!(await findAccount(email))) return;

  const db = createServerSupabase();
  const recent = await db
    .from("otp_codes")
    .select("created_at")
    .eq("email", email)
    .gt("created_at", new Date(Date.now() - 60 * MINUTE).toISOString())
    .order("created_at", { ascending: false });
  if (recent.error) throw recent.error;

  // At most one code per minute and five per hour
  const latest = recent.data[0];
  if (recent.data.length >= 5) return;
  if (latest && Date.now() - Date.parse(latest.created_at) < MINUTE) return;

  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const inserted = await db.from("otp_codes").insert({
    email,
    code_hash: hashOtp(email, code),
    expires_at: new Date(Date.now() + 10 * MINUTE).toISOString(),
  });
  if (inserted.error) throw inserted.error;

  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: process.env.EMAIL_FROM!,
    to: email,
    subject: "Your sign-in code",
    text: `Your sign-in code is ${code}. It expires in 10 minutes.`,
  });
  if (error) console.error("OTP email failed", error.name);
}

export async function verifyOtp(email: string, code: string) {
  const { data, error } = await createServerSupabase().rpc("consume_otp", {
    p_email: email,
    p_code_hash: hashOtp(email, code),
  });
  if (error) throw error;
  return data === true;
}