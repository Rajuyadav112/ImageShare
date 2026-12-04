import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase";

function generateOAuthState(): string {
  const bytes = new Uint8Array(16);
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `direct_google_${hex}`;
}

/**
 * Starts Google OAuth directly on ImageShare's own domain (www.getimageshare.com/auth/callback)
 * so Google's sign-in screen shows "ImageShare" instead of supabase.co.
 * Gracefully falls back to Supabase OAuth if direct keys are not yet set on the backend.
 */
export async function startGoogleAuth(): Promise<void> {
  if (typeof window === "undefined") return;

  const redirectUri = `${window.location.origin}/auth/callback`;

  try {
    const cfg = await api.getGoogleAuthConfig();
    if (cfg.direct_oauth_enabled && cfg.client_id) {
      const state = generateOAuthState();
      try {
        sessionStorage.setItem("google_oauth_state", state);
      } catch {}

      const params = new URLSearchParams({
        client_id: cfg.client_id,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: "openid email profile",
        state,
        prompt: "select_account",
      });

      window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
      return;
    }
  } catch {
    // Fall through to Supabase fallback if config endpoint is unreachable
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: redirectUri },
  });
  if (error) throw error;
}
