"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, {});

  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="mb-4 text-2xl font-semibold">Sign in</h1>
      <form action={action} className="flex flex-col gap-3">
        {state.email ? (
          <>
            <p>If {state.email} has an account, we sent it a code.</p>
            <input type="hidden" name="email" value={state.email} />
            <label htmlFor="code">6-digit code</label>
            <input id="code" name="code" key="code" inputMode="numeric"
              autoComplete="one-time-code" required className="border p-2" />
          </>
        ) : (
          <>
            <label htmlFor="email">Email</label>
            <input id="email" name="email" key="email" type="email"
              autoComplete="email" required className="border p-2" />
          </>
        )}
        {state.error && <p role="alert">{state.error}</p>}
        <button disabled={pending} className="border p-2">Continue</button>
      </form>
    </main>
  );
}