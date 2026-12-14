import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export const POST_SELECT = `id, author_id, title, body, image_path, status, vote_score,
  comment_count, created_at, categories ( key, label, category_group ),
  profiles ( username, display_name, avatar_url, avatar_position, avatar_scale, school, program )`;

export const getViewer = cache(async () => {
  const { data: { user } } = await createClient().auth.getUser();
  return user;
});

export async function getVotes(supabase, userId, posts, targetType = "post") {
  if (!userId || !posts?.length) return {};
  const { data } = await supabase.from("votes").select("target_id, value")
    .eq("user_id", userId).eq("target_type", targetType)
    .in("target_id", posts.map(({ id }) => id));
  return Object.fromEntries((data || []).map(({ target_id, value }) => [target_id, value]));
}
