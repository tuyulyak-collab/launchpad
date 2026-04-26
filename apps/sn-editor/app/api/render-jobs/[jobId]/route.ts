import { NextResponse } from "next/server";
import { getJob } from "../_store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  const { jobId } = await params;
  const job = getJob(jobId);
  if (!job) {
    return NextResponse.json({ error: "Unknown jobId" }, { status: 404 });
  }
  return NextResponse.json({
    jobId: job.jobId,
    status: job.status,
    progress: job.progress,
    error: job.error,
    width: job.width,
    height: job.height,
    fps: job.fps,
    durationInFrames: job.durationInFrames,
  });
}
