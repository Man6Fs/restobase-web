import { NextRequest, NextResponse } from "next/server";
import { publicProxy } from "@/lib/bff/proxy";

export async function GET(request: NextRequest): Promise<NextResponse> {
  return publicProxy(request, "/public/reviews");
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  return publicProxy(request, "/public/reviews");
}
