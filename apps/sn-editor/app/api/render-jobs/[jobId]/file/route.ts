import { NextResponse } from "next/server";
import fs from "fs";
import { getJob, removeJob } from "../../_store";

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
  if (job.status !== "done" || !job.filePath) {
    return NextResponse.json(
      { error: "Render not finished", status: job.status },
      { status: 409 },
    );
  }
  try {
    const bytes = await fs.promises.readFile(job.filePath);
    const body = new Uint8Array(bytes);
    // consume: remove the job + file after serving
    removeJob(jobId);
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(bytes.length),
        "Content-Disposition": `attachment; filename="sn-video.mp4"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to read render" },
      { status: 500 },
    );
  }
}
