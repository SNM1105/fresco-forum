import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { POST_SELECT, getViewer, getVotes } from "@/lib/post-queries";
import PostCard from "@/components/PostCard";

const SORTS = { new: ["created_at", "Latest"], popular: ["vote_score", "Popular"], discussed: ["comment_count", "Most discussed"] };
const SPACES = { all: "All activity", art: "The Studio", commons: "The Commons" };

export default async function FeedPage({ searchParams }) {
  const supabase = createClient();
  const sortKey = Object.hasOwn(SORTS, searchParams?.sort) ? searchParams.sort : "new";
  const space = Object.hasOwn(SPACES, searchParams?.space) ? searchParams.space : "all";
  const category = typeof searchParams?.category === "string" ? searchParams.category : "";
  let query = supabase.from("posts").select(POST_SELECT.replace("categories (", "categories!inner ("))
    .eq("status", "published").order(SORTS[sortKey][0], { ascending: false })
    .order("id", { ascending: false }).limit(30);
  if (category) query = query.eq("category_key", category);
  else if (space === "art") query = query.eq("categories.category_group", "art");
  else if (space === "commons") query = query.in("categories.category_group", ["life", "politics"]);

  const [user, { data: posts, error }] = await Promise.all([getViewer(), query]);
  const votes = await getVotes(supabase, user?.id, posts);
  function href(nextSpace, sort, cat = "") {
    const params = new URLSearchParams({ space: nextSpace, sort });
    if (cat) params.set("category", cat);
    return `/feed?${params}`;
  }

  return (
    <div className="flex-1 min-w-0">
      <header className="mb-6 border-b border-line pb-5">
        <div className="flex justify-between items-start gap-3">
          <div>
            <h1 className="font-logo text-4xl sm:text-5xl text-ink">{category ? posts?.[0]?.categories?.label || category : SPACES[space]}</h1>
            <p className="text-sm text-ink-soft mt-1">{space === "art" ? "Original work from student creators." : space === "commons" ? "Campus issues, politics and student conversations." : "A space to create, connect and talk."}</p>
          </div>
          <Link href="/create" className="shrink-0 px-4 py-2.5 rounded text-sm bg-ink text-plaster font-semibold">Share something</Link>
        </div>
        <nav aria-label="Spaces" className="flex gap-4 sm:gap-6 mt-6 overflow-x-auto">
          {Object.entries(SPACES).map(([key, label]) => <Link key={key} href={href(key, sortKey)} aria-current={!category && key === space ? "page" : undefined} className={`whitespace-nowrap text-sm font-semibold pb-2 border-b-2 ${!category && key === space ? "border-sienna text-ink" : "border-transparent text-ink-soft"}`}>{label}</Link>)}
        </nav>
      </header>
      {searchParams?.submitted === "pending" && <p role="status" className="mb-4 p-3 bg-lapis-tint text-lapis text-sm">Your post was submitted for moderation.</p>}
      <div className="flex gap-2 mb-5 flex-wrap">
        {Object.entries(SORTS).map(([key, [, label]]) => <Link key={key} href={href(space, key, category)} className={`text-xs px-3 py-1.5 rounded-full border ${key === sortKey ? "bg-ink text-plaster border-ink" : "border-line text-ink-soft"}`}>{label}</Link>)}
      </div>
      {error ? <p role="alert" className="text-sienna-deep">Couldn't load the feed. Try refreshing.</p> : (
        <div className={space === "art" && !category ? "grid sm:grid-cols-2 xl:grid-cols-3 gap-4 items-start" : "flex flex-col gap-4 max-w-3xl"}>
          {posts?.map(post => <PostCard key={post.id} post={post} currentUserVote={votes[post.id] || 0} currentUserId={user?.id} />)}
          {posts?.length === 0 && <p className="text-sm text-ink-faint py-12">Nothing here yet. <Link href="/create" className="underline">Share the first post.</Link></p>}
        </div>
      )}
    </div>
  );
}
