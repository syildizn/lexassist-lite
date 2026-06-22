import { NextResponse } from "next/server";
import { readAiLogs } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET() {
  const logs = await readAiLogs();

  return NextResponse.json({
    logs: logs.slice(0, 20)
  });
}
