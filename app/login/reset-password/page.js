
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [supabase] = useState(() => createClient());
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function checkSession() {
      try {
        const { data, error } = await supabase.auth.getUser();
        setAuthorized(!!data.user && !error);
      } catch {
        setAuthorized(false);
      } finally {
        setChecking(false);
      }
    }

    checkSession();
  }, [supabase]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!authorized) return;

    if (password.length < 12) {
      setError("Your password must contain at least 12 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        setError(error.message);
        return;
      }

      await supabase.auth.signOut({ scope: "global" });

      router.replace("/login?reset=success");
      router.refresh();
    } catch {
      setError("Unable to reset your password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-plaster px-4">
      <div className="w-full max-w-sm">

        <h1 className="text-3xl font-bold text-center mb-8">
          Screw <span className="text-sienna">Your Slop</span>
        </h1>

        <div className="bg-card border border-line rounded-lg p-6">

          <h2 className="text-xl font-bold mb-4">
            Create a new password
          </h2>

          {checking ? (
            <p className="text-sm">Verifying your reset link...</p>
          ) : !authorized ? (
            <>
              <p className="text-sm text-sienna-deep">
                Your reset link is invalid or has expired.
              </p>

              <Link
                href="/forgot-password"
                className="block mt-4 text-lapis text-sm"
              >
                Request a new reset link
              </Link>
            </>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-3"
            >

              <input
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                placeholder="New password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="border border-line rounded-md px-3 py-3 bg-transparent"
              />

              <input
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="border border-line rounded-md px-3 py-3 bg-transparent"
              />

              <p className="text-xs text-ink-soft">
                Use at least 12 characters.
              </p>

              {error && (
                <p className="text-sm text-sienna-deep">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="bg-sienna text-white font-bold py-3 rounded-md disabled:opacity-50"
              >
                {loading ? "Updating..." : "Reset password"}
              </button>

            </form>
          )}

        </div>
      </div>
    </main>
  );
}
