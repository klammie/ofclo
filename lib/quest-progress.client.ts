"use client";

export async function trackFullscreenPostView(postId: string, userId: string | null | undefined) {
  if (!userId) return;

  try {
    const response = await fetch("/api/fan-pass/season/post-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId }),
    });

    if (!response.ok && response.status !== 403) {
      console.error("[trackFullscreenPostView] request failed:", response.status);
    }
  } catch (error) {
    console.error("[trackFullscreenPostView] request failed:", error);
  }
}
