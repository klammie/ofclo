// app/api/upload/delete/route.ts
// Delete a blob from Azure Storage

import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";
import { deleteBlob } from "@/lib/azure";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function DELETE(req: NextRequest) {
  const { session, error } = await assertRole(req, "creator", "admin");
  if (error) return error;

  try {
    const { blobName, container } = await req.json() as {
      blobName:  string;
      container: string;
    };

    if (!blobName || !container) {
      return NextResponse.json(
        { error: "blobName and container are required" },
        { status: 400 }
      );
    }

    // Security: Verify the user owns this blob
    // Extract user ID from blob name (format: userId_timestamp_random_filename)
    const blobUserId = blobName.split("_")[0];

    if (session.user.role !== "admin" && blobUserId !== session.user.id) {
      return NextResponse.json(
        { error: "Unauthorized to delete this file" },
        { status: 403 }
      );
    }

    // Delete from Azure
    await deleteBlob(container, blobName);

    // Note: The posts table has mediaUrl as notNull, so we cannot set it to null
    // Posts referencing this blob should be handled separately if needed

    return NextResponse.json({ success: true });

  } catch (err) {
    console.error("[Azure Delete] Deletion failed:", err);
    return NextResponse.json(
      { error: "Failed to delete file" },
      { status: 500 }
    );
  }
}