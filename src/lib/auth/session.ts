import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { sha256 } from "@/lib/crypto";
import { createServerSupabase } from "@/lib/supabase/server";

const COOKIE = "session";
const MAX_AGE_SECONDS = 8 * 60 * 60;

export async function createSession(
  account: { staff_id: string } | { customer_id: string },
) {
  const token = randomBytes(32).toString("base64url");
  const { error } = await createServerSupabase().from("sessions").insert({
    ...account,
    token_hash: sha256(token),
    expires_at: new Date(Date.now() + MAX_AGE_SECONDS * 1000).toISOString(),
  });
  if (error) throw error;

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

// cache() runs this once per request, even if several components call it
export const getSession = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;

  const { data, error } = await createServerSupabase()
    .from("sessions")
    .select("id, staff_id, customer_id, totp_verified_at")
    .eq("token_hash", sha256(token))
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  return data;
});

export async function deleteSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) {
    const { error } = await createServerSupabase()
      .from("sessions").delete().eq("token_hash", sha256(token));
    if (error) throw error;
  }
  store.delete(COOKIE);
}

export async function requireCustomer() {
  const session = await getSession();
  if (!session?.customer_id) redirect("/login");
  return { customerId: session.customer_id as string };
}

// Email code done, TOTP maybe not: only the TOTP page may use this
export async function requireStaffFirstFactor() {
  const session = await getSession();
  if (!session?.staff_id) redirect("/login");
  return { sessionId: session.id as string, staffId: session.staff_id as string };
}

export async function requireStaff(): Promise<{ staffId: string }> {
  const session = await getSession();

  if (session == null || session.staff_id == null )
    redirect("/login");

  if (!session.totp_verified_at)
    redirect("/staff/totp");

  return { staffId: session.staff_id as string}
}