
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { reviewPoliticalPost } from "@/lib/actions/moderation";

const criteria = [
  "No harassment or personal attacks",
  "Factual claims have appropriate supporting evidence",
  "No private personal information",
  "Complies with community guidelines",
];

export default function ModQueue({
  pendingPosts = [],
  history = [],
  reports = [],
  viewerId,
}) {
  const router = useRouter();

  const [tab, setTab] = useState("Queue");
  const [selected, setSelected] = useState(null);
  const [checks, setChecks] = useState(
    [false, false, false, false]
  );
  const [reason, setReason] = useState("");
  const [evidence, setEvidence] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const post =
    pendingPosts.find((p) => p.id === selected)
    || pendingPosts[0];

  const ownPost = post?.author_id === viewerId;

  const disabled =
    busy || ownPost || reason.trim().length < 10;

  function reset(id = null) {
    setSelected(id);
    setChecks([false, false, false, false]);
    setReason("");
    setEvidence("");
    setMessage("");
  }

  async function decide(action) {
    if (!post || disabled) return;

    if (
      action === "approve_post" &&
      (!checks.every(Boolean) ||
        (post.image_path && !post.mediaUrl))
    ) return;

    setBusy(true);
    setMessage("");

    try {
      const result = await reviewPoliticalPost({
        postId: post.id,
        action,
        reason,
        evidenceUrl: evidence,
        checks,
      });

      if (result.error) {
        setMessage(result.error);
        return;
      }

      reset();
      setMessage("Moderation decision saved.");
      router.refresh();

    } catch {
      setMessage("Unable to save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">

      {/* DASHBOARD STATISTICS */}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          ["Pending submissions", pendingPosts.length],
          ["Open reports", reports.filter(
            (r) => r.status === "open"
          ).length],
          ["Recent decisions", history.length],
        ].map(([label, count]) => (
          <div
            key={label}
            className="bg-card border border-line rounded-lg p-5"
          >
            <p className="text-sm text-ink-soft">
              {label}
            </p>

            <p className="text-4xl font-bold mt-2">
              {count}
            </p>
          </div>
        ))}
      </div>

      {/* NAVIGATION */}

      <nav className="flex gap-4 border-b border-line">
        {["Queue", "Reports", "History"].map((name) => (
          <button
            key={name}
            disabled={busy}
            onClick={() => {
              setTab(name);
              reset();
            }}
            className={`px-4 py-3 font-semibold ${
              tab === name
                ? "border-b-2 border-lapis text-lapis"
                : "text-ink-soft"
            }`}
          >
            {name}
          </button>
        ))}
      </nav>

      {message && (
        <p
          role="status"
          className="bg-card border border-line rounded p-4"
        >
          {message}
        </p>
      )}

      {/* MODERATION HISTORY */}

      
{tab === "Reports" ? (
  <section className="space-y-4">

    <h2 className="text-xl font-bold">
      Student reports
    </h2>

    {reports.length === 0 && (
      <div className="bg-card border border-line rounded-lg p-6">
        <p>No reports have been submitted.</p>
      </div>
    )}

    {reports.map((report) => (
      <article
        key={report.id}
        className="bg-card border border-line rounded-lg p-5"
      >
        <div className="flex justify-between items-center gap-3">

          <span className="text-xs uppercase tracking-wider font-bold">
            {report.target_type} report
          </span>

          <span
            className={`text-xs font-bold px-3 py-1 rounded-full ${
              report.status === "open"
                ? "bg-sienna-tint text-sienna-deep"
                : "bg-plaster text-ink-soft"
            }`}
          >
            {report.status}
          </span>

        </div>

        <p className="text-xs text-ink-soft mt-2">
          Reported by @{report.profiles?.username || "unknown"}
          {" · "}
          {new Date(report.created_at).toLocaleString()}
        </p>

        <p className="mt-4 whitespace-pre-wrap break-words">
          {report.reason}
        </p>

        <p className="font-mono text-xs text-ink-soft mt-4 break-all">
          Target: {report.target_id}
        </p>

      </article>
    ))}

  </section>
) : tab === "History" ? (

        <div className="space-y-3">
          {history.length === 0 && (
            <p>No moderation decisions yet.</p>
          )}

          {history.map((item) => (
            <article
              key={item.id}
              className="bg-card border border-line rounded-lg p-5"
            >
              <p className="font-bold capitalize">
                {item.action.replaceAll("_", " ")}
              </p>

              <p className="text-xs text-ink-soft mt-1">
                @{item.profiles?.username}
                {" · "}
                {new Date(item.created_at).toLocaleString()}
              </p>

              <p className="mt-3 whitespace-pre-wrap">
                {item.reason}
              </p>

              {item.evidence_url && (
                <p className="text-xs mt-2 break-all">
                  Evidence: {item.evidence_url}
                </p>
              )}
            </article>
          ))}
        </div>
      ) : (

        /* REVIEW QUEUE */

        <div className="grid md:grid-cols-[1fr_2fr] gap-5">

          {/* LEFT SIDEBAR */}

          <aside className="space-y-3">
            <h2 className="font-bold">
              Pending submissions
            </h2>

            {pendingPosts.length === 0 && (
              <div className="bg-card border border-line rounded-lg p-5">
                <p className="font-semibold">
                  You're all caught up.
                </p>
                <p className="text-sm text-ink-soft mt-1">
                  No posts are awaiting review.
                </p>
              </div>
            )}

            {pendingPosts.map((item) => (
              <button
                key={item.id}
                disabled={busy}
                onClick={() => reset(item.id)}
                className={`w-full text-left p-4 border rounded-lg bg-card ${
                  post?.id === item.id
                    ? "border-lapis"
                    : "border-line"
                }`}
              >
                <p className="text-xs uppercase text-sienna-deep">
                  {item.category_key}
                </p>

                <p className="font-bold mt-2 line-clamp-2">
                  {item.title}
                </p>

                <p className="text-xs text-ink-soft mt-2">
                  @{item.profiles?.username}
                </p>
              </button>
            ))}
          </aside>

          {/* POST PREVIEW */}

          {post && (
            <article className="bg-card border border-line rounded-lg p-6 space-y-5 min-w-0">

              <span className="inline-block bg-sienna-tint text-sienna-deep text-xs font-bold px-3 py-1 rounded-full">
                Awaiting review
              </span>

              <h2 className="text-2xl font-bold break-words">
                {post.title}
              </h2>

              <p className="text-xs text-ink-soft">
                @{post.profiles?.username}
                {" · "}
                {new Date(post.created_at).toLocaleString()}
              </p>

              <p className="whitespace-pre-wrap break-words">
                {post.body}
              </p>

              {/* MEDIA PREVIEW */}

              {post.mediaUrl && (
                /\.mp4$/i.test(post.image_path) ? (
                  <video
                    controls
                    src={post.mediaUrl}
                    className="w-full max-h-96 rounded-lg"
                  />
                ) : (
                  <img
                    src={post.mediaUrl}
                    alt="Submitted attachment"
                    className="w-full max-h-96 object-contain rounded-lg"
                  />
                )
              )}

              {post.image_path && !post.mediaUrl && (
                <p className="text-sienna-deep text-sm">
                  Attachment unavailable. Do not approve
                  until it has been reviewed.
                </p>
              )}

              {/* REVIEW CHECKLIST */}

              <div className="border-t border-line pt-5">
                <h3 className="font-bold mb-4">
                  Review checklist
                </h3>

                <div className="space-y-3">
                  {criteria.map((criterion, index) => (
                    <label
                      key={criterion}
                      className="flex items-start gap-3 text-sm cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        disabled={busy}
                        checked={checks[index]}
                        onChange={(e) =>
                          setChecks((previous) =>
                            previous.map((value, i) =>
                              i === index
                                ? e.target.checked
                                : value
                            )
                          )
                        }
                        className="mt-1 accent-lapis"
                      />

                      {criterion}
                    </label>
                  ))}
                </div>
              </div>

              {/* MODERATION REASON */}

              <label className="block font-semibold text-sm">
                Moderation notes

                <textarea
                  value={reason}
                  disabled={busy}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={2000}
                  rows={4}
                  placeholder="Explain the rule or evidence behind your decision..."
                  className="block w-full mt-2 p-3 border border-line rounded-lg font-normal bg-plaster"
                />

                <span className="text-xs text-ink-soft font-normal">
                  {reason.trim().length} / 2000 characters
                  · Minimum 10
                </span>
              </label>

              {/* SUPPORTING EVIDENCE */}

              <label className="block font-semibold text-sm">
                Supporting source (optional)

                <input
                  value={evidence}
                  disabled={busy}
                  onChange={(e) => setEvidence(e.target.value)}
                  maxLength={2000}
                  placeholder="Source URL or reference"
                  className="block w-full mt-2 p-3 border border-line rounded-lg font-normal bg-plaster"
                />
              </label>

              {ownPost && (
                <p className="text-sm text-sienna-deep">
                  Another moderator must review your post.
                </p>
              )}

              {/* MODERATION BUTTONS */}

              <div className="flex flex-wrap gap-3">

                <button
                  disabled={
                    disabled ||
                    !checks.every(Boolean) ||
                    Boolean(post.image_path && !post.mediaUrl)
                  }
                  onClick={() => decide("approve_post")}
                  className="bg-lapis text-white font-bold px-5 py-3 rounded-lg disabled:opacity-40"
                >
                  Approve post
                </button>

                <button
                  disabled={disabled}
                  onClick={() => decide("request_changes")}
                  className="border border-line font-semibold px-5 py-3 rounded-lg disabled:opacity-40"
                >
                  Request changes
                </button>

                <button
                  disabled={disabled}
                  onClick={() => decide("delete_post")}
                  className="bg-sienna-tint text-sienna-deep font-bold px-5 py-3 rounded-lg disabled:opacity-40"
                >
                  Reject
                </button>

              </div>

              <p className="text-xs text-ink-soft">
                Requesting changes currently hides the post
                and records your reason. Author notifications
                and resubmission are not yet implemented.
              </p>

            </article>
          )}
        </div>
      )}
    </div>
  );
}
