import { getPracticeResult } from "@/lib/practice/service";
export const dynamic = "force-dynamic";
export async function GET(_request: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  const result = await getPracticeResult((await params).sessionId);
  return Response.json(result, { status: result.status, headers: { "Cache-Control": "no-store" } });
}
