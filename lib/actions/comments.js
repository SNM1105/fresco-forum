"use server";

import { createClient } from "@/lib/supabase/server";

export async function createComment(postId, body, parentId = null) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You need to sign in to comment." };
  }

  if (!body || body.trim().length < 1) {
    return { error: "Comment can't be empty." };
  }

  if (body.length > 5000) {
    return { error: "Comment is too long (max 5000 characters)." };
  }

  const { data, error } = await supabase
    .from("comments")
    .insert({
      post_id: postId,
      author_id: user.id,
      parent_id: parentId,
      body: body.trim(),
    })
    .select("id")
    .single();

  if (error) {
    return { error: error.message };
  }

  return { success: true, comment: data };
}

export async function deleteComment(commentId) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You need to sign in." };
  }

  // Check if user is the author or a moderator
  const { data: comment, error: fetchError } = await supabase
    .from("comments")
    .select("author_id, post_id")
    .eq("id", commentId)
    .single();

  if (fetchError || !comment) {
    return { error: "Comment not found." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("account_type")
    .eq("id", user.id)
    .single();

  const isMod = profile?.account_type === "moderator" || profile?.account_type === "admin";
  const isAuthor = comment.author_id === user.id;

  if (!isAuthor && !isMod) {
    return { error: "You can't delete this comment." };
  }

  // Update comment status to 'removed' instead of hard delete
  const { error } = await supabase
    .from("comments")
    .update({ status: "removed" })
    .eq("id", commentId);

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}
