
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import ModQueue from "@/components/ModQueue";

export default async function AdminPage() {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/admin");

  const { data: allowed } = await supabase.rpc(
    "is_moderator",
    { check_id: user.id }
  );

  if (!allowed) redirect("/feed");

  const [posts, history, reports] = await Promise.all([
    supabase
      .from("posts")
      .select(`
        id,
        title,
        body,
        image_path,
        author_id,
        created_at,
        category_key,
        profiles(username)
      `)
      .eq("status", "pending_review")
      .order("created_at")
      .limit(100),

    supabase
      .from("mod_actions")
      .select(`
        id,
        action,
        target_type,
        target_id,
        reason,
        evidence_url,
        created_at,
        profiles(username)
      `)
      .order("created_at", { ascending: false })
      .limit(100),

    supabase
      .from("reports")
      .select(`
        id,
        target_type,
        target_id,
        reason,
        status,
        created_at,
        profiles(username)
      `)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  if (posts.error || history.error || reports.error) {
  throw new Error(
    posts.error?.message ||
    history.error?.message ||
    reports.error?.message
  );
}

  const pendingPosts = await Promise.all(
    posts.data.map(async (post) => {
      let mediaUrl = null;

      if (post.image_path) {
        const { data } = await supabase.storage
          .from("post-media")
          .createSignedUrl(post.image_path, 300);

        mediaUrl = data?.signedUrl || null;
      }

      return { ...post, mediaUrl };
    })
  );

  return (
    <main className="min-h-screen bg-plaster">
      <div className="max-w-6xl mx-auto px-4 py-8">

        <Link
          href="/feed"
          className="text-sm text-lapis"
        >
          ← Back to commons
        </Link>

        <p className="font-mono text-xs uppercase tracking-widest mt-8 text-sienna-deep">
          Trust & Safety / Staff Only
        </p>

        <h1 className="font-display text-4xl font-bold mt-2">
          Moderation Centre
        </h1>

        <p className="text-ink-soft mt-2 mb-8">
          Review submissions, enforce community
          guidelines and maintain a safe student community.
          Every decision is recorded.
        </p>

        <ModQueue
          pendingPosts={pendingPosts}
          history={history.data}
          reports={reports.data || []}
          viewerId={user.id}
        />

      </div>
    </main>
  );
}
