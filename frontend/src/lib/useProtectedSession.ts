"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

interface UseProtectedSessionOptions {
  /** Called on sign-out or account switch so cached React state never leaks across users. */
  onSessionReset?: () => void;
}

/**
 * Guards client routes that require an authenticated Supabase session.
 *
 * Security note: redirecting here is for UX only. Real authorization is always
 * enforced by FastAPI verifying the Bearer JWT and Postgres RLS policies.
 */
export function useProtectedSession(options?: UseProtectedSessionOptions) {
  const router = useRouter();
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  // Incremented each time the route becomes active with a valid session so pages
  // preserved by Next.js cacheComponents (<Activity>) know when to refresh data.
  const [activationCount, setActivationCount] = useState(0);

  const lastUserIdRef = useRef<string | null>(null);
  const isSigningOutRef = useRef(false);
  const onResetRef = useRef(options?.onSessionReset);

  useEffect(() => {
    onResetRef.current = options?.onSessionReset;
  }, [options?.onSessionReset]);

  const clearAndRedirectToSignIn = useCallback(() => {
    lastUserIdRef.current = null;
    onResetRef.current?.();
    setIsCheckingSession(true);
    router.replace("/signin");
  }, [router]);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!active) return;
        isSigningOutRef.current = false;
        setIsSigningOut(false);

        if (!session) {
          clearAndRedirectToSignIn();
          return;
        }

        // Next.js cacheComponents (<Activity>) keeps visited routes mounted while hidden;
        // clear stale UI state if a different user signed in within the same tab.
        if (lastUserIdRef.current && lastUserIdRef.current !== session.user.id) {
          onResetRef.current?.();
        }
        lastUserIdRef.current = session.user.id;
        setIsCheckingSession(false);
        setActivationCount((n) => n + 1);
      })
      .catch(() => {
        if (active) {
          isSigningOutRef.current = false;
          setIsSigningOut(false);
          clearAndRedirectToSignIn();
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session) {
        clearAndRedirectToSignIn();
        return;
      }
      if (lastUserIdRef.current && lastUserIdRef.current !== session.user.id) {
        onResetRef.current?.();
      }
      lastUserIdRef.current = session.user.id;
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [clearAndRedirectToSignIn]);

  const signOut = useCallback(async () => {
    if (isSigningOutRef.current) return;
    isSigningOutRef.current = true;
    setIsSigningOut(true);
    try {
      await supabase.auth.signOut();
    } finally {
      isSigningOutRef.current = false;
      setIsSigningOut(false);
      clearAndRedirectToSignIn();
    }
  }, [clearAndRedirectToSignIn]);

  return { isCheckingSession, isSigningOut, activationCount, signOut };
}
