import { NextResponse } from "next/server";
import { getProviderStatus } from "@/lib/ai/provider-status";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(getProviderStatus());
}
