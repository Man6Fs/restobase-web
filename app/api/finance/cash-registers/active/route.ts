import { NextRequest, NextResponse } from "next/server";
import { authenticatedProxy } from "@/lib/bff/proxy";

export async function GET(request: NextRequest): Promise<NextResponse> {
  return authenticatedProxy(request, "/cash-registers/active");
}
