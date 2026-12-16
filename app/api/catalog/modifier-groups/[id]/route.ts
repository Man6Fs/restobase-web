import { NextRequest, NextResponse } from "next/server";
import { authenticatedProxy } from "@/lib/bff/proxy";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await context.params;

  return authenticatedProxy(
    request,
    `/menu/modifier-groups/${encodeURIComponent(id)}`,
  );
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await context.params;

  return authenticatedProxy(
    request,
    `/menu/modifier-groups/${encodeURIComponent(id)}`,
  );
}
