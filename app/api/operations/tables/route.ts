import { NextRequest, NextResponse } from "next/server";
import { authenticatedProxy } from "@/lib/bff/proxy";

export async function GET(request: NextRequest): Promise<NextResponse> {
  return authenticatedProxy(request, "/tables");
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  return authenticatedProxy(request, "/tables");
}
