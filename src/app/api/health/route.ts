export async function GET() {
    return Response.json({
        status: "ok",
        region: process.env.VERCEL_REGION ?? "local",
    });
}