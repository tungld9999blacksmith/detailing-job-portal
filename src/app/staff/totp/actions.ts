"use server";

import { redirect } from "next/navigation";
import { requireStaffFirstFactor } from "@/lib/auth/session";
import { verifyTotp } from "@/lib/auth/totp";

export async function submitTotp(formData: FormData) {
  const { sessionId, staffId } = await requireStaffFirstFactor();
  const code = String(formData.get("code") ?? "");
  const valid = /^\d{6}$/.test(code) && (await verifyTotp(sessionId, staffId, code));
  redirect(valid ? "/staff" : "/staff/totp?error=1");
}