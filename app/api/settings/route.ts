import { NextRequest, NextResponse } from "next/server";
import { authenticatedProxy } from "@/lib/bff/proxy";

export async function GET(request: NextRequest): Promise<NextResponse> {
  return authenticatedProxy(request, "/settings");
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  return authenticatedProxy(request, "/settings");
}
