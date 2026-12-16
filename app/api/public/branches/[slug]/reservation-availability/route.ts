import { NextRequest, NextResponse } from "next/server";
import { publicProxy } from "@/lib/bff/proxy";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
  const { slug } = await context.params;

  return publicProxy(
    request,
    `/public/branches/${encodeURIComponent(slug)}/reservation-availability`,
  );
}
