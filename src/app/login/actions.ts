"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { findAccount, issueOtp, verifyOtp } from "@/lib/auth/otp";
import { createSession, deleteSession } from "@/lib/auth/session";

export type LoginState = { email?: string; error?: string };

export async function login(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const code = formData.get("code");
  if (!/^[^\s@]+@[^\s@]+$/.test(email) || email.length > 254) {
    return { error: "Enter a valid email address." };
  }

  if (code === null) {
    // Runs after the response, so timing does not reveal which emails exist
    after(() => issueOtp(email));
    return { email };
  }

  const valid = /^\d{6}$/.test(String(code)) && (await verifyOtp(email, String(code)));
  const account = valid ? await findAccount(email) : null;
  if (!account) return { email, error: "Invalid or expired code." };

  await createSession(account);
  redirect("staff_id" in account ? "/staff" : "/portal");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}