"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/Spinner";
import { supabase } from "@/lib/supabase";

interface AuthErrors {
  email?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COPY = {
  signup: {
    heading: "Sign up",
    subtitle: "Create an account using your email address and password.",
    passwordPlaceholder: "At least 6 characters",
    passwordHint: "Use at least 6 characters.",
    passwordAutoComplete: "new-password",
    submitLabel: "Sign up",
    submittingLabel: "Signing up...",
    switchPrompt: "Already have an account?",
    switchLabel: "Sign in",
    switchHref: "/signin",
  },
  signin: {
    heading: "Sign in",
    subtitle: "Enter your email address and password to continue.",
    passwordPlaceholder: "Enter your password",
    passwordHint: null,
    passwordAutoComplete: "current-password",
    submitLabel: "Sign in",
    submittingLabel: "Signing in...",
    switchPrompt: "Need an account?",
    switchLabel: "Sign up",
    switchHref: "/signup",
  },
} as const;

function validateAuth(
  email: string,
  password: string,
  mode: "signup" | "signin",
): AuthErrors {
  const errors: AuthErrors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = "Enter your email address.";
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "Enter a valid email address.";
  }

  if (!password) {
    errors.password = "Enter your password.";
  } else if (mode === "signup" && password.length < 6) {
    errors.password = "Use at least 6 characters for your password.";
  }

  return errors;
}

export function AuthForm({ mode }: { mode: "signup" | "signin" }) {
  const copy = COPY[mode];
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<AuthErrors>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // Redirect already signed-in users straight to the submission form.
  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!active) return;
        if (session) {
          router.replace("/form");
          return;
        }
        setIsCheckingSession(false);
      })
      .catch(() => {
        if (active) {
          setIsCheckingSession(false);
        }
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setAuthError(null);
    setConfirmationMessage(null);

    const validationErrors = validateAuth(email, password, mode);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      if (validationErrors.email) {
        emailRef.current?.focus();
      } else if (validationErrors.password) {
        passwordRef.current?.focus();
      }
      return;
    }

    setIsSubmitting(true);

    try {
      const trimmedEmail = email.trim();

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setAuthError(error.message);
          return;
        }
        // When Supabase email confirmation is enabled, signUp succeeds without a session.
        if (!data.session) {
          setConfirmationMessage("Check your email to confirm your account");
          setErrors({});
          setPassword("");
          return;
        }
        setPassword("");
        router.replace("/");
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (error) {
        setAuthError(error.message);
        return;
      }
      // Clear password from component state so it isn't retained if Next.js caches the route.
      setPassword("");
      router.replace("/form");
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim()
          ? error.message
          : "Could not reach the authentication service.";
      setAuthError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isCheckingSession) {
    return null;
  }

  return (
    <div className="w-full max-w-[440px] space-y-5">
      {/* noValidate disables browser tooltip popups so accessible inline errors control UX */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-[#EAEAE6] bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_12px_32px_-12px_rgba(0,0,0,0.05)] sm:p-9"
      >
        <div className="border-b border-[#EEEEEC] pb-5">
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111214]">
            {copy.heading}
          </h1>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[#6B6E75]">
            {copy.subtitle}
          </p>
        </div>

        <div className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="auth-email"
              className="block text-[13.5px] font-medium text-[#18191B]"
            >
              Email
            </label>
            <input
              ref={emailRef}
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              disabled={isSubmitting}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errors.email) {
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              placeholder="name@company.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "auth-email-error" : undefined}
              className={`mt-1.5 block h-[42px] w-full rounded-[10px] border bg-white px-3.5 text-[14px] text-[#111214] placeholder:text-[#9CA0A8] transition-[border-color,box-shadow] duration-150 ease-out focus:outline-none disabled:bg-[#F7F6F2] disabled:text-[#6B6E75] ${
                errors.email
                  ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-[3px] focus:ring-[#DC2626]/10"
                  : "border-[#E2E2DE] hover:border-[#C9C9C3] focus:border-[#111214] focus:ring-[3px] focus:ring-[#111214]/[0.07]"
              }`}
            />
            {errors.email && (
              <p
                id="auth-email-error"
                role="alert"
                className="receipt-enter mt-1.5 text-xs font-medium text-[#DC2626]"
              >
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-[13.5px] font-medium text-[#18191B]"
            >
              Password
            </label>
            <input
              ref={passwordRef}
              id="auth-password"
              name="password"
              type="password"
              autoComplete={copy.passwordAutoComplete}
              disabled={isSubmitting}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errors.password) {
                  setErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
              placeholder={copy.passwordPlaceholder}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password
                  ? "auth-password-error"
                  : copy.passwordHint
                    ? "auth-password-hint"
                    : undefined
              }
              className={`mt-1.5 block h-[42px] w-full rounded-[10px] border bg-white px-3.5 text-[14px] text-[#111214] placeholder:text-[#9CA0A8] transition-[border-color,box-shadow] duration-150 ease-out focus:outline-none disabled:bg-[#F7F6F2] disabled:text-[#6B6E75] ${
                errors.password
                  ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-[3px] focus:ring-[#DC2626]/10"
                  : "border-[#E2E2DE] hover:border-[#C9C9C3] focus:border-[#111214] focus:ring-[3px] focus:ring-[#111214]/[0.07]"
              }`}
            />
            {errors.password ? (
              <p
                id="auth-password-error"
                role="alert"
                className="receipt-enter mt-1.5 text-xs font-medium text-[#DC2626]"
              >
                {errors.password}
              </p>
            ) : copy.passwordHint ? (
              <p
                id="auth-password-hint"
                className="mt-1.5 text-[12px] text-[#7A7D85]"
              >
                {copy.passwordHint}
              </p>
            ) : null}
          </div>

          {authError && (
            <div
              role="alert"
              className="receipt-enter rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#991B1B]"
            >
              <p className="font-medium">{authError}</p>
            </div>
          )}

          {confirmationMessage && (
            <div
              role="status"
              aria-live="polite"
              className="receipt-enter rounded-[10px] border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13px] text-[#166534]"
            >
              <p className="font-medium">{confirmationMessage}</p>
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#111214] px-5 text-[14px] font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all duration-150 ease-out hover:bg-[#232529] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111214] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isSubmitting && <Spinner />}
              {isSubmitting ? copy.submittingLabel : copy.submitLabel}
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-[13px] text-[#6B6E75]">
          {copy.switchPrompt}{" "}
          <Link
            href={copy.switchHref}
            className="font-medium text-[#111214] underline-offset-4 hover:underline"
          >
            {copy.switchLabel}
          </Link>
        </p>
      </form>
    </div>
  );
}
