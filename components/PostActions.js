"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { castVote } from "@/lib/actions/votes";
import { fileReport } from "@/lib/actions/reports";
import { deletePost } from "@/lib/actions/posts";

export function VoteControls({ id, score, vote = 0, signedIn, targetType = "post", art = false }) {
  const [optimistic, setOptimistic] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const path = usePathname();
  const router = useRouter();
  const current = optimistic?.vote ?? vote;
  const total = optimistic?.score ?? score;

  async function apply(next) {
    if (!signedIn) return router.push(`/login?next=${encodeURIComponent(path)}`);
    if (pending) return;
    const applied = current === next ? 0 : next;
    setPending(true);
    setError("");
    setOptimistic({ vote: applied, score: total - current + applied });
    try {
      const result = await castVote({ targetType, targetId: id, value: applied, path });
      if (result.error) throw new Error(result.error);
      router.refresh();
    } catch (err) {
      setError(err.message || "Vote failed. Try again.");
    } finally {
      setOptimistic(null);
      setPending(false);
    }
  }

  return (
    <div className="flex items-center flex-wrap gap-1 text-xs">
      <button type="button" disabled={pending} onClick={() => apply(1)} aria-pressed={current === 1} className={`rounded-md border border-line px-2 py-1 font-medium disabled:opacity-50 ${current === 1 ? "text-sienna-deep bg-sienna-tint" : "text-ink-soft"}`}>
        {art ? "♥ Appreciate" : "▲ Upvote"}
      </button>
      <span className="font-mono px-1" aria-live="polite">{total}</span>
      <button type="button" disabled={pending} onClick={() => apply(-1)} aria-label="Downvote" aria-pressed={current === -1} className={`rounded-md border border-line px-2 py-1 disabled:opacity-50 ${current === -1 ? "text-lapis bg-lapis-tint" : "text-ink-soft"}`}>▼</button>
      {error && <span role="alert" className="text-sienna-deep">{error}</span>}
    </div>
  );
}

export default function PostActions({ id, ownPost, signedIn, detail = false }) {
  const router = useRouter();
  const path = usePathname();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  async function report() {
    if (!signedIn) return router.push(`/login?next=${encodeURIComponent(path)}`);
    const reason = window.prompt("What's wrong with this post?");
    if (!reason) return;
    setPending(true);
    try {
      const result = await fileReport({ targetType: "post", targetId: id, reason });
      setMessage(result.error || "Report submitted.");
    } catch {
      setMessage("Couldn't submit your report. Try again.");
    } finally { setPending(false); }
  }
  async function remove() {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    setPending(true);
    try {
      const result = await deletePost(id);
      if (result.error) setMessage(result.error);
      else if (detail) router.replace("/feed");
      else router.refresh();
    } catch {
      setMessage("Couldn't remove this post. Try again.");
    } finally { setPending(false); }
  }
  return (
    <div className="flex items-center gap-3 flex-wrap text-xs text-ink-faint">
      {ownPost && <button disabled={pending} onClick={remove} className="text-sienna-deep hover:underline">Delete</button>}
      <button disabled={pending} onClick={report} className="hover:underline">Report</button>
      {message && <span role="status">{message}</span>}
    </div>
  );
}
