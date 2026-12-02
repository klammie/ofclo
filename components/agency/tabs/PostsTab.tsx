// components/agency/tabs/PostsTab.tsx
"use client";

import { useState, useEffect } from "react";
import { AgencyPostCreationModal } from "../AgencyPostCreationModal";
import Image from "next/image";

const V      = "#7c3aed";
const P      = "#ef3976";
const GRAD   = `linear-gradient(135deg, ${V}, ${P})`;
const BORDER = "rgba(124,58,237,0.18)";
const MUTED  = "rgba(240,234,255,0.45)";
const TEXT   = "#f0eaff";

export function PostsTab({ creatorId, creatorUserId, creatorName }: {
  creatorId: string;
  creatorUserId: string;
  creatorName: string;
}) {
  const [posts,          setPosts]          = useState<any[]>([]);
  const [isLoading,      setIsLoading]      = useState(true);
  const [filter,         setFilter]         = useState("all");
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => { fetchPosts(); }, [filter]);

  async function fetchPosts() {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/agency/creators/${creatorId}/posts?filter=${filter}`);
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts);
      }
    } catch (e) {
      console.error("Failed to fetch posts:", e);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDeletePost(postId: string) {
    if (!confirm("Delete this post?")) return;
    const res = await fetch(`/api/agency/posts/${postId}/delete`, { method: "DELETE" });
    if (res.ok) fetchPosts();
    else alert("Failed to delete post");
  }

  return (
    <>
      <div className="space-y-6" style={{ fontFamily: "'Be Vietnam Pro', sans-serif" }}>
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex gap-2">
            {["all", "published", "scheduled", "draft"].map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className="px-4 py-2 rounded-lg font-black capitalize text-[12px] transition-colors"
                style={filter === f
                  ? { background: GRAD, color: "#fff" }
                  : { background: "rgba(255,255,255,0.04)", color: MUTED, border: `1px solid ${BORDER}` }}>
                {f}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-[12px] font-black text-white transition-all hover:opacity-90 active:scale-[0.97]"
            style={{ background: GRAD, boxShadow: "0 4px 14px rgba(124,58,237,0.3)" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            Create Post
          </button>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-2xl animate-pulse"
                style={{ background: "#1a1635", aspectRatio: "1/1", border: `1px solid ${BORDER}` }} />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 rounded-2xl border text-center"
            style={{ background: "#1a1635", borderColor: BORDER }}>
            <span className="text-4xl">📭</span>
            <p className="text-[14px] font-black" style={{ color: TEXT }}>No posts found</p>
            <p className="text-[12px]" style={{ color: MUTED }}>Create a post to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {posts.map((post: any) => (
              <PostCard key={post.id} post={post} onDelete={handleDeletePost} />
            ))}
          </div>
        )}
      </div>

      {showCreateModal && (
        <AgencyPostCreationModal
          creatorId={creatorId}
          creatorName={creatorName}
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false);
            fetchPosts();
          }}
        />
      )}
    </>
  );
}

function PostCard({ post, onDelete }: { post: any; onDelete: (id: string) => void }) {
  const [commentCount, setCommentCount] = useState(post.commentCount ?? 0);
  const [showComments, setShowComments] = useState(false);
  const statusColors: Record<string, string> = {
    published: "#22c55e",
    scheduled: "#38bdf8",
    draft:     "#94a3b8",
  };
  const color = statusColors[post.status] ?? "#94a3b8";

  return (
    <div className="rounded-2xl overflow-hidden border"
      style={{ background: "#1a1635", borderColor: "rgba(124,58,237,0.12)" }}>
      <div className="relative" style={{ aspectRatio: "1/1", background: "#0d0d1a" }}>
        {post.mediaType === "image" ? (
          <Image
            src={post.thumbnailUrl || post.mediaUrl}
            alt={post.title || "Post"}
            fill
            sizes="(max-width: 640px) 50vw, 33vw"
            className="object-cover"
          />
        ) : (
          <video src={post.mediaUrl} className="w-full h-full object-cover" muted />
        )}
        <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[9px] font-black uppercase"
          style={{ background: `${color}25`, color, border: `1px solid ${color}50` }}>
          {post.status}
        </div>
        {post.isLocked && (
          <div className="absolute top-2.5 left-2.5 size-6 rounded-full flex items-center justify-center"
            style={{ background: "rgba(0,0,0,0.6)" }}>
            <span className="text-[10px]">🔒</span>
          </div>
        )}
        {post.mediaCount > 1 && (
          <div className="absolute bottom-2.5 right-2.5 rounded-full px-2 py-1 text-[10px] font-black text-white"
            style={{ background: "rgba(0,0,0,0.65)" }}>
            ▧ {post.mediaCount}
          </div>
        )}
      </div>

      <div className="p-3">
        {post.title && (
          <p className="text-[12px] font-black truncate mb-1" style={{ color: "#f0eaff" }}>{post.title}</p>
        )}
        <div className="flex items-center gap-3 text-[10px] mb-2.5" style={{ color: "rgba(240,234,255,0.4)" }}>
          <span>❤️ {post.likeCount ?? 0}</span>
          <button
            type="button"
            onClick={() => setShowComments(true)}
            className="hover:text-white transition-colors"
            aria-label={`Manage ${commentCount} comments`}
          >
            💬 {commentCount}
          </button>
        </div>
        <button onClick={() => onDelete(post.id)}
          className="w-full py-1.5 rounded-lg text-[11px] font-black transition-all"
          style={{ background: "rgba(239,57,118,0.1)", color: "#ef3976", border: "1px solid rgba(239,57,118,0.2)" }}>
          🗑️ Delete
        </button>
      </div>
      {showComments && (
        <CommentsModal
          postId={post.id}
          onClose={() => setShowComments(false)}
          onCommentDeleted={() => setCommentCount((count: number) => Math.max(0, count - 1))}
        />
      )}
    </div>
  );
}

type AgencyComment = {
  id: string;
  content: string;
  created_at: string;
  user_name: string;
  username: string;
  avatar_url: string | null;
};

function CommentsModal({ postId, onClose, onCommentDeleted }: {
  postId: string;
  onClose: () => void;
  onCommentDeleted: () => void;
}) {
  const [comments, setComments] = useState<AgencyComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadComments() {
      try {
        const response = await fetch(`/api/posts/${postId}/comments`);
        if (!response.ok) throw new Error("Failed to load comments");
        const data = await response.json();
        setComments(data.comments ?? []);
      } catch (loadError) {
        console.error("Failed to load post comments:", loadError);
        setError("Comments could not be loaded. Please try again.");
      } finally {
        setIsLoading(false);
      }
    }

    loadComments();
  }, [postId]);

  async function handleDelete(commentId: string) {
    if (!confirm("Delete this comment? This cannot be undone.")) return;
    setDeletingId(commentId);
    setError("");

    try {
      const response = await fetch(`/api/agency/posts/${postId}/comments/${commentId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to delete comment");
      }
      setComments((current) => current.filter((comment) => comment.id !== commentId));
      onCommentDeleted();
    } catch (deleteError) {
      console.error("Failed to delete post comment:", deleteError);
      setError(deleteError instanceof Error ? deleteError.message : "Failed to delete comment");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={`comments-title-${postId}`}
        className="w-full max-w-xl max-h-[80vh] overflow-hidden rounded-2xl border flex flex-col"
        style={{ background: "#1a1635", borderColor: BORDER }}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-4 border-b p-4" style={{ borderColor: BORDER }}>
          <h2 id={`comments-title-${postId}`} className="font-black" style={{ color: TEXT }}>Post comments</h2>
          <button type="button" onClick={onClose} className="text-xl" style={{ color: MUTED }} aria-label="Close comments">
            ×
          </button>
        </header>
        {error && <p role="alert" className="px-4 pt-3 text-sm text-red-300">{error}</p>}
        <div className="overflow-y-auto divide-y" style={{ borderColor: BORDER }}>
          {isLoading ? (
            <p className="p-6 text-center text-sm" style={{ color: MUTED }}>Loading comments...</p>
          ) : comments.length === 0 ? (
            <p className="p-6 text-center text-sm" style={{ color: MUTED }}>No comments on this post.</p>
          ) : comments.map((comment) => (
            <article key={comment.id} className="flex items-start gap-3 p-4" style={{ borderColor: BORDER }}>
              <div className="size-9 shrink-0 overflow-hidden rounded-full bg-purple-900 flex items-center justify-center text-sm font-bold text-white">
                {comment.avatar_url ? (
                  <Image src={comment.avatar_url} alt="" width={36} height={36} className="size-full object-cover" />
                ) : comment.user_name?.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-sm font-bold" style={{ color: TEXT }}>{comment.user_name}</span>
                  <span className="text-xs" style={{ color: MUTED }}>@{comment.username}</span>
                  <time className="text-xs" style={{ color: MUTED }}>
                    {new Date(comment.created_at).toLocaleDateString()}
                  </time>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-300">{comment.content}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(comment.id)}
                disabled={deletingId !== null}
                className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-50"
                style={{ background: "rgba(239,57,118,0.1)", color: "#ef3976" }}
              >
                {deletingId === comment.id ? "Deleting..." : "Delete"}
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}