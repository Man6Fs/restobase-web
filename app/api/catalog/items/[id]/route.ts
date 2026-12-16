import { NextRequest, NextResponse } from "next/server";
import { authenticatedProxy } from "@/lib/bff/proxy";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await context.params;

  return authenticatedProxy(request, `/menu/items/${encodeURIComponent(id)}`);
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await context.params;

  return authenticatedProxy(request, `/menu/items/${encodeURIComponent(id)}`);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await context.params;

  return authenticatedProxy(request, `/menu/items/${encodeURIComponent(id)}`);
}
