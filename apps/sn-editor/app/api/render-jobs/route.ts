import { NextResponse } from "next/server";
import { createJob } from "./_store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: Request) {
  let json: unknown;
  try {
    json = await req.json();
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid JSON" },
      { status: 400 },
    );
  }
  try {
    const { jobId } = createJob(json);
    return NextResponse.json({ jobId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to queue render" },
      { status: 500 },
    );
  }
}
