
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [supabase] = useState(() => createClient());
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );

      if (error) {
        setError("Unable to send reset email. Please try again later.");
      } else {
        setSent(true);
      }
    } catch {
      setError("Something went wrong. Please try again.");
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

          <h2 className="text-xl font-bold mb-2">
            Forgot your password?
          </h2>

          {sent ? (
            <div className="space-y-3">
              <p className="font-bold text-lapis">
                Check your inbox!
              </p>

              <p className="text-sm text-ink-soft">
                If an account exists with that email,
                you will receive a password reset link.
                Remember to check your spam folder.
              </p>
            </div>
          ) : (
            <>
              <p className="text-sm text-ink-soft mb-5">
                Enter your email address and we'll send
                you a link to reset your password.
              </p>

              <form
                onSubmit={handleSubmit}
                className="flex flex-col gap-3"
              >
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="Your school email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="border border-line rounded-md px-3 py-3 bg-transparent"
                />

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
                  {loading ? "Sending..." : "Send reset link"}
                </button>
              </form>
            </>
          )}

          <Link
            href="/login"
            className="block text-center text-sm text-lapis mt-5 hover:underline"
          >
            Back to login
          </Link>

        </div>
      </div>
    </main>
  );
}
