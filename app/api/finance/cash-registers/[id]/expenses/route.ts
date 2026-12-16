import { NextRequest, NextResponse } from "next/server";
import { authenticatedProxy } from "@/lib/bff/proxy";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await context.params;

  return authenticatedProxy(
    request,
    `/cash-registers/${encodeURIComponent(id)}/expenses`,
  );
}
