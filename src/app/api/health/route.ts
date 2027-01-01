import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error } = await createServerSupabase()
    .from("quotes")
    .select("id")
    .limit(1);
  if (error) console.error("Health check failed", error.code);

  return Response.json(
    {
      status: error ? "error" : "ok",
      region: process.env.VERCEL_REGION ?? "local",
    },
    { status: error ? 503 : 200 },
  );
}