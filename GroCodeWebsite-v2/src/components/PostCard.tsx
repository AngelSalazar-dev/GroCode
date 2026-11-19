"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  toggleLike,
  toggleBookmark,
  getComments,
  addComment,
  updatePost,
  deletePost,
  type CommentRow,
} from "@/app/actions/posts";
import { timeAgo } from "@/lib/time";
import ReportButton from "@/components/ReportButton";
import type { FeedPost } from "@/lib/posts";

const Heart = ({ filled }: { filled: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8Z" />
  </svg>
);
const CommentIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);
const ShareIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m17 1 4 4-4 4" />
    <path d="M3 11V9a4 4 0 0 1 4-4h14" />
    <path d="m7 23-4-4 4-4" />
    <path d="M21 13v2a4 4 0 0 1-4 4H3" />
  </svg>
);
const BookmarkIcon = ({ filled }: { filled: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
  </svg>
);

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export default function PostCard({
  post,
  currentUserId,
  initialLiked,
  initialBookmarked,
}: {
  post: FeedPost;
  currentUserId: string;
  initialLiked: boolean;
  initialBookmarked: boolean;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [likeCount, setLikeCount] = useState(post.like_count);
  const [commentCount, setCommentCount] = useState(post.comment_count);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<CommentRow[] | null>(null);
  const [commentText, setCommentText] = useState("");
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const isOwner = post.author_id === currentUserId;

  const onLike = () =>
    startTransition(async () => {
      setError(null);
      const next = !liked;
      setLiked(next);
      setLikeCount((c) => c + (next ? 1 : -1));
      const { error: err } = await toggleLike(post.id);
      if (err) {
        setLiked(!next);
        setLikeCount((c) => c + (next ? -1 : 1));
        setError(err);
      }
    });

  const onBookmark = () =>
    startTransition(async () => {
      setError(null);
      const next = !bookmarked;
      setBookmarked(next);
      const { error: err } = await toggleBookmark(post.id);
      if (err) {
        setBookmarked(!next);
        setError(err);
      }
    });

  const onShare = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/feed#post-${post.id}`
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const toggleComments = () => {
    const next = !showComments;
    setShowComments(next);
    if (next && comments === null) {
      startTransition(async () => {
        setComments(await getComments(post.id));
      });
    }
  };

  const submitComment = () =>
    startTransition(async () => {
      setError(null);
      const { error: err } = await addComment(post.id, commentText);
      if (err) {
        setError(err);
        return;
      }
      setCommentText("");
      setComments(await getComments(post.id));
      setCommentCount((c) => c + 1);
      router.refresh();
    });

  const submitEdit = () =>
    startTransition(async () => {
      setError(null);
      const { error: err } = await updatePost(post.id, editContent);
      if (err) {
        setError(err);
        return;
      }
      setEditing(false);
      router.refresh();
    });

  const onDelete = () => {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    startTransition(async () => {
      setError(null);
      const { error: err } = await deletePost(post.id);
      if (err) setError(err);
      else router.refresh();
    });
  };

  return (
    <article className="card post" id={`post-${post.id}`}>
      <div className="post-head">
        <Link href={`/profile/${post.author_id}`} aria-label={`View ${post.author_name}'s profile`} style={{ display: "inline-flex" }}>
          {post.author_avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="avatar xs" src={post.author_avatar} alt="" loading="lazy" decoding="async" width={34} height={34} />
          ) : (
            <span className="avatar xs b-mid" aria-hidden="true">{initials(post.author_name)}</span>
          )}
        </Link>
        <div>
          <div className="name">
            <Link href={`/profile/${post.author_id}`} style={{ color: "inherit", textDecoration: "none" }}>{post.author_name}</Link>
            {post.author_role === "SENIOR" ? <span className="tag green">SENIOR</span> : null}
          </div>
          <div className="meta">{timeAgo(post.created_at)}</div>
        </div>
        {post.channel !== "general" ? <span className="tag">#{post.channel}</span> : null}
        {isOwner ? (
          <span style={{ marginLeft: "auto", display: "inline-flex", gap: 8 }}>
            <button type="button" className="icon-btn" aria-label="Edit post" onClick={() => setEditing((v) => !v)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4L16.5 3.5z" /></svg>
            </button>
            <button type="button" className="icon-btn" aria-label="Delete post" onClick={onDelete}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></svg>
            </button>
          </span>
        ) : null}
      </div>

      {editing ? (
        <div style={{ marginBottom: 13 }}>
          <textarea
            className="textarea"
            rows={4}
            maxLength={5000}
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            aria-label="Edit post content"
          />
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button type="button" className="btn btn-white btn-sm" onClick={submitEdit} disabled={pending}>Save</button>
            <button type="button" className="btn btn-dark btn-sm" onClick={() => { setEditing(false); setEditContent(post.content); }}>Cancel</button>
          </div>
        </div>
      ) : (
        <p className="post-body">{post.content}</p>
      )}

      {post.resource_url ? (
        <div className="post-media" style={{ height: "auto", padding: "12px 14px", justifyContent: "flex-start" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>
          <a href={post.resource_url} target="_blank" rel="noopener noreferrer nofollow" style={{ color: "inherit", wordBreak: "break-all" }}>{post.resource_url}</a>
        </div>
      ) : null}

      {error ? <p className="hint err" role="alert">{error}</p> : null}

      <div className="post-actions">
        <button type="button" className={liked ? "on" : undefined} onClick={onLike} aria-pressed={liked} aria-label={`${likeCount} likes`} disabled={pending}>
          <Heart filled={liked} /> {likeCount}
        </button>
        <button type="button" onClick={toggleComments} aria-expanded={showComments} aria-label={`${commentCount} comments`}>
          <CommentIcon /> {commentCount}
        </button>
        <button type="button" onClick={onShare} aria-label="Copy link to post">
          <ShareIcon /> {copied ? "Copied" : "Share"}
        </button>
        <button type="button" className={bookmarked ? "on" : undefined} onClick={onBookmark} aria-pressed={bookmarked} aria-label={bookmarked ? "Remove bookmark" : "Save post"} disabled={pending}>
          <BookmarkIcon filled={bookmarked} /> {bookmarked ? "Saved" : "Save"}
        </button>
        {!isOwner ? <ReportButton targetType="POST" targetId={post.id} /> : null}
      </div>

      {showComments ? (
        <div style={{ borderTop: "1px solid var(--border)", marginTop: 12, paddingTop: 12 }}>
          {comments === null ? (
            <p className="hint">Loading comments…</p>
          ) : comments.length === 0 ? (
            <p className="hint">No comments yet. Be the first.</p>
          ) : (
            <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10, marginBottom: 12 }}>
              {comments.map((c) => (
                <li key={c.id} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <span className="avatar xs b-dark" style={{ width: 26, height: 26, fontSize: 9 }} aria-hidden="true">{initials(c.author_name)}</span>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600 }}>{c.author_name} <span style={{ color: "var(--dim)", fontWeight: 400 }}>· {timeAgo(c.created_at)}</span></div>
                    <p className="comment" style={{ fontSize: 13, lineHeight: 1.55, color: "var(--fg-soft)", whiteSpace: "pre-wrap" }}>{c.content}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={(e) => { e.preventDefault(); submitComment(); }} style={{ display: "flex", gap: 8 }}>
            <input
              className="input"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment…"
              maxLength={2000}
              aria-label="Write a comment"
            />
            <button className="btn btn-white btn-sm" type="submit" disabled={pending || commentText.trim().length === 0}>Send</button>
          </form>
        </div>
      ) : null}
    </article>
  );
}
