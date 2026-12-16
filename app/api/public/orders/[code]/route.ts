import { NextRequest, NextResponse } from "next/server";
import { publicProxy } from "@/lib/bff/proxy";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
): Promise<NextResponse> {
  const { code } = await context.params;

  return publicProxy(request, `/public/orders/${encodeURIComponent(code)}`);
}
