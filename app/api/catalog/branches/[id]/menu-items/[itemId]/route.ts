import { NextRequest, NextResponse } from "next/server";
import { authenticatedProxy } from "@/lib/bff/proxy";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string; itemId: string }> },
): Promise<NextResponse> {
  const { id, itemId } = await context.params;

  return authenticatedProxy(
    request,
    `/branches/${encodeURIComponent(id)}/menu-items/${encodeURIComponent(itemId)}`,
  );
}
