import Link from "next/link";
import { Avatar, CategoryLabel } from "./ui";
import PostMedia from "./PostMedia";
import PostActions, { VoteControls } from "./PostActions";

export default function PostCard({ post, currentUserVote = 0, currentUserId = null, detail = false }) {
  const category = post.categories;
  const author = post.profiles;
  const art = category?.category_group === "art";

  return (
    <article className={`overflow-hidden border border-line bg-card rounded-md flex flex-col ${art ? "border-t-[3px] border-t-sienna" : ""}`}>
      {art && post.image_path && <PostMedia path={post.image_path} title={post.title} detail={detail} />}
      <div className="p-4 sm:p-5 flex flex-col grow">
        <div className="flex items-center justify-between mb-2">
          <CategoryLabel group={category?.category_group} label={category?.label || "Post"} />
          {post.status === "pending_review" && <span className="font-mono text-[10px] text-lapis">AWAITING REVIEW</span>}
        </div>
        {detail ? <h1 className="font-display font-semibold text-3xl leading-snug mb-2">{post.title}</h1> :
          <Link href={`/post/${post.id}`} className="hover:underline"><h2 className="font-display font-semibold text-xl leading-snug mb-2">{post.title}</h2></Link>}
        {post.body && <p className={`text-sm leading-relaxed mb-3 text-ink-soft whitespace-pre-wrap break-words ${detail ? "" : "line-clamp-3"}`}>{post.body}</p>}
        {!art && post.image_path && <div className="mb-3"><PostMedia path={post.image_path} title={post.title} detail={detail} /></div>}
        {author && <Link href={`/profile/${author.username}`} className="flex items-center gap-2 mb-4 group">
          <Avatar name={author.display_name || author.username} url={author.avatar_url} program={author.program} position={author.avatar_position} scale={author.avatar_scale} size={28} />
          <span className="text-xs text-ink-soft"><span className="font-semibold group-hover:underline text-ink">{author.display_name || author.username}</span>{author.school ? ` · ${author.school}` : ""}</span>
        </Link>}
        <div className="mt-auto pt-3 border-t border-line flex items-center justify-between gap-3 flex-wrap">
          <VoteControls key={`${post.vote_score}-${currentUserVote}`} id={post.id} score={post.vote_score} vote={currentUserVote} signedIn={!!currentUserId} art={art} />
          <Link href={`/post/${post.id}${detail ? "#comments" : ""}`} className="text-xs font-medium text-ink-soft hover:underline">{post.comment_count} {art ? "responses" : "comments"}</Link>
          <PostActions id={post.id} ownPost={currentUserId === post.author_id} signedIn={!!currentUserId} detail={detail} />
        </div>
      </div>
    </article>
  );
}
