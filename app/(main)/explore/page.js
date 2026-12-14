import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { POST_SELECT, getViewer, getVotes } from "@/lib/post-queries";
import PostCard from "@/components/PostCard";
import PostMedia from "@/components/PostMedia";

export default async function ExplorePage({ searchParams }) {
  const supabase = createClient();
  const q = typeof searchParams?.q === "string" ? searchParams.q.trim().slice(0, 200) : "";
  let query = supabase.from("posts").select(POST_SELECT.replace("categories (", "categories!inner ("))
    .eq("status", "published").order("created_at", { ascending: false }).limit(q ? 30 : 12);
  if (q) {
    // Quote and escape the filter value for PostgREST's filter grammar.
    const pattern = `"%${q.replace(/[\\"]/g, "\\$&")}%"`;
    query = query.or(`title.ilike.${pattern},body.ilike.${pattern}`);
  } else query = query.eq("categories.category_group", "art").not("image_path", "is", null);
  const [user, { data: posts, error }] = await Promise.all([q ? getViewer() : null, query]);
  const votes = q ? await getVotes(supabase, user?.id, posts) : {};
  return (
    <div className="flex-1 min-w-0">
      <h1 className="font-logo text-4xl mb-2">{q ? "Search results" : "Explore the gallery"}</h1>
      <p className="text-sm mb-6 text-ink-soft">{q ? `Results for “${q}”` : "Fresh work from student studios."}</p>
      {error && <p role="alert" className="text-sienna-deep">Couldn't load results. Try again.</p>}
      {!error && posts?.length === 0 && <p className="text-ink-faint text-sm">Nothing found.</p>}
      {q ? <div className="flex flex-col gap-4 max-w-3xl">{posts?.map(post => <PostCard key={post.id} post={post} currentUserId={user?.id} currentUserVote={votes[post.id] || 0} />)}</div> :
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {posts?.map(post => <article key={post.id} className="bg-card border border-line rounded-md overflow-hidden">
            <PostMedia path={post.image_path} title={post.title} />
            <div className="p-3"><Link href={`/post/${post.id}`} className="font-semibold hover:underline">{post.title}</Link>
              <p className="text-xs text-ink-soft">{post.profiles?.display_name || post.profiles?.username}</p></div>
          </article>)}
        </div>}
    </div>
  );
}
