import { requestIsSignedInAdmin } from "@/lib/analytics/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const isAdmin = await requestIsSignedInAdmin(request);
  return Response.json(
    { isAdmin },
    { headers: { "cache-control": "private, no-store" } },
  );
}
