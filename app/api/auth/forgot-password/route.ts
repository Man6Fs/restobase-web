import { NextRequest, NextResponse } from "next/server";
import { publicProxy } from "@/lib/bff/proxy";

export async function POST(request: NextRequest): Promise<NextResponse> {
  return publicProxy(request, "/auth/forgot-password");
}
