import { requireStaffFirstFactor } from "@/lib/auth/session";
import { getSetupSecret } from "@/lib/auth/totp";
import { submitTotp } from "./actions";

export default async function TotpPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { staffId } = await requireStaffFirstFactor();
  const { error } = await searchParams;
  const secret = await getSetupSecret(staffId);

  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="mb-4 text-2xl font-semibold">Two-step verification</h1>
      {secret && (
        <p className="mb-4">
          Add this key to your authenticator app:{" "}
          <code className="break-all">{secret}</code>
        </p>
      )}
      <form action={submitTotp} className="flex flex-col gap-3">
        <label htmlFor="code">6-digit code</label>
        <input id="code" name="code" inputMode="numeric"
          autoComplete="one-time-code" required className="border p-2" />
        {error && <p role="alert">Invalid code. After 5 tries, sign in again.</p>}
        <button className="border p-2">Verify</button>
      </form>
    </main>
  );
}