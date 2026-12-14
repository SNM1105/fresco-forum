export function storageUrl(bucket, path) {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
}
export function isVideo(path) {
  return /\.mp4$/i.test(path || "");
}
