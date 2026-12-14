import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { POST_SELECT, getViewer, getVotes } from "@/lib/post-queries";
import PostCard from "@/components/PostCard";
import CommentThread from "@/components/CommentThread";

export default async function PostDetail({ params }) {
  const supabase = createClient();
  const [user, { data: post, error }] = await Promise.all([
    getViewer(),
    supabase.from("posts").select(POST_SELECT).eq("id", params.id).eq("status", "published").maybeSingle(),
  ]);
  if (error) throw new Error("Couldn't load post.");
  if (!post) notFound();
  const [votes, { data: comments, error: commentError }] = await Promise.all([
    getVotes(supabase, user?.id, [post]),
    supabase.from("comments").select("id, author_id, body, created_at, vote_score, profiles ( username, display_name )")
      .eq("post_id", post.id).eq("status", "published").order("created_at", { ascending: false }).limit(100),
  ]);
  const commentVotes = await getVotes(supabase, user?.id, comments, "comment");
  return (
    <div className="flex-1 min-w-0 max-w-3xl">
      <Link href="/feed" className="text-sm text-ink-soft hover:underline inline-block mb-4">← Back to the commons</Link>
      <PostCard post={post} currentUserId={user?.id} currentUserVote={votes[post.id] || 0} detail />
      <section id="comments" className="mt-6 p-4 sm:p-6 rounded-md border border-line bg-card">
        <h2 className="font-display text-xl font-semibold mb-4">{post.categories?.category_group === "art" ? "Feedback" : "Conversation"} ({post.comment_count})</h2>
        {commentError ? <p role="alert" className="text-sienna-deep">Couldn't load comments.</p> :
          <CommentThread postId={post.id} comments={comments || []} votes={commentVotes} userId={user?.id} />}
      </section>
    </div>
  );
}
