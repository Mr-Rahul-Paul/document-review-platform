"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { Spinner } from "@/components/Spinner";
import { StatusBadge } from "@/components/StatusBadge";
import { SubmissionReceipt } from "@/components/SubmissionReceipt";
import { formatTime } from "@/lib/date";
import {
  ApiError,
  buildSubmissionPayload,
  createIdempotencyKey,
  DOCUMENT_CATEGORIES,
  getSubmissionErrorMessage,
  submitDocument,
  validateFormFields,
  type DocumentCategory,
  type FormValidationErrors,
  type SubmissionRecord,
  type SubmitResult,
} from "@/lib/submissions";
import { supabase } from "@/lib/supabase";
import { useProtectedSession } from "@/lib/useProtectedSession";

const HEADER_ACTION_CLASS =
  "rounded-[8px] border border-[#E2E2DE] bg-white px-3 py-1.5 text-xs font-medium text-[#6B6E75] transition-colors hover:border-[#C9C9C3] hover:text-[#111214] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111214] disabled:cursor-not-allowed disabled:opacity-65";

export function DocumentSubmissionForm() {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DocumentCategory | "">("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");

  // One UUID per submission attempt; reused on retries and rotated only after success.
  const idempotencyKeyRef = useRef("");

  const [fieldErrors, setFieldErrors] = useState<FormValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [latestResult, setLatestResult] = useState<SubmitResult | null>(null);
  const [sessionRecords, setSessionRecords] = useState<SubmissionRecord[]>([]);

  const titleInputRef = useRef<HTMLInputElement>(null);
  const firstCategoryRef = useRef<HTMLInputElement>(null);

  const resetUserState = useCallback(() => {
    setTitle("");
    setCategory("");
    setReferenceNumber("");
    setNotes("");
    setFieldErrors({});
    setSubmitError(null);
    setLatestResult(null);
    setSessionRecords([]);
    idempotencyKeyRef.current = createIdempotencyKey();
  }, []);

  const { isCheckingSession, isSigningOut, signOut } = useProtectedSession({
    onSessionReset: resetUserState,
  });

  // Mint the initial key on the client after mount to avoid SSR hydration mismatches.
  useEffect(() => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createIdempotencyKey();
    }
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);

    const validationErrors = validateFormFields({ title, category });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      if (validationErrors.title) {
        titleInputRef.current?.focus();
      } else if (validationErrors.category) {
        firstCategoryRef.current?.focus();
      }
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createIdempotencyKey();
    }

    const payload = buildSubmissionPayload({
      title,
      category: category as DocumentCategory,
      referenceNumber,
      notes,
      idempotencyKey: idempotencyKeyRef.current,
    });

    setIsSubmitting(true);

    try {
      // Read the latest session right before submitting so token refreshes are included.
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        await signOut();
        return;
      }

      const result = await submitDocument(payload, session.access_token);
      setLatestResult(result);

      // Deduplicate by record ID so idempotent retries never add duplicate rows.
      setSessionRecords((prev) => {
        const withoutDuplicate = prev.filter(
          (item) => item.id !== result.record.id,
        );
        return [result.record, ...withoutDuplicate];
      });

      // Reset form and rotate idempotency key so a subsequent new submission is distinct.
      setTitle("");
      setCategory("");
      setReferenceNumber("");
      setNotes("");
      setFieldErrors({});
      idempotencyKeyRef.current = createIdempotencyKey();
    } catch (error) {
      // Keep the fields and the same key, so a retry is recognised as the same attempt.
      // Except 409: the key was already used for different details (edited after a
      // timeout), so a fresh key makes the next submit a new submission.
      if (error instanceof ApiError && error.status === 409) {
        idempotencyKeyRef.current = createIdempotencyKey();
      }
      setSubmitError(getSubmissionErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isCheckingSession) {
    return null;
  }

  return (
    <div className="w-full max-w-[520px] space-y-5">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-[#EAEAE6] bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_12px_32px_-12px_rgba(0,0,0,0.05)] sm:p-9"
      >
        <div className="border-b border-[#EEEEEC] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111214]">
              Document submission
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <Link href="/profile" className={HEADER_ACTION_CLASS}>
                My submissions
              </Link>
              <button
                type="button"
                onClick={signOut}
                disabled={isSigningOut}
                className={HEADER_ACTION_CLASS}
              >
                {isSigningOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </div>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[#6B6E75]">
            Enter the document details below to record your submission and
            assign its review status.
          </p>
        </div>

        <div className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="doc-title"
              className="block text-[13.5px] font-medium text-[#18191B]"
            >
              Document title
            </label>
            <input
              ref={titleInputRef}
              id="doc-title"
              name="title"
              type="text"
              autoComplete="off"
              disabled={isSubmitting}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (fieldErrors.title) {
                  setFieldErrors((prev) => ({ ...prev, title: undefined }));
                }
              }}
              placeholder="Monthly expense report"
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={
                fieldErrors.title ? "doc-title-error" : undefined
              }
              className={`mt-1.5 block h-[42px] w-full rounded-[10px] border bg-white px-3.5 text-[14px] text-[#111214] placeholder:text-[#9CA0A8] transition-[border-color,box-shadow] duration-150 ease-out focus:outline-none disabled:bg-[#F7F6F2] disabled:text-[#6B6E75] ${
                fieldErrors.title
                  ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-[3px] focus:ring-[#DC2626]/10"
                  : "border-[#E2E2DE] hover:border-[#C9C9C3] focus:border-[#111214] focus:ring-[3px] focus:ring-[#111214]/[0.07]"
              }`}
            />
            {fieldErrors.title && (
              <p
                id="doc-title-error"
                role="alert"
                className="receipt-enter mt-1.5 text-xs font-medium text-[#DC2626]"
              >
                {fieldErrors.title}
              </p>
            )}
          </div>

          <fieldset
            aria-invalid={Boolean(fieldErrors.category)}
            aria-describedby={
              fieldErrors.category ? "doc-category-error" : undefined
            }
          >
            <legend className="block text-[13.5px] font-medium text-[#18191B]">
              Category
            </legend>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {DOCUMENT_CATEGORIES.map((option, index) => {
                const isSelected = category === option;
                return (
                  <label
                    key={option}
                    className={`relative flex h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border px-3 text-[13.5px] transition-all duration-150 ease-out active:scale-[0.985] has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-[#111214]/15 ${
                      isSubmitting ? "cursor-not-allowed opacity-70" : ""
                    } ${
                      isSelected
                        ? "border-[#111214] bg-white font-medium text-[#111214] ring-1 ring-[#111214] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                        : fieldErrors.category
                          ? "border-[#FCA5A5] bg-white text-[#6B6E75] hover:border-[#C9C9C3] hover:text-[#111214]"
                          : "border-[#E2E2DE] bg-white text-[#6B6E75] hover:border-[#C9C9C3] hover:bg-[#FAFAF9] hover:text-[#111214]"
                    }`}
                  >
                    <input
                      ref={index === 0 ? firstCategoryRef : undefined}
                      type="radio"
                      name="category"
                      value={option}
                      checked={isSelected}
                      disabled={isSubmitting}
                      onChange={() => {
                        setCategory(option);
                        if (fieldErrors.category) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            category: undefined,
                          }));
                        }
                      }}
                      className="sr-only"
                    />
                    <CategoryIcon category={option} selected={isSelected} />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
            {fieldErrors.category && (
              <p
                id="doc-category-error"
                role="alert"
                className="receipt-enter mt-1.5 text-xs font-medium text-[#DC2626]"
              >
                {fieldErrors.category}
              </p>
            )}
          </fieldset>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="doc-reference"
                className="block text-[13.5px] font-medium text-[#18191B]"
              >
                Reference number
              </label>
              <span className="text-[12.5px] text-[#8E9096]">Optional</span>
            </div>
            <input
              id="doc-reference"
              name="reference_number"
              type="text"
              autoComplete="off"
              disabled={isSubmitting}
              value={referenceNumber}
              onChange={(event) => setReferenceNumber(event.target.value)}
              placeholder="REF-1001"
              aria-describedby="doc-reference-hint"
              className="mt-1.5 block h-[42px] w-full rounded-[10px] border border-[#E2E2DE] bg-white px-3.5 text-[14px] text-[#111214] placeholder:text-[#9CA0A8] transition-[border-color,box-shadow] duration-150 ease-out hover:border-[#C9C9C3] focus:border-[#111214] focus:ring-[3px] focus:ring-[#111214]/[0.07] focus:outline-none disabled:bg-[#F7F6F2] disabled:text-[#6B6E75]"
            />
            <p
              id="doc-reference-hint"
              className="mt-1.5 text-[12px] text-[#7A7D85]"
            >
              Submissions without a reference number are saved with Incomplete
              status.
            </p>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="doc-notes"
                className="block text-[13.5px] font-medium text-[#18191B]"
              >
                Additional notes
              </label>
              <span className="text-[12.5px] text-[#8E9096]">Optional</span>
            </div>
            <textarea
              id="doc-notes"
              name="notes"
              rows={3}
              disabled={isSubmitting}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="December department expenses"
              className="mt-1.5 block w-full resize-y rounded-[10px] border border-[#E2E2DE] bg-white px-3.5 py-2.5 text-[14px] text-[#111214] placeholder:text-[#9CA0A8] transition-[border-color,box-shadow] duration-150 ease-out hover:border-[#C9C9C3] focus:border-[#111214] focus:ring-[3px] focus:ring-[#111214]/[0.07] focus:outline-none disabled:bg-[#F7F6F2] disabled:text-[#6B6E75]"
            />
          </div>

          {submitError && (
            <div
              role="alert"
              className="receipt-enter rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#991B1B]"
            >
              <p className="font-medium">{submitError}</p>
              <p className="mt-0.5 text-xs text-[#7F1D1D]">
                Your entries are kept intact so you can retry without creating a
                duplicate record.
              </p>
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#111214] px-5 text-[14px] font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all duration-150 ease-out hover:bg-[#232529] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111214] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isSubmitting && <Spinner />}
              {isSubmitting ? "Submitting document..." : "Submit document"}
            </button>
          </div>
        </div>
      </form>

      {latestResult && (
        <SubmissionReceipt
          result={latestResult}
          onDismiss={() => setLatestResult(null)}
        />
      )}

      {sessionRecords.length > 0 && (
        <section
          aria-labelledby="recent-submissions-heading"
          className="receipt-enter space-y-2.5"
        >
          <h2
            id="recent-submissions-heading"
            className="px-1 text-[13px] font-medium text-[#6B6E75]"
          >
            Submitted in this session
          </h2>
          <ul className="divide-y divide-[#EEEEEC] rounded-2xl border border-[#EAEAE6] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            {sessionRecords.map((record) => (
              <li
                key={record.id}
                className="flex items-center justify-between gap-3 px-5 py-3.5"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="truncate text-[13.5px] font-medium text-[#111214]">
                    {record.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-[#7A7D85]">
                    <span>{record.category}</span>
                    <span>
                      {record.reference_number
                        ? `Ref ${record.reference_number}`
                        : "No reference number"}
                    </span>
                    <span>{formatTime(record.created_at)}</span>
                  </div>
                </div>
                <StatusBadge status={record.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
