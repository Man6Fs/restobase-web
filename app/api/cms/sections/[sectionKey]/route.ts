import { NextRequest, NextResponse } from "next/server";
import { authenticatedProxy } from "@/lib/bff/proxy";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ sectionKey: string }> },
): Promise<NextResponse> {
  const { sectionKey } = await context.params;

  return authenticatedProxy(
    request,
    `/cms/sections/${encodeURIComponent(sectionKey)}`,
  );
}
