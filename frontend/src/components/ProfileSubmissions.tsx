"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Spinner } from "@/components/Spinner";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/date";
import {
  ApiError,
  fetchSubmissions,
  getSubmissionErrorMessage,
  type SubmissionRecord,
} from "@/lib/submissions";
import { supabase } from "@/lib/supabase";
import { useProtectedSession } from "@/lib/useProtectedSession";

const BUTTON_CLASS =
  "rounded-[8px] border border-[#E2E2DE] bg-white px-3 py-1.5 text-xs font-medium text-[#6B6E75] transition-colors hover:border-[#C9C9C3] hover:text-[#111214] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111214] disabled:cursor-not-allowed disabled:opacity-65";

export function ProfileSubmissions() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [attempt, setAttempt] = useState(0); // bumped by "Try again" to reload

  const resetUserState = useCallback(() => {
    setSubmissions([]);
    setError(null);
    setIsLoading(true);
  }, []);

  const { isCheckingSession, isSigningOut, activationCount, signOut } =
    useProtectedSession({ onSessionReset: resetUserState });

  // Fetch the active user's submissions on mount, on retry, and when Next.js
  // re-activates this route after submitting a new document on /form.
  useEffect(() => {
    if (activationCount === 0) return;

    let cancelled = false;

    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (cancelled || !session) return;

      setIsLoading(true);
      setError(null);

      try {
        const records = await fetchSubmissions(session.access_token);
        if (!cancelled) {
          setSubmissions(records);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          // Session expired or token was rejected; clear auth state and send back to sign in.
          await signOut();
          return;
        }
        setError(getSubmissionErrorMessage(err));
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [activationCount, attempt, signOut]);

  function handleRetry() {
    if (isLoading) return;
    setIsLoading(true);
    setError(null);
    setAttempt((n) => n + 1);
  }

  if (isCheckingSession) {
    return null;
  }

  return (
    <div className="w-full max-w-[560px]">
      <section className="rounded-2xl border border-[#EAEAE6] bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_12px_32px_-12px_rgba(0,0,0,0.05)] sm:p-9">
        <div className="border-b border-[#EEEEEC] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111214]">
              My submissions
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <Link href="/form" className={BUTTON_CLASS}>
                New submission
              </Link>
              <button
                type="button"
                onClick={signOut}
                disabled={isSigningOut}
                className={BUTTON_CLASS}
              >
                {isSigningOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </div>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[#6B6E75]">
            Your submitted documents and their review status.
          </p>
        </div>

        <div className="mt-6">
          {isLoading ? (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center justify-center gap-2.5 py-10 text-[13.5px] text-[#6B6E75]"
            >
              <Spinner className="h-4 w-4 text-[#111214]" />
              <span>Loading submissions...</span>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="receipt-enter rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-4 text-[13px] text-[#991B1B]"
            >
              <p className="font-medium">{error}</p>
              <button
                type="button"
                onClick={handleRetry}
                className={`${BUTTON_CLASS} mt-3`}
              >
                Try again
              </button>
            </div>
          ) : submissions.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[#E2E2DE] bg-[#FAFAF9] px-6 py-10 text-center">
              <p className="text-[14px] font-medium text-[#111214]">
                No submissions yet
              </p>
              <p className="mt-1 text-[13px] text-[#6B6E75]">
                Submit your first document to see its review status here.
              </p>
              <Link href="/form" className={`${BUTTON_CLASS} mt-4 inline-block`}>
                New submission
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#EEEEEC] rounded-xl border border-[#EAEAE6]">
              {submissions.map((record) => (
                <li
                  key={record.id}
                  className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-[14px] font-medium text-[#111214]">
                      {record.title}
                    </p>
                    <p className="text-xs text-[#7A7D85]">
                      {record.category} · Ref: {record.reference_number || "—"} ·{" "}
                      {formatDateTime(record.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={record.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
