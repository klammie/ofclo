import { spawn } from "node:child_process";
import { BlobServiceClient } from "@azure/storage-blob";
import ffmpegPath from "ffmpeg-static";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { messages } from "@/db/schema";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024;
const FFMPEG_TIMEOUT_MS = 25_000;

function extractThumbnail(sourceUrl: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const process = spawn(ffmpegPath as string, [
      "-hide_banner",
      "-loglevel", "error",
      "-ss", "0.5",
      "-i", sourceUrl,
      "-frames:v", "1",
      "-vf", "scale='min(640,iw)':-2",
      "-q:v", "3",
      "-f", "image2pipe",
      "-vcodec", "mjpeg",
      "pipe:1",
    ], { stdio: ["ignore", "pipe", "ignore"] });

    const chunks: Buffer[] = [];
    let outputBytes = 0;
    let failureReason: string | null = null;
    const timeout = setTimeout(() => {
      failureReason = "Video thumbnail generation timed out";
      process.kill("SIGKILL");
    }, FFMPEG_TIMEOUT_MS);

    process.stdout.on("data", (chunk: Buffer) => {
      outputBytes += chunk.length;
      if (outputBytes > MAX_THUMBNAIL_BYTES) {
        failureReason = "Video thumbnail exceeded the size limit";
        process.kill("SIGKILL");
        return;
      }
      chunks.push(chunk);
    });

    process.once("error", () => {
      clearTimeout(timeout);
      reject(new Error("Unable to start video thumbnail generation"));
    });

    process.once("close", (code) => {
      clearTimeout(timeout);
      if (failureReason) {
        reject(new Error(failureReason));
      } else if (code !== 0 || outputBytes === 0) {
        reject(new Error("Video thumbnail generation failed"));
      } else {
        resolve(Buffer.concat(chunks));
      }
    });
  });
}

export async function GET(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const messageId = new URL(req.url).searchParams.get("messageId");
  if (!messageId) {
    return NextResponse.json({ error: "messageId is required" }, { status: 400 });
  }

  try {
    const [message] = await db
      .select({
        mediaType: messages.mediaType,
        mediaUrl: messages.mediaUrl,
      })
      .from(messages)
      .where(and(
        eq(messages.id, messageId),
        eq(messages.toUserId, session.user.id),
        eq(messages.isPpv, true),
      ))
      .limit(1);

    if (message?.mediaType !== "video" || !message.mediaUrl) {
      return NextResponse.json({ error: "Video thumbnail not found" }, { status: 404 });
    }

    const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
    if (!connectionString) {
      return NextResponse.json({ error: "Video storage is not configured" }, { status: 500 });
    }

    const storageOrigin = new URL(BlobServiceClient.fromConnectionString(connectionString).url).origin;
    const mediaUrl = new URL(message.mediaUrl);
    if (mediaUrl.origin !== storageOrigin) {
      return NextResponse.json({ error: "Invalid video source" }, { status: 400 });
    }

    const thumbnail = await extractThumbnail(mediaUrl.toString());
    return new Response(new Uint8Array(thumbnail), {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(thumbnail.byteLength),
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[GET /api/messages/thumbnail]", error);
    return NextResponse.json({ error: "Failed to generate video thumbnail" }, { status: 500 });
  }
}
