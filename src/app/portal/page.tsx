import { logout } from "@/app/login/actions";
import { requireCustomer } from "@/lib/auth/session";

export default async function PortalPage() {
  await requireCustomer();

  return (
    <main className="p-8">
      <h1 className="mb-4 text-2xl font-semibold">Portal area</h1>
      <form action={logout}><button className="border p-2">Sign out</button></form>
    </main>
  );
}