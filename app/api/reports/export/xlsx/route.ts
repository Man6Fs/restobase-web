import { NextRequest, NextResponse } from "next/server";
import { authenticatedBinaryProxy } from "@/lib/bff/proxy";

export async function GET(request: NextRequest): Promise<NextResponse> {
  return authenticatedBinaryProxy(request, "/reports/export/xlsx");
}
