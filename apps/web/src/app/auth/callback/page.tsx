"use client";
import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { api } from "@/lib/api";

export default function AuthCallbackPage() {
  const [statusText, setStatusText] = useState("Completing Google sign-in...");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const completeGoogleSignIn = async () => {
      try {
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
          window.location.href = "/dashboard";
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
        <div className="w-12 h-12 rounded-xl bg-blue-600 text-white font-bold text-2xl flex items-center justify-center">
          I
        </div>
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
