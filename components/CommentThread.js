"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createComment, deleteComment } from "@/lib/actions/comments";
import { VoteControls } from "./PostActions";

export default function CommentThread({ postId, comments, userId, votes }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    if (pending || !body.trim()) return;
    setPending(true); setError("");
    try {
      const result = await createComment(postId, body);
      if (result.error) setError(result.error);
      else { setBody(""); router.refresh(); }
    } catch { setError("Couldn't post your comment. Try again."); }
    finally { setPending(false); }
  }
  async function remove(id) {
    if (!window.confirm("Delete this comment?")) return;
    setPending(true); setError("");
    try {
      const result = await deleteComment(id);
      if (result.error) setError(result.error);
      else router.refresh();
    } catch { setError("Couldn't delete your comment."); }
    finally { setPending(false); }
  }
  return (
    <>
      {userId ? <form onSubmit={submit} className="mb-6 flex flex-col items-start gap-3">
        <label htmlFor="comment" className="sr-only">Write a response</label>
        <textarea id="comment" value={body} onChange={e => setBody(e.target.value)} maxLength={5000} rows={3} className="w-full p-3 border border-line rounded bg-plaster text-sm" placeholder="Share a thoughtful response…" required />
        <button disabled={pending || !body.trim()} className="bg-ink text-plaster px-4 py-2 rounded text-sm disabled:opacity-50">Post response</button>
      </form> : <p className="text-sm mb-6"><Link href={`/login?next=/post/${postId}`} className="underline">Sign in</Link> to join the conversation.</p>}
      {error && <p className="text-sienna-deep text-sm mb-3" role="alert">{error}</p>}
      <div className="space-y-4">
        {comments.length === 0 && <p className="text-sm text-ink-faint">No responses yet.</p>}
        {comments.map(comment => <article key={comment.id} className="border-t border-line pt-4">
          <div className="flex justify-between items-center gap-2 mb-2 text-xs">
            {comment.profiles && <Link href={`/profile/${comment.profiles.username}`} className="font-semibold hover:underline">{comment.profiles.display_name || comment.profiles.username}</Link>}
            {userId === comment.author_id && <button disabled={pending} onClick={() => remove(comment.id)} className="text-sienna-deep hover:underline">Delete</button>}
          </div>
          <p className="text-sm text-ink-soft whitespace-pre-wrap break-words mb-3">{comment.body}</p>
          <VoteControls key={`${comment.vote_score}-${votes[comment.id] || 0}`} id={comment.id} targetType="comment" score={comment.vote_score} vote={votes[comment.id] || 0} signedIn={!!userId} />
        </article>)}
        {comments.length === 100 && <p className="text-xs text-ink-faint">Showing the latest 100 responses.</p>}
      </div>
    </>
  );
}
