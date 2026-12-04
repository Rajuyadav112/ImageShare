"use client";
import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { api } from "@/lib/api";
import { consumePostAuthRedirect } from "@/lib/pendingAsset";
import BrandLogo from "@/components/BrandLogo";

export default function AuthCallbackPage() {
  const [statusText, setStatusText] = useState("Completing Google sign-in...");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const completeGoogleSignIn = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const oauthError = params.get("error");
        if (oauthError) {
          throw new Error(
            oauthError === "access_denied"
              ? "Google sign-in was cancelled."
              : `Google sign-in error: ${oauthError}`
          );
        }

        const code = params.get("code");
        const state = params.get("state") || "";

        // Direct Google OAuth 2.0 callback (shows ImageShare / getimageshare.com)
        if (code && state.startsWith("direct_google_")) {
          try {
            const savedState = sessionStorage.getItem("google_oauth_state");
            sessionStorage.removeItem("google_oauth_state");
            if (savedState && savedState !== state) {
              throw new Error("Security state mismatch. Please try signing in again.");
            }
          } catch (stateErr) {
            if (stateErr instanceof Error && stateErr.message.includes("Security state")) {
              throw stateErr;
            }
          }

          setStatusText("Verifying your Google account...");
          const redirectUri = `${window.location.origin}/auth/callback`;
          await api.googleExchangeCode(code, redirectUri);

          if (!cancelled) {
            window.location.href = consumePostAuthRedirect("/dashboard");
          }
          return;
        }

        // Legacy Supabase OAuth fallback (active only until direct Google keys are set)
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;

        let user = data.session?.user;

        // If session is still exchanging from hash/code, listen briefly
        if (!user) {
          const { data: userData, error: userError } = await supabase.auth.getUser();
          if (userError) throw userError;
          user = userData.user;
        }

        if (!user || !user.email) {
          throw new Error("Could not retrieve Google account details. Please try again.");
        }

        const fullName =
          (user.user_metadata?.full_name as string) ||
          (user.user_metadata?.name as string) ||
          user.email.split("@")[0];

        setStatusText("Syncing your ImageShare account...");
        await api.googleSync(user.email, fullName, user.id);

        if (!cancelled) {
          window.location.href = consumePostAuthRedirect("/dashboard");
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "Google authentication failed.";
          setError(message);
        }
      }
    };

    completeGoogleSignIn();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm flex flex-col items-center gap-4">
        <BrandLogo size="lg" />
        {error ? (
          <>
            <h1 className="text-lg font-bold text-slate-900">Sign-in Failed</h1>
            <p className="text-sm text-rose-600">{error}</p>
            <a href="/login" className="btn-primary px-5 py-2.5 mt-2">
              Back to Login
            </a>
          </>
        ) : (
          <>
            <h1 className="text-lg font-bold text-slate-900">{statusText}</h1>
            <div className="w-7 h-7 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </>
        )}
      </div>
    </div>
  );
}
