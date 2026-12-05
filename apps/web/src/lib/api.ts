function resolveApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (envUrl) {
    const normalized = envUrl.replace(/\/+$/, "");
    return normalized.endsWith("/api/v1") ? normalized : `${normalized}/api/v1`;
  }
  if (typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:8000/api/v1`;
  }
  return "http://localhost:8000/api/v1";
}

const API_BASE_URL = resolveApiBaseUrl();
const HEALTH_URL = API_BASE_URL.replace(/\/api\/v1$/, "/health");
let backendWarmupSent = false;

const getAuthHeaders = (contentType: string | null = "application/json") => {
  const headers: Record<string, string> = {};

  if (contentType) {
    headers["Content-Type"] = contentType;
  }

  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }
  return headers;
};

const handleApiError = async (res: Response, fallbackMessage: string) => {
  let message = fallbackMessage;
  try {
    const err = await res.json();
    message = err.error || err.detail || fallbackMessage;
  } catch {}
  const error = new Error(message) as Error & { status?: number };
  error.status = res.status;
  throw error;
};

export const api = {
  baseUrl: API_BASE_URL,

  warmUpBackend: () => {
    if (typeof window === "undefined" || backendWarmupSent) return;
    backendWarmupSent = true;
    fetch(HEALTH_URL, { method: "GET", cache: "no-store" }).catch(() => {});
  },

  login: async (email: string, password: string) => {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      await handleApiError(res, "Invalid email or password");
    }
    const data = await res.json();
    if (typeof window !== "undefined" && data.access_token) {
      localStorage.setItem("token", data.access_token);
    }
    return data;
  },

  signup: async (name: string, email: string, password: string, phone: string) => {
    const res = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, phone }),
    });
    if (!res.ok) {
      await handleApiError(res, "Signup failed");
    }
    return await res.json();
  },

  googleSync: async (email: string, name: string, id: string) => {
    const res = await fetch(`${API_BASE_URL}/auth/google-sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, name, id }),
    });
    if (!res.ok) {
      await handleApiError(res, "Google login sync failed");
    }
    const data = await res.json();
    if (typeof window !== "undefined" && data.access_token) {
      localStorage.setItem("token", data.access_token);
    }
    return data;
  },

  getGoogleAuthConfig: async (): Promise<{
    direct_oauth_enabled: boolean;
    client_id: string | null;
  }> => {
    const res = await fetch(`${API_BASE_URL}/auth/google/config`, {
      cache: "no-store",
    });
    if (!res.ok) {
      return { direct_oauth_enabled: false, client_id: null };
    }
    return await res.json();
  },

  googleExchangeCode: async (code: string, redirectUri: string) => {
    const res = await fetch(`${API_BASE_URL}/auth/google/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, redirect_uri: redirectUri }),
    });
    if (!res.ok) {
      await handleApiError(res, "Google sign-in verification failed");
    }
    const data = await res.json();
    if (typeof window !== "undefined" && data.access_token) {
      localStorage.setItem("token", data.access_token);
    }
    return data;
  },

  chat: async (instruction: string) => {
    const response = await fetch(`${API_BASE_URL}/chat/instruction`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ instruction }),
    });
    if (!response.ok) {
      await handleApiError(response, "Failed to generate image");
    }
    return await response.json();
  },

  uploadImage: async (file: File, options?: { isBgRemoved?: boolean; folderId?: string | null }) => {
    // 1. Get presigned URL (authenticated + quota checked)
    const presignRes = await fetch(`${API_BASE_URL}/images/presign`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({
        filename: file.name,
        mime_type: file.type,
        size: file.size,
        is_bg_removed: Boolean(options?.isBgRemoved),
      }),
    });
    if (!presignRes.ok) {
      await handleApiError(presignRes, "Failed to prepare image upload");
    }
    const presignData = await presignRes.json();

    // 2. Upload file bytes directly to storage
    const uploadRes = await fetch(presignData.upload_url, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!uploadRes.ok) {
      await handleApiError(uploadRes, "Failed to upload image file to storage");
    }

    // 3. Confirm upload metadata in database
    const confirmRes = await fetch(`${API_BASE_URL}/images/confirm`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({
        image_id: presignData.image_id,
        delete_token: presignData.delete_token,
        public_url: presignData.public_url,
        size: file.size,
        mime_type: file.type,
        folder_id: options?.folderId || null,
      }),
    });
    if (!confirmRes.ok) {
      await handleApiError(confirmRes, "Failed to save image metadata");
    }
    return await confirmRes.json();
  },

  getAiQuota: async (): Promise<{
    used_today: number;
    daily_limit: number | null;
    remaining: number | null;
    unlimited: boolean;
    tier: string;
  }> => {
    const res = await fetch(`${API_BASE_URL}/images/ai-quota`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      return { used_today: 0, daily_limit: 3, remaining: 3, unlimited: false, tier: "FREE" };
    }
    return await res.json();
  },

  getFolders: async (): Promise<
    { id: string; name: string; is_public: boolean; image_count: number; created_at: string }[]
  > => {
    const res = await fetch(`${API_BASE_URL}/images/folders`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      return [];
    }
    return await res.json();
  },

  createFolder: async (name: string) => {
    const res = await fetch(`${API_BASE_URL}/images/folders`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to create folder");
    }
    return await res.json();
  },

  deleteFolder: async (folderId: string) => {
    const res = await fetch(`${API_BASE_URL}/images/folders/${encodeURIComponent(folderId)}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to delete folder");
    }
    return await res.json();
  },

  moveImageToFolder: async (imageId: string, folderId: string | null) => {
    const res = await fetch(`${API_BASE_URL}/images/${encodeURIComponent(imageId)}/folder`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ folder_id: folderId }),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to move image");
    }
    return await res.json();
  },

  replaceImage: async (imageId: string, file: File) => {
    const presignRes = await fetch(
      `${API_BASE_URL}/images/${encodeURIComponent(imageId)}/replace-presign`,
      {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          mime_type: file.type,
          size: file.size,
        }),
      }
    );
    if (!presignRes.ok) {
      await handleApiError(presignRes, "Failed to prepare image replacement");
    }
    const presignData = await presignRes.json();

    const uploadRes = await fetch(presignData.upload_url, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!uploadRes.ok) {
      throw new Error("Replacement upload to cloud storage failed.");
    }

    const confirmRes = await fetch(
      `${API_BASE_URL}/images/${encodeURIComponent(imageId)}/replace-confirm`,
      {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          size: file.size,
          mime_type: file.type,
        }),
      }
    );
    if (!confirmRes.ok) {
      await handleApiError(confirmRes, "Failed to confirm replacement");
    }
    return await confirmRes.json();
  },

  getMyImages: async () => {
    const res = await fetch(`${API_BASE_URL}/images/me`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to fetch user images");
    }
    return await res.json();
  },

  getPublicImage: async (imageId: string) => {
    const res = await fetch(`${API_BASE_URL}/images/public/${encodeURIComponent(imageId)}`);
    if (!res.ok) {
      await handleApiError(res, "Image not found");
    }
    return await res.json();
  },

  deleteImage: async (imageId: string) => {
    const res = await fetch(`${API_BASE_URL}/images/${encodeURIComponent(imageId)}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to delete image");
    }
    return await res.json();
  },

  fetchImageBlob: async (imageId: string): Promise<Blob> => {
    const res = await fetch(`${API_BASE_URL}/images/${encodeURIComponent(imageId)}/raw`, {
      headers: getAuthHeaders(null),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to load image for background removal");
    }
    return await res.blob();
  },

  removeBackground: async (imageId: string) => {
    const res = await fetch(`${API_BASE_URL}/images/${encodeURIComponent(imageId)}/remove-bg`, {
      method: "POST",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to remove background");
    }
    return await res.json();
  },

  getAnalytics: async () => {
    const res = await fetch(`${API_BASE_URL}/analytics/me`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to fetch analytics");
    }
    return await res.json();
  },

  getMe: async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        await handleApiError(res, "Failed to fetch profile");
      }
      return await res.json();
    } catch (e: unknown) {
      const err = e as Error & { status?: number };
      if (err.status === undefined) {
        err.status = 0; // Signifies network connection failure
      }
      throw err;
    }
  },

  // SUPERADMIN PANEL API CALLS
  adminGetOverview: async () => {
    const res = await fetch(`${API_BASE_URL}/admin/overview`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to load admin overview");
    }
    return await res.json();
  },

  adminGetUsers: async () => {
    const res = await fetch(`${API_BASE_URL}/admin/users`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to fetch users");
    }
    return await res.json();
  },

  adminUpdateUserStatus: async (user_id: string, is_active: boolean) => {
    const res = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(user_id)}/status`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify({ is_active }),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to update status");
    }
    return await res.json();
  },

  adminUpdateUserTier: async (user_id: string, tier: string) => {
    const res = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(user_id)}/tier`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify({ tier }),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to update tier");
    }
    return await res.json();
  },

  adminDeleteUser: async (user_id: string) => {
    const res = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(user_id)}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to delete user");
    }
    return await res.json();
  },

  adminUpdateExtraStorage: async (user_id: string, delta_gb: number, reset = false) => {
    const res = await fetch(
      `${API_BASE_URL}/admin/users/${encodeURIComponent(user_id)}/extra-storage`,
      {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ delta_gb, reset }),
      }
    );
    if (!res.ok) {
      await handleApiError(res, "Failed to update extra storage");
    }
    return await res.json();
  },

  adminGetStats: async () => {
    const res = await fetch(`${API_BASE_URL}/admin/stats`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to fetch stats");
    }
    return await res.json();
  },

  adminGetUpgradeRequests: async () => {
    const res = await fetch(`${API_BASE_URL}/admin/upgrade-requests`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to fetch upgrade requests");
    }
    return await res.json();
  },

  adminApproveUpgradeRequest: async (requestId: string) => {
    const res = await fetch(
      `${API_BASE_URL}/admin/upgrade-requests/${encodeURIComponent(requestId)}/approve`,
      {
        method: "POST",
        headers: getAuthHeaders(),
      }
    );
    if (!res.ok) {
      await handleApiError(res, "Failed to approve upgrade request");
    }
    return await res.json();
  },

  adminDismissUpgradeRequest: async (requestId: string) => {
    const res = await fetch(
      `${API_BASE_URL}/admin/upgrade-requests/${encodeURIComponent(requestId)}/dismiss`,
      {
        method: "POST",
        headers: getAuthHeaders(),
      }
    );
    if (!res.ok) {
      await handleApiError(res, "Failed to dismiss upgrade request");
    }
    return await res.json();
  },

  // GLOBAL BILLING (DODO PAYMENTS + MANUAL UPGRADE REQUESTS)
  getBillingConfig: async () => {
    const res = await fetch(`${API_BASE_URL}/billing/config`);
    if (!res.ok) {
      return { payments_enabled: false, environment: "test_mode", plans_available: {} };
    }
    return await res.json();
  },

  submitUpgradeRequest: async (
    plan: "PRO" | "BUSINESS" | "ADDON_1GB" | "ADDON_5GB",
    billing_cycle: "monthly" | "yearly",
    currency: "INR" | "USD",
    contact_note?: string
  ) => {
    const res = await fetch(`${API_BASE_URL}/billing/upgrade-request`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ plan, billing_cycle, currency, contact_note }),
    });
    if (!res.ok) {
      await handleApiError(res, "Could not submit upgrade request");
    }
    return await res.json();
  },

  createCheckoutSession: async (
    plan: "PRO" | "BUSINESS" | "ADDON_1GB" | "ADDON_5GB",
    billing_cycle: "monthly" | "yearly"
  ) => {
    const res = await fetch(`${API_BASE_URL}/billing/checkout`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ plan, billing_cycle }),
    });
    if (!res.ok) {
      await handleApiError(res, "Could not start checkout session");
    }
    return await res.json();
  },

  getBillingHistory: async () => {
    const res = await fetch(`${API_BASE_URL}/billing/history`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      await handleApiError(res, "Failed to load billing history");
    }
    return await res.json();
  },
};
