import { storageUrl, isVideo } from "@/lib/media";

export default function PostMedia({ path, title, detail = false }) {
  if (!path) return null;
  const url = storageUrl("post-media", path);
  const classes = detail ? "w-full max-h-[75vh] object-contain bg-ink" : "w-full max-h-[420px] object-contain bg-plaster-deep";
  return isVideo(path) ? (
    <video src={url} controls preload="metadata" className={classes} aria-label={title} />
  ) : (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img src={url} alt={title} className={classes} loading={detail ? "eager" : "lazy"} decoding="async" />
  );
}
