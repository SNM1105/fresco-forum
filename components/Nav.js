import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/post-queries";
import { Avatar } from "./ui";
import SignOutButton from "./SignOutButton";

export default async function Nav() {
  const supabase = createClient();
  const user = await getViewer();

  let profile = null;
  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("username, display_name, avatar_url, avatar_position, avatar_scale, program")
      .eq("id", user.id)
      .single();
    profile = data;
  }

  return (
    <header className="sticky top-0 z-30 bg-plaster border-b border-line">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-2 sm:gap-4 flex-wrap">
        <Link href="/feed" className="font-logo text-2xl tracking-wide text-ink">
          Screw <span className="text-sienna">Your Slop</span>
        </Link>

        <form action="/explore" className="flex order-last md:order-none items-center w-full md:w-auto md:flex-1 max-w-md mx-2">
          <input
            name="q"
            aria-label="Search posts"
            placeholder="Search posts…"
            className="w-full px-3 py-1.5 rounded-full text-sm bg-card border border-line outline-none"
          />
        </form>

        <nav className="flex items-center gap-1 ml-auto text-sm">
          <Link href="/feed?space=commons" className="px-3 py-1.5 rounded-full text-ink-soft hover:bg-card">Commons</Link>
          <Link href="/explore" className="px-3 py-1.5 rounded-full text-ink-soft hover:bg-card">Explore</Link>
          <Link href="/create" className="px-3 py-1.5 rounded-full text-ink-soft hover:bg-card">Post</Link>

          {profile ? (
            <>
              <Link href={`/profile/${profile.username}`}>
                <Avatar name={profile.display_name || profile.username} url={profile.avatar_url} program={profile.program} position={profile.avatar_position} scale={profile.avatar_scale} size={30} />
              </Link>
              <SignOutButton />
            </>
          ) : (
            <Link href="/login" className="px-3 py-1.5 rounded-full bg-ink text-plaster">Log in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
